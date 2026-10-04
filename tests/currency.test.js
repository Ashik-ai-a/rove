import assert from "node:assert/strict";
import test from "node:test";
import { createCurrencyLookup } from "../server/currency.js";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const TIME = Date.UTC(2026, 8, 9, 12);
const RECORD = {
  amount: 1,
  base: "INR",
  date: "2026-09-08",
  rates: { USD: 0.01055 },
};
const DISCLAIMER =
  "Indicative daily reference rate, not a live quote. Fees and spreads excluded.";
const CURRENCIES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "THB",
  "SGD",
  "AUD",
  "CAD",
];

test("fixed keyless v1 request returns a dated, sanitized estimate and caches it", async () => {
  let calls = 0;
  const lookup = createCurrencyLookup({
    now: () => TIME,
    fetchImpl: async (url, options) => {
      calls++;
      assert.equal(
        url,
        "https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD",
      );
      assert.equal(options.method, "GET");
      assert.equal(options.redirect, "error");
      assert.deepEqual(options.headers, { Accept: "application/json" });
      assert.ok(options.signal instanceof AbortSignal);
      return Response.json({
        ...RECORD,
        goal: "excluded",
        amountConverted: 500,
      });
    },
  });
  const first = await lookup("inr", "usd");
  assert.deepEqual(first, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
    body: {
      from: "INR",
      to: "USD",
      rate: 0.01055,
      rateDate: "2026-09-08",
      fetchedAt: "2026-09-09T12:00:00.000Z",
      source: "Frankfurter / ECB reference data",
      cached: false,
      stale: false,
      disclaimer: DISCLAIMER,
    },
  });
  assert.deepEqual(await lookup("INR", "USD"), {
    ...first,
    body: { ...first.body, cached: true },
  });
  first.body.rate = 999;
  assert.equal((await lookup("INR", "USD")).body.rate, RECORD.rates.USD);
  assert.equal(calls, 1);
});

test("invalid, unsupported, and query-bearing codes never fetch", async () => {
  let calls = 0;
  const lookup = createCurrencyLookup({
    fetchImpl: () => {
      calls++;
    },
  });
  for (const code of [
    undefined,
    null,
    123,
    {},
    ["USD"],
    "",
    "US",
    "USDD",
    " USD",
    "USD ",
    "USD\n",
    "U$D",
    "AED",
    "CNY",
    "XXX",
    "USＤ",
    "USD?amount=1",
    "USD?goal=holiday",
    "USD#x",
    "USD/EUR",
    "%55SD",
    "https://evil.test",
  ]) {
    for (const pair of [
      [code, "USD"],
      ["INR", code],
      [code, code],
    ]) {
      const response = await lookup(...pair);
      assert.equal(response.status, 400, String(code));
      assert.match(response.body.error, /supported three-letter currency pair/);
      assert.equal(response.body.rate, undefined);
    }
  }
  assert.equal(calls, 0);
});

test("identity conversions use the current UTC date without fetching or caching", async () => {
  let time = Date.parse("2026-09-09T23:59:59.999Z");
  const lookup = createCurrencyLookup({
    now: () => time,
    fetchImpl: () => assert.fail("identity must not fetch"),
  });
  for (const code of CURRENCIES) {
    assert.deepEqual((await lookup(code.toLowerCase(), code)).body, {
      from: code,
      to: code,
      rate: 1,
      rateDate: "2026-09-09",
      fetchedAt: "2026-09-09T23:59:59.999Z",
      source: "Identity conversion",
      cached: false,
      stale: false,
      disclaimer: DISCLAIMER,
    });
  }
  time++;
  assert.equal((await lookup("INR", "INR")).body.rateDate, "2026-09-10");
});

test("TTL is one hour from fetch completion, not from last cache access", async () => {
  let time = TIME;
  let calls = 0;
  const lookup = createCurrencyLookup({
    now: () => time,
    fetchImpl: async () => {
      calls++;
      return Response.json(RECORD);
    },
  });
  await lookup("INR", "USD");
  time += HOUR - 1;
  assert.equal((await lookup("INR", "USD")).body.cached, true);
  time++;
  const refreshed = await lookup("INR", "USD");
  assert.equal(refreshed.body.cached, false);
  assert.equal(refreshed.body.fetchedAt, new Date(time).toISOString());
  assert.equal(calls, 2);
});

