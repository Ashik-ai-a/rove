import test from "node:test";
import assert from "node:assert/strict";
import { calculateMoneyPlan, isValidMoneyPlanState } from "../src/moneyPlan.js";
import {
  createInitialState,
  isValidStoredState,
  parseMoney,
} from "../src/savings.js";

const today = "2026-09-09";
const commitment = (id, amount, dueDate = "2026-09-10") => ({
  id,
  name: `Bill ${id}`,
  amount,
  dueDate,
});
const makePlan = (overrides = {}) => ({
  asOf: today,
  nextIncome: "2026-09-12",
  available: 100001,
  essentials: 20002,
  cushion: 10003,
  commitments: [commitment("one", 10004)],
  ...overrides,
});

test("exact integer-paise arithmetic uses only entered available money", () => {
  const result = calculateMoneyPlan(makePlan(), today);
  assert.equal(result.available, 100001);
  assert.equal(result.commitmentTotal, 10004);
  assert.equal(result.essentials, 20002);
  assert.equal(result.cushion, 10003);
  assert.equal(result.remainder, 59992);
  assert.equal(result.shortfall, 0);
  assert.equal(result.days, 3);
  assert.equal(result.dailyAllowance, 19997);
  assert.equal(result.stale, false);
  assert.equal(result.expired, false);
  assert.equal(parseMoney("0.29"), 29);
  assert.equal(
    calculateMoneyPlan(
      makePlan({
        available: parseMoney("0.29"),
        essentials: 0,
        cushion: 0,
        commitments: [],
      }),
      today,
    ).dailyAllowance,
    9,
  );
});

test("shortfall preserves signed remainder without a negative daily allowance", () => {
  const result = calculateMoneyPlan(makePlan({ available: 100 }), today);
  assert.equal(result.remainder, -39909);
  assert.equal(result.shortfall, 39909);
  assert.equal(result.dailyAllowance, 0);
});

test("zero inputs and an exactly exhausted plan are valid", () => {
  for (const available of [0, 30005]) {
    const plan = makePlan({
      available,
      commitments: [],
      essentials: available ? 20002 : 0,
      cushion: available ? 10003 : 0,
    });
    assert.ok(isValidMoneyPlanState({ moneyPlan: plan }));
    const result = calculateMoneyPlan(plan, today);
    assert.equal(result.remainder, 0);
    assert.equal(result.shortfall, 0);
    assert.equal(result.dailyAllowance, 0);
  }
});

test("horizon includes old overdue bills and income-day bills, excludes later bills", () => {
  const plan = makePlan({
    commitments: [
      commitment("later", 400, "2026-09-13"),
      commitment("income-day", 300, "2026-09-12"),
      commitment("old", 100, "2025-01-01"),
      commitment("today", 200, today),
    ],
  });
  const result = calculateMoneyPlan(plan, today);
  assert.equal(result.commitmentTotal, 600);
  assert.deepEqual(
    result.includedCommitments.map((entry) => entry.id),
    ["old", "today", "income-day"],
  );
  assert.deepEqual(
    result.excludedCommitments.map((entry) => entry.id),
    ["later"],
  );
  assert.equal(
    result.remainder,
    plan.available - 600 - plan.essentials - plan.cushion,
  );
});

test("stale plans suppress daily allowance until funds are reconfirmed", () => {
  const result = calculateMoneyPlan(
    makePlan({ asOf: "2026-09-01" }),
    "2026-09-10",
  );
  assert.equal(result.stale, true);
  assert.equal(result.expired, false);
  assert.equal(result.days, 2);
  assert.equal(result.dailyAllowance, null);
});

test("expiry starts on income day, never credits income or divides by zero", () => {
  for (const date of ["2026-09-12", "2026-10-01"]) {
    const result = calculateMoneyPlan(makePlan(), date);
    assert.equal(result.expired, true);
    assert.equal(result.stale, true);
    assert.equal(result.days, 0);
    assert.equal(result.dailyAllowance, null);
    assert.equal(result.available, 100001);
    assert.equal(result.remainder, 59992);
    assert.ok(isValidMoneyPlanState({ moneyPlan: makePlan(), demoDate: date }));
  }
});

test("calendar day counts cover leap days, month boundaries and rounding", () => {
  for (const [asOf, nextIncome, days] of [
    ["2024-02-28", "2024-03-01", 2],
    ["2026-12-31", "2027-01-01", 1],
    ["2026-03-07", "2026-03-10", 3],
  ]) {
    const result = calculateMoneyPlan(
      makePlan({
        asOf,
        nextIncome,
        available: 1,
        essentials: 0,
        cushion: 0,
        commitments: [],
      }),
      asOf,
    );
    assert.equal(result.days, days);
    assert.equal(result.dailyAllowance, Math.floor(1 / days));
    assert.ok(Number.isSafeInteger(result.dailyAllowance));
  }
});

test("missing optional property supports legacy storage without inventing a plan", () => {
  const state = JSON.parse(JSON.stringify(createInitialState()));
  assert.ok(isValidStoredState(state));
  assert.ok(isValidMoneyPlanState(state));
  assert.ok(isValidMoneyPlanState({}));
  assert.equal(calculateMoneyPlan(state.moneyPlan, state.demoDate), null);
  const saved = JSON.parse(JSON.stringify({ ...state, moneyPlan: makePlan() }));
  assert.ok(isValidStoredState(saved));
  assert.ok(isValidMoneyPlanState(saved));
});

