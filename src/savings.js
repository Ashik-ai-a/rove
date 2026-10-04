import { GOAL_EMOJIS } from "./brand.js";

export const PRESETS = {
  chill: {
    label: "Chill",
    step: 10,
    cap: 1500,
    description: "Small change. Plenty of breathing room.",
  },
  balanced: {
    label: "Balanced",
    step: 100,
    cap: 3000,
    description: "A little more, without the stretch.",
  },
  ambitious: {
    label: "Ambitious",
    step: 1000,
    cap: 6000,
    description: "Bigger steps. Keep an eye on your buffer.",
  },
};

export const money = (paise, decimals = false) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals || paise % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(paise / 100);

export function parseMoney(value) {
  const text = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}

export function calculateSaving({
  amount,
  category,
  rules,
  balance,
  monthSaved,
  goalRemaining,
  paused,
  weekend,
}) {
  if (!Number.isSafeInteger(amount) || amount <= 0)
    return {
      error: "Enter an amount greater than zero, with up to two decimals.",
    };
  if (amount > balance)
    return {
      error:
        "This purchase is larger than your available demo spending balance.",
    };
  const step = rules.step * 100;
  const roundUp = (step - (amount % step)) % step;
  const food = rules.food && category === "Food" ? 5000 : 0;
  const multiplier = rules.weekend && weekend ? 2 : 1;
  const proposed = (roundUp + food) * multiplier;
  const afterPurchase = balance - amount;
  const headroom = Math.max(0, afterPurchase - rules.floor * 100);
  const capRemaining = Math.max(0, rules.cap * 100 - monthSaved);
  const saving = paused
    ? 0
    : Math.max(0, Math.min(proposed, headroom, capRemaining, goalRemaining));
  let reason = "Round-up applied";
  if (paused) reason = "Saving is paused";
  else if (goalRemaining <= 0) reason = "This goal is complete";
  else if (capRemaining === 0) reason = "Monthly limit reached";
  else if (headroom === 0) reason = "Your balance buffer comes first";
  else if (proposed === 0) reason = "Already a round number";
  else if (saving < proposed)
    reason = "Reduced to respect your buffer, limit or goal target";
  else if (food || multiplier > 1) reason = "Your custom rules applied";
  return { saving, proposed, roundUp, food, multiplier, afterPurchase, reason };
}

export function monthKey(date) {
  return date.slice(0, 7);
}
export function monthlySaved(state, date = state.demoDate) {
  return state.transactions
    .filter(
      (t) =>
        monthKey(t.date) === monthKey(date) &&
        t.type === "saving" &&
        t.status === "settled",
    )
    .reduce((sum, t) => sum + t.saved, 0);
}

export function applyPurchase(
  state,
  { amount, merchant, category, date = state.demoDate },
) {
  const goal = state.goals.find((g) => g.id === state.rules.goalId);
  if (!goal)
    return { error: "Choose a goal in Saving rules before continuing." };
  const calculation = calculateSaving({
    amount,
    category,
    rules: state.rules,
    balance: state.balance,
    monthSaved: monthlySaved(state, date),
    goalRemaining: goal.target - goal.saved,
    paused: state.paused,
    weekend: [0, 6].includes(new Date(`${date}T12:00:00`).getDay()),
  });
  if (calculation.error) return calculation;
  const id = crypto.randomUUID();
  const transaction = {
    id,
    date,
    merchant: merchant.trim() || "Everyday purchase",
    category,
    spent: amount,
    saved: calculation.saving,
    proposed: calculation.proposed,
    type: "saving",
    status: "settled",
    goalId: goal.id,
    reason: calculation.reason,
    ruleStep: state.rules.step,
    food: calculation.food,
    multiplier: calculation.multiplier,
  };
  return {
    calculation,
    transaction,
    state: {
      ...state,
      demoDate: date > state.demoDate ? date : state.demoDate,
      balance: state.balance - amount - calculation.saving,
      goals: state.goals.map((g) =>
        g.id === goal.id ? { ...g, saved: g.saved + calculation.saving } : g,
      ),
      transactions: [transaction, ...state.transactions],
    },
  };
}

