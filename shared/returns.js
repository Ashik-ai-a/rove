// Mutual fund maths on AMFI NAV history (mfapi.in returns newest first, dates as DD-MM-YYYY).

export function navDateToIso(s) {
  const [d, m, y] = s.split("-");
  return `${y}-${m}-${d}`;
}

/** NAV on or before `iso` from a newest-first history of { date: ISO, nav: number }. */
export function navOn(history, iso) {
  for (const row of history) if (row.date <= iso) return row;
  return null;
}

/** Annualised return between the latest NAV and the NAV `years` ago. Null if history is short. */
export function cagr(history, years) {
  if (!history.length) return null;
  const latest = history[0];
  const [y, m, d] = latest.date.split("-").map(Number);
  const target = `${y - years}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const then = navOn(history, target);
  const oldest = history.at(-1);
  if (!then || oldest.date > target) return null;
  return (latest.nav / then.nav) ** (1 / years) - 1;
}

/** Future value of a monthly contribution (paise) for `years` at annual rate `r`. */
export function futureValue({ monthly, years, rate, start = 0 }) {
  const n = Math.round(years * 12);
  const i = (1 + rate) ** (1 / 12) - 1;
  const growth = (1 + i) ** n;
  const fromStart = start * growth;
  const fromMonthly = i === 0 ? monthly * n : monthly * ((growth - 1) / i) * (1 + i);
  return Math.round(fromStart + fromMonthly);
}

export function realValue(nominal, years, inflation = 0.05) {
  return Math.round(nominal / (1 + inflation) ** years);
}

// Units are stored as integer ten-thousandths, matching AMFI's 4-decimal NAVs.
export const UNIT_SCALE = 10_000;

export function unitsFor(amountPaise, nav) {
  return Math.floor((amountPaise / 100 / nav) * UNIT_SCALE);
}

export function valueOf(unitsScaled, nav) {
  return Math.round((unitsScaled / UNIT_SCALE) * nav * 100);
}

export const FUND_CATEGORIES = [
  {
    id: "liquid",
    name: "Liquid & money market funds",
    use: "Emergency fund, money you may need within a year",
    risk: "Low",
    query: "liquid fund direct growth",
    note: "Usually redeemable in one working day. Returns track short-term interest rates.",
  },
  {
    id: "index",
    name: "Nifty 50 index funds",
    use: "Goals five or more years away",
    risk: "High — can fall 30–40% in a bad year",
    query: "nifty 50 index fund direct growth",
    note: "Low cost. Owns India's 50 largest listed companies.",
  },
  {
    id: "gold",
    name: "Gold ETF fund of funds",
    use: "A small diversifier, often 5–10% of a portfolio",
    risk: "Medium",
    query: "gold etf fund of fund direct growth",
    note: "Tracks the gold price without lockers, making charges or purity worries.",
  },
];
