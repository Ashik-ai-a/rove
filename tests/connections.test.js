import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  isValidStoredState,
  monthlySaved,
  reverseSaving,
} from "../src/savings.js";
import {
  isValidConnectionsState,
  isValidDemoDate,
  parseStatementCSV,
  runScheduledContribution,
} from "../src/connections.js";

function ready() {
  return {
    ...createInitialState(),
    connections: { bank: true, identity: true, upi: false },
    schedule: {
      enabled: true,
      amount: 10000,
      day: 9,
      goalId: "goa",
      lastRun: null,
    },
  };
}
const csv = (rows) => `date,description,debit,credit\n${rows}`;

test("scheduled contribution is pure, integer-paise, standalone and base-state compatible", () => {
  const state = ready(),
    original = structuredClone(state);
  const result = runScheduledContribution(state, "2026-09-09");
  assert.deepEqual(state, original);
  assert.deepEqual(
    runScheduledContribution(state, "2026-09-09"),
    result,
    "transition is deterministic",
  );
  assert.equal(result.state.balance, state.balance - 10000);
  assert.equal(result.state.goals[0].saved, state.goals[0].saved + 10000);
  assert.equal(result.transaction.spent, 0);
  assert.equal(result.transaction.type, "saving");
  assert.equal(result.transaction.category, "Scheduled");
  assert.equal(result.transaction.status, "settled");
  assert.equal(result.transaction.ruleStep, state.rules.step);
  assert.equal(result.transaction.proposed, 10000);
  assert.equal(monthlySaved(result.state), monthlySaved(state) + 10000);
  assert.deepEqual(result.state.scheduleRuns, ["2026-09"]);
  assert.equal(result.state.schedule.lastRun, "2026-09");
  assert.ok(isValidStoredState(result.state));
  assert.ok(isValidConnectionsState(result.state));
});

test("pause, missing connections, disconnect and disabled schedules block without mutation", () => {
  for (const state of [
    createInitialState(),
    { ...ready(), paused: true },
    { ...ready(), connections: undefined },
    { ...ready(), connections: { bank: false, identity: true, upi: true } },
    { ...ready(), connections: { bank: true, identity: false, upi: true } },
    { ...ready(), schedule: { ...ready().schedule, enabled: false } },
  ]) {
    const original = structuredClone(state);
    const result = runScheduledContribution(state, "2026-09-09");
    assert.ok(result.error);
    assert.equal(result.state, state);
    assert.deepEqual(state, original);
  }
});

test("cap, buffer and goal remainder limit to positive integer paise and consume the month", () => {
  const states = [
    { ...ready(), schedule: { ...ready().schedule, amount: 50000 } },
    { ...ready(), balance: ready().rules.floor * 100 + 123 },
    {
      ...ready(),
      goals: ready().goals.map((g) =>
        g.id === "goa" ? { ...g, saved: g.target - 1 } : g,
      ),
    },
  ];
  for (const [index, expected] of [16000, 123, 1].entries()) {
    const result = runScheduledContribution(states[index]);
    assert.equal(result.transaction.saved, expected);
    assert.ok(Number.isSafeInteger(result.state.balance));
    assert.ok(runScheduledContribution(result.state).error);
  }
});

test("zero-saving failures can retry and do not consume an occurrence", () => {
  for (const state of [
    { ...ready(), rules: { ...ready().rules, cap: 2840 } },
    { ...ready(), balance: ready().rules.floor * 100 },
    {
      ...ready(),
      goals: ready().goals.map((g) => ({ ...g, saved: g.target })),
    },
  ]) {
    const failed = runScheduledContribution(state);
    assert.ok(failed.error);
    assert.equal(failed.state, state);
    assert.equal(state.scheduleRuns, undefined);
    assert.ok(
      runScheduledContribution({
        ...failed.state,
        balance: ready().balance,
        rules: ready().rules,
        goals: ready().goals,
      }).transaction,
    );
  }
});