test("concurrent requests coalesce and all 72 possible cache keys stay bounded", async () => {
  let calls = 0;
  const lookup = createCurrencyLookup({
    now: () => TIME,
    fetchImpl: async (url) => {
      calls++;
      const params = new URL(url).searchParams;
      return Response.json({
        ...RECORD,
        base: params.get("base"),
        rates: { [params.get("symbols")]: 2 },
      });
    },
  });
  const concurrent = await Promise.all(
    Array.from({ length: 30 }, () => lookup("INR", "USD")),
  );
  assert.equal(calls, 1);
  assert.ok(
    concurrent.every(({ status, body }) => status === 200 && !body.cached),
  );
  concurrent[0].body.rate = 999;
  assert.equal(concurrent[1].body.rate, 2);
  for (let pass = 0; pass < 2; pass++) {
    for (const from of CURRENCIES) {
      for (const to of CURRENCIES) {
        assert.equal((await lookup(from, to)).status, 200);
      }
    }
  }
  assert.equal(calls, 72);
});

test("weekend reference dates, real leap days, and ten-day boundary are accepted", async () => {
  for (const [today, date] of [
    ["2026-09-13", "2026-09-11"],
    ["2024-03-01", "2024-02-29"],
    ["2026-09-09", "2026-08-30"],
    ["2026-09-09", "2026-09-09"],
  ]) {
    const lookup = createCurrencyLookup({
      now: () => Date.parse(`${today}T23:59:59.999Z`),
      fetchImpl: async () => Response.json({ ...RECORD, date }),
    });
    const response = await lookup("INR", "USD");
    assert.equal(response.status, 200);
    assert.equal(response.body.rateDate, date);
    assert.equal(response.body.stale, false);
  }
});

test("invalid schema, calendar dates, base, amount, and prices return 502 without caching", async (t) => {
  const records = [
    null,
    [],
    {},
    { ...RECORD, amount: 2 },
    { ...RECORD, amount: "1" },
    { ...RECORD, base: "USD" },
    { ...RECORD, base: "inr" },
    { ...RECORD, rates: null },
    { ...RECORD, rates: [] },
    { ...RECORD, rates: { EUR: 1 } },
    ...[0, -1, 1000001, null, "0.01", true].map((rate) => ({
      ...RECORD,
      rates: { USD: rate },
    })),
    ...[
      null,
      123,
      "2026-02-29",
      "2026-09-31",
      "2026-13-01",
      "2026-00-01",
      "2026-09-00",
      "2026-9-08",
      "2026-09-08T00:00:00Z",
      "2026-09-10",
      "2026-08-29",
    ].map((date) => ({ ...RECORD, date })),
  ];
  for (const [index, record] of records.entries()) {
    await t.test(`invalid record ${index}`, async () => {
      let calls = 0;
      const lookup = createCurrencyLookup({
        now: () => TIME,
        fetchImpl: async () => {
          calls++;
          return Response.json(record);
        },
      });
      for (let i = 0; i < 2; i++) {
        const response = await lookup("INR", "USD");
        assert.equal(response.status, 502);
        assert.equal(response.body.rate, undefined);
      }
      assert.equal(calls, 2);
    });
  }
});