test("null and corrupted shapes are rejected rather than treated as empty plans", () => {
  for (const state of [null, undefined, [], "state", 1])
    assert.equal(isValidMoneyPlanState(state), false);
  for (const plan of [
    null,
    [],
    {},
    "plan",
    1,
    true,
    makePlan({ commitments: null }),
    makePlan({ commitments: {} }),
    makePlan({ commitments: [null] }),
    makePlan({ commitments: Array(1) }),
    makePlan({ commitments: [commitment("", 1)] }),
    makePlan({ commitments: [{ ...commitment("one", 1), name: " " }] }),
    makePlan({
      commitments: [{ ...commitment("one", 1), name: "x".repeat(81) }],
    }),
    makePlan({ commitments: [{ ...commitment("one", 1), name: "bad\nname" }] }),
    makePlan({ commitments: [commitment("same", 1), commitment("same", 2)] }),
  ]) {
    assert.equal(isValidMoneyPlanState({ moneyPlan: plan }), false);
    assert.ok(calculateMoneyPlan(plan, today).error);
  }
});

test("negative, fractional, nonnumeric and excessive paise amounts are invalid", () => {
  for (const value of [
    -1,
    0.1,
    NaN,
    Infinity,
    "100",
    null,
    undefined,
    1000000001,
    Number.MAX_SAFE_INTEGER,
    Number.MAX_SAFE_INTEGER + 1,
  ]) {
    for (const key of ["available", "essentials", "cushion"]) {
      assert.equal(
        isValidMoneyPlanState({ moneyPlan: makePlan({ [key]: value }) }),
        false,
      );
    }
    assert.equal(
      isValidMoneyPlanState({
        moneyPlan: makePlan({
          commitments: [commitment("bad", value)],
        }),
      }),
      false,
    );
  }
});

test("twenty entries and inclusive per-amount and aggregate caps are enforced", () => {
  const entries = Array.from({ length: 20 }, (_, index) =>
    commitment(String(index), 50000000),
  );
  const plan = makePlan({
    available: 1000000000,
    essentials: 0,
    cushion: 0,
    commitments: entries,
  });
  assert.ok(isValidMoneyPlanState({ moneyPlan: plan }));
  const result = calculateMoneyPlan(plan, today);
  assert.equal(result.commitmentTotal, 1000000000);
  assert.equal(result.remainder, 0);
  assert.equal(
    isValidMoneyPlanState({ moneyPlan: { ...plan, cushion: 1 } }),
    false,
  );
  assert.equal(
    isValidMoneyPlanState({
      moneyPlan: { ...plan, commitments: [...entries, commitment("extra", 0)] },
    }),
    false,
  );
  assert.equal(
    isValidMoneyPlanState({
      moneyPlan: makePlan({
        essentials: 500000001,
        cushion: 500000000,
        commitments: [],
      }),
    }),
    false,
  );
  assert.equal(
    isValidMoneyPlanState({
      moneyPlan: makePlan({
        essentials: 1,
        cushion: 0,
        commitments: [commitment("future", 1000000000, "2027-01-01")],
      }),
    }),
    false,
    "future excluded bills still count toward the storage total cap",
  );
});

test("strict dates and chronology reject rollovers, future snapshots and invalid horizons", () => {
  for (const date of [
    "2026-02-29",
    "2026-04-31",
    "0000-01-01",
    "2026-9-09",
    "bad",
    null,
  ]) {
    for (const key of ["asOf", "nextIncome"])
      assert.equal(
        isValidMoneyPlanState({ moneyPlan: makePlan({ [key]: date }) }),
        false,
      );
    assert.equal(
      isValidMoneyPlanState({
        moneyPlan: makePlan({
          commitments: [commitment("bad-date", 1, date)],
        }),
      }),
      false,
    );
    assert.ok(calculateMoneyPlan(makePlan(), date).error);
  }
  for (const nextIncome of [today, "2026-09-08"])
    assert.equal(
      isValidMoneyPlanState({ moneyPlan: makePlan({ nextIncome }) }),
      false,
    );
  assert.ok(calculateMoneyPlan(makePlan({ asOf: "2026-09-10" }), today).error);
});

test("calculation is deterministic, does not mutate or link to actual financial state", () => {
  const state = {
    ...createInitialState(),
    moneyPlan: makePlan(),
    schedule: { enabled: true, amount: 999999 },
    paused: true,
  };
  const original = structuredClone(state);
  Object.freeze(state.moneyPlan);
  Object.freeze(state.moneyPlan.commitments);
  state.moneyPlan.commitments.forEach(Object.freeze);
  const result = calculateMoneyPlan(state.moneyPlan, state.demoDate);
  assert.deepEqual(result, calculateMoneyPlan(state.moneyPlan, state.demoDate));
  assert.deepEqual(state, original);
  const unrelated = {
    ...state,
    balance: 0,
    goals: [],
    profile: { income: 99999999 },
    schedule: undefined,
    paused: false,
  };
  assert.deepEqual(
    calculateMoneyPlan(unrelated.moneyPlan, unrelated.demoDate),
    result,
  );
  for (const key of ["saving", "recommendedSaving", "expectedIncome", "state"])
    assert.equal(Object.hasOwn(result, key), false);
  result.includedCommitments[0].amount = 0;
  assert.deepEqual(
    state,
    original,
    "result commitment objects do not alias stored objects",
  );
});
