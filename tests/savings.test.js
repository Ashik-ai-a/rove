import test from "node:test";
import assert from "node:assert/strict";
import { isValidStoredState } from "../src/savings.js";
import { PRESETS } from "../src/savings.js";
import {
  parseMoney,
  money,
  calculateSaving,
  createInitialState,
  applyPurchase,
  monthlySaved,
  withdraw,
  reverseSaving,
} from "../src/savings.js";

const calculate = (overrides = {}) =>
  calculateSaving({
    amount: 184700,
    category: "Shopping",
    rules: { step: 100, cap: 3000, floor: 5000, food: false, weekend: false },
    balance: 3246000,
    monthSaved: 0,
    goalRemaining: 2000000,
    paused: false,
    weekend: false,
    ...overrides,
  });

test("rule combination matrix never crosses amount, cap, buffer or goal boundaries", () => {
  let combinations = 0;
  for (const preset of Object.values(PRESETS))
    for (const food of [false, true])
      for (const weekend of [false, true])
        for (const day of [false, true])
          for (const paused of [false, true])
            for (const category of ["Food", "Shopping"])
              for (const monthSaved of [
                0,
                preset.cap * 100 - 1,
                preset.cap * 100,
              ])
                for (const balance of [184700, 684700, 3246000])
                  for (const goalRemaining of [0, 1, 2000000]) {
                    const rules = { ...preset, floor: 5000, food, weekend };
                    const r = calculate({
                      rules,
                      category,
                      weekend: day,
                      paused,
                      monthSaved,
                      balance,
                      goalRemaining,
                    });
                    assert.ok(Number.isSafeInteger(r.saving) && r.saving >= 0);
                    assert.ok(
                      r.saving <= Math.max(0, preset.cap * 100 - monthSaved),
                    );
                    assert.ok(
                      r.saving <= Math.max(0, balance - 184700 - 500000),
                    );
                    assert.ok(r.saving <= goalRemaining);
                    if (paused) assert.equal(r.saving, 0);
                    combinations++;
                  }
  assert.equal(combinations, 2592);
});

test("stored state requires valid nested data and integer monetary invariants", () => {
  const state = createInitialState();
  assert.equal(isValidStoredState(state), true);
  const purchase = applyPurchase(state, {
    amount: 184700,
    merchant: "Test",
    category: "Shopping",
  }).state;
  assert.equal(isValidStoredState(purchase), true);
  assert.equal(
    isValidStoredState(withdraw(purchase, "goa", 50000).state),
    true,
  );
  assert.equal(isValidStoredState(reverseSaving(purchase, "t1").state), true);
  for (const corrupt of [
    null,
    {},
    { ...state, consent: null },
    { ...state, profile: {} },
    { ...state, transactions: [null] },
    { ...state, rules: { ...state.rules, cap: 2840.005 } },
    { ...state, goals: [{ ...state.goals[0], target: 0 }] },
    { ...state, goals: [state.goals[0], state.goals[0]] },
    { ...state, balance: -1 },
  ])
    assert.equal(isValidStoredState(corrupt), false);
});

test("rupee input is converted exactly to integer paise", () => {
  for (const [value, expected] of [
    ["1847", 184700],
    ["0.01", 1],
    ["1.1", 110],
    [" 50 ", 5000],
    ["0", 0],
  ])
    assert.equal(parseMoney(value), expected);
  for (const value of [
    "-1",
    "1.123",
    "NaN",
    "",
    "1e3",
    "Infinity",
    "1,000",
    "9007199254740991",
  ])
    assert.equal(parseMoney(value), null);
  assert.match(money(184700), /1,847/);
});

test("round-up examples and exact multiples", () => {
  const base = createInitialState().rules;
  for (const [step, expected] of [
    [10, 300],
    [100, 5300],
    [1000, 15300],
  ])
    assert.equal(calculate({ rules: { ...base, step } }).saving, expected);
  assert.equal(calculate({ amount: 200000 }).saving, 0);
  assert.equal(calculate({ amount: 184799 }).saving, 5201);
});

test("rule precedence adds food before weekend multiplier", () => {
  const rules = { ...createInitialState().rules, food: true, weekend: true };
  const result = calculate({ rules, category: "Food", weekend: true });
  assert.equal(result.saving, 20600);
  assert.equal(result.food, 5000);
  assert.equal(result.multiplier, 2);
  assert.equal(
    calculate({ rules, category: "Food", weekend: false }).saving,
    10300,
  );
});

