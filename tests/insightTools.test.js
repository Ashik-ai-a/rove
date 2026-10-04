import test from "node:test";
import assert from "node:assert/strict";
import {
  emergencyTarget,
  getMonthlyRecap,
  weeklySavingDays,
} from "../src/insightTools.js";
import {
  createInitialState,
  parseMoney,
  reverseSaving,
  withdraw,
} from "../src/savings.js";

const tx = (date, saved, overrides = {}) => ({
  date,
  saved,
  spent: 0,
  type: "saving",
  status: "settled",
  ...overrides,
});
const stateWith = (transactions, demoDate = "2026-09-09") => ({
  demoDate,
  transactions,
});

test("seeded monthly totals describe contributions, not existing goal balances", () => {
  const state = createInitialState();
  const snapshot = structuredClone(state);
  assert.deepEqual(getMonthlyRecap(state), {
    period: "2026-09",
    grossSettledContributions: 284000,
    contributionCount: 7,
    withdrawals: 0,
    activeDays: 6,
    note: "Demo sample only. Historical records are incomplete; missing activity is not evidence of no saving.",
  });
  assert.equal(
    getMonthlyRecap(state, "2026-08").grossSettledContributions,
    240000,
  );
  assert.deepEqual(state, snapshot);
});

test("only positive settled saving rows count; distinct dates are not a streak", () => {
  const result = getMonthlyRecap(
    stateWith([
      tx("2026-09-01", 29),
      tx("2026-09-01", 101),
      tx("2026-09-09", 1),
      tx("2026-09-02", 0),
      tx("2026-09-03", -50),
      tx("2026-09-04", 300, { status: "reversed" }),
      tx("2026-09-05", 400, { status: "pending" }),
      tx("2026-09-06", 500, { type: "purchase" }),
      tx("2026-09-07", 1.5),
      tx("2026-09-07", "100"),
    ]),
  );
  assert.equal(result.grossSettledContributions, 131);
  assert.equal(result.contributionCount, 3);
  assert.equal(result.activeDays, 2);
  assert.equal(result.withdrawals, 0);
  assert.equal("streak" in result, false);
  assert.equal("growth" in result, false);
});

test("future rows are excluded even within the demo month and when requesting later months", () => {
  const state = stateWith([
    tx("2026-09-09", 1),
    tx("2026-09-10", 100),
    tx("2026-09-11", -200, { type: "withdrawal" }),
    tx("2026-10-01", 300),
    tx("2026-08-31", 400),
    tx("2026-09-31", 500),
  ]);
  assert.equal(getMonthlyRecap(state).grossSettledContributions, 1);
  assert.equal(getMonthlyRecap(state).contributionCount, 1);
  assert.equal(getMonthlyRecap(state).withdrawals, 0);
  const future = getMonthlyRecap(state, "2026-10");
  assert.equal(future.grossSettledContributions, 0);
  assert.equal(future.activeDays, 0);
  assert.match(future.note, /incomplete/);
});

test("withdrawals use absolute typed settled amounts without reducing gross contributions", () => {
  const result = getMonthlyRecap(
    stateWith([
      tx("2026-09-01", 500),
      tx("2026-09-02", -101, { type: "withdrawal" }),
      tx("2026-09-03", 29, { type: "withdrawal" }),
      tx("2026-09-04", -90),
      tx("2026-09-05", -200, { type: "withdrawal", status: "reversed" }),
      tx("2026-09-06", 0, { type: "withdrawal" }),
      tx("2026-08-31", -400, { type: "withdrawal" }),
    ]),
  );
  assert.equal(result.withdrawals, 130);
  assert.equal(result.grossSettledContributions, 500);
  assert.equal(result.contributionCount, 1);
  assert.equal(result.activeDays, 1);
});

test("existing reversal and withdrawal actions retain contribution-flow semantics", () => {
  const reversed = reverseSaving(createInitialState(), "t1").state;
  const state = withdraw(reversed, "goa", 10000).state;
  const recap = getMonthlyRecap(state);
  assert.equal(recap.grossSettledContributions, 278700);
  assert.equal(recap.contributionCount, 6);
  assert.equal(recap.activeDays, 6);
  assert.equal(recap.withdrawals, 10000);
  assert.equal(weeklySavingDays(state).at(-1).amount, 8000);
});

