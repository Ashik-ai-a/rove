import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createApiServer } from "../server/app.js";

const CODE = "HDFC0000001";
const RECORD = {
  IFSC: CODE,
  BANK: "HDFC Bank",
  BRANCH: "Test branch",
  ADDRESS: "Public branch address",
  CITY: "Mumbai",
  STATE: "Maharashtra",
};
const upstream = (data = RECORD) => Response.json(data);

async function start(t, options = {}) {
  const server = createApiServer({
    fetchImpl: async () => upstream(),
    ...options,
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  );
  const url = `http://127.0.0.1:${server.address().port}`;
  return { server, url, get: (route, init) => fetch(url + route, init) };
}

function rawRequest(server, target, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: server.address().port,
        path: target,
        method: options.method ?? "GET",
        headers: options.headers,
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () =>
          resolve({ status: res.statusCode, headers: res.headers, body }),
        );
      },
    );
    req.on("error", reject);
    req.end(options.body);
  });
}

test("health is explicit about public-only capabilities and sends privacy headers", async (t) => {
  const { get } = await start(t);
  const response = await get("/api/health", {
    headers: { Origin: "https://other.example" },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: "ok",
    mode: "public-data-only",
    liveBanking: false,
  });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("access-control-allow-origin"), null);
  assert.equal(response.headers.get("set-cookie"), null);
});

test('currency HTTP route forwards only allowlisted pairs and rejects financial query data',async t=>{
  let calls=0;
  const {get}=await start(t,{now:()=>Date.UTC(2026,8,9),fetchImpl:async url=>{calls++;assert.equal(url,'https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD');return Response.json({amount:1,base:'INR',date:'2026-09-08',rates:{USD:0.01}});}});
  const response=await get('/api/currency/INR/USD');assert.equal(response.status,200);assert.equal((await response.json()).rate,0.01);
  assert.equal((await get('/api/currency/INR/USD?amount=30000')).status,400);
  assert.equal((await get('/api/currency/INR/ZZZ')).status,400);
  assert.equal((await get('/api/currency/INR/USD',{method:'POST'})).status,405);
  assert.equal(calls,1);
});

test("IFSC uses a fixed upstream, sanitizes fields, and caches public records", async (t) => {
  let calls = 0;
  const time = Date.UTC(2026, 8, 9);
  const { get } = await start(t, {
    now: () => time,
    fetchImpl: async (url, options) => {
      calls++;
      assert.equal(url, `https://ifsc.razorpay.com/${CODE}`);
      assert.equal(options.redirect, "error");
      assert.equal(options.method, "GET");
      assert.ok(options.signal instanceof AbortSignal);
      assert.deepEqual(options.headers, { Accept: "application/json" });
      return upstream({
        ...RECORD,
        BANK: " HDFC Bank ",
        account: "excluded",
        URL: "https://tracker.example",
      });
    },
  });
  const response = await get(`/api/ifsc/${CODE.toLowerCase()}`, {
    headers: {
      Cookie: "private=not-forwarded",
      Authorization: "Bearer not-forwarded",
    },
  });
  assert.equal(response.status, 200);
  const first = await response.json();
  assert.deepEqual(
    Object.keys(first).sort(),
    [
      "ifsc",
      "bank",
      "branch",
      "address",
      "city",
      "state",
      "source",
      "fetchedAt",
      "disclaimer",
      "cached",
    ].sort(),
  );
  assert.equal(first.bank, "HDFC Bank");
  assert.equal(first.ifsc, CODE);
  assert.equal(first.source, "Razorpay public IFSC directory");
  assert.equal(first.fetchedAt, new Date(time).toISOString());
  assert.match(first.disclaimer, /not bank account verification/);
  assert.equal(first.cached, false);
  const second = await (await get(`/api/ifsc/${CODE}`)).json();
  assert.deepEqual(second, { ...first, cached: true });
  assert.equal(calls, 1);
});

