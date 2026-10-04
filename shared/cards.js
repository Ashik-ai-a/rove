import { addMonths, dayInMonth, diffDays, nextMonthly } from "./dates.js";

export const DEFAULT_MONTHLY_RATE_BP = 375; // 3.75% a month; many Indian cards charge 3.5–3.75%
export const GST_ON_INTEREST = 0.18;

/** Due date for a statement generated on `statementDate`, given the card's due day. */
export function dueDateFor(statementDate, dueDay) {
  const sameMonth = dayInMonth(statementDate, dueDay);
  return sameMonth > statementDate ? sameMonth : addMonths(statementDate, 1, dueDay);
}

/**
 * Card position from what the user entered from their statement plus what Rove
 * saw. Rove only sees card spends made through Rove, so statement figures win.
 */
export function cardStatus(card, payments, today) {
  const spends = payments.filter(
    (p) => p.card_id === card.id && p.instrument === "card" && p.status === "success" && p.kind !== "card_bill",
  );
  const billPays = payments.filter(
    (p) => p.card_id === card.id && p.kind === "card_bill" && p.status === "success",
  );
  const since = card.statement_date;
  const after = (p) => !since || p.date > since;
  const onOrAfter = (p) => !since || p.date >= since;
  const unbilled = spends.filter(after).reduce((s, p) => s + p.amount, 0);
  const paidSince = billPays.filter(onOrAfter).reduce((s, p) => s + p.amount, 0);

  const statementBalance = since ? card.statement_balance : null;
  const minDue = since ? card.min_due : null;
  const dueDate = since ? dueDateFor(since, card.due_day) : nextMonthly(today, card.due_day);
  const remaining = statementBalance == null ? null : Math.max(0, statementBalance - paidSince);
  const daysLeft = diffDays(dueDate, today);

  let state = "no-statement";
  if (statementBalance != null) {
    if (statementBalance === 0 || remaining === 0) state = "paid-full";
    else if (daysLeft < 0) state = "overdue";
    else if (paidSince >= (minDue ?? 0) && paidSince > 0) state = "partly-paid";
    else if (daysLeft <= 5) state = "due-soon";
    else state = "due";
  }

  const outstanding = (remaining ?? 0) + unbilled;
  const utilization = card.limit_amount > 0 ? outstanding / card.limit_amount : 0;
  return {
    unbilled,
    paidSince,
    statementBalance,
    minDue,
    remaining,
    dueDate,
    daysLeft,
    state,
    outstanding,
    utilization,
    // Card Shield: what you should keep untouched in your bank to pay this card in full.
    shieldTarget: outstanding,
  };
}

/**
 * Month-by-month cost of paying only the minimum due and spending nothing new.
 * minPercent of balance (default 5%) with a ₹200 floor, interest + 18% GST monthly.
 */
export function minimumDueTrap(balance, { rateBp = DEFAULT_MONTHLY_RATE_BP, minPercent = 5, floor = 200_00 } = {}) {
  let left = balance;
  let months = 0;
  let interestPaid = 0;
  let totalPaid = 0;
  while (left > 0 && months < 600) {
    const interest = Math.round((left * rateBp) / 10_000);
    const tax = Math.round(interest * GST_ON_INTEREST);
    left += interest + tax;
    interestPaid += interest + tax;
    const pay = Math.min(left, Math.max(floor, Math.round((left * minPercent) / 100)));
    left -= pay;
    totalPaid += pay;
    months += 1;
  }
  return { months, interestPaid, totalPaid, cleared: left <= 0 };
}

/** One billing cycle's interest if you carry `carried` forward instead of paying in full. */
export function oneMonthCarryCost(carried, rateBp = DEFAULT_MONTHLY_RATE_BP) {
  const interest = Math.round((carried * rateBp) / 10_000);
  return interest + Math.round(interest * GST_ON_INTEREST);
}

export function utilizationBand(u) {
  if (u <= 0.1) return { id: "great", label: "Excellent", hint: "Under 10% of your limit." };
  if (u <= 0.3) return { id: "good", label: "Healthy", hint: "Under 30% — what lenders like to see." };
  if (u <= 0.5) return { id: "watch", label: "High", hint: "Over 30% can weigh on your credit score." };
  return { id: "risk", label: "Very high", hint: "Over 50% of your limit is in use." };
}

export function isValidDay(n) {
  return Number.isInteger(n) && n >= 1 && n <= 31;
}