test("malformed JSON, nonfinite prices, non-JSON, invalid UTF-8, oversized bodies and redirects fail closed", async (t) => {
  const jsonHeaders = { "Content-Type": "application/json" };
  for (const [name, response] of [
    ["malformed", () => new Response("{", { headers: jsonHeaders })],
    [
      "infinite",
      () =>
        new Response(
          '{"amount":1,"base":"INR","date":"2026-09-08","rates":{"USD":1e309}}',
          { headers: jsonHeaders },
        ),
    ],
    [
      "HTML",
      () =>
        new Response(JSON.stringify(RECORD), {
          headers: { "Content-Type": "text/html" },
        }),
    ],
    [
      "missing content type",
      () => new Response(new TextEncoder().encode(JSON.stringify(RECORD))),
    ],
    [
      "UTF-8",
      () => new Response(new Uint8Array([0xff]), { headers: jsonHeaders }),
    ],
    [
      "oversized header",
      () =>
        new Response("{}", {
          headers: { ...jsonHeaders, "Content-Length": "65537" },
        }),
    ],
    [
      "bad length",
      () =>
        new Response("{}", {
          headers: { ...jsonHeaders, "Content-Length": "no" },
        }),
    ],
    [
      "oversized stream",
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new Uint8Array(32768));
              controller.enqueue(new Uint8Array(32769));
              controller.close();
            },
          }),
          { headers: jsonHeaders },
        ),
    ],
    ["null body", () => new Response(null, { headers: jsonHeaders })],
    ["redirect", () => Response.redirect("https://evil.test")],
    [
      "foreign response URL",
      () =>
        Object.defineProperty(Response.json(RECORD), "url", {
          value: "https://evil.test",
        }),
    ],
    [
      "already redirected",
      () =>
        Object.defineProperty(Response.json(RECORD), "redirected", {
          value: true,
        }),
    ],
  ]) {
    await t.test(name, async () => {
      const lookup = createCurrencyLookup({
        now: () => TIME,
        fetchImpl: async () => response(),
      });
      assert.equal((await lookup("INR", "USD")).status, 502);
    });
  }
  const text = JSON.stringify({ ...RECORD, rates: { USD: 1e6 } });
  const lookup = createCurrencyLookup({
    now: () => TIME,
    fetchImpl: async () =>
      new Response(text.padEnd(65536, " "), {
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }),
  });
  assert.equal((await lookup("INR", "USD")).body.rate, 1e6);
});

test("network and provider outages return 503 without a rate", async () => {
  for (const fetchImpl of [
    async () => {
      throw new TypeError("private provider error");
    },
    async () => new Response("down", { status: 503 }),
    async () => new Response("down", { status: 500 }),
    async () => new Response("limited", { status: 429 }),
  ]) {
    const lookup = createCurrencyLookup({ now: () => TIME, fetchImpl });
    assert.deepEqual((await lookup("INR", "USD")).body, {
      error: "Currency reference rate temporarily unavailable.",
    });
    assert.equal((await lookup("INR", "USD")).status, 503);
  }
});

test(
  "deadline covers ignored fetch aborts, stalled bodies, and hanging cancellation",
  { timeout: 2000 },
  async (t) => {
    for (const phase of ["fetch", "body"]) {
      await t.test(phase, async () => {
        let signal;
        let cancelled = false;
        const lookup = createCurrencyLookup({
          now: () => TIME,
          timeoutMs: 20,
          fetchImpl: async (_, options) => {
            signal = options.signal;
            if (phase === "fetch") return new Promise(() => {});
            return new Response(
              new ReadableStream({
                start(controller) {
                  controller.enqueue(new TextEncoder().encode('{"amount":'));
                },
                cancel() {
                  cancelled = true;
                  return new Promise(() => {});
                },
              }),
              { headers: { "Content-Type": "application/json" } },
            );
          },
        });
        const responses = await Promise.all([
          lookup("INR", "USD"),
          lookup("INR", "USD"),
        ]);
        assert.ok(responses.every(({ status }) => status === 503));
        assert.equal(signal.aborted, true);
        if (phase === "body") assert.equal(cancelled, true);
      });
    }
  },
);

test(
  "late fetch completion cannot populate the cache or block a new request",
  { timeout: 2000 },
  async () => {
    let resolveLate;
    let calls = 0;
    const lookup = createCurrencyLookup({
      now: () => TIME,
      timeoutMs: 20,
      fetchImpl: async () => {
        calls++;
        if (calls === 1)
          return new Promise((resolve) => {
            resolveLate = resolve;
          });
        return Response.json({ ...RECORD, rates: { USD: 0.02 } });
      },
    });
    assert.equal((await lookup("INR", "USD")).status, 503);
    assert.equal((await lookup("INR", "USD")).body.rate, 0.02);
    resolveLate(Response.json(RECORD));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal((await lookup("INR", "USD")).body.rate, 0.02);
    assert.equal(calls, 2);
  },
);