test("malformed codes and query strings never reach upstream", async (t) => {
  let calls = 0;
  const { get } = await start(t, {
    fetchImpl: async () => {
      calls++;
      return upstream();
    },
  });
  for (const route of [
    "/api/ifsc/",
    "/api/ifsc/123",
    "/api/ifsc/HDFC1000001",
    "/api/ifsc/HDFC000000!",
    "/api/ifsc/https%3A%2F%2Fexample.com",
    `/api/ifsc/${CODE}?account=secret`,
    "/api/health?",
    "/api/sponsors?income=100000",
    "/api/sponsors?target=student",
  ]) {
    assert.equal((await get(route)).status, 400, route);
  }
  for (const route of [
    "/api/nope",
    "/api/nope?x=y",
    "/api/ifsc",
    "/api/ifsc/a/b",
    "/other",
  ]) {
    const response = await get(route);
    assert.equal(response.status, 404, route);
    assert.match(response.headers.get("content-type"), /application\/json/);
  }
  assert.equal(calls, 0);
});

test("non-GET API methods and request bodies are refused without upstream calls", async (t) => {
  let calls = 0;
  const { get, server } = await start(t, {
    fetchImpl: async () => {
      calls++;
      return upstream();
    },
  });
  for (const route of ["/api/health", "/api/sponsors", `/api/ifsc/${CODE}`]) {
    for (const method of ["POST", "PUT", "DELETE", "OPTIONS", "HEAD"]) {
      const response = await get(route, {
        method,
        ...(method === "POST" ? { body: '{"account":"private"}' } : {}),
      });
      assert.equal(response.status, 405);
      assert.equal(response.headers.get("allow"), "GET");
      assert.equal(response.headers.get("access-control-allow-origin"), null);
    }
  }
  const response = await rawRequest(server, `/api/ifsc/${CODE}`, {
    headers: { "Content-Length": "7" },
    body: "private",
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 0);
});

test("sponsor endpoint is exactly the untargeted, unpaid house message", async (t) => {
  const { get } = await start(t, {
    fetchImpl: () => {
      throw new Error("Must not fetch");
    },
  });
  const response = await get("/api/sponsors");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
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
});

test("upstream missing records, outages, and redirects are not cached or fabricated", async (t) => {
  for (const [name, fetchImpl, status] of [
    ["missing", async () => new Response(null, { status: 404 }), 404],
    ["outage", async () => new Response(null, { status: 500 }), 503],
    [
      "network",
      async () => {
        throw new Error("private upstream detail");
      },
      503,
    ],
    [
      "redirect",
      async () =>
        new Response(null, {
          status: 302,
          headers: { Location: "https://example.com" },
        }),
      503,
    ],
  ]) {
    await t.test(name, async (t) => {
      let calls = 0;
      const { get } = await start(t, {
        fetchImpl: (...args) => {
          calls++;
          return fetchImpl(...args);
        },
      });
      for (let i = 0; i < 2; i++) {
        const response = await get(`/api/ifsc/${CODE}`);
        assert.equal(response.status, status);
        if (status === 503)
          assert.equal(response.headers.get("retry-after"), "60");
        const data = await response.json();
        assert.deepEqual(Object.keys(data), ["error"]);
        assert.doesNotMatch(data.error, /private upstream detail/);
      }
      assert.equal(calls, 2);
    });
  }
});

test("malformed, mismatched, mistyped, and oversized directory responses fail closed", async (t) => {
  const invalid = [
    [
      "malformed JSON",
      () =>
        new Response("{", { headers: { "Content-Type": "application/json" } }),
    ],
    ["no data", () => upstream(null)],
    ["empty data", () => upstream({})],
    ["array", () => upstream([RECORD])],
    ["mismatched IFSC", () => upstream({ ...RECORD, IFSC: "ICIC0000001" })],
    ["missing bank", () => upstream({ ...RECORD, BANK: undefined })],
    ["empty branch", () => upstream({ ...RECORD, BRANCH: "   " })],
    ["mistyped field", () => upstream({ ...RECORD, CITY: {} })],
    ["null field", () => upstream({ ...RECORD, STATE: null })],
    ["long bank", () => upstream({ ...RECORD, BANK: "x".repeat(201) })],
    ["long address", () => upstream({ ...RECORD, ADDRESS: "x".repeat(2001) })],
    ["wrong content type", () => new Response(JSON.stringify(RECORD))],
    [
      "declared oversized",
      () =>
        new Response("{}", {
          headers: {
            "Content-Type": "application/json",
            "Content-Length": "65537",
          },
        }),
    ],
    [
      "stream oversized",
      () => upstream({ ...RECORD, ignored: "x".repeat(65536) }),
    ],
    [
      "invalid UTF-8",
      () =>
        new Response(new Uint8Array([0xff]), {
          headers: { "Content-Type": "application/json" },
        }),
    ],
  ];
  for (const [name, response] of invalid) {
    await t.test(name, async (t) => {
      let calls = 0;
      const { get } = await start(t, {
        fetchImpl: async () => {
          calls++;
          return response();
        },
      });
      for (let i = 0; i < 2; i++) {
        const result = await get(`/api/ifsc/${CODE}`);
        assert.equal(result.status, 502);
        assert.deepEqual(await result.json(), {
          error: "Invalid public directory response",
        });
      }
      assert.equal(calls, 2);
    });
  }
});

test("stream cap stops and cancels an oversized body without reading the remainder", async (t) => {
  let pulls = 0;
  let cancelled = false;
  const { get } = await start(t, {
    fetchImpl: async () =>
      new Response(
        new ReadableStream(
          {
            pull(controller) {
              pulls++;
              controller.enqueue(new Uint8Array(32 * 1024));
            },
            cancel() {
              cancelled = true;
            },
          },
          { highWaterMark: 0 },
        ),
        { headers: { "Content-Type": "application/json" } },
      ),
  });
  const response = await get(`/api/ifsc/${CODE}`);
  assert.equal(response.status, 502);
  assert.equal(pulls, 3);
  assert.equal(cancelled, true);
});

test("deadline aborts both a stalled fetch and a stalled response body", async (t) => {
  for (const bodyStall of [false, true]) {
    await t.test(bodyStall ? "body" : "fetch", async (t) => {
      let signal;
      const { get } = await start(t, {
        timeoutMs: 20,
        fetchImpl: async (_, options) => {
          signal = options.signal;
          if (!bodyStall) return new Promise(() => {});
          return new Response(
            new ReadableStream({
              start(controller) {
                options.signal.addEventListener(
                  "abort",
                  () => controller.error(new Error("aborted")),
                  { once: true },
                );
              },
            }),
            { headers: { "Content-Type": "application/json" } },
          );
        },
      });
      const response = await get(`/api/ifsc/${CODE}`, {
        signal: AbortSignal.timeout(2000),
      });
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("retry-after"), "60");
      assert.equal(signal.aborted, true);
    });
  }
});

