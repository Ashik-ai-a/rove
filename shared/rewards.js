// Rove Coins reward behaviour that improves someone's finances. They have no cash value,
// cannot be bought, and are never needed to use a money feature.

export const COIN_RULES = {
  roundupPayment: 2, // per payment through Rove that created a round-up
  roundupDailyCap: 20,
  sweepPer10: 1, // per ₹10 actually moved to savings
  sweepCap: 500,
  billOnTime: 25,
  cardPaidFull: 100,
  streakBonusPerWeek: 10,
  streakBonusCap: 100,
  disputeResolved: 30,
  firstInvestment: 150,
};

export const LEVELS = [
  { id: "spark", metal: "bronze", emoji: "✨", name: "Spark", min: 0, perk: "Round-ups and Card Shield" },
  { id: "saver", metal: "bronze", emoji: "🐷", name: "Saver", min: 500, perk: "Unlocks the Forest theme" },
  { id: "builder", metal: "silver", emoji: "🧱", name: "Builder", min: 1_500, perk: "Unlocks 5x round-up multiplier" },
  { id: "strategist", metal: "silver", emoji: "♟️", name: "Strategist", min: 4_000, perk: "Unlocks the Midnight Gold theme" },
  { id: "wealth", metal: "gold", emoji: "💎", name: "Wealth Maker", min: 10_000, perk: "Two free streak freezes" },
  { id: "legend", metal: "onyx", emoji: "👑", name: "Legend", min: 25_000, perk: "A Legend badge on your profile" },
];

export function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i += 1;
  const level = LEVELS[i];
  const next = LEVELS[i + 1] ?? null;
  return {
    ...level,
    index: i,
    next,
    progress: next ? (xp - level.min) / (next.min - level.min) : 1,
    toNext: next ? next.min - xp : 0,
  };
}

// Published odds. The draw happens on the server with a cryptographic RNG.
export const SCRATCH_TABLE = [
  { coins: 10, weight: 40 },
  { coins: 25, weight: 30 },
  { coins: 50, weight: 20 },
  { coins: 100, weight: 9 },
  { coins: 500, weight: 1 },
];

export function drawScratch(random01) {
  const total = SCRATCH_TABLE.reduce((s, r) => s + r.weight, 0);
  let roll = random01 * total;
  for (const row of SCRATCH_TABLE) {
    if ((roll -= row.weight) < 0) return row.coins;
  }
  return SCRATCH_TABLE[0].coins;
}

export const STORE = [
  { id: "freeze", emoji: "❄️", name: "Streak freeze", cost: 200, kind: "consumable", blurb: "Keeps your weekly streak alive through one missed week." },
  { id: "theme-forest", emoji: "🌲", name: "Forest theme", cost: 300, kind: "theme", blurb: "Deep greens, calm as a savings account should be.", level: "saver" },
  { id: "theme-sunset", emoji: "🌅", name: "Sunset theme", cost: 300, kind: "theme", blurb: "Warm dusk tones for late-night budgeting." },
  { id: "theme-gold", emoji: "👑", name: "Midnight Gold theme", cost: 800, kind: "theme", blurb: "Black and gold. Earned, not bought.", level: "strategist" },
  { id: "multiplier-5", emoji: "🚀", name: "5x round-up", cost: 0, kind: "unlock", blurb: "Lets you choose a 5x multiplier on round-ups.", level: "builder" },
];

export const BADGES = [
  { id: "first-sweep", metal: "bronze", name: "First move", emoji: "🌱", blurb: "Moved your first round-ups to savings." },
  { id: "saved-1k", metal: "bronze", name: "₹1,000 club", emoji: "🥉", blurb: "₹1,000 actually moved to savings." },
  { id: "saved-10k", metal: "silver", name: "₹10,000 club", emoji: "🥈", blurb: "₹10,000 actually moved to savings." },
  { id: "saved-1l", metal: "gold", name: "Lakhpati saver", emoji: "🥇", blurb: "₹1,00,000 actually moved to savings." },
  { id: "streak-4", metal: "bronze", name: "Month of momentum", emoji: "🔥", blurb: "Saved four weeks in a row." },
  { id: "streak-12", metal: "gold", name: "Quarter strong", emoji: "⚡", blurb: "Saved twelve weeks in a row." },
  { id: "card-full-3", metal: "silver", name: "Zero interest hero", emoji: "💳", blurb: "Paid a card statement in full three times." },
  { id: "bills-10", metal: "silver", name: "Never late", emoji: "⏰", blurb: "Paid ten bills on or before their due date." },
  { id: "emergency-1", metal: "bronze", name: "Safety net", emoji: "🛟", blurb: "Emergency goal covers one month of essentials." },
  { id: "emergency-6", metal: "gold", name: "Unshakeable", emoji: "🏔️", blurb: "Emergency goal covers six months of essentials." },
  { id: "first-invest", metal: "silver", name: "Owner, not saver", emoji: "📈", blurb: "Recorded your first mutual fund holding." },
  { id: "dispute-won", metal: "bronze", name: "Got it back", emoji: "↩️", blurb: "Tracked a failed payment until the refund arrived." },
];
export const badgeById = (id) => BADGES.find((b) => b.id === id);

