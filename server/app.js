import http from "node:http";
import path from "node:path";
import { lstat, open, realpath } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { openDb } from "./db.js";
import { ApiError, createService } from "./service.js";
import { COOKIE, createAuth } from "./auth.js";
import { createMfClient, UpstreamError } from "./mf.js";
import { seedDemo } from "./demo.js";
import { billsToIcs } from "../shared/bills.js";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

function send(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...headers,
  });
  res.end(body);
}

function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

async function readBody(req, limit) {
  const empty = !req.headers["transfer-encoding"] && (req.headers["content-length"] ?? "0") === "0";
  if (empty) return {};
  const type = req.headers["content-type"] ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(type)) throw new ApiError(415, "Send JSON");
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new ApiError(413, "Request too large");
    chunks.push(chunk);
  }
  if (!size) return {};
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new ApiError(400, "Invalid JSON");
  }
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
  if (!/^\/(?:assets\/)?[a-z0-9][a-z0-9._-]*$/i.test(pathname)) return false;
  const type = MIME[path.posix.extname(pathname)];
  if (!type) return false;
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
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return false;
    file = await open(resolved, "r");
    const stat = await file.stat();
    if (!stat.isFile()) return false;
    const immutable = pathname.startsWith("/assets/");
    const gzip =
      stat.size > 1024 &&
      /\bgzip\b/.test(req.headers["accept-encoding"] ?? "") &&
      /^(text\/|application\/(json|manifest)|image\/svg)/.test(type);
    res.writeHead(200, {
      "Content-Type": type,
      ...(gzip ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" } : { "Content-Length": stat.size }),
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
      ...(type.startsWith("text/html") ? { "Content-Security-Policy": CSP } : {}),
    });
    if (req.method === "HEAD") res.end();
    else if (gzip) await pipeline(file.createReadStream({ autoClose: false }), createGzip(), res);
    else await pipeline(file.createReadStream({ autoClose: false }), res);
    return true;
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EACCES", "ELOOP", "EISDIR"].includes(error.code)) return false;
    throw error;
  } finally {
    await file?.close();
  }
}

function limiter({ max, windowMs, now }) {
  const hits = new Map();
  return (key) => {
    const t = now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset <= t) hits.delete(k);
    let h = hits.get(key);
    if (!h || h.reset <= t) {
      h = { n: 0, reset: t + windowMs };
      hits.set(key, h);
    }
    h.n += 1;
    return h.n > max ? Math.ceil((h.reset - t) / 1000) : 0;
  };
}