test("cache expires after 24 hours without stale fallback", async (t) => {
  let time = Date.UTC(2026, 8, 9);
  let calls = 0;
  const { get } = await start(t, {
    now: () => time,
    fetchImpl: async () => {
      if (++calls > 1) throw new Error("offline");
      return upstream();
    },
  });
  assert.equal((await get(`/api/ifsc/${CODE}`)).status, 200);
  time += 24 * 60 * 60 * 1000 - 1;
  assert.equal((await (await get(`/api/ifsc/${CODE}`)).json()).cached, true);
  time++;
  assert.equal((await get(`/api/ifsc/${CODE}`)).status, 503);
  assert.equal(calls, 2);
});

test("cache evicts oldest successful key at its configured bound", async (t) => {
  let calls = 0;
  const { get } = await start(t, {
    cacheMaxEntries: 2,
    fetchImpl: async (url) => {
      calls++;
      return upstream({ ...RECORD, IFSC: url.split("/").pop() });
    },
  });
  for (const code of [
    CODE,
    "ICIC0000001",
    "SBIN0000001",
    "ICIC0000001",
    CODE,
  ]) {
    assert.equal((await get(`/api/ifsc/${code}`)).status, 200);
  }
  assert.equal(calls, 4);
  assert.throws(() => createApiServer({ cacheMaxEntries: 501 }), RangeError);
  assert.throws(() => createApiServer({ rateLimitMaxIps: 1001 }), RangeError);
});

