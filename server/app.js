import http from "node:http";
import path from "node:path";
import { lstat, open, realpath } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { createCurrencyLookup } from "./currency.js";

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const MAX_BODY_BYTES = 64 * 1024;
const DISCLAIMER =
  "Public branch directory information only. This is not bank account verification, a banking connection, or live financial data.";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function json(res, status, data, headers = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...headers,
  });
  res.end(JSON.stringify(data));
}

class UpstreamError extends Error {
  constructor(status) {
    super("Public directory request failed");
    this.status = status;
  }
}

async function readRecord(response, code) {
  const length = response.headers.get("content-length");
  if (
    (length !== null &&
      (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) ||
    !/^application\/(?:json|[a-z0-9.+-]+\+json)(?:\s*;|$)/i.test(
      response.headers.get("content-type") ?? "",
    ) ||
    !response.body?.getReader
  ) {
    throw new UpstreamError(502);
  }

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) throw new UpstreamError(502);
      chunks.push(value);
    }
  } finally {
    // Do not let an upstream cancellation delay the request deadline.
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }

  let data;
  try {
    data = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        Buffer.concat(chunks, size),
      ),
    );
  } catch {
    throw new UpstreamError(502);
  }
  if (!data || Array.isArray(data) || data.IFSC !== code) {
    throw new UpstreamError(502);
  }
  const record = { ifsc: code };
  for (const [key, max, required] of [
    ["bank", 200, true],
    ["branch", 300, true],
    ["address", 2000, false],
    ["city", 200, false],
    ["state", 200, false],
  ]) {
    const value = data[key.toUpperCase()];
    if (value === undefined && !required) {
      record[key] = "";
    } else if (
      typeof value !== "string" ||
      value.length > max ||
      (required && !value.trim())
    ) {
      throw new UpstreamError(502);
    } else {
      record[key] = value.trim();
    }
  }
  return record;
}

async function serveStatic(req, res, staticDir, rawPath) {
  let pathname;
  try {
    if (/%(?:2f|5c|00)/i.test(rawPath)) return false;
    pathname = decodeURIComponent(rawPath);
  } catch {
    return false;
  }
  if (pathname === "/") pathname = "/index.html";
  // Only root files and flat build assets are public; never source directories.
  if (!/^\/(?:assets\/)?[a-z0-9][a-z0-9._-]*$/i.test(pathname)) return false;
  const type = MIME[path.posix.extname(pathname)];
  if (!type || (pathname.endsWith(".html") && pathname !== "/index.html")) {
    return false;
  }

  let file;
  try {
    const root = await realpath(staticDir);
    let candidate = root;
    for (const segment of pathname.slice(1).split("/")) {
      candidate = path.join(candidate, segment);
      if ((await lstat(candidate)).isSymbolicLink()) return false;
    }
    const resolved = await realpath(candidate);
    const relative = path.relative(root, resolved);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
      return false;
    }
    file = await open(resolved, "r");
    const stat = await file.stat();
    if (!stat.isFile()) return false;
    const pwa =
      pathname === "/sw.js" ||
      /\.(?:webmanifest)$/.test(pathname) ||
      pathname === "/manifest.json";
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": stat.size,
      "Cache-Control": pwa ? "no-cache" : "no-store",
    });
    if (req.method === "HEAD") res.end();
    else await pipeline(file.createReadStream({ autoClose: false }), res);
    return true;
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EACCES", "ELOOP"].includes(error.code))
      return false;
    throw error;
  } finally {
    await file?.close();
  }
}

