import { parseRupees } from "./money.js";

/** RFC 4180-ish CSV: quoted fields, doubled quotes, CRLF or LF. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/** Indian statements are day-first. Returns YYYY-MM-DD or null. */
export function parseStatementDate(s) {
  s = s.trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  let y;
  let mo;
  let d;
  if (m) [, y, mo, d] = m.map(Number);
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) {
    [, d, mo, y] = m.map(Number);
  } else if ((m = s.match(/^(\d{1,2})[\s/-]([A-Za-z]{3})[A-Za-z]*[\s/-](\d{2,4})$/))) {
    d = Number(m[1]);
    mo = MONTHS[m[2].toLowerCase()];
    y = Number(m[3]);
  } else return null;
  if (y < 100) y += 2000;
  if (!mo || mo > 12 || d < 1 || d > 31) return null;
  const iso = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const check = new Date(`${iso}T00:00:00Z`);
  return check.getUTCDate() === d ? iso : null;
}

const HEAD = {
  date: /^(txn |transaction |value |tran )?date$|^date$/i,
  description: /narration|description|particulars|remarks|details|transaction details/i,
  debit: /^(debit|withdrawal|withdrawals|dr|debit amount|withdrawal amt\.?|withdrawal amount|amount debited)( \(?inr\)?| \(?₹\)?)?$/i,
  credit: /^(credit|deposit|deposits|cr|credit amount|deposit amt\.?|deposit amount|amount credited)( \(?inr\)?| \(?₹\)?)?$/i,
  amount: /^(amount|txn amount|transaction amount)( \(?inr\)?)?$/i,
  type: /^(type|dr\/cr|cr\/dr|debit\/credit)$/i,
};

/**
 * Finds the header row and returns debit rows: { date, description, amount (paise), seq }.
 * Credits are skipped: income isn't spending.
 */
export function parseStatement(text) {
  if (text.length > 2_000_000) throw new Error("That file is too large. Use a statement under 2 MB.");
  const rows = parseCsv(text.replace(/^﻿/, ""));
  let headerAt = -1;
  let cols = null;
  for (let i = 0; i < Math.min(rows.length, 40); i += 1) {
    const r = rows[i];
    const find = (re) => r.findIndex((c) => re.test(c.replace(/\s+/g, " ")));
    const c = { date: find(HEAD.date), description: find(HEAD.description), debit: find(HEAD.debit), credit: find(HEAD.credit), amount: find(HEAD.amount), type: find(HEAD.type) };
    if (c.date >= 0 && c.description >= 0 && (c.debit >= 0 || c.amount >= 0)) {
      headerAt = i;
      cols = c;
      break;
    }
  }
  if (!cols) {
    throw new Error("Couldn't find the columns. The file needs a header row with a date, a description/narration and a debit/withdrawal (or amount) column.");
  }
  const out = [];
  const seen = new Map();
  let skipped = 0;
  for (const r of rows.slice(headerAt + 1)) {
    const date = parseStatementDate(r[cols.date] ?? "");
    const description = (r[cols.description] ?? "").replace(/\s+/g, " ").slice(0, 120);
    let amount = null;
    if (cols.debit >= 0) {
      const v = (r[cols.debit] ?? "").replace(/[₹,\s]/g, "");
      amount = v && v !== "0" && v !== "0.00" && v !== "-" ? parseRupees(v) : null;
    } else {
      const v = (r[cols.amount] ?? "").replace(/[₹,\s]/g, "");
      const type = (r[cols.type] ?? "").toLowerCase();
      const isDebit = v.startsWith("-") || /dr|debit/.test(type);
      amount = isDebit ? parseRupees(v.replace(/^-/, "")) : null;
    }
    if (!date || !description) {
      skipped += 1;
      continue;
    }
    if (!amount) continue; // credit or empty row
    const key = `${date}|${amount}|${description}`;
    const seq = seen.get(key) ?? 0;
    seen.set(key, seq + 1);
    out.push({ date, description, amount, seq });
  }
  if (out.length > 1000) throw new Error("That's more than 1,000 debits. Export a shorter date range.");
  return { rows: out, skipped };
}
