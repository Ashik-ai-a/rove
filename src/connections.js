import { monthlySaved, parseMoney } from "./savings.js";

const integer = (value, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max;
const validMonth = (value) =>
  typeof value === "string" && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value);

export function isValidDemoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  if (!validMonth(value.slice(0, 7))) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

// Validate these optional extensions alongside the application's base validator.
export function isValidConnectionsState(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) return false;
  if (state.connections !== undefined) {
    const connections = state.connections;
    if (
      !connections ||
      Array.isArray(connections) ||
      !["bank", "identity", "upi"].every(
        (key) => typeof connections[key] === "boolean",
      )
    )
      return false;
  }
  if (state.scheduleRuns !== undefined) {
    if (
      !Array.isArray(state.scheduleRuns) ||
      !state.scheduleRuns.every(
        (month, index, runs) =>
          validMonth(month) && (index === 0 || month > runs[index - 1]),
      )
    )
      return false;
  }
  if (state.schedule !== undefined) {
    const schedule = state.schedule;
    if (
      !schedule ||
      Array.isArray(schedule) ||
      typeof schedule.enabled !== "boolean" ||
      !integer(schedule.amount, 1, 1000000000) ||
      !integer(schedule.day, 1, 28) ||
      typeof schedule.goalId !== "string" ||
      !Array.isArray(state.goals) ||
      !state.goals.some((goal) => goal?.id === schedule.goalId) ||
      !(schedule.lastRun === null || validMonth(schedule.lastRun))
    )
      return false;
  }
  return true;
}

/** Pure transition. Rejected attempts return the original state by reference. */
export function runScheduledContribution(state, date = state?.demoDate) {
  const fail = (reason) => ({ state, reason, error: reason });
  if (!isValidConnectionsState(state))
    return fail("Invalid demo connection or schedule settings.");
  const schedule = state.schedule;
  if (!schedule?.enabled) return fail("Enable a reviewed demo schedule first.");
  if (!state.connections?.bank)
    return fail("Connect the demo bank before running a contribution.");
  if (!state.connections?.identity)
    return fail("Complete the separate demo identity step first.");
  if (state.paused !== false)
    return fail("Saving is paused. Resume before trying again.");
  if (!isValidDemoDate(date) || !isValidDemoDate(state.demoDate))
    return fail("Choose a valid calendar date in YYYY-MM-DD format.");
  if (
    !Array.isArray(state.transactions) ||
    state.transactions.some((tx) => !tx || !isValidDemoDate(tx.date))
  )
    return fail("Invalid demo transaction history.");
  if (date < state.demoDate || state.transactions.some((tx) => tx.date > date))
    return fail(
      "Choose a date on or after the demo date and latest transaction.",
    );
  const month = date.slice(0, 7);
  const runs = state.scheduleRuns ?? [];
  if (
    runs.some((run) => run >= month) ||
    (schedule.lastRun && schedule.lastRun >= month)
  )
    return fail(
      "This month already ran, or precedes a completed schedule month. No replay is allowed.",
    );
  if (Number(date.slice(8)) < schedule.day)
    return fail("This month's demo contribution is not due yet.");
  const goal = state.goals.find((entry) => entry.id === schedule.goalId);
  const rules = state.rules;
  if (
    !rules ||
    !integer(rules.cap, 1, 100000) ||
    !integer(rules.floor, 0, 10000000) ||
    !integer(rules.step, 1, 5000) ||
    !integer(state.balance) ||
    !integer(goal.target, 1, 1000000000) ||
    !integer(goal.saved, 0, goal.target) ||
    state.transactions.some((tx) => tx.type === "saving" && !integer(tx.saved))
  )
    return fail("Invalid demo balance, goal or saving rules.");
  const alreadySaved = monthlySaved(state, date);
  if (!integer(alreadySaved)) return fail("Invalid monthly saving total.");
  const capRemaining = Math.max(0, rules.cap * 100 - alreadySaved);
  const headroom = Math.max(0, state.balance - rules.floor * 100);
  const remaining = goal.target - goal.saved;
  if (!remaining)
    return fail("This goal is complete. Choose another goal before retrying.");
  if (!capRemaining)
    return fail("Monthly saving cap reached. No occurrence was consumed.");
  if (!headroom)
    return fail(
      "Your minimum balance buffer comes first. No occurrence was consumed.",
    );
  const saved = Math.min(schedule.amount, capRemaining, headroom, remaining);
  const reason =
    saved < schedule.amount
      ? "Demo scheduled contribution reduced to respect the monthly cap, balance buffer or goal target"
      : "Demo scheduled contribution settled; no real money moved";
  let id = `schedule-${month}`;
  for (
    let suffix = 1;
    state.transactions.some((tx) => tx.id === id);
    suffix += 1
  )
    id = `schedule-${month}-${suffix}`;
  const transaction = {
    id,
    date,
    merchant: "Monthly demo contribution",
    category: "Scheduled",
    type: "saving",
    spent: 0,
    saved,
    proposed: schedule.amount,
    status: "settled",
    reason,
    goalId: goal.id,
    ruleStep: rules.step,
    food: 0,
    multiplier: 1,
  };
  return {
    reason,
    transaction,
    state: {
      ...state,
      demoDate: date,
      balance: state.balance - saved,
      goals: state.goals.map((entry) =>
        entry.id === goal.id ? { ...entry, saved: entry.saved + saved } : entry,
      ),
      transactions: [transaction, ...state.transactions],
      schedule: { ...schedule, lastRun: month },
      // Independent of reversible transactions and schedule configuration.
      scheduleRuns: [...runs, month],
    },
  };
}