test("cap, balance floor, goal remainder and pause never oversave", () => {
  assert.equal(calculate({ monthSaved: 299000 }).saving, 1000);
  assert.equal(calculate({ monthSaved: 300000 }).saving, 0);
  assert.equal(calculate({ monthSaved: 310000 }).saving, 0);
  assert.equal(calculate({ balance: 685000 }).saving, 300);
  assert.equal(calculate({ balance: 684700 }).saving, 0);
  assert.equal(calculate({ goalRemaining: 110 }).saving, 110);
  assert.equal(calculate({ goalRemaining: 0 }).saving, 0);
  assert.equal(calculate({ paused: true }).saving, 0);
  assert.equal(calculate({ amount: 4000000 }).error?.includes("balance"), true);
  for (const amount of [0, -1, null, NaN, Infinity, 1.1])
    assert.ok(calculate({ amount }).error);
});

test("sample month reconciles and purchase conserves money", () => {
  const state = createInitialState();
  assert.equal(monthlySaved(state), 284000);
  const before = state.balance + state.goals.reduce((n, g) => n + g.saved, 0);
  const result = applyPurchase(state, {
    amount: 184700,
    merchant: "Test store",
    category: "Shopping",
  });
  assert.equal(result.transaction.saved, 5300);
  assert.equal(result.state.balance, state.balance - 184700 - 5300);
  assert.equal(monthlySaved(result.state), 289300);
  assert.equal(
    before -
      result.state.balance -
      result.state.goals.reduce((n, g) => n + g.saved, 0),
    184700,
  );
  assert.equal(state.transactions.length, 8, "input state remains immutable");
});

test("withdrawal conserves money and does not release monthly cap", () => {
  const state = createInitialState();
  const result = withdraw(state, "goa", 50000);
  assert.equal(result.state.balance, state.balance + 50000);
  assert.equal(result.state.goals[0].saved, state.goals[0].saved - 50000);
  assert.equal(monthlySaved(result.state), monthlySaved(state));
  for (const amount of [0, -1, NaN, 0.1, 999999999])
    assert.ok(withdraw(state, "goa", amount).error);
  assert.ok(withdraw(state, "missing", 100).error);
});

test("reversal returns only saving, marks original, is idempotent by rejection", () => {
  const state = createInitialState();
  const result = reverseSaving(state, "t1");
  assert.equal(result.state.balance, state.balance + 5300);
  assert.equal(
    result.state.transactions.find((t) => t.id === "t1").spent,
    34700,
  );
  assert.equal(
    result.state.transactions.find((t) => t.id === "t1").status,
    "reversed",
  );
  assert.equal(monthlySaved(result.state), 278700);
  assert.ok(reverseSaving(result.state, "t1").error);
  const depleted = {
    ...state,
    goals: state.goals.map((g) => ({ ...g, saved: 0 })),
  };
  assert.ok(reverseSaving(depleted, "t1").error);
});

test("cap applies across sequential purchases and resets with calendar month", () => {
  let state = createInitialState();
  for (let i = 0; i < 10; i++)
    state = applyPurchase(state, {
      amount: 10001,
      merchant: "Test",
      category: "Other",
    }).state;
  assert.equal(monthlySaved(state), 300000);
  assert.equal(state.transactions[0].saved, 0);
  assert.equal(monthlySaved(state, "2026-10-01"), 0);
  assert.equal(
    applyPurchase(state, {
      amount: 10001,
      merchant: "October",
      category: "Other",
      date: "2026-10-01",
    }).transaction.saved,
    9999,
  );
});

test("saving is not backfilled after a pause", () => {
  let state = { ...createInitialState(), paused: true };
  const paused = applyPurchase(state, {
    amount: 184700,
    merchant: "Paused",
    category: "Other",
  });
  assert.equal(paused.transaction.saved, 0);
  state = { ...paused.state, paused: false };
  assert.equal(monthlySaved(state), 284000);
  assert.equal(
    applyPurchase(state, {
      amount: 184700,
      merchant: "Resumed",
      category: "Other",
    }).transaction.saved,
    5300,
  );
});

test("all integer-paise savings respect invariants across a broad range", () => {
  for (let amount = 1; amount < 800000; amount += 997) {
    const result = calculate({
      amount,
      balance: 800000,
      monthSaved: 295000,
      goalRemaining: 3500,
    });
    assert.ok(Number.isSafeInteger(result.saving));
    assert.ok(
      result.saving >= 0 && result.saving <= 3500 && result.saving <= 5000,
    );
    assert.ok(result.saving <= Math.max(0, 800000 - amount - 500000));
  }
});