export function createApiServer({
  fetchImpl = fetch,
  now = Date.now,
  timeoutMs = 4000,
  cacheMaxEntries = 500,
  cacheTtlMs = 24 * 60 * 60 * 1000,
  rateLimitMax = 30,
  rateLimitMaxIps = 1000,
  rateLimitWindowMs = 60 * 1000,
  staticDir,
} = {}) {
  for (const [name, value, max] of [
    ["timeoutMs", timeoutMs, 4000],
    ["cacheMaxEntries", cacheMaxEntries, 500],
    ["cacheTtlMs", cacheTtlMs, 24 * 60 * 60 * 1000],
    ["rateLimitMax", rateLimitMax, 30],
    ["rateLimitMaxIps", rateLimitMaxIps, 1000],
    ["rateLimitWindowMs", rateLimitWindowMs, 60 * 1000],
  ]) {
    if (!Number.isSafeInteger(value) || value < 1 || value > max) {
      throw new RangeError(`${name} must be an integer between 1 and ${max}`);
    }
  }
  const cache = new Map();
  const clients = new Map();
  const lookupCurrency = createCurrencyLookup({ fetchImpl, now, timeoutMs });

  async function handle(req, res) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");

    let timer;
    const timestamp = now();
    const apiRequest = /^\/api(?:\/|$)/.test(req.url ?? "");
    if (apiRequest) {
      for (const [ip, entry] of clients) {
        if (entry.resetAt <= timestamp) clients.delete(ip);
      }
      const ip = req.socket.remoteAddress;
      let client = clients.get(ip);
      if (!client && clients.size < rateLimitMaxIps) {
        client = { count: 0, resetAt: timestamp + rateLimitWindowMs };
        clients.set(ip, client);
      }
      if (!client || ++client.count > rateLimitMax) {
        const wait = client ? client.resetAt - timestamp : rateLimitWindowMs;
        return json(
          res,
          429,
          { error: "Rate limit exceeded" },
          {
            "Retry-After": String(Math.max(1, Math.ceil(wait / 1000))),
            Connection: "close",
          },
        );
      }
    }

    // Work with the raw path so URL normalization cannot hide traversal.
    const target = req.url ?? "";
    const rawPath = target.split("?")[0];
    const isLookup =
      rawPath.startsWith("/api/ifsc/") &&
      !rawPath.slice("/api/ifsc/".length).includes("/");
    const isCurrency = /^\/api\/currency\/[^/]+\/[^/]+$/.test(rawPath);
    const isGold = rawPath === "/api/gold";
    const isWeather = rawPath.startsWith("/api/weather/");
    const isPincode = rawPath.startsWith("/api/pincode/");
    const isApi =
      rawPath === "/api/health" ||
      rawPath === "/api/sponsors" ||
      isLookup ||
      isCurrency ||
      isGold ||
      isWeather ||
      isPincode;
    const apiNamespace = rawPath === "/api" || rawPath.startsWith("/api/");
    if ((!isApi && apiNamespace) || (!isApi && !staticDir)) {
      return json(res, 404, { error: "Not found" }, { Connection: "close" });
    }
    if (req.method !== "GET" && !(req.method === "HEAD" && !isApi)) {
      return json(
        res,
        405,
        { error: "Method not allowed" },
        {
          Allow: isApi ? "GET" : "GET, HEAD",
          Connection: "close",
        },
      );
    }
    if (
      (isApi && target.includes("?")) ||
      target.includes("#") ||
      req.headers["transfer-encoding"] !== undefined ||
      (req.headers["content-length"] !== undefined &&
        req.headers["content-length"] !== "0")
    ) {
      return json(
        res,
        400,
        { error: "Query strings and request bodies are not accepted" },
        {
          Connection: "close",
        },
      );
    }
    if (!isApi) {
      if (await serveStatic(req, res, staticDir, rawPath)) return;
      return json(res, 404, { error: "Not found" });
    }
    if (rawPath === "/api/health") {
      return json(res, 200, {
        status: "ok",
        mode: "public-data-only",
        liveBanking: false,
      });
    }
    if (rawPath === "/api/sponsors") {
      return json(res, 200, {
        placement: "insights-footer",
        campaign: {
          id: "rove-house-1",
          sponsor: "Rove",
          label: "House message - no paid advertiser",
          title: "A plan beats a payday panic.",
          body: "Try a simple spending plan before your next income.",
          actionLabel: "Review my money plan",
          action: "money-plan",
          paid: false,
        },
      });
    }

    if (isCurrency) {
      const [, , , from, to] = rawPath.split("/");
      const result = await lookupCurrency(from, to);
      return json(res, result.status, result.body, result.headers);
    }

    if (isGold) {
      try {
        const controller = new AbortController();
        const deadline = new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(new UpstreamError(503));
            controller.abort();
          }, timeoutMs);
          timer.unref();
        });
        const response = await Promise.race([
          fetchImpl(
            "https://api.frankfurter.dev/v1/latest?base=XAU&symbols=INR",
            {
              method: "GET",
              headers: { Accept: "application/json" },
              redirect: "error",
              signal: controller.signal,
            },
          ),
          deadline,
        ]);
        if (!response.ok) throw new UpstreamError(503);
        const data = await response.json();
        const rate = data?.rates?.INR;
        if (!rate || typeof rate !== "number") throw new UpstreamError(502);
        return json(res, 200, {
          gold: {
            pricePerGram: Math.round(rate / 31.1035),
            pricePerOz: rate,
            currency: "INR",
            source: "Frankfurter / ECB reference data",
            fetchedAt: new Date().toISOString(),
            disclaimer:
              "Indicative reference rate, not a live trading price. For informational purposes only.",
          },
          cached: false,
        });
      } catch {
        return json(res, 503, {
          error: "Gold price temporarily unavailable",
        });
      }
    }

    if (isWeather) {
      const lat = rawPath.split("/api/weather/")[1];
      if (!lat || !/^-?\d+(\.\d+)?$/.test(lat)) {
        return json(res, 400, { error: "Invalid latitude" });
      }
      try {
        const controller = new AbortController();
        const deadline = new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(new UpstreamError(503));
            controller.abort();
          }, timeoutMs);
          timer.unref();
        });
        const response = await Promise.race([
          fetchImpl(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=73.8567&current_weather=true&timezone=Asia/Kolkata`,
            {
              method: "GET",
              headers: { Accept: "application/json" },
              redirect: "error",
              signal: controller.signal,
            },
          ),
          deadline,
        ]);
        if (!response.ok) throw new UpstreamError(503);
        const data = await response.json();
        return json(res, 200, {
          weather: {
            temperature: data?.current_weather?.temperature,
            windspeed: data?.current_weather?.windspeed,
            weathercode: data?.current_weather?.weathercode,
            time: data?.current_weather?.time,
            source: "Open-Meteo",
          },
          cached: false,
        });
      } catch {
        return json(res, 503, {
          error: "Weather data temporarily unavailable",
        });
      }
    }

    if (isPincode) {
      const code = rawPath.split("/api/pincode/")[1];
      if (!code || !/^\d{6}$/.test(code)) {
        return json(res, 400, { error: "Invalid pincode format" });
      }
      try {
        const controller = new AbortController();
        const deadline = new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(new UpstreamError(503));
            controller.abort();
          }, timeoutMs);
          timer.unref();
        });
        const response = await Promise.race([
          fetchImpl(`https://api.postalpincode.in/pincode/${code}`, {
            method: "GET",
            headers: { Accept: "application/json" },
            redirect: "error",
            signal: controller.signal,
          }),
          deadline,
        ]);
        if (!response.ok) throw new UpstreamError(503);
        const data = await response.json();
        const postOffice = data?.[0]?.PostOffice?.[0];
        if (!postOffice) throw new UpstreamError(404);
        return json(res, 200, {
          pincode: {
            code,
            district: postOffice.District,
            state: postOffice.State,
            country: postOffice.Country,
            source: "India Postal API",
          },
          cached: false,
          disclaimer: "Public directory information only.",
        });
      } catch (error) {
        if (error instanceof UpstreamError && error.status === 404) {
          return json(res, 404, { error: "Pincode not found" });
        }
        return json(res, 503, {
          error: "Pincode lookup temporarily unavailable",
        });
      }
    }
    const code = rawPath.slice("/api/ifsc/".length).toUpperCase();
    if (!IFSC.test(code))
      return json(res, 400, { error: "Invalid IFSC format" });
    for (const [key, entry] of cache) {
      if (entry.expiresAt <= timestamp) cache.delete(key);
    }
    const hit = cache.get(code);
    if (hit) return json(res, 200, { ...hit.record, cached: true });

    const controller = new AbortController();
    try {
      // Race the complete fetch/read operation, including injected fetch implementations.
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new UpstreamError(503));
          controller.abort();
        }, timeoutMs);
        timer.unref();
      });
      const record = await Promise.race([
        (async () => {
          const response = await fetchImpl(
            `https://ifsc.razorpay.com/${code}`,
            {
              method: "GET",
              redirect: "error",
              signal: controller.signal,
              headers: { Accept: "application/json" },
            },
          );
          if (response.status === 404) throw new UpstreamError(404);
          if (!response.ok) throw new UpstreamError(503);
          return readRecord(response, code);
        })(),
        deadline,
      ]);
      const fetched = now();
      const publicRecord = {
        ...record,
        source: "Razorpay public IFSC directory",
        fetchedAt: new Date(fetched).toISOString(),
        disclaimer: DISCLAIMER,
      };
      if (!cache.has(code) && cache.size >= cacheMaxEntries) {
        cache.delete(cache.keys().next().value);
      }
      cache.set(code, {
        record: publicRecord,
        expiresAt: fetched + cacheTtlMs,
      });
      return json(res, 200, { ...publicRecord, cached: false });
    } catch (error) {
      const status = error instanceof UpstreamError ? error.status : 503;
      const message =
        status === 404
          ? "IFSC not found in public directory"
          : status === 502
            ? "Invalid public directory response"
            : "Public directory unavailable";
      return json(
        res,
        status,
        { error: message },
        status === 503 ? { "Retry-After": "60" } : {},
      );
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }

  return http.createServer(
    { requestTimeout: 10_000, headersTimeout: 10_000 },
    (req, res) => {
      void handle(req, res).catch(() => {
        if (res.headersSent) res.destroy();
        else json(res, 500, { error: "Internal server error" });
      });
    },
  );
}