/** Throws a user-readable Error on any invalid input; money is integer paise.
 * Descriptions are untrusted plain text, never HTML, formulas or payment instructions.
 */
export function parseStatementCSV(text) {
  if (typeof text !== "string") throw new Error("Choose a CSV text file.");
  if (new TextEncoder().encode(text).length > 100000)
    throw new Error("CSV must be at most 100 kB (100,000 bytes).");
  const source = text.replace(/^\uFEFF/, "");
  const records = [];
  let record = [],
    field = "",
    mode = "start",
    endedRow = false;
  const finishField = () => {
    record.push(field);
    field = "";
    mode = "start";
  };
  const finishRow = () => {
    finishField();
    records.push(record);
    record = [];
    endedRow = true;
    if (records.length > 501)
      throw new Error("Import at most 500 statement rows.");
  };
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    endedRow = false;
    if (mode === "quoted") {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else mode = "closed";
      } else field += char;
    } else if (char === ",") finishField();
    else if (char === "\r" || char === "\n") {
      if (char === "\r" && source[index + 1] !== "\n")
        throw new Error("Use LF or CRLF line endings.");
      if (char === "\r") index += 1;
      finishRow();
    } else if (char === '"' && mode === "start") mode = "quoted";
    else if (char === '"' || mode === "closed")
      throw new Error("Malformed CSV quoting.");
    else {
      field += char;
      mode = "plain";
    }
  }
  if (mode === "quoted") throw new Error("Unclosed quoted CSV field.");
  if (!endedRow) finishRow();
  if (
    JSON.stringify(records[0]) !==
    JSON.stringify(["date", "description", "debit", "credit"])
  )
    throw new Error(
      "Use the exact header date,description,debit,credit in that order.",
    );
  if (records.length < 2)
    throw new Error("Include at least one statement row.");
  const seen = new Set();
  const categoryTotals = {};
  let totalSpend = 0,
    totalCredit = 0;
  const rows = records.slice(1).map((cells, index) => {
    const error = (message) => {
      throw new Error(`Row ${index + 2}: ${message}`);
    };
    if (cells.length !== 4) error("expected exactly four columns.");
    const [date, rawDescription, debitText, creditText] = cells;
    const description = rawDescription.trim();
    if (!isValidDemoDate(date))
      error("use a real calendar date in YYYY-MM-DD format.");
    if (
      !description ||
      description.length > 200 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(description)
    )
      error(
        "description must be 1-200 plain-text characters without control codes.",
      );
    if ((debitText !== "") === (creditText !== ""))
      error("fill exactly one of debit or credit; leave the other empty.");
    const value = debitText || creditText;
    if (!/^\d+(\.\d{1,2})?$/.test(value))
      error(
        "amount must be positive with at most two decimals, without currency symbols.",
      );
    const amount = parseMoney(value);
    if (!integer(amount, 1))
      error("amount must be positive and within the safe integer-paise range.");
    const debit = debitText ? amount : 0,
      credit = creditText ? amount : 0;
    const key = JSON.stringify([
      date,
      description.toLowerCase(),
      debit,
      credit,
    ]);
    if (seen.has(key))
      error("duplicate transaction in this file; remove it before importing.");
    seen.add(key);
    const category = credit
      ? "Income"
      : /\b(cafe|coffee|restaurant|food|grocery|groceries|zomato|swiggy)\b/i.test(
            description,
          )
        ? "Food"
        : /\b(uber|ola|metro|bus|train|fuel|travel)\b/i.test(description)
          ? "Travel"
          : /\b(shop|shopping|store|clothing|amazon)\b/i.test(description)
            ? "Shopping"
            : /\b(rent|electricity|water|internet|bill|bills)\b/i.test(
                  description,
                )
              ? "Bills"
              : "Other";
    totalSpend += debit;
    totalCredit += credit;
    if (!integer(totalSpend) || !integer(totalCredit))
      error("statement totals exceed the safe integer-paise range.");
    if (debit)
      categoryTotals[category] = (categoryTotals[category] ?? 0) + debit;
    return { date, description, debit, credit, category };
  });
  const topCategory =
    Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { rows, totalSpend, totalCredit, categoryTotals, topCategory };
}
