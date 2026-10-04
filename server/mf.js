import { cagr, navDateToIso } from "../shared/returns.js";

const BASE = "https://api.mfapi.in/mf";
const HISTORY_TTL = 6 * 3600_000;
const SEARCH_TTL = 24 * 3600_000;
const MAX_ENTRIES = 300;

export class UpstreamError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function lru(map, key, value) {
  if (map.size >= MAX_ENTRIES) map.delete(map.keys().next().value);
  map.set(key, value);
}

/** Public AMFI NAV data through mfapi.in, cached in memory. */
export function createMfClient({ fetchImpl = fetch, now = Date.now, timeoutMs = 8000 } = {}) {
  const histories = new Map();
  const searches = new Map();
  const inflight = new Map();

  async function getJson(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        headers: { Accept: "application/json" },
        redirect: "error",
        signal: controller.signal,
      });
      if (!res.ok) throw new UpstreamError(res.status === 404 ? 404 : 503, "Fund data unavailable");
      const text = await res.text();
      if (text.length > 5_000_000) throw new UpstreamError(502, "Fund data too large");
      return JSON.parse(text);
    } catch (error) {
      if (error instanceof UpstreamError) throw error;
      throw new UpstreamError(503, "Fund data unavailable");
    } finally {
      clearTimeout(timer);
    }
  }

  async function history(code) {
    if (!Number.isSafeInteger(code) || code <= 0 || code > 9_999_999) {
      throw new UpstreamError(400, "Invalid scheme code");
    }
    const hit = histories.get(code);
    if (hit && hit.expires > now()) return hit.value;
    if (inflight.has(code)) return inflight.get(code);
    const job = (async () => {
      const data = await getJson(`${BASE}/${code}`);
      if (!data?.meta?.scheme_name || !Array.isArray(data.data) || !data.data.length) {
        throw new UpstreamError(404, "Scheme not found");
      }
      const rows = [];
      for (const r of data.data) {
        const nav = Number(r.nav);
        if (/^\d{2}-\d{2}-\d{4}$/.test(r.date) && nav > 0) rows.push({ date: navDateToIso(r.date), nav });
      }
      rows.sort((a, b) => (a.date < b.date ? 1 : -1));
      const value = {
        code,
        name: String(data.meta.scheme_name).slice(0, 200),
        house: String(data.meta.fund_house ?? "").slice(0, 120),
        category: String(data.meta.scheme_category ?? "").slice(0, 160),
        history: rows,
      };
      lru(histories, code, { value, expires: now() + HISTORY_TTL });
      return value;
    })().finally(() => inflight.delete(code));
    inflight.set(code, job);
    return job;
  }

  async function summary(code) {
    const h = await history(code);
    return {
      code: h.code,
      name: h.name,
      house: h.house,
      category: h.category,
      nav: h.history[0].nav,
      navDate: h.history[0].date,
      returns: { y1: cagr(h.history, 1), y3: cagr(h.history, 3), y5: cagr(h.history, 5) },
      source: "AMFI NAV via mfapi.in",
    };
  }

  async function search(q) {
    const key = q.toLowerCase();
    const hit = searches.get(key);
    if (hit && hit.expires > now()) return hit.value;
    const data = await getJson(`${BASE}/search?q=${encodeURIComponent(q)}`);
    if (!Array.isArray(data)) throw new UpstreamError(502, "Bad search response");
    const value = data
      .filter((r) => Number.isSafeInteger(r.schemeCode) && typeof r.schemeName === "string")
      // Direct growth plans have no distributor commission and reinvest gains.
      .map((r) => ({
        code: r.schemeCode,
        name: r.schemeName.slice(0, 200),
        direct: /direct/i.test(r.schemeName),
        growth: /growth/i.test(r.schemeName) && !/idcw|dividend/i.test(r.schemeName),
      }))
      .sort((a, b) => Number(b.direct && b.growth) - Number(a.direct && a.growth))
      .slice(0, 25);
    lru(searches, key, { value, expires: now() + SEARCH_TTL });
    return value;
  }

  return { history, summary, search };
}