test("run history survives reversal, disable/re-enable, schedule replacement and transaction removal", () => {
  const result = runScheduledContribution(ready());
  let state = reverseSaving(result.state, result.transaction.id).state;
  assert.ok(runScheduledContribution(state).error);
  state = {
    ...state,
    schedule: {
      enabled: false,
      amount: 1,
      day: 1,
      goalId: "laptop",
      lastRun: null,
    },
  };
  state = {
    ...state,
    schedule: { ...state.schedule, enabled: true },
    transactions: [],
  };
  assert.ok(runScheduledContribution(state, "2026-09-28").error);
  const next = runScheduledContribution(state, "2026-10-01");
  assert.equal(next.transaction.saved, 1);
  assert.deepEqual(next.state.scheduleRuns, ["2026-09", "2026-10"]);
  assert.equal(next.state.demoDate, "2026-10-01");
  assert.ok(runScheduledContribution(next.state, "2026-09-28").error);
});

test("strict calendar, due day, lastRun and chronological transaction guards", () => {
  for (const date of [
    "2026-02-29",
    "2026-04-31",
    "2026-13-01",
    "2026-9-09",
    "0000-01-01",
    "2026-09-08",
    "2026-09-09T00:00:00Z",
    null,
  ]) {
    const state = ready();
    assert.equal(runScheduledContribution(state, date).state, state);
    assert.ok(runScheduledContribution(state, date).error);
  }
  assert.ok(isValidDemoDate("2024-02-29"));
  assert.equal(isValidDemoDate("2100-02-29"), false);
  assert.ok(
    runScheduledContribution({
      ...ready(),
      schedule: { ...ready().schedule, day: 10 },
    }).error,
  );
  assert.ok(
    runScheduledContribution({
      ...ready(),
      schedule: { ...ready().schedule, lastRun: "2026-10" },
    }).error,
  );
  assert.ok(
    runScheduledContribution(
      {
        ...ready(),
        transactions: [{ ...ready().transactions[0], date: "2026-10-20" }],
      },
      "2026-10-19",
    ).error,
  );
  assert.ok(
    runScheduledContribution(
      {
        ...ready(),
        demoDate: "2026-01-01",
        transactions: [],
        scheduleRuns: ["2026-10"],
      },
      "2026-09-09",
    ).error,
  );
});

test("optional extension validator rejects corrupt booleans, money, goals and months", () => {
  assert.ok(isValidConnectionsState(createInitialState()));
  assert.ok(
    isValidConnectionsState({
      ...ready(),
      scheduleRuns: ["2026-01", "2026-09"],
    }),
  );
  for (const state of [
    null,
    [],
    { ...ready(), connections: null },
    { ...ready(), connections: { bank: 1, identity: true, upi: false } },
    { ...ready(), connections: { bank: true, identity: true } },
    ...[
      null,
      "2026-09",
      ["2026-13"],
      ["0000-01"],
      ["2026-09", "2026-09"],
      ["2026-10", "2026-09"],
    ].map((scheduleRuns) => ({ ...ready(), scheduleRuns })),
  ])
    assert.equal(isValidConnectionsState(state), false);
  for (const patch of [
    { amount: 0 },
    { amount: 1.1 },
    { amount: 1000000001 },
    { amount: "100" },
    { day: 0 },
    { day: 29 },
    { day: 1.5 },
    { goalId: "missing" },
    { enabled: 1 },
    { lastRun: "2026-09-01" },
    { lastRun: "2026-00" },
    { lastRun: undefined },
  ]) {
    const state = { ...ready(), schedule: { ...ready().schedule, ...patch } };
    assert.equal(isValidConnectionsState(state), false);
    assert.ok(runScheduledContribution(state).error);
  }
});