test("empty sample produces zero totals and seven labelled calendar days", () => {
  const state = stateWith([]);
  const recap = getMonthlyRecap(state);
  for (const key of [
    "grossSettledContributions",
    "contributionCount",
    "withdrawals",
    "activeDays",
  ])
    assert.equal(recap[key], 0);
  assert.match(recap.note, /Demo sample.*incomplete/);
  const days = weeklySavingDays(state);
  assert.equal(days.length, 7);
  assert.equal(days[0].date, "2026-09-03");
  assert.equal(days[6].date, state.demoDate);
  assert.ok(
    days.every((day) => day.amount === 0 && day.contributionCount === 0),
  );
});

test("seeded weekly amounts come from actual rows, without lifetime streak claims", () => {
  const days = weeklySavingDays(createInitialState());
  assert.deepEqual(
    days.map((day) => day.amount),
    [0, 0, 72400, 75000, 15300, 8000, 13300],
  );
  assert.deepEqual(
    days.map((day) => day.contributionCount),
    [0, 0, 1, 1, 1, 1, 2],
  );
  assert.ok(days.every((day) => !("streak" in day)));
});

test("weekly calendar crosses months and leap days, ignoring future, reversed and withdrawal rows", () => {
  const state = stateWith(
    [
      tx("2024-02-24", 999),
      tx("2024-02-25", 29),
      tx("2024-02-29", 101),
      tx("2024-02-29", 1),
      tx("2024-03-01", 0),
      tx("2024-03-01", -20),
      tx("2024-03-01", 50, { status: "reversed" }),
      tx("2024-03-01", 60, { status: "pending" }),
      tx("2024-03-01", -30, { type: "withdrawal" }),
      tx("2024-03-02", 2),
      tx("2024-03-03", 999),
    ],
    "2024-03-02",
  );
  const snapshot = structuredClone(state);
  const days = weeklySavingDays(state);
  assert.deepEqual(
    days.map((day) => day.date),
    [
      "2024-02-25",
      "2024-02-26",
      "2024-02-27",
      "2024-02-28",
      "2024-02-29",
      "2024-03-01",
      "2024-03-02",
    ],
  );
  assert.deepEqual(
    days.map((day) => day.amount),
    [29, 0, 0, 0, 102, 0, 2],
  );
  assert.equal(days[4].contributionCount, 2);
  assert.deepEqual(state, snapshot);
  assert.equal(
    weeklySavingDays(stateWith([], "2027-01-02"))[0].date,
    "2026-12-27",
  );
});

test("emergency target uses exact integer paise and user-chosen months", () => {
  assert.deepEqual(emergencyTarget(parseMoney("0.29"), 3), { target: 87 });
  assert.deepEqual(emergencyTarget(10001, 12), { target: 120012 });
  assert.deepEqual(emergencyTarget(1, 1), { target: 1 });
  assert.deepEqual(emergencyTarget(1000000000, 1), { target: 1000000000 });
  assert.deepEqual(emergencyTarget(83333333, 12), { target: 999999996 });
});

test("emergency target rejects zero, negative, fractional, coerced and nonfinite inputs", () => {
  for (const amount of [
    0,
    -1,
    0.29,
    "100",
    null,
    undefined,
    NaN,
    Infinity,
    -Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    assert.ok(emergencyTarget(amount, 3).error, `amount ${amount}`);
  for (const months of [0, -1, 13, 1.5, "3", null, undefined, NaN, Infinity])
    assert.ok(emergencyTarget(100, months).error, `months ${months}`);
  assert.ok(emergencyTarget(parseMoney(""), 3).error);
  assert.ok(emergencyTarget(parseMoney("1.001"), 3).error);
});

test("emergency target rejects cap overflow and unsafe multiplication without returning a target", () => {
  for (const [amount, months] of [
    [1000000001, 1],
    [83333334, 12],
    [500000001, 2],
    [Number.MAX_SAFE_INTEGER, 12],
  ]) {
    const result = emergencyTarget(amount, months);
    assert.match(result.error, /must not exceed/);
    assert.equal("target" in result, false);
  }
});