test("rate limiting uses socket IP, not forwarded headers, and resets after a minute", async (t) => {
  let time = 0;
  const { get } = await start(t, {
    now: () => time,
    rateLimitMax: 2,
    rateLimitMaxIps: 1,
  });
  for (let i = 0; i < 2; i++) {
    assert.equal(
      (
        await get("/api/health", {
          headers: { "X-Forwarded-For": `192.0.2.${i}` },
        })
      ).status,
      200,
    );
  }
  const limited = await get("/api/sponsors", {
    headers: { "X-Forwarded-For": "192.0.2.99" },
  });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  time = 60_000;
  assert.equal((await get("/api/health")).status, 200);
});

test("default rate limit is 30 requests per socket IP per minute", async (t) => {
  const { get } = await start(t, { now: () => 0 });
  for (let i = 0; i < 30; i++)
    assert.equal((await get("/api/health")).status, 200);
  assert.equal((await get("/api/health")).status, 429);
});

test("optional static server serves exact build files and rejects traversal or source paths", async (t) => {
  const fixture = await mkdtemp(path.join(tmpdir(), "rove-api-"));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  const root = path.join(fixture, "dist");
  await mkdir(path.join(root, "assets"), { recursive: true });
  await mkdir(path.join(root, "src"));
  await writeFile(
    path.join(root, "index.html"),
    "<!doctype html><title>Rove</title>",
  );
  await writeFile(
    path.join(root, "assets", "app.js"),
    "export const app = true;",
  );
  await writeFile(path.join(root, "sw.js"), "// service worker");
  await writeFile(path.join(root, "manifest.webmanifest"), '{"name":"Rove"}');
  await writeFile(path.join(root, "src", "secret.js"), "private source");
  await writeFile(path.join(fixture, "secret.json"), '{"secret":true}');
  const { get, server } = await start(t, { staticDir: root, now: () => 0 });
  assert.equal((await get("/")).status, 200);
  const head = await get("/assets/app.js", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.match(head.headers.get("content-type"), /text\/javascript/);
  assert.ok(Number(head.headers.get("content-length")) > 0);
  assert.equal(await head.text(), "");
  for (const route of ["/sw.js", "/manifest.webmanifest"]) {
    const response = await get(route);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-cache");
  }
  for (const route of [
    "/../secret.json",
    "/%2e%2e/secret.json",
    "/assets/%2e%2e/index.html",
    "/assets%2fapp.js",
    "/assets%5capp.js",
    "/assets\\app.js",
    "/index.html%00.js",
    "/%252e%252e/secret.json",
    "/%ZZ",
    "/src/secret.js",
    "/server/app.js",
    "/.env",
    "/unknown",
    "/api/unknown",
    "/assets/missing.js",
    "//index.html",
  ]) {
    const response = await rawRequest(server, route);
    assert.equal(response.status, 404, route);
    assert.match(response.headers["content-type"], /application\/json/);
    assert.doesNotMatch(response.body, /<!doctype|private source|"secret"/);
  }
  assert.equal((await get("/index.html?target=private")).status, 200);
  assert.equal((await get('/assets/app.js?__WB_REVISION__=test')).status,200);
  assert.equal(
    (await get("/", { method: "POST", body: "private" })).status,
    405,
  );

  await t.test("symlink files are not served", async (t) => {
    try {
      await symlink(
        path.join(fixture, "secret.json"),
        path.join(root, "linked.json"),
      );
    } catch (error) {
      if (["EPERM", "EACCES"].includes(error.code))
        return t.skip("OS does not permit creating symlinks");
      throw error;
    }
    assert.equal((await get("/linked.json")).status, 404);
  });
});
