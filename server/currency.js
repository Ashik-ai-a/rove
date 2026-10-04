const CURRENCIES = new Set([
  "INR",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "THB",
  "SGD",
  "AUD",
  "CAD",
]);
const DAY_MS = 24 * 60 * 60 * 1000;
const TTL_MS = 60 * 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;
const DISCLAIMER =
  "Indicative daily reference rate, not a live quote. Fees and spreads excluded.";
const STALE_DISCLAIMER = `${DISCLAIMER} Last known reference rate; provider unavailable. This is stale data, not live.`;

class ProviderError extends Error {
  constructor(status) {
    super("Currency provider unavailable");
    this.status = status;
  }
}

function validRateDate(value, timestamp) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = Date.parse(`${value}T00:00:00.000Z`);
  const today = Math.floor(timestamp / DAY_MS) * DAY_MS;
  return (
    Number.isFinite(date) &&
    new Date(date).toISOString().slice(0, 10) === value &&
    date <= today &&
    today - date <= 10 * DAY_MS
  );
}

function result(status, body) {
  return { status, body, headers: { "Cache-Control": "no-store" } };
}

export function createCurrencyLookup({
  fetchImpl = fetch,
  now = Date.now,
  timeoutMs = 4000,
} = {}) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 4000) {
    throw new RangeError("timeoutMs must be an integer between 1 and 4000");
  }
  // Only allowlisted, non-identity pairs enter these maps: at most 9 * 8 keys.
  const cache = new Map();
  const inflight = new Map();

  async function refresh(from, to, key) {
    const controller = new AbortController();
    let timer;
    let reader;
    try {
      const record = await Promise.race([
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new ProviderError(503)), timeoutMs);
        }),
        (async () => {
          const response = await fetchImpl(
            `https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`,
            {
              method: "GET",
              headers: { Accept: "application/json" },
              redirect: "error",
              signal: controller.signal,
            },
          );
          // An injected fetch may ignore abort and resolve after the deadline.
          if (controller.signal.aborted) {
            void response?.body?.cancel().catch(() => {});
            throw new ProviderError(503);
          }
          if (
            !response ||
            response.redirected ||
            (response.url &&
              new URL(response.url).origin !== "https://api.frankfurter.dev")
          ) {
            void response?.body?.cancel().catch(() => {});
            throw new ProviderError(502);
          }
          if (response.status !== 200) {
            void response.body?.cancel().catch(() => {});
            throw new ProviderError(
              response.status >= 500 || response.status === 429 ? 503 : 502,
            );
          }
          if (!response.body?.getReader) throw new ProviderError(502);
          reader = response.body.getReader();
          const length = response.headers.get("content-length");
          if (
            (length !== null &&
              (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) ||
            !/^application\/(?:json|[a-z0-9.+-]+\+json)(?:\s*;|$)/i.test(
              response.headers.get("content-type") ?? "",
            )
          ) {
            throw new ProviderError(502);
          }
          const chunks = [];
          let size = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > MAX_BODY_BYTES) throw new ProviderError(502);
            chunks.push(value);
          }
          let data;
          try {
            data = JSON.parse(
              new TextDecoder("utf-8", { fatal: true }).decode(
                Buffer.concat(chunks, size),
              ),
            );
          } catch {
            throw new ProviderError(502);
          }
          const timestamp = now();
          const rate = data?.rates?.[to];
          if (
            !data ||
            Array.isArray(data) ||
            data.amount !== 1 ||
            data.base !== from ||
            !data.rates ||
            Array.isArray(data.rates) ||
            typeof rate !== "number" ||
            !Number.isFinite(rate) ||
            rate <= 0 ||
            rate > 1e6 ||
            !validRateDate(data.date, timestamp)
          ) {
            throw new ProviderError(502);
          }
          return {
            from,
            to,
            rate,
            rateDate: data.date,
            fetchedAt: new Date(timestamp).toISOString(),
            source: "Frankfurter / ECB reference data",
          };
        })(),
      ]);
      const entry = { record, fetchedMs: Date.parse(record.fetchedAt) };
      // Commit only after the deadline race succeeds; late responses cannot cache.
      cache.set(key, entry);
      return entry;
    } finally {
      clearTimeout(timer);
      controller.abort();
      if (reader) {
        // Cancellation itself must never hold up a response, even for a bad stream.
        void reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
  }

  return async function lookup(from, to) {
    if (
      typeof from !== "string" ||
      typeof to !== "string" ||
      !/^[a-z]{3}$/i.test(from) ||
      !/^[a-z]{3}$/i.test(to) ||
      !CURRENCIES.has(from.toUpperCase()) ||
      !CURRENCIES.has(to.toUpperCase())
    ) {
      return result(400, {
        error:
          "Use a supported three-letter currency pair: INR, USD, EUR, GBP, JPY, THB, SGD, AUD, CAD.",
      });
    }
    from = from.toUpperCase();
    to = to.toUpperCase();
    const timestamp = now();
    if (from === to) {
      return result(200, {
        from,
        to,
        rate: 1,
        rateDate: new Date(timestamp).toISOString().slice(0, 10),
        fetchedAt: new Date(timestamp).toISOString(),
        source: "Identity conversion",
        cached: false,
        stale: false,
        disclaimer: DISCLAIMER,
      });
    }
    const key = `${from}:${to}`;
    const entry = cache.get(key);
    const age = entry ? timestamp - entry.fetchedMs : Infinity;
    if (
      age >= 0 &&
      age < TTL_MS &&
      validRateDate(entry.record.rateDate, timestamp)
    ) {
      return result(200, {
        ...entry.record,
        cached: true,
        stale: false,
        disclaimer: DISCLAIMER,
      });
    }
    let pending = inflight.get(key);
    if (!pending) {
      pending = refresh(from, to, key).finally(() => inflight.delete(key));
      inflight.set(key, pending);
    }
    try {
      const fresh = await pending;
      return result(200, {
        ...fresh.record,
        cached: false,
        stale: false,
        disclaimer: DISCLAIMER,
      });
    } catch (error) {
      const failedAt = now();
      const staleAge = entry ? failedAt - entry.fetchedMs : Infinity;
      if (
        staleAge >= 0 &&
        staleAge <= 7 * DAY_MS &&
        validRateDate(entry.record.rateDate, failedAt)
      ) {
        return result(200, {
          ...entry.record,
          cached: true,
          stale: true,
          disclaimer: STALE_DISCLAIMER,
        });
      }
      cache.delete(key);
      const status = entry
        ? 503
        : error instanceof ProviderError
          ? error.status
          : 503;
      return result(status, {
        error:
          status === 502
            ? "Currency provider returned an invalid response."
            : "Currency reference rate temporarily unavailable.",
      });
    }
  };
}