test("any provider error can use explicitly stale data without changing its timestamps", async () => {
  let time = TIME;
  let mode = "success";
  const lookup = createCurrencyLookup({
    now: () => time,
    timeoutMs: 10,
    fetchImpl: async () => {
      if (mode === "network") throw new Error("offline");
      if (mode === "timeout") return new Promise(() => {});
      if (mode === "503") return new Response(null, { status: 503 });
      if (mode === "invalid")
        return Response.json({ ...RECORD, date: "2026-02-30" });
      return Response.json(RECORD);
    },
  });
  const original = await lookup("INR", "USD");
  time += HOUR;
  for (mode of ["network", "503", "invalid", "timeout"]) {
    const stale = await lookup("INR", "USD");
    assert.equal(stale.status, 200);
    assert.deepEqual(stale.body, {
      ...original.body,
      cached: true,
      stale: true,
      disclaimer: `${DISCLAIMER} Last known reference rate; provider unavailable. This is stale data, not live.`,
    });
  }
  mode = "success";
  const recovered = await lookup("INR", "USD");
  assert.equal(recovered.body.stale, false);
  assert.equal(recovered.body.cached, false);
});

test("stale lifetime is at most seven days since original fetch, including repeated fallbacks", async () => {
  let time = TIME;
  let calls = 0;
  const lookup = createCurrencyLookup({
    now: () => time,
    fetchImpl: async () => {
      if (++calls > 1) throw new Error("offline");
      return Response.json(RECORD);
    },
  });
  await lookup("INR", "USD");
  time += 7 * DAY;
  assert.equal((await lookup("INR", "USD")).body.stale, true);
  time++;
  const expired = await lookup("INR", "USD");
  assert.equal(expired.status, 503);
  assert.equal(expired.body.rate, undefined);
});

test("rate-date expiry applies even inside TTL and is rechecked after a failed refresh", async () => {
  let time = Date.parse("2026-09-09T23:30:00Z");
  let calls = 0;
  const lookup = createCurrencyLookup({
    now: () => time,
    fetchImpl: async () => {
      if (++calls > 1) throw new Error("offline");
      return Response.json({ ...RECORD, date: "2026-08-30" });
    },
  });
  assert.equal((await lookup("INR", "USD")).status, 200);
  time = Date.parse("2026-09-10T00:00:00Z");
  assert.equal((await lookup("INR", "USD")).status, 503);
  assert.equal(calls, 2);

  time = TIME;
  calls = 0;
  const crossing = createCurrencyLookup({
    now: () => time,
    fetchImpl: async () => {
      if (++calls > 1) {
        time = TIME + 7 * DAY + 1;
        throw new Error("offline");
      }
      return Response.json(RECORD);
    },
  });
  await crossing("INR", "USD");
  time += HOUR;
  assert.equal((await crossing("INR", "USD")).status, 503);
});

test("timeout configuration cannot disable or exceed the four-second limit", () => {
  for (const timeoutMs of [0, -1, 4001, Infinity, NaN, "20", 1.5]) {
    assert.throws(() => createCurrencyLookup({ timeoutMs }), RangeError);
  }
  assert.equal(typeof createCurrencyLookup(), "function");
});

test("expired cached data returns 503 even when replacement data is malformed", async () => {
  let time = TIME;
  let calls = 0;
  const lookup = createCurrencyLookup({
    now: () => time,
    fetchImpl: async () => Response.json(++calls === 1 ? RECORD : {}),
  });
  await lookup("INR", "USD");
  time += 7 * DAY + 1;
  const expired = await lookup("INR", "USD");
  assert.equal(expired.status, 503);
  assert.equal(expired.body.rate, undefined);
  assert.equal((await lookup("INR", "USD")).status, 502);
});