test("CSV supports quoted commas, escaped quotes, multiline fields, BOM and CRLF", () => {
  const result = parseStatementCSV(
    '\uFEFFdate,description,debit,credit\r\n2024-02-29,"Cafe, \"\"Morning\"\"",125.50,\r\n2024-03-01,"Metro\nride",40,\r\n2024-03-02,Allowance,,1000\r\n',
  );
  assert.equal(result.rows.length, 3);
  assert.equal(result.rows[0].description, 'Cafe, "Morning"');
  assert.equal(result.rows[1].description, "Metro\nride");
  assert.equal(result.totalSpend, 16550);
  assert.equal(result.totalCredit, 100000);
  assert.equal(result.topCategory, "Food");
  assert.deepEqual(result.categoryTotals, { Food: 12550, Travel: 4000 });
  assert.equal(result.rows[2].category, "Income");
});

test("CSV rejects wrong schema, malformed quoting, calendar errors and unsafe amounts", () => {
  for (const text of [
    "Date,description,debit,credit\n2026-09-01,Cafe,1,",
    "date,description,credit,debit\n2026-09-01,Cafe,,1",
    "date,description,debit,credit,balance\n2026-09-01,Cafe,1,,500",
    "date,description,debit,credit\n",
    ...[
      '2026-09-01,"Cafe,1,',
      '2026-09-01,"Cafe"oops,1,',
      '2026-09-01,Ca"fe,1,',
      "2026-02-29,Cafe,1,",
      "2026-04-31,Cafe,1,",
      "2026-09-01,,1,",
      "2026-09-01,Cafe,1,2",
      "2026-09-01,Cafe,0,",
      "2026-09-01,Cafe,-1,",
      "2026-09-01,Cafe,1.001,",
      "2026-09-01,Cafe,1e3,",
      "2026-09-01,Cafe, 1,",
      "2026-09-01,Cafe,,",
      "2026-09-01,Cafe,1,0",
      "2026-09-01,Cafe,9007199254740991,",
      "2026-09-01,Cafe,1,,",
      "2026-09-01,Cafe,1,\n\n",
    ].map(csv),
  ])
    assert.throws(() => parseStatementCSV(text), Error, text);
});

test("CSV rejects normalized duplicates rather than silently double-counting", () => {
  assert.throws(
    () => parseStatementCSV(csv("2026-09-01,Cafe,1,\n2026-09-01, cafe ,1.00,")),
    /duplicate/i,
  );
  assert.equal(
    parseStatementCSV(csv("2026-09-01,Cafe,1,\n2026-09-01,Cafe,,1")).rows
      .length,
    2,
  );
});

test("CSV limits bytes and rows, checks total overflow, and handles credit-only statements", () => {
  assert.throws(() => parseStatementCSV("x".repeat(100001)), /100 kB/);
  assert.throws(() => parseStatementCSV("\u20ac".repeat(33334)), /100 kB/);
  const rows = Array.from(
    { length: 500 },
    (_, index) => `2026-09-01,Item ${index},0.01,`,
  );
  assert.equal(parseStatementCSV(csv(rows.join("\n"))).rows.length, 500);
  assert.throws(
    () => parseStatementCSV(csv([...rows, "2026-09-02,Another,1,"].join("\n"))),
    /500/,
  );
  assert.throws(
    () =>
      parseStatementCSV(
        csv("2026-09-01,A,90071992547409.90,\n2026-09-01,B,1,"),
      ),
    /totals/,
  );
  const credits = parseStatementCSV(csv("2026-09-01,Allowance,,1"));
  assert.equal(credits.totalSpend, 0);
  assert.equal(credits.topCategory, null);
});

test("untrusted HTML and spreadsheet formulas remain inert text, never evaluated", () => {
  const descriptions = [
    "=1+1",
    "+SUM(A1:A2)",
    "-2+3",
    "@SUM(A1)",
    "<img src=x onerror=alert(1)>",
    "__proto__",
  ];
  const result = parseStatementCSV(
    csv(
      descriptions
        .map((description) => `2026-09-01,${description},1,`)
        .join("\n"),
    ),
  );
  assert.deepEqual(
    result.rows.map((row) => row.description),
    descriptions,
  );
  assert.equal(result.totalSpend, 600);
  assert.equal(result.categoryTotals.Other, 600);
});
