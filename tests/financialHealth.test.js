import assert from "node:assert/strict";
import test from "node:test";
import { calculateFinancialHealth, HEALTH_DISCLAIMER } from "../src/financialHealth.js";
import { createInitialState } from "../src/savings.js";

test("calculates deterministic financial health score for initial state", () => {
  const state = createInitialState();
  const result = calculateFinancialHealth(state);

  assert.equal(typeof result.score, "number");
  assert.ok(Number.isInteger(result.score));
  assert.ok(result.score >= 0 && result.score <= 100);

  // Pillars must be integers between 0 and 25
  for (const [key, val] of Object.entries(result.pillars)) {
    assert.ok(Number.isInteger(val), `${key} must be an integer`);
    assert.ok(val >= 0 && val <= 25, `${key} must be between 0 and 25`);
  }

  assert.equal(
    result.score,
    result.pillars.consistency +
      result.pillars.momentum +
      result.pillars.buffer +
      result.pillars.planning,
  );

  assert.equal(typeof result.tier.label, "string");
  assert.ok(Array.isArray(result.insights));
  assert.ok(result.insights.length > 0);
  assert.equal(result.disclaimer, HEALTH_DISCLAIMER);
});

test("handles empty, null and corrupted shapes without throwing", () => {
  const nullResult = calculateFinancialHealth(null);
  assert.equal(nullResult.score, 0);
  assert.equal(nullResult.pillars.consistency, 0);

  const emptyResult = calculateFinancialHealth({});
  assert.ok(Number.isInteger(emptyResult.score));
  assert.ok(emptyResult.score >= 0 && emptyResult.score <= 100);

  const corruptResult = calculateFinancialHealth({
    goals: [{ target: "not-a-number", saved: null }],
    transactions: [null, { type: "invalid" }],
  });
  assert.ok(Number.isInteger(corruptResult.score));
  assert.ok(corruptResult.score >= 0 && corruptResult.score <= 100);
});

test("reflects positive habits with increased pillars", () => {
  const base = createInitialState();
  const baseResult = calculateFinancialHealth(base);

  // When more distinct saving days exist
  const activeState = {
    ...base,
    transactions: [
      ...base.transactions,
      {
        id: "t99",
        date: "2026-09-04",
        type: "saving",
        status: "settled",
        saved: 5000,
      },
      {
        id: "t100",
        date: "2026-09-03",
        type: "saving",
        status: "settled",
        saved: 5000,
      },
    ],
  };
  const activeResult = calculateFinancialHealth(activeState);
  assert.ok(activeResult.pillars.consistency >= baseResult.pillars.consistency);
});
