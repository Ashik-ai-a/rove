import { isValidDemoDate } from "./connections.js";

const MAX_PAISE = 1000000000;
const object = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const amount = (value) =>
  Number.isSafeInteger(value) && value >= 0 && value <= MAX_PAISE;
const text = (value, max) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.length <= max &&
  !/[\u0000-\u001f\u007f]/.test(value);

// Optional extension only; use alongside the application's base state validator.
export function isValidMoneyPlanState(state) {
  if (!object(state)) return false;
  if (state.moneyPlan === undefined) return true;
  const plan = state.moneyPlan;
  if (
    !object(plan) ||
    !isValidDemoDate(plan.asOf) ||
    !isValidDemoDate(plan.nextIncome) ||
    plan.nextIncome <= plan.asOf ||
    !amount(plan.available) ||
    !amount(plan.essentials) ||
    !amount(plan.cushion) ||
    !Array.isArray(plan.commitments) ||
    plan.commitments.length > 20
  )
    return false;
  const ids = new Set();
  let total = plan.essentials + plan.cushion;
  for (const entry of plan.commitments) {
    if (
      !object(entry) ||
      !text(entry.id, 100) ||
      ids.has(entry.id) ||
      !text(entry.name, 80) ||
      !amount(entry.amount) ||
      !isValidDemoDate(entry.dueDate)
    )
      return false;
    ids.add(entry.id);
    total += entry.amount;
  }
  // Include later commitments in the storage cap, even when outside this horizon.
  return amount(total);
}

/** Pure advisory calculation. All amounts, including dailyAllowance, are paise.
 * Missing plan returns null; invalid inputs return { error }. Expired allowance
 * is null, remainder stays signed, and shortfall is its nonnegative magnitude.
 */
export function calculateMoneyPlan(plan, demoDate) {
  if (!isValidDemoDate(demoDate))
    return { error: "Choose a valid demo calendar date." };
  if (!isValidMoneyPlanState({ moneyPlan: plan }))
    return { error: "Review the plan's dates, amounts and commitments." };
  if (plan === undefined) return null;
  if (plan.asOf > demoDate)
    return { error: "The balance as-of date cannot be after the demo date." };

  const includedCommitments = [];
  const excludedCommitments = [];
  for (const entry of plan.commitments) {
    // No lower date bound: every entered commitment is still unpaid.
    (entry.dueDate <= plan.nextIncome
      ? includedCommitments
      : excludedCommitments
    ).push({ ...entry });
  }
  const byDate = (a, b) => a.dueDate.localeCompare(b.dueDate);
  includedCommitments.sort(byDate);
  excludedCommitments.sort(byDate);
  const commitmentTotal = includedCommitments.reduce(
    (total, entry) => total + entry.amount,
    0,
  );
  const remainder =
    plan.available - commitmentTotal - plan.essentials - plan.cushion;
  const expired = demoDate >= plan.nextIncome;
  // UTC calendar days avoid daylight-saving and local timezone rounding.
  const days = Math.max(
    0,
    (Date.parse(`${plan.nextIncome}T00:00:00Z`) -
      Date.parse(`${demoDate}T00:00:00Z`)) /
      86400000,
  );
  return {
    available: plan.available,
    commitmentTotal,
    essentials: plan.essentials,
    cushion: plan.cushion,
    remainder,
    shortfall: Math.max(0, -remainder),
    days,
    dailyAllowance:
      expired || plan.asOf < demoDate
        ? null
        : Math.floor(Math.max(0, remainder) / days),
    expired,
    stale: plan.asOf < demoDate,
    includedCommitments,
    excludedCommitments,
  };
}