export function createApp({
  dbFile = ":memory:",
  staticDir,
  now = Date.now,
  fetchImpl = fetch,
  secureCookies = false,
  trustProxy = false,
  allowedOrigins = [],
  random,
} = {}) {
  const db = openDb(dbFile);
  const service = createService(db, { now, random });
  const auth = createAuth(db, { now });
  const mf = createMfClient({ fetchImpl, now });
  const apiLimit = limiter({ max: 300, windowMs: 60_000, now });
  const authLimit = limiter({ max: 20, windowMs: 10 * 60_000, now });

  const routes = [];
  const route = (method, pattern, handler, opts = {}) => routes.push({ method, pattern, handler, ...opts });

  const cookie = (token, maxAge) =>
    `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureCookies ? "; Secure" : ""}`;
  const signedIn = (res, token, status, data) =>
    send(res, status, data, { "Set-Cookie": cookie(token, 30 * 86400) });

  // ---------- auth ----------
  route("POST", /^\/api\/auth\/register$/, async ({ body, res }) => {
    const { token } = await auth.register(body);
    signedIn(res, token, 201, { ok: true });
  }, { public: true, auth: true });
  route("POST", /^\/api\/auth\/login$/, async ({ body, res }) => {
    const { token } = await auth.login(body);
    signedIn(res, token, 200, { ok: true });
  }, { public: true, auth: true });
  route("POST", /^\/api\/auth\/demo$/, async ({ res }) => {
    auth.purgeDemos();
    const { userId, token } = auth.createDemoUser();
    await seedDemo(db, userId, { now, mf });
    // Settle the sample's history badges now, so the first screen isn't a wall of celebrations.
    service.summary(userId);
    signedIn(res, token, 201, { ok: true });
  }, { public: true, auth: true });
  route("POST", /^\/api\/auth\/logout$/, ({ res, token }) => {
    auth.logout(token);
    send(res, 200, { ok: true }, { "Set-Cookie": cookie("", 0) });
  }, { public: true });
  route("POST", /^\/api\/auth\/pin$/, async ({ user, body, res }) => {
    if (user.demo) throw new ApiError(400, "The sample account has no PIN");
    const token = await auth.changePin(user.id, body);
    signedIn(res, token, 200, { ok: true });
  }, { auth: true });

  // ---------- me ----------
  route("GET", /^\/api\/me$/, ({ user }) => service.summary(user.id));
  route("PATCH", /^\/api\/me\/settings$/, ({ user, body }) => ({ settings: service.updateSettings(user.id, body) }));
  route("POST", /^\/api\/me\/onboarding$/, ({ user, body }) => {
    service.completeOnboarding(user.id, body);
    return { ok: true };
  });
  route("GET", /^\/api\/me\/export$/, ({ user, res }) => {
    const tables = ["goals", "goal_entries", "cards", "statements", "bills", "contacts", "payments", "pledges", "sweeps", "holdings", "coins", "badges", "purchases"];
    const data = { exportedAt: new Date(now()).toISOString(), profile: { name: user.name, phone: user.phone, settings: JSON.parse(user.settings) } };
    for (const t of tables) data[t] = db.prepare(`SELECT * FROM ${t} WHERE user_id = ?`).all(user.id);
    const body = JSON.stringify(data, null, 2);
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rove-export.json"',
    });
    res.end(body);
  });
  route("DELETE", /^\/api\/me$/, ({ user, res }) => {
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
    send(res, 200, { ok: true }, { "Set-Cookie": cookie("", 0) });
  });
  route("GET", /^\/api\/calendar\.ics$/, ({ user, res }) => {
    const s = service.summary(user.id);
    const items = [
      ...s.bills.map((b) => ({ uid: `bill-${b.id}`, title: `Pay ${b.name}`, dueDate: b.status.dueDate, dueDay: b.due_day, remindDays: b.remind_days })),
      ...s.cards.map((c) => ({ uid: `card-${c.id}`, title: `Pay ${c.nickname} ••${c.last4} in full`, dueDate: c.status.dueDate, dueDay: c.due_day, remindDays: 4, description: "Pay the full statement balance, not the minimum due." })),
    ];
    const stamp = new Date(now()).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    res.writeHead(200, {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rove-reminders.ics"',
    });
    res.end(billsToIcs(items, stamp));
  });

  // ---------- goals, contacts, cards, bills ----------
  route("POST", /^\/api\/goals$/, ({ user, body }) => service.createGoal(user.id, body));
  route("PATCH", /^\/api\/goals\/(\d+)$/, ({ user, body, params }) => service.updateGoal(user.id, +params[0], body));
  route("POST", /^\/api\/goals\/(\d+)\/withdraw$/, ({ user, body, params }) => service.goalWithdraw(user.id, +params[0], body));
  route("POST", /^\/api\/contacts$/, ({ user, body }) => service.saveContact(user.id, body));
  route("DELETE", /^\/api\/contacts\/(\d+)$/, ({ user, params }) => service.deleteContact(user.id, +params[0]));
  route("POST", /^\/api\/cards$/, ({ user, body }) => service.createCard(user.id, body));
  route("PATCH", /^\/api\/cards\/(\d+)$/, ({ user, body, params }) => service.updateCard(user.id, +params[0], body));
  route("PUT", /^\/api\/cards\/(\d+)\/statement$/, ({ user, body, params }) => service.setStatement(user.id, +params[0], body));
  route("POST", /^\/api\/bills$/, ({ user, body }) => service.createBill(user.id, body));
  route("PATCH", /^\/api\/bills\/(\d+)$/, ({ user, body, params }) => service.updateBill(user.id, +params[0], body));

  // ---------- payments ----------
  route("POST", /^\/api\/payments$/, ({ user, body }) => service.createPayment(user.id, body));
  route("POST", /^\/api\/payments\/(\d+)\/status$/, ({ user, body, params }) =>
    service.settlePayment(user.id, +params[0], String(body.status ?? ""), body.utr));
  route("PATCH", /^\/api\/payments\/(\d+)$/, ({ user, body, params }) => service.editPayment(user.id, +params[0], body));
  route("POST", /^\/api\/import$/, ({ user, body }) => service.importRows(user.id, body.rows, { roundups: Boolean(body.roundups) }), { limit: 512 * 1024 });

  // ---------- savings ----------
  route("POST", /^\/api\/pledges$/, ({ user, body }) => service.pledgeExtra(user.id, body));
  route("DELETE", /^\/api\/pledges\/(\d+)$/, ({ user, params }) => service.cancelPledge(user.id, +params[0]));
  route("POST", /^\/api\/sweeps$/, ({ user, body }) => service.startSweep(user.id, body));
  route("POST", /^\/api\/sweeps\/(\d+)\/status$/, ({ user, body, params }) =>
    service.settleSweep(user.id, +params[0], String(body.status ?? ""), body.utr));

  // ---------- rewards ----------
  route("POST", /^\/api\/scratch\/(\d+)$/, ({ user, params }) => service.revealScratch(user.id, +params[0]));
  route("POST", /^\/api\/store\/([a-z0-9-]+)$/, ({ user, params }) => service.buy(user.id, params[0]));
  route("POST", /^\/api\/streak\/freeze$/, ({ user }) => service.useFreeze(user.id));

  // ---------- investing ----------
  route("GET", /^\/api\/funds\/search$/, async ({ url }) => {
    const qv = (url.searchParams.get("q") ?? "").trim();
    if (qv.length < 3 || qv.length > 60 || !/^[\w\s&.-]+$/.test(qv)) throw new ApiError(400, "Search with 3–60 letters");
    return { results: await mf.search(qv) };
  }, { public: true, query: true });
  route("GET", /^\/api\/funds\/(\d+)$/, async ({ params }) => mf.summary(+params[0]), { public: true });
  route("GET", /^\/api\/funds\/(\d+)\/chart$/, async ({ params }) => {
    const h = await mf.history(+params[0]);
    // Weekly points over five years keep the payload small.
    const points = [];
    let last = null;
    for (const row of h.history) {
      if (points.length > 270) break;
      if (!last || row.date <= last) {
        points.push(row);
        const d = new Date(row.date);
        d.setUTCDate(d.getUTCDate() - 7);
        last = d.toISOString().slice(0, 10);
      }
    }
    return { code: h.code, name: h.name, points: points.reverse() };
  }, { public: true });
  route("GET", /^\/api\/portfolio$/, ({ user }) => service.portfolio(user.id, mf));
  route("POST", /^\/api\/holdings$/, ({ user, body }) => service.addHolding(user.id, body, mf));
  route("DELETE", /^\/api\/holdings\/(\d+)$/, ({ user, params }) => service.deleteHolding(user.id, +params[0]));

  route("GET", /^\/api\/health$/, () => ({ status: "ok", time: new Date(now()).toISOString() }), { public: true });

  async function handle(req, res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
    if (secureCookies) res.setHeader("Strict-Transport-Security", "max-age=31536000");

    const url = new URL(req.url ?? "/", "http://local");
    const rawPath = (req.url ?? "/").split("?")[0];
    const isApi = rawPath === "/api" || rawPath.startsWith("/api/");

    if (!isApi) {
      if (!staticDir) return send(res, 404, { error: "Not found" });
      if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "Method not allowed" });
      if (await serveStatic(req, res, staticDir, rawPath)) return;
      // Client-side routes fall back to the app shell; missing files stay 404.
      if (!path.posix.extname(rawPath) && (req.headers.accept ?? "").includes("text/html")) {
        if (await serveStatic(req, res, staticDir, "/index.html")) return;
      }
      return send(res, 404, { error: "Not found" });
    }

    res.setHeader("Cache-Control", "no-store");
    // The proxy adds the real address last; anything before it can be faked by the caller.
    const ip = (trustProxy && String(req.headers["x-forwarded-for"] ?? "").split(",").at(-1).trim()) || req.socket.remoteAddress || "?";
    const wait = apiLimit(ip);
    if (wait) return send(res, 429, { error: "Too many requests. Slow down a little." }, { "Retry-After": String(wait) });

    const match = routes.find((r) => r.method === req.method && r.pattern.test(rawPath));
    if (!match) {
      const exists = routes.some((r) => r.pattern.test(rawPath));
      return send(res, exists ? 405 : 404, { error: exists ? "Method not allowed" : "Not found" });
    }
    if (!match.query && url.search) return send(res, 400, { error: "Unexpected query string" });

    if (req.method !== "GET") {
      // CSRF: browsers can't add this header cross-site without a CORS preflight, which we never allow.
      if (req.headers["x-rove"] !== "1") return send(res, 403, { error: "Missing request header" });
      const origin = req.headers.origin;
      let sameOrigin = true;
      if (origin) {
        try {
          const host = new URL(origin).host;
          const forwarded = trustProxy ? String(req.headers["x-forwarded-host"] ?? "").split(",")[0].trim() : "";
          sameOrigin = host === req.headers.host || host === forwarded || allowedOrigins.includes(origin);
        } catch {
          sameOrigin = false;
        }
      }
      if (!sameOrigin) return send(res, 403, { error: "Cross-site request blocked" });
    }
    if (match.auth && req.method === "POST" && match.public) {
      const w = authLimit(ip);
      if (w) return send(res, 429, { error: "Too many attempts. Try again in a few minutes." }, { "Retry-After": String(w) });
    }

    const token = parseCookies(req.headers.cookie)[COOKIE];
    const user = auth.userFor(token);
    if (!match.public && !user) return send(res, 401, { error: "Please log in" });

    const body = ["POST", "PUT", "PATCH"].includes(req.method) ? await readBody(req, match.limit ?? 64 * 1024) : {};
    const params = rawPath.match(match.pattern).slice(1);
    const result = await match.handler({ req, res, body, params, user, token, url });
    if (!res.headersSent) send(res, 200, result ?? { ok: true });
  }

  const server = http.createServer({ requestTimeout: 30_000, headersTimeout: 15_000 }, (req, res) => {
    handle(req, res).catch((error) => {
      if (res.headersSent) return res.destroy();
      if (error instanceof ApiError) return send(res, error.status, { error: error.message, field: error.field });
      if (error instanceof UpstreamError) return send(res, error.status, { error: error.message });
      console.error(error);
      send(res, 500, { error: "Something went wrong on our side" });
    });
  });
  server.on("close", () => db.close());
  return { server, db, service };
}
