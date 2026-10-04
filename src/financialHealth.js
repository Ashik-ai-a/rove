/**
 * Pure calculation functions for Rove Financial Health Score.
 * 
 * Strict invariants:
 * - Deterministic, pure function.
 * - Always returns integer score between 0 and 100.
 * - Each of the 4 pillars returns an integer between 0 and 25.
 * - Safe handling of empty or legacy state shapes.
 * - Never claims to be a credit score, CIBIL, or formal financial appraisal.
 */

export const HEALTH_DISCLAIMER =
  "Local educational metric based solely on your demo activity and rules. Not a credit score, financial appraisal, or regulated advice.";

export function calculateFinancialHealth(state) {
  if (!state || typeof state !== "object") {
    return {
      score: 0,
      tier: getTier(0),
      pillars: { consistency: 0, momentum: 0, buffer: 0, planning: 0 },
      insights: ["Start by exploring a saving goal or setting a comfortable pace."],
      disclaimer: HEALTH_DISCLAIMER,
    };
  }

  const demoDate = state.demoDate || "2026-09-09";
  const goals = Array.isArray(state.goals) ? state.goals : [];
  const transactions = Array.isArray(state.transactions) ? state.transactions : [];
  const commitments = state.moneyPlan?.commitments && Array.isArray(state.moneyPlan.commitments)
    ? state.moneyPlan.commitments
    : [];

  // Pillar 1: Consistency (0 - 25 pts)
  // Evaluates settled contributions across recent days
  let consistency = 0;
  const savingTx = transactions.filter(
    (t) =>
      t &&
      t.type === "saving" &&
      t.status === "settled" &&
      t.saved > 0 &&
      t.date <= demoDate,
  );
  const activeDates = new Set(savingTx.map((t) => t.date));
  const distinctDays = activeDates.size;

  if (distinctDays >= 5) consistency = 25;
  else if (distinctDays >= 3) consistency = 20;
  else if (distinctDays >= 2) consistency = 15;
  else if (distinctDays >= 1) consistency = 10;
  else consistency = 5;

  // Pillar 2: Goal Momentum (0 - 25 pts)
  // Evaluates progress toward personal targets
  let momentum = 0;
  if (goals.length > 0) {
    const percentages = goals.map((g) => {
      if (!g || !Number.isSafeInteger(g.target) || g.target <= 0) return 0;
      const saved = Number.isSafeInteger(g.saved) ? Math.max(0, g.saved) : 0;
      return Math.min(100, Math.floor((saved / g.target) * 100));
    });
    const avgPct = Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length);

    if (avgPct >= 60) momentum = 25;
    else if (avgPct >= 40) momentum = 20;
    else if (avgPct >= 25) momentum = 16;
    else if (avgPct >= 10) momentum = 12;
    else momentum = 8;
  } else {
    momentum = 5;
  }

  // Pillar 3: Buffer & Safety Net (0 - 25 pts)
  // Evaluates floor rules and emergency reserves
  let buffer = 0;
  const floorPaise = Number.isSafeInteger(state.rules?.floor)
    ? state.rules.floor * 100
    : 0;
  const balance = Number.isSafeInteger(state.balance) ? state.balance : 0;
  const hasEmergencyGoal = goals.some((g) => g.kind === "emergency" && g.saved > 0);

  if (balance >= floorPaise && floorPaise > 0) {
    buffer += 15;
  } else if (balance > 0) {
    buffer += 8;
  }
  if (hasEmergencyGoal) {
    buffer += 10;
  } else if (goals.some((g) => g.kind === "emergency")) {
    buffer += 5;
  }
  buffer = Math.min(25, buffer);

  // Pillar 4: Commitment & Planning Awareness (0 - 25 pts)
  // Evaluates whether the user tracks bills/commitments without unmanaged overdue pileup
  let planning = 0;
  if (commitments.length > 0) {
    const overdue = commitments.filter((c) => c.dueDate < demoDate);
    if (overdue.length === 0) {
      planning = 25; // All commitments organized and up to date
    } else if (overdue.length <= 2) {
      planning = 18;
    } else {
      planning = 12;
    }
  } else if (state.moneyPlan?.monthlyIncome) {
    planning = 16;
  } else {
    planning = 10;
  }

  const score = Math.max(0, Math.min(100, consistency + momentum + buffer + planning));
  const tier = getTier(score);

  // Generate contextual, constructive insights
  const insights = [];
  if (distinctDays >= 3) {
    insights.push(`Strong habit: saved on ${distinctDays} recorded days.`);
  } else {
    insights.push("Try round-up purchases to build a steady rhythm without effort.");
  }

  if (hasEmergencyGoal) {
    insights.push("Safety net active: your emergency fund provides resilient breathing room.");
  } else {
    insights.push("Consider setting an emergency fund target to strengthen your cushion.");
  }

  if (commitments.length > 0) {
    const upcoming = commitments.filter((c) => c.dueDate >= demoDate);
    insights.push(`${upcoming.length} upcoming commitment(s) mapped out in your calendar.`);
  }

  return {
    score,
    tier,
    pillars: {
      consistency,
      momentum,
      buffer,
      planning,
    },
    insights,
    disclaimer: HEALTH_DISCLAIMER,
  };
}

function getTier(score) {
  if (score >= 80) {
    return {
      label: "Strong & Resilient",
      tone: "emerald",
      tagline: "Great balance of steady saving, goal pacing, and safety cushion.",
    };
  }
  if (score >= 60) {
    return {
      label: "Steady Saver",
      tone: "teal",
      tagline: "Consistent progress with reliable habits and healthy momentum.",
    };
  }
  if (score >= 40) {
    return {
      label: "Building Momentum",
      tone: "amber",
      tagline: "Good foundation underway. Adding emergency coverage can boost resilience.",
    };
  }
  return {
    label: "Starting Out",
    tone: "slate",
    tagline: "Setting your pace and organizing your first goal milestones.",
  };
}
