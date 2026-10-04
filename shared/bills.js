import { addDays, addMonths, diffDays, lastMonthly, nextMonthly } from "./dates.js";

export const BILL_TYPES = [
  { id: "electricity", label: "Electricity", emoji: "⚡" },
  { id: "mobile", label: "Mobile", emoji: "📱" },
  { id: "broadband", label: "Broadband", emoji: "📶" },
  { id: "rent", label: "Rent", emoji: "🏠" },
  { id: "gas", label: "Gas", emoji: "🔥" },
  { id: "water", label: "Water", emoji: "💧" },
  { id: "dth", label: "DTH / OTT", emoji: "📺" },
  { id: "insurance", label: "Insurance", emoji: "🛡️" },
  { id: "loan", label: "Loan EMI", emoji: "🏦" },
  { id: "school", label: "School fees", emoji: "🎒" },
  { id: "society", label: "Society / maintenance", emoji: "🏢" },
  { id: "other", label: "Other", emoji: "🧾" },
];
export const BILL_TYPE_IDS = new Set(BILL_TYPES.map((b) => b.id));
export const billType = (id) => BILL_TYPES.find((b) => b.id === id) ?? BILL_TYPES.at(-1);

// A payment counts towards the cycle whose due date is on or after (payment - 10 days),
// so a bill paid a few days late is recorded as late for that cycle, not early for the next.
const LATE_WINDOW = 10;

export function cycleFor(paymentDate, dueDay) {
  return nextMonthly(addDays(paymentDate, -LATE_WINDOW), dueDay);
}

/** The first due date the bill is responsible for: the first one on or after it was added. */
export function firstDue(bill) {
  return nextMonthly(bill.created_date, bill.due_day);
}

export function billStatus(bill, payments, today) {
  const paid = payments.filter((p) => p.bill_id === bill.id && p.status === "success");
  const paidCycles = new Map();
  for (const p of paid) {
    const cycle = cycleFor(p.date, bill.due_day);
    paidCycles.set(cycle, [...(paidCycles.get(cycle) ?? []), p]);
  }
  const start = firstDue(bill);
  const prev = lastMonthly(today, bill.due_day);
  const next = nextMonthly(today, bill.due_day);

  if (prev >= start && prev < today && !paidCycles.has(prev)) {
    return { state: "overdue", dueDate: prev, daysLeft: diffDays(prev, today), paidCycles };
  }
  if (paidCycles.has(next)) {
    const following = addMonths(next, 1, bill.due_day);
    return { state: "paid", dueDate: following, paidFor: next, daysLeft: diffDays(following, today), paidCycles };
  }
  const daysLeft = diffDays(next, today);
  return {
    state: daysLeft <= (bill.remind_days ?? 3) ? "due-soon" : "upcoming",
    dueDate: next,
    daysLeft,
    paidCycles,
  };
}

export function wasOnTime(paymentDate, dueDay) {
  return paymentDate <= cycleFor(paymentDate, dueDay);
}

const icsEscape = (s) => String(s).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

/** A calendar file with one monthly recurring event per bill and card, with an alarm. */
export function billsToIcs(items, nowStamp) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Rove//Bill reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const it of items) {
    const start = it.dueDate.replaceAll("-", "");
    const end = addDays(it.dueDate, 1).replaceAll("-", "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${it.uid}@rove`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      // Day 29–31 falls back to the month's last available day, as banks do.
      it.dueDay <= 28
        ? `RRULE:FREQ=MONTHLY;BYMONTHDAY=${it.dueDay}`
        : `RRULE:FREQ=MONTHLY;BYMONTHDAY=${[28, 29, 30, 31].filter((d) => d <= it.dueDay).join(",")};BYSETPOS=-1`,
      `SUMMARY:${icsEscape(it.title)}`,
      `DESCRIPTION:${icsEscape(it.description ?? "Pay on time with Rove.")}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(it.title)}`,
      `TRIGGER:-P${it.remindDays ?? 3}D`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
