import { isValidDemoDate } from "./connections.js";

const sampleNote =
  "Demo sample only. Historical records are incomplete; missing activity is not evidence of no saving.";

const contributing = (tx) =>
  tx.type === "saving" &&
  tx.status === "settled" &&
  Number.isSafeInteger(tx.saved) &&
  tx.saved > 0;

/** Amounts are integer paise; contributions are flows, never a balance or return. */
export function getMonthlyRecap(state, month = state.demoDate.slice(0, 7)) {
  if (!isValidDemoDate(`${month}-01`) || !isValidDemoDate(state.demoDate))
    throw new RangeError("Choose a valid month and demo date.");
  let grossSettledContributions = 0;
  let contributionCount = 0;
  let withdrawals = 0;
  const dates = new Set();
  for (const tx of state.transactions) {
    if (
      !isValidDemoDate(tx.date) ||
      !tx.date.startsWith(`${month}-`) ||
      tx.date > state.demoDate
    )
      continue;
    if (contributing(tx)) {
      grossSettledContributions += tx.saved;
      contributionCount += 1;
      dates.add(tx.date);
    } else if (
      tx.type === "withdrawal" &&
      tx.status === "settled" &&
      Number.isSafeInteger(tx.saved)
    ) {
      withdrawals += Math.abs(tx.saved);
    }
  }
  return {
    period: month,
    grossSettledContributions,
    contributionCount,
    withdrawals,
    activeDays: dates.size,
    note: sampleNote,
  };
}

/** Seven UTC calendar days, oldest first, including the demo date. */
export function weeklySavingDays(state) {
  if (!isValidDemoDate(state.demoDate))
    throw new RangeError("Choose a valid demo date.");
  const end = new Date(`${state.demoDate}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(date.getUTCDate() - 6 + index);
    return {
      date: date.toISOString().slice(0, 10),
      amount: 0,
      contributionCount: 0,
    };
  });
  for (const tx of state.transactions) {
    if (!contributing(tx)) continue;
    const day = days.find((entry) => entry.date === tx.date);
    if (day) {
      day.amount += tx.saved;
      day.contributionCount += 1;
    }
  }
  return days;
}

/** User-defined estimate, not advice. Returns { target } in paise or { error }. */
export function emergencyTarget(expensePaise, months) {
  if (!Number.isSafeInteger(expensePaise) || expensePaise <= 0)
    return {
      error: "Enter monthly essentials greater than zero in whole paise.",
    };
  if (!Number.isSafeInteger(months) || months < 1 || months > 12)
    return { error: "Choose a whole number of months from 1 to 12." };
  const target = expensePaise * months;
  if (!Number.isSafeInteger(target) || target > 1000000000)
    return { error: "The total target must not exceed Rs 1 crore." };
  return { target };
}