// Weekly challenges are chosen deterministically from the week, so everyone gets the same set
// and a page reload never reshuffles them.
export const CHALLENGE_POOL = [
  { id: "sweeps-2", emoji: "🔁", title: "Move savings twice", metric: "sweeps", goal: 2, coins: 60 },
  { id: "roundups-10", emoji: "🪙", title: "Round up 10 payments", metric: "roundups", goal: 10, coins: 50 },
  { id: "sweep-500", emoji: "💰", title: "Move ₹500 to savings", metric: "sweptAmount", goal: 500_00, coins: 80 },
  { id: "sweep-1000", emoji: "💸", title: "Move ₹1,000 to savings", metric: "sweptAmount", goal: 1000_00, coins: 120 },
  { id: "bills-ontime", emoji: "⏰", title: "Pay every bill due this week on time", metric: "billsOnTime", goal: 1, coins: 50 },
  { id: "statements", emoji: "🧾", title: "Update every card's latest statement", metric: "statementsFresh", goal: 1, coins: 40 },
  { id: "card-util", emoji: "💳", title: "Keep every card under 30% utilization", metric: "cardsHealthy", goal: 1, coins: 50 },
  { id: "payday", emoji: "🗓️", title: "Pay yourself first this month", metric: "paydayPledged", goal: 1, coins: 60 },
];
// Deliberately absent: challenges rewarded for *not* logging something ("no delivery for 3 days").
// Those pay people to stop telling Rove the truth, which is the opposite of the point.

export function weeklyChallenges(weekStartDate) {
  let h = 0;
  for (const ch of weekStartDate) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = [...CHALLENGE_POOL];
  const picked = [];
  while (picked.length < 3 && pool.length) {
    h = (h * 1103515245 + 12345) >>> 0;
    const [c] = pool.splice(h % pool.length, 1);
    // Never two variants of the same metric in one week.
    if (!picked.some((p) => p.metric === c.metric)) picked.push(c);
  }
  return picked;
}

/** Weekly streak: consecutive weeks (ending this or last week) with a successful sweep. */
export function streakFrom(weekKeys, thisWeek, prevWeekOf, frozen = new Set()) {
  const done = new Set([...weekKeys, ...frozen]);
  let cursor = done.has(thisWeek) ? thisWeek : prevWeekOf(thisWeek);
  let n = 0;
  while (done.has(cursor)) {
    n += 1;
    cursor = prevWeekOf(cursor);
  }
  return { weeks: n, activeThisWeek: weekKeys.includes(thisWeek) };
}

/**
 * Rove Habits score, 300–900. A behaviour score built only from what the user tracks in Rove.
 * It is not a credit score and is not shared with anyone.
 */
export function habitsScore({ billsOnTimeRatio, cardsFullRatio, utilization, emergencyMonths, streakWeeks, hasData }) {
  if (!hasData) return null;
  const parts = [
    { id: "bills", label: "Bills on time", weight: 0.25, value: billsOnTimeRatio ?? 1 },
    { id: "cards", label: "Cards paid in full", weight: 0.25, value: cardsFullRatio ?? 1 },
    { id: "util", label: "Card utilization", weight: 0.15, value: utilization == null ? 1 : Math.max(0, Math.min(1, (0.6 - utilization) / 0.5)) },
    { id: "cushion", label: "Emergency cushion", weight: 0.2, value: Math.min(1, (emergencyMonths ?? 0) / 6) },
    { id: "consistency", label: "Saving consistency", weight: 0.15, value: Math.min(1, (streakWeeks ?? 0) / 8) },
  ];
  const v = parts.reduce((s, p) => s + p.weight * p.value, 0);
  return { score: Math.round(300 + 600 * v), parts };
}

export function scoreBand(score) {
  if (score >= 800) return "Excellent";
  if (score >= 700) return "Strong";
  if (score >= 600) return "Building";
  if (score >= 450) return "Fragile";
  return "At risk";
}
