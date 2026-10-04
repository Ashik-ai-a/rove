// Calendar helpers on plain YYYY-MM-DD strings (no time zones involved).

export function parseDate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
}

export function fmt(y, m, d) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addDays(date, n) {
  const { y, m, d } = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function diffDays(a, b) {
  const pa = parseDate(a);
  const pb = parseDate(b);
  return Math.round(
    (Date.UTC(pa.y, pa.m - 1, pa.d) - Date.UTC(pb.y, pb.m - 1, pb.d)) / 86_400_000,
  );
}

/** Day `day` of the month containing `date`, clamped to the month's length. */
export function dayInMonth(date, day) {
  const { y, m } = parseDate(date);
  return fmt(y, m, Math.min(day, daysInMonth(y, m)));
}

export function addMonths(date, n, day) {
  const { y, m, d } = parseDate(date);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return fmt(ny, nm, Math.min(day ?? d, daysInMonth(ny, nm)));
}

/** The next date on or after `from` that falls on monthly `day`. */
export function nextMonthly(from, day) {
  const here = dayInMonth(from, day);
  return here >= from ? here : addMonths(from, 1, day);
}

/** The most recent date on or before `from` that falls on monthly `day`. */
export function lastMonthly(from, day) {
  const here = dayInMonth(from, day);
  return here <= from ? here : addMonths(from, -1, day);
}

/** Monday of the ISO week containing `date`. */
export function weekStart(date) {
  const { y, m, d } = parseDate(date);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return addDays(date, -dow);
}

export function prettyDate(date, opts = { day: "numeric", month: "short" }) {
  const { y, m, d } = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    ...opts,
    timeZone: "UTC",
  });
}