export function withdraw(state, goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (
    !goal ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > goal.saved
  ) {
    return {
      error:
        "Enter an amount greater than zero and no more than the saved balance.",
    };
  }
  return {
    state: {
      ...state,
      balance: state.balance + amount,
      goals: state.goals.map((g) =>
        g.id === goalId ? { ...g, saved: g.saved - amount } : g,
      ),
      transactions: [
        {
          id: crypto.randomUUID(),
          date: state.demoDate,
          merchant: "Transfer to spending balance",
          category: "Transfer",
          type: "withdrawal",
          status: "settled",
          spent: 0,
          saved: -amount,
          goalId,
          reason: "Demo goal balance returned to your demo spending balance",
        },
        ...state.transactions,
      ],
    },
  };
}

// Utility to format currency consistently (alias for money)
export const formatCurrency = (paise, decimals = false) => money(paise, decimals);

// Summary of the current month: saved amount, number of goals met, and active days streak
export function monthlySummary(state) {
  // Use getMonthlyRecap to gather data
  const { grossSettledContributions, activeDays } = getMonthlyRecap(state);
  const savedThisMonth = grossSettledContributions;
  const goalsMet = state.goals.filter(g => g.saved >= g.target).length;
  const streak = activeDays;
  return { savedThisMonth, goalsMet, streak };
}

export function reverseSaving(state, id) {
  const tx = state.transactions.find((t) => t.id === id);
  const goal = state.goals.find((g) => g.id === tx?.goalId);
  if (
    !tx ||
    tx.type !== "saving" ||
    tx.status !== "settled" ||
    tx.saved <= 0 ||
    !goal ||
    goal.saved < tx.saved
  ) {
    return {
      error:
        "This saving cannot be reversed. It may already be reversed or its goal balance is too low.",
    };
  }
  return {
    state: {
      ...state,
      balance: state.balance + tx.saved,
      goals: state.goals.map((g) =>
        g.id === goal.id ? { ...g, saved: g.saved - tx.saved } : g,
      ),
      transactions: state.transactions.map((t) =>
        t.id === id
          ? {
              ...t,
              status: "reversed",
              reason:
                "Saving returned to demo spending balance. Original purchase is unchanged.",
            }
          : t,
      ),
    },
  };
}

