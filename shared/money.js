// All amounts are integer paise. Shared by the server and the browser.

export const MAX_PAYMENT = 100_000_00 * 10; // ₹10,00,000, above any normal UPI limit

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const inrExact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function money(paise, exact = false) {
  if (!Number.isFinite(paise)) return "—";
  // Show paise only when they exist, so ₹2.50 of round-up never displays as ₹3.
  return exact || paise % 100 !== 0
    ? inrExact.format(paise / 100)
    : inr.format(paise / 100);
}

export function moneyCompact(paise) {
  const r = paise / 100;
  const abs = Math.abs(r);
  if (abs >= 1e7) return `₹${(r / 1e7).toFixed(abs >= 1e8 ? 0 : 2)} Cr`;
  if (abs >= 1e5) return `₹${(r / 1e5).toFixed(abs >= 1e6 ? 1 : 2)} L`;
  if (abs >= 1e3) return `₹${(r / 1e3).toFixed(1)}k`;
  return inr.format(r);
}

/** Parses "1,234.50" / "1234" style rupee input into paise, or null. */
export function parseRupees(value) {
  if (typeof value === "number") value = String(value);
  if (typeof value !== "string") return null;
  const s = value.replace(/[,\s₹]/g, "");
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function paiseToRupeeString(paise) {
  const whole = Math.floor(paise / 100);
  const frac = paise % 100;
  return frac ? `${whole}.${String(frac).padStart(2, "0")}` : String(whole);
}

export const ROUNDUP_STEPS = [10, 50, 100, 500, 1000];
export const MULTIPLIERS = [1, 2, 3, 5];

/**
 * Smart round-ups scale with both the person and the payment. A flat ₹10,000 step would turn a
 * ₹350 coffee into a ₹9,650 "round-up" and get switched off; banding keeps every round-up
 * meaningful but proportionate. Bands: [below this many rupees, round to the next ₹step].
 */
export const PERSONAS = {
  student: {
    label: "Student",
    blurb: "Pocket money, stipend or part-time income",
    bands: [[500, 10], [Infinity, 100]],
    monthlyCap: 1000_00,
    paydayPercent: 5,
    multiplier: 1,
  },
  professional: {
    label: "Working professional",
    blurb: "Monthly salary",
    bands: [[500, 10], [5000, 100], [Infinity, 500]],
    monthlyCap: 5000_00,
    paydayPercent: 10,
    multiplier: 1,
  },
  business: {
    label: "Business owner / self-employed",
    blurb: "Income that varies month to month",
    bands: [[1000, 100], [10_000, 500], [Infinity, 1000]],
    monthlyCap: 25_000_00,
    paydayPercent: 15,
    multiplier: 1,
  },
  hni: {
    label: "High net worth",
    blurb: "Large, frequent spends and investable surplus",
    bands: [[1000, 100], [10_000, 1000], [Infinity, 10_000]],
    monthlyCap: 1_00_000_00,
    paydayPercent: 20,
    multiplier: 1,
  },
};

/** Rupee step used for one payment under the user's round-up settings. */
export function stepFor(amount, settings) {
  if (settings.roundupMode !== "smart") return settings.roundupStep;
  const persona = PERSONAS[settings.persona] ?? PERSONAS.professional;
  const rupees = amount / 100;
  return persona.bands.find(([below]) => rupees < below)[1];
}

/**
 * Round-up to the next multiple of `step` rupees, times `multiplier`.
 * An exact multiple rounds up by nothing: we never invent a saving.
 */
export function roundUp(amount, step = 10, multiplier = 1) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
  const stepPaise = step * 100;
  const base = (stepPaise - (amount % stepPaise)) % stepPaise;
  return base * multiplier;
}

/** Round-up limited by what is left of the monthly cap. */
export function cappedRoundUp(amount, { step, multiplier, monthlyCap, usedThisMonth }) {
  const raw = roundUp(amount, step, multiplier);
  if (!monthlyCap) return raw;
  return Math.max(0, Math.min(raw, monthlyCap - usedThisMonth));
}

/** Payday "pay yourself first" amount from a salary and a percent or fixed rule. */
export function paydayAmount(salary, { mode, percent, fixed }) {
  if (mode === "fixed") return Math.max(0, fixed | 0);
  if (!salary || !percent) return 0;
  return Math.floor((salary * percent) / 100 / 100) * 100; // whole rupees
}

export const CATEGORIES = [
  { id: "food", label: "Food & dining", emoji: "🍜" },
  { id: "groceries", label: "Groceries", emoji: "🛒" },
  { id: "transport", label: "Transport", emoji: "🛺" },
  { id: "shopping", label: "Shopping", emoji: "🛍️" },
  { id: "bills", label: "Bills & utilities", emoji: "💡" },
  { id: "rent", label: "Rent", emoji: "🏠" },
  { id: "health", label: "Health", emoji: "💊" },
  { id: "entertainment", label: "Entertainment", emoji: "🎬" },
  { id: "education", label: "Education", emoji: "📚" },
  { id: "people", label: "Friends & family", emoji: "🤝" },
  { id: "card", label: "Card bill", emoji: "💳" },
  { id: "other", label: "Other", emoji: "•" },
];
export const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES.at(-1);

const KEYWORDS = [
  ["food", /swiggy|zomato|cafe|coffee|restaurant|chai|tea|bakery|pizza|burger|domino|kfc|mcdonald|starbucks|food|dhaba|biryani|eatery/i],
  ["groceries", /blinkit|zepto|instamart|bigbasket|dmart|grocery|kirana|supermarket|mart|fresh|milk|dairy|vegetable/i],
  ["transport", /uber|ola|rapido|metro|irctc|railway|fuel|petrol|diesel|hpcl|bpcl|iocl|indian oil|fastag|parking|auto|cab|redbus/i],
  ["shopping", /amazon|flipkart|myntra|ajio|nykaa|meesho|uniqlo|zara|decathlon|croma|reliance digital|store|shop/i],
  ["bills", /electricity|bescom|msedcl|tata power|adani|broadband|airtel|jio|vodafone|vi |bsnl|recharge|dth|tata play|gas|water|bill/i],
  ["rent", /rent|landlord|nobroker|housing/i],
  ["health", /pharm|apollo|medplus|1mg|netmeds|hospital|clinic|doctor|lab|diagnostic|practo/i],
  ["entertainment", /netflix|prime video|hotstar|spotify|youtube|bookmyshow|pvr|inox|cinema|game|steam/i],
  ["education", /school|college|course|udemy|coursera|byju|unacademy|fees|tuition|book/i],
  ["card", /credit card|card payment|cc payment|cred/i],
];

export function guessCategory(text = "") {
  for (const [id, re] of KEYWORDS) if (re.test(text)) return id;
  return "other";
}

/** Local calendar date YYYY-MM-DD in Asia/Kolkata for a timestamp. */
export function istDate(ts = Date.now()) {
  return new Date(ts + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function monthOf(date) {
  return date.slice(0, 7);
}