export function isValidStoredState(s) {
  if (
    s?.sponsorMessages !== undefined &&
    typeof s.sponsorMessages !== "boolean"
  )
    return false;
  const integer = (n, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(n) && n >= min && n <= max;
  const text = (v, max = 100) =>
    typeof v === "string" && v.trim().length > 0 && v.length <= max;
  const date = (v) =>
    typeof v === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    !Number.isNaN(Date.parse(`${v}T12:00:00`));
  if (
    !s ||
    s.version !== 1 ||
    !integer(s.balance) ||
    !date(s.demoDate) ||
    typeof s.paused !== "boolean" ||
    typeof s.onboarded !== "boolean" ||
    typeof s.challenge !== "boolean"
  )
    return false;
  if (
    !s.consent ||
    !["demo", "local"].every((k) => typeof s.consent[k] === "boolean") ||
    !s.notifications ||
    !["recaps", "milestones", "reminders"].every(
      (k) => typeof s.notifications[k] === "boolean",
    )
  )
    return false;
  if (
    !s.profile ||
    !text(s.profile.name, 30) ||
    !Number.isFinite(s.profile.income) ||
    s.profile.income <= 0 ||
    !integer(s.profile.payday, 1, 28)
  )
    return false;
  if (
    !s.rules ||
    !["chill", "balanced", "ambitious", "custom"].includes(s.rules.mode) ||
    !integer(s.rules.step, 1, 5000) ||
    !integer(s.rules.cap, 1, 100000) ||
    !integer(s.rules.floor, 0, 10000000) ||
    typeof s.rules.food !== "boolean" ||
    typeof s.rules.weekend !== "boolean"
  )
    return false;
  if (
    !Array.isArray(s.goals) ||
    !s.goals.length ||
    !s.goals.every(
      (g) =>
        g &&
        text(g.id) &&
        text(g.name, 45) &&
        (g.emoji === undefined ||
          GOAL_EMOJIS.some(([symbol]) => symbol === g.emoji)) &&
        ["trip", "laptop", "emergency", "education", "gaming"].includes(
          g.kind,
        ) &&
        integer(g.target, 1, 1000000000) &&
        integer(g.saved, 0, g.target) &&
        date(g.date),
    )
  )
    return false;
  const goalIds = new Set(s.goals.map((g) => g.id));
  if (goalIds.size !== s.goals.length || !goalIds.has(s.rules.goalId))
    return false;
  if (
    !Array.isArray(s.transactions) ||
    !s.transactions.every(
      (t) =>
        t &&
        text(t.id) &&
        date(t.date) &&
        text(t.merchant) &&
        text(t.category) &&
        text(t.reason, 300) &&
        integer(t.spent) &&
        Number.isSafeInteger(t.saved) &&
        goalIds.has(t.goalId) &&
        ["saving", "withdrawal"].includes(t.type) &&
        ["settled", "reversed"].includes(t.status) &&
        (t.type === "withdrawal"
          ? t.saved < 0 && t.spent === 0 && t.status === "settled"
          : t.saved >= 0 &&
            integer(t.proposed) &&
            integer(t.ruleStep, 1, 5000)),
    )
  )
    return false;
  if (new Set(s.transactions.map((t) => t.id)).size !== s.transactions.length)
    return false;
  return (
    Number.isSafeInteger(
      s.balance + s.goals.reduce((sum, g) => sum + g.saved, 0),
    ) &&
    Number.isSafeInteger(
      s.transactions.reduce((sum, t) => sum + Math.abs(t.saved), 0),
    )
  );
}

export function createInitialState() {
  const transactions = [
    ["t1", "2026-09-09", "Blue Tokai", "Food", 34700, 5300, "goa"],
    ["t2", "2026-09-09", "Uber", "Travel", 22000, 8000, "goa"],
    ["t3", "2026-09-08", "Zomato", "Food", 62000, 8000, "goa"],
    ["t4", "2026-09-07", "Uniqlo", "Shopping", 184700, 15300, "goa"],
    [
      "t5",
      "2026-09-06",
      "Weekly contribution",
      "Scheduled",
      0,
      75000,
      "emergency",
    ],
    [
      "t6",
      "2026-09-05",
      "Weekend contribution",
      "Scheduled",
      0,
      72400,
      "laptop",
    ],
    ["t7", "2026-09-01", "Payday contribution", "Scheduled", 0, 100000, "goa"],
    ["t8", "2026-08-28", "August contribution", "Scheduled", 0, 240000, "goa"],
  ].map(([id, date, merchant, category, spent, saved, goalId]) => ({
    id,
    date,
    merchant,
    category,
    spent,
    saved,
    goalId,
    type: "saving",
    status: "settled",
    proposed: saved,
    ruleStep: id === "t4" ? 1000 : 100,
    reason: spent
      ? "Historical demo round-up; rules may since have changed"
      : "Historical demo scheduled contribution",
    food: 0,
    multiplier: 1,
  }));
  return {
    version: 1,
    onboarded: false,
    demoDate: "2026-09-09",
    profile: { name: "Aarav", income: 45000, payday: 1 },
    balance: 3246000,
    paused: false,
    rules: {
      mode: "balanced",
      step: 100,
      cap: 3000,
      floor: 5000,
      food: false,
      weekend: false,
      goalId: "goa",
    },
    goals: [
      {
        id: "goa",
        name: "A little Goa getaway",
        kind: "trip",
        target: 3000000,
        saved: 1284000,
        date: "2026-12-15",
      },
      {
        id: "laptop",
        name: "The next big idea",
        kind: "laptop",
        target: 6000000,
        saved: 1842000,
        date: "2027-03-01",
      },
      {
        id: "emergency",
        name: "Room to breathe",
        kind: "emergency",
        target: 5000000,
        saved: 2120000,
        date: "2027-02-01",
      },
    ],
    transactions,
    notifications: { recaps: true, milestones: true, reminders: false },
    challenge: false,
    consent: { demo: false, local: false },
  };
}
