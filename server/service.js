import { randomInt } from "node:crypto";
import { tx } from "./db.js";
import {
  CATEGORY_IDS,
  MAX_PAYMENT,
  MULTIPLIERS,
  ROUNDUP_STEPS,
  cappedRoundUp,
  guessCategory,
  istDate,
  monthOf,
  paydayAmount,
  PERSONAS,
  stepFor,
} from "../shared/money.js";
import { addDays, diffDays, weekStart } from "../shared/dates.js";
import { cardStatus, dueDateFor, isValidDay, minimumDueTrap, oneMonthCarryCost } from "../shared/cards.js";
import { BILL_TYPE_IDS, billStatus, cycleFor, wasOnTime } from "../shared/bills.js";
import { disputeStatus } from "../shared/disputes.js";
import {
  BADGES,
  COIN_RULES,
  STORE,
  drawScratch,
  habitsScore,
  levelFor,
  streakFrom,
  weeklyChallenges,
} from "../shared/rewards.js";
import { isVpa, buildUpiLink } from "../shared/upi.js";
import { UNIT_SCALE, unitsFor, navOn, valueOf } from "../shared/returns.js";

export class ApiError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}
const bad = (message, field) => new ApiError(400, message, field);
const notFound = (what = "Not found") => new ApiError(404, what);

const WORRIES = new Set(["", "small-spends", "card-debt", "no-cushion", "idle-money", "irregular-income"]);

export const DEFAULT_SETTINGS = {
  roundupMode: "smart",
  persona: "professional",
  worry: "",
  roundupStep: 10,
  multiplier: 1,
  roundupOnCard: true,
  monthlyCap: 5000_00,
  sweepThreshold: 100_00,
  destVpa: "",
  destName: "",
  destKind: "savings",
  defaultGoalId: null,
  paydayDay: 1,
  paydayMode: "percent",
  paydayPercent: 10,
  paydayFixed: 0,
  salary: 0,
  essentials: 0,
  theme: "system",
  projectionRate: 0.1,
};

const str = (v, max, field, { required = false } = {}) => {
  if (v === undefined || v === null) v = "";
  if (typeof v !== "string") throw bad(`${field} must be text`, field);
  const s = v.trim().replace(/\s+/g, " ");
  if (required && !s) throw bad(`Enter ${field}`, field);
  if ([...s].length > max) throw bad(`${field} is too long (max ${max})`, field);
  if (/[\u0000-\u001f\u007f]/.test(s)) throw bad(`${field} has invalid characters`, field);
  return s;
};
const amt = (v, field, { min = 1, max = MAX_PAYMENT, optional = false } = {}) => {
  if (optional && (v === undefined || v === null)) return null;
  if (!Number.isSafeInteger(v) || v < min || v > max) throw bad(`Enter a valid ${field}`, field);
  return v;
};
const day = (v, field) => {
  if (!isValidDay(v)) throw bad(`${field} must be a day between 1 and 31`, field);
  return v;
};
const isoDate = (v, field) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
    throw bad(`Enter a valid ${field}`, field);
  }
  return v;
};
const vpa = (v, field, { optional = false } = {}) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s && optional) return "";
  if (!isVpa(s)) throw bad("Enter a valid UPI ID, like name@bank", field);
  return s;
};

export function createService(db, { now = Date.now, random = () => randomInt(0, 1_000_000) / 1_000_000 } = {}) {
  const today = () => istDate(now());
  const q = (sql) => db.prepare(sql);
  const all = (sql, ...p) => q(sql).all(...p);
  const get = (sql, ...p) => q(sql).get(...p);
  const run = (sql, ...p) => q(sql).run(...p);

  // ---------- settings ----------
  function settingsOf(user) {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(user.settings || "{}") };
  }

  function updateSettings(userId, patch) {
    const user = get("SELECT * FROM users WHERE id = ?", userId);
    const s = settingsOf(user);
    const level = levelFor(xpOf(userId)).index;
    const next = { ...s };
    if ("roundupStep" in patch) {
      if (!ROUNDUP_STEPS.includes(patch.roundupStep)) throw bad("Choose ₹10, ₹50 or ₹100", "roundupStep");
      next.roundupStep = patch.roundupStep;
    }
    if ("roundupMode" in patch) {
      if (!["smart", "fixed"].includes(patch.roundupMode)) throw bad("Choose smart or fixed round-ups", "roundupMode");
      next.roundupMode = patch.roundupMode;
    }
    if ("persona" in patch) {
      if (!(patch.persona in PERSONAS)) throw bad("Choose who you are", "persona");
      next.persona = patch.persona;
    }
    if ("worry" in patch) {
      if (!WORRIES.has(patch.worry)) throw bad("Choose a money worry", "worry");
      next.worry = patch.worry;
    }
    if ("multiplier" in patch) {
      if (!MULTIPLIERS.includes(patch.multiplier)) throw bad("Choose a multiplier", "multiplier");
      if (patch.multiplier === 5 && level < 2) throw bad("5x unlocks at the Builder level", "multiplier");
      next.multiplier = patch.multiplier;
    }
    if ("roundupOnCard" in patch) next.roundupOnCard = Boolean(patch.roundupOnCard);
    if ("monthlyCap" in patch) next.monthlyCap = amt(patch.monthlyCap, "monthly cap", { min: 0, max: 1_00_000_00 });
    if ("sweepThreshold" in patch) next.sweepThreshold = amt(patch.sweepThreshold, "sweep threshold", { min: 1_00, max: 10_000_00 });
    if ("destVpa" in patch) next.destVpa = vpa(patch.destVpa, "destVpa", { optional: true });
    if ("destName" in patch) next.destName = str(patch.destName, 60, "destName");
    if ("destKind" in patch) {
      if (!["savings", "investment"].includes(patch.destKind)) throw bad("Choose an account type", "destKind");
      next.destKind = patch.destKind;
    }
    if ("defaultGoalId" in patch) {
      if (patch.defaultGoalId !== null && !get("SELECT id FROM goals WHERE id = ? AND user_id = ? AND archived = 0", patch.defaultGoalId, userId)) {
        throw bad("Choose one of your goals", "defaultGoalId");
      }
      next.defaultGoalId = patch.defaultGoalId;
    }
    if ("paydayDay" in patch) next.paydayDay = day(patch.paydayDay, "paydayDay");
    if ("paydayMode" in patch) {
      if (!["percent", "fixed"].includes(patch.paydayMode)) throw bad("Choose percent or fixed", "paydayMode");
      next.paydayMode = patch.paydayMode;
    }
    if ("paydayPercent" in patch) {
      if (!Number.isInteger(patch.paydayPercent) || patch.paydayPercent < 0 || patch.paydayPercent > 50) throw bad("Choose 0–50%", "paydayPercent");
      next.paydayPercent = patch.paydayPercent;
    }
    if ("paydayFixed" in patch) next.paydayFixed = amt(patch.paydayFixed, "payday amount", { min: 0, max: 10_00_000_00 });
    if ("salary" in patch) next.salary = amt(patch.salary, "monthly income", { min: 0, max: 1_00_00_000_00 });
    if ("essentials" in patch) next.essentials = amt(patch.essentials, "monthly essentials", { min: 0, max: 1_00_00_000_00 });
    if ("projectionRate" in patch) {
      if (typeof patch.projectionRate !== "number" || patch.projectionRate < 0 || patch.projectionRate > 0.2) throw bad("Choose 0–20%", "projectionRate");
      next.projectionRate = patch.projectionRate;
    }
    if ("theme" in patch) {
      const free = ["system", "light", "dark"];
      const owned = ownedItems(userId);
      if (!free.includes(patch.theme) && !owned.has(`theme-${patch.theme}`)) throw bad("Unlock this theme first", "theme");
      next.theme = patch.theme;
    }
    run("UPDATE users SET settings = ? WHERE id = ?", JSON.stringify(next), userId);
    return next;
  }

  function completeOnboarding(userId, body) {
    return tx(db, () => {
      const s = updateSettings(userId, body.settings ?? {});
      if (body.goal) {
        const g = createGoal(userId, body.goal);
        updateSettings(userId, { defaultGoalId: g.id });
      }
      if (!s.destVpa) throw bad("Add the UPI ID of the account your savings go to", "destVpa");
      run("UPDATE users SET onboarded = 1 WHERE id = ?", userId);
    });
  }

  // ---------- goals ----------
  const GOAL_KINDS = new Set(["emergency", "travel", "gadget", "home", "education", "wedding", "vehicle", "other"]);
  function createGoal(userId, body) {
    const name = str(body.name, 40, "name", { required: true });
    const emoji = str(body.emoji || "🎯", 8, "emoji", { required: true });
    if (!GOAL_KINDS.has(body.kind)) throw bad("Choose a goal type", "kind");
    const target = amt(body.target, "target", { min: 100_00, max: 10_00_00_000_00 });
    if (get("SELECT COUNT(*) n FROM goals WHERE user_id = ? AND archived = 0", userId).n >= 12) {
      throw bad("You can have up to 12 active goals");
    }
    const r = run(
      "INSERT INTO goals (user_id, name, emoji, kind, target, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      userId, name, emoji, body.kind, target, now(),
    );
    return { id: Number(r.lastInsertRowid) };
  }
  function updateGoal(userId, id, body) {
    const g = get("SELECT * FROM goals WHERE id = ? AND user_id = ?", id, userId);
    if (!g) throw notFound("Goal not found");
    const name = body.name !== undefined ? str(body.name, 40, "name", { required: true }) : g.name;
    const emoji = body.emoji !== undefined ? str(body.emoji, 8, "emoji", { required: true }) : g.emoji;
    const target = body.target !== undefined ? amt(body.target, "target", { min: 100_00, max: 10_00_00_000_00 }) : g.target;
    const archived = body.archived !== undefined ? (body.archived ? 1 : 0) : g.archived;
    if (archived && goalBalance(id) !== 0) throw bad("Move this goal's money out before archiving it");
    run("UPDATE goals SET name = ?, emoji = ?, target = ?, archived = ? WHERE id = ?", name, emoji, target, archived, id);
    const user = get("SELECT * FROM users WHERE id = ?", userId);
    if (archived && settingsOf(user).defaultGoalId === id) updateSettings(userId, { defaultGoalId: null });
  }
  const goalBalance = (goalId) => get("SELECT COALESCE(SUM(amount), 0) s FROM goal_entries WHERE goal_id = ?", goalId).s;

  /** Records money leaving savings (spent from the goal) or moving between goals. */
  function goalWithdraw(userId, id, body) {
    const g = get("SELECT * FROM goals WHERE id = ? AND user_id = ?", id, userId);
    if (!g) throw notFound("Goal not found");
    const amount = amt(body.amount, "amount");
    if (amount > goalBalance(id)) throw bad("That's more than this goal holds", "amount");
    const note = str(body.note, 80, "note");
    tx(db, () => {
      run("INSERT INTO goal_entries (user_id, goal_id, amount, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?)", userId, id, -amount, note || "Withdrawn", today(), now());
      if (body.toGoalId) {
        const to = get("SELECT id FROM goals WHERE id = ? AND user_id = ? AND archived = 0", body.toGoalId, userId);
        if (!to || to.id === id) throw bad("Choose another goal", "toGoalId");
        run("INSERT INTO goal_entries (user_id, goal_id, amount, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?)", userId, to.id, amount, `Moved from ${g.name}`, today(), now());
      }
    });
  }

  // ---------- contacts ----------
  function saveContact(userId, body) {
    const name = str(body.name, 60, "name", { required: true });
    const v = vpa(body.vpa, "vpa");
    run(
      "INSERT INTO contacts (user_id, name, vpa, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, vpa) DO UPDATE SET name = excluded.name",
      userId, name, v, now(),
    );
  }
  function deleteContact(userId, id) {
    run("DELETE FROM contacts WHERE id = ? AND user_id = ?", id, userId);
  }

  // ---------- cards ----------
  const NETWORKS = new Set(["visa", "mastercard", "rupay", "amex", "diners"]);
  function cardFields(body, existing = {}) {
    const merged = { ...existing, ...body };
    const nickname = str(merged.nickname, 30, "nickname", { required: true });
    const issuer = str(merged.issuer, 40, "issuer", { required: true });
    const last4 = String(merged.last4 ?? "");
    if (!/^\d{4}$/.test(last4)) throw bad("Enter only the last 4 digits", "last4");
    if (!NETWORKS.has(merged.network)) throw bad("Choose the card network", "network");
    const limit = amt(merged.limit_amount ?? merged.limit, "credit limit", { min: 1000_00, max: 1_00_00_000_00 });
    const sday = day(merged.statement_day ?? merged.statementDay, "statementDay");
    const dday = day(merged.due_day ?? merged.dueDay, "dueDay");
    const payVpa = vpa(merged.pay_vpa ?? merged.payVpa ?? "", "payVpa", { optional: true });
    const rate = merged.rate_bp ?? merged.rateBp ?? 375;
    if (!Number.isInteger(rate) || rate < 0 || rate > 600) throw bad("Monthly interest must be 0–6%", "rateBp");
    return { nickname, issuer, last4, network: merged.network, limit, sday, dday, payVpa, rate };
  }
  function createCard(userId, body) {
    // Never accept a full card number, even by accident.
    if (Object.values(body).some((v) => typeof v === "string" && /\d{12,}/.test(v.replace(/[\s-]/g, "")))) {
      throw bad("Don't enter your full card number. Rove only needs the last 4 digits.");
    }
    if (get("SELECT COUNT(*) n FROM cards WHERE user_id = ? AND archived = 0", userId).n >= 10) throw bad("Up to 10 cards");
    const f = cardFields(body);
    const r = run(
      "INSERT INTO cards (user_id, nickname, issuer, last4, network, limit_amount, statement_day, due_day, pay_vpa, rate_bp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      userId, f.nickname, f.issuer, f.last4, f.network, f.limit, f.sday, f.dday, f.payVpa, f.rate, now(),
    );
    return { id: Number(r.lastInsertRowid) };
  }
  function updateCard(userId, id, body) {
    const c = get("SELECT * FROM cards WHERE id = ? AND user_id = ?", id, userId);
    if (!c) throw notFound("Card not found");
    if (body.archived) {
      run("UPDATE cards SET archived = 1 WHERE id = ?", id);
      return;
    }
    const f = cardFields(body, c);
    run(
      "UPDATE cards SET nickname = ?, issuer = ?, last4 = ?, network = ?, limit_amount = ?, statement_day = ?, due_day = ?, pay_vpa = ?, rate_bp = ? WHERE id = ?",
      f.nickname, f.issuer, f.last4, f.network, f.limit, f.sday, f.dday, f.payVpa, f.rate, id,
    );
  }
  function setStatement(userId, id, body) {
    const c = get("SELECT * FROM cards WHERE id = ? AND user_id = ? AND archived = 0", id, userId);
    if (!c) throw notFound("Card not found");
    const date = isoDate(body.statementDate, "statementDate");
    if (date > today()) throw bad("The statement date can't be in the future", "statementDate");
    if (diffDays(today(), date) > 62) throw bad("Use your latest statement (within two months)", "statementDate");
    const balance = amt(body.balance, "statement balance", { min: 0, max: 1_00_00_000_00 });
    const minDue = amt(body.minDue ?? 0, "minimum due", { min: 0, max: balance });
    const due = dueDateFor(date, c.due_day);
    tx(db, () => {
      run("UPDATE cards SET statement_date = ?, statement_balance = ?, min_due = ? WHERE id = ?", date, balance, minDue, id);
      run(
        "INSERT INTO statements (user_id, card_id, statement_date, balance, min_due, due_date) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(card_id, statement_date) DO UPDATE SET balance = excluded.balance, min_due = excluded.min_due, due_date = excluded.due_date",
        userId, id, date, balance, minDue, due,
      );
    });
  }

  // ---------- bills ----------
  function billFields(body, existing = {}) {
    const m = { ...existing, ...body };
    const name = str(m.name, 40, "name", { required: true });
    if (!BILL_TYPE_IDS.has(m.type)) throw bad("Choose a bill type", "type");
    const payeeVpa = vpa(m.payee_vpa ?? m.payeeVpa ?? "", "payeeVpa", { optional: true });
    const payeeName = str(m.payee_name ?? m.payeeName ?? "", 60, "payeeName");
    const ref = str(m.consumer_ref ?? m.consumerRef ?? "", 40, "consumerRef");
    const dday = day(m.due_day ?? m.dueDay, "dueDay");
    const typical = amt(m.typical_amount ?? m.typicalAmount ?? 0, "usual amount", { min: 0 });
    const remind = m.remind_days ?? m.remindDays ?? 3;
    if (!Number.isInteger(remind) || remind < 0 || remind > 10) throw bad("Remind 0–10 days before", "remindDays");
    return { name, type: m.type, payeeVpa, payeeName, ref, dday, typical, remind };
  }
  function createBill(userId, body) {
    if (get("SELECT COUNT(*) n FROM bills WHERE user_id = ? AND archived = 0", userId).n >= 30) throw bad("Up to 30 bills");
    const f = billFields(body);
    const r = run(
      "INSERT INTO bills (user_id, name, type, payee_vpa, payee_name, consumer_ref, due_day, typical_amount, remind_days, created_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      userId, f.name, f.type, f.payeeVpa, f.payeeName, f.ref, f.dday, f.typical, f.remind, today(), now(),
    );
    return { id: Number(r.lastInsertRowid) };
  }
  function updateBill(userId, id, body) {
    const b = get("SELECT * FROM bills WHERE id = ? AND user_id = ?", id, userId);
    if (!b) throw notFound("Bill not found");
    if (body.archived) {
      run("UPDATE bills SET archived = 1 WHERE id = ?", id);
      return;
    }
    const f = billFields(body, b);
    run(
      "UPDATE bills SET name = ?, type = ?, payee_vpa = ?, payee_name = ?, consumer_ref = ?, due_day = ?, typical_amount = ?, remind_days = ? WHERE id = ?",
      f.name, f.type, f.payeeVpa, f.payeeName, f.ref, f.dday, f.typical, f.remind, id,
    );
  }

  // ---------- coins ----------
  /** Idempotent: the same (reason, ref) is only ever awarded once. */
  function award(userId, reason, ref, delta) {
    if (!delta) return 0;
    const r = run(
      "INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      userId, delta, reason, String(ref), today(), now(),
    );
    return r.changes ? delta : 0;
  }
  function revoke(userId, reason, ref) {
    run("DELETE FROM coins WHERE user_id = ? AND reason = ? AND ref = ?", userId, reason, String(ref));
  }
  function grantScratch(userId, reason, ref) {
    run(
      "INSERT OR IGNORE INTO scratch_cards (user_id, reason, ref, coins, created_at) VALUES (?, ?, ?, ?, ?)",
      userId, reason, String(ref), drawScratch(random()), now(),
    );
  }
  const coinBalance = (userId) => get("SELECT COALESCE(SUM(delta), 0) s FROM coins WHERE user_id = ?", userId).s;
  const xpOf = (userId) => get("SELECT COALESCE(SUM(delta), 0) s FROM coins WHERE user_id = ? AND delta > 0", userId).s;
  function ownedItems(userId) {
    const owned = new Set(all("SELECT item_id FROM purchases WHERE user_id = ? AND qty > 0", userId).map((r) => r.item_id));
    const level = levelFor(xpOf(userId));
    for (const item of STORE) if (item.cost === 0 && item.level && level.index >= levelIndex(item.level)) owned.add(item.id);
    return owned;
  }
  const levelIndex = (id) => ["spark", "saver", "builder", "strategist", "wealth", "legend"].indexOf(id);

  function revealScratch(userId, id) {
    return tx(db, () => {
      const card = get("SELECT * FROM scratch_cards WHERE id = ? AND user_id = ?", id, userId);
      if (!card) throw notFound("Scratch card not found");
      if (!card.revealed) {
        run("UPDATE scratch_cards SET revealed = 1 WHERE id = ?", id);
        award(userId, "scratch", id, card.coins);
      }
      return { coins: card.coins };
    });
  }

  function buy(userId, itemId) {
    const item = STORE.find((s) => s.id === itemId);
    if (!item || item.cost === 0) throw notFound("Item not found");
    return tx(db, () => {
      if (item.level && levelFor(xpOf(userId)).index < levelIndex(item.level)) throw bad("Reach the required level first");
      if (item.kind === "theme" && ownedItems(userId).has(item.id)) throw bad("You already own this");
      if (coinBalance(userId) < item.cost) throw bad("Not enough coins yet");
      const n = get("SELECT COUNT(*) n FROM coins WHERE user_id = ? AND reason = 'purchase'", userId).n;
      run(
        "INSERT INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, ?, 'purchase', ?, ?, ?)",
        userId, -item.cost, `${item.id}#${n + 1}`, today(), now(),
      );
      run(
        "INSERT INTO purchases (user_id, item_id, qty) VALUES (?, ?, 1) ON CONFLICT(user_id, item_id) DO UPDATE SET qty = qty + 1",
        userId, item.id,
      );
    });
  }

  // ---------- payments ----------
  const KINDS = new Set(["merchant", "p2p", "bill", "card_bill"]);
  const roundupUsed = (userId, month) =>
    get("SELECT COALESCE(SUM(amount), 0) s FROM pledges WHERE user_id = ? AND reason = 'roundup' AND substr(date, 1, 7) = ?", userId, month).s;

  function createPayment(userId, body) {
    if (!KINDS.has(body.kind)) throw bad("Unknown payment type", "kind");
    const amount = amt(body.amount, "amount");
    const instrument = body.instrument === "card" ? "card" : "bank";
    let cardId = null;
    let billId = null;
    // Bills and card bills can fall back to the UPI ID saved on the bill or card.
    let payeeVpa = vpa(body.payeeVpa, "payeeVpa", { optional: body.source === "manual" || body.kind === "bill" || body.kind === "card_bill" });
    let payeeName = str(body.payeeName, 80, "payeeName");
    const note = str(body.note, 50, "note");
    let category = CATEGORY_IDS.has(body.category) ? body.category : guessCategory(`${payeeName} ${note} ${payeeVpa}`);
    let raw = null;
    if (body.raw) {
      raw = String(body.raw);
      if (raw.length > 4096 || !raw.toLowerCase().startsWith("upi://pay")) throw bad("Invalid QR data", "raw");
    }
    if (instrument === "card" || body.kind === "card_bill") {
      const card = get("SELECT * FROM cards WHERE id = ? AND user_id = ? AND archived = 0", body.cardId, userId);
      if (!card) throw bad("Choose one of your cards", "cardId");
      cardId = card.id;
      if (body.kind === "card_bill") {
        if (instrument === "card") throw bad("Pay a card bill from your bank account");
        if (!payeeVpa) payeeVpa = card.pay_vpa;
        if (!payeeName) payeeName = `${card.issuer} card ••${card.last4}`;
        category = "card";
      }
    }
    if (body.kind === "bill") {
      const bill = get("SELECT * FROM bills WHERE id = ? AND user_id = ? AND archived = 0", body.billId, userId);
      if (!bill) throw bad("Choose one of your bills", "billId");
      billId = bill.id;
      if (!payeeVpa) payeeVpa = bill.payee_vpa;
      if (!payeeName) payeeName = bill.payee_name || bill.name;
      category = bill.type === "rent" ? "rent" : "bills";
    }
    if (!payeeName) payeeName = payeeVpa;
    const manual = body.source === "manual";
    if (!manual && !payeeVpa) throw bad("Add a UPI ID to pay this from Rove, or log it as paid", "payeeVpa");
    if (manual && !payeeName) throw bad("Who did you pay?", "payeeName");
    const date = manual && body.date ? isoDate(body.date, "date") : today();
    if (date > today() || diffDays(today(), date) > 90) throw bad("Use a date in the last 90 days", "date");

    return tx(db, () => {
      // Only one open hand-off at a time: an abandoned one is closed as not completed.
      if (!manual) {
        run("UPDATE payments SET status = 'abandoned', updated_at = ? WHERE user_id = ? AND status = 'initiated'", now(), userId);
      }
      const r = run(
        `INSERT INTO payments (user_id, kind, source, payee_name, payee_vpa, amount, note, category, instrument, card_id, bill_id, status, date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        userId, body.kind, manual ? "manual" : "rove", payeeName, payeeVpa, amount, note, category, instrument, cardId, billId,
        "initiated", date, now(), now(),
      );
      const id = Number(r.lastInsertRowid);
      let result = { id };
      if (manual) result = { id, ...settlePayment(userId, id, "success", "") };
      else result.upiLink = buildUpiLink({ vpa: payeeVpa, name: payeeName, amount, note, raw });
      return result;
    });
  }

  const TRANSITIONS = {
    initiated: ["success", "failed", "pending", "debited_failed"],
    abandoned: ["success", "failed", "debited_failed"],
    pending: ["success", "failed", "debited_failed"],
    debited_failed: ["refunded", "success"],
    success: ["failed"], // correction, only while its round-up is unswept
    failed: ["success"],
  };

  function settlePayment(userId, id, status, utr) {
    const p = get("SELECT * FROM payments WHERE id = ? AND user_id = ?", id, userId);
    if (!p) throw notFound("Payment not found");
    if (!TRANSITIONS[p.status]?.includes(status)) throw bad(`A ${p.status.replace("_", " ")} payment can't become ${status.replace("_", " ")}`);
    const user = get("SELECT * FROM users WHERE id = ?", userId);
    const s = settingsOf(user);
    const out = { roundup: 0, coins: 0 };
    const cleanUtr = utr ? str(utr, 22, "utr") : p.utr;
    if (cleanUtr && !/^[A-Za-z0-9]{6,22}$/.test(cleanUtr)) throw bad("A UTR is 6–22 letters or digits", "utr");

    if (status === "failed" && p.status === "success") {
      const pledge = get("SELECT * FROM pledges WHERE payment_id = ?", id);
      if (pledge?.sweep_id && get("SELECT status FROM sweeps WHERE id = ?", pledge.sweep_id)?.status !== "failed") {
        throw bad("This payment's round-up has already been moved to savings");
      }
      run("DELETE FROM pledges WHERE payment_id = ?", id);
      run("UPDATE payments SET roundup = 0 WHERE id = ?", id);
      revoke(userId, "roundup", id);
      const bill = p.bill_id && get("SELECT due_day FROM bills WHERE id = ?", p.bill_id);
      if (bill) revoke(userId, "bill", `${p.bill_id}:${cycleFor(p.date, bill.due_day)}`);
    }

    const refundDate = status === "refunded" ? today() : p.refund_date;
    run("UPDATE payments SET status = ?, utr = ?, refund_date = ?, updated_at = ? WHERE id = ?", status, cleanUtr, refundDate, now(), id);

    if (status === "refunded") out.coins += award(userId, "dispute", id, COIN_RULES.disputeResolved);

    if (status === "success") {
      const roundupEligible = p.kind !== "card_bill" && (p.instrument === "bank" || s.roundupOnCard);
      if (roundupEligible) {
        const month = monthOf(p.date);
        const r = cappedRoundUp(p.amount, {
          step: stepFor(p.amount, s),
          multiplier: s.multiplier,
          monthlyCap: s.monthlyCap,
          usedThisMonth: roundupUsed(userId, month),
        });
        if (r > 0) {
          run(
            "INSERT INTO pledges (user_id, payment_id, reason, amount, date, created_at) VALUES (?, ?, 'roundup', ?, ?, ?)",
            userId, id, r, p.date, now(),
          );
          run("UPDATE payments SET roundup = ? WHERE id = ?", r, id);
          out.roundup = r;
          const todays = get("SELECT COALESCE(SUM(delta), 0) s FROM coins WHERE user_id = ? AND reason = 'roundup' AND date = ?", userId, today()).s;
          if (todays < COIN_RULES.roundupDailyCap) out.coins += award(userId, "roundup", id, COIN_RULES.roundupPayment);
        }
      }
      if (p.bill_id) {
        const bill = get("SELECT * FROM bills WHERE id = ?", p.bill_id);
        if (bill && wasOnTime(p.date, bill.due_day)) {
          out.coins += award(userId, "bill", `${bill.id}:${cycleFor(p.date, bill.due_day)}`, COIN_RULES.billOnTime);
        }
      }
      if (p.kind === "card_bill" && p.card_id) out.coins += checkCardPaidFull(userId, p.card_id);
    }
    return out;
  }

  function checkCardPaidFull(userId, cardId) {
    const card = get("SELECT * FROM cards WHERE id = ?", cardId);
    if (!card?.statement_date || !card.statement_balance) return 0;
    const due = dueDateFor(card.statement_date, card.due_day);
    if (today() > due) return 0;
    const paid = get(
      "SELECT COALESCE(SUM(amount), 0) s FROM payments WHERE card_id = ? AND kind = 'card_bill' AND status = 'success' AND date >= ?",
      cardId, card.statement_date,
    ).s;
    if (paid < card.statement_balance) return 0;
    const ref = `${cardId}:${card.statement_date}`;
    const got = award(userId, "card-full", ref, COIN_RULES.cardPaidFull);
    if (got) grantScratch(userId, "card-full", ref);
    return got;
  }

  function editPayment(userId, id, body) {
    const p = get("SELECT * FROM payments WHERE id = ? AND user_id = ?", id, userId);
    if (!p) throw notFound("Payment not found");
    const category = body.category !== undefined ? body.category : p.category;
    if (!CATEGORY_IDS.has(category)) throw bad("Choose a category", "category");
    const note = body.note !== undefined ? str(body.note, 50, "note") : p.note;
    run("UPDATE payments SET category = ?, note = ?, updated_at = ? WHERE id = ?", category, note, now(), id);
  }

  // ---------- statement import ----------
  function importRows(userId, rows, { roundups }) {
    if (!Array.isArray(rows) || !rows.length) throw bad("No rows to import");
    if (rows.length > 1000) throw bad("Import up to 1,000 rows at a time");
    let added = 0;
    let skipped = 0;
    let pledged = 0;
    tx(db, () => {
      const s = settingsOf(get("SELECT * FROM users WHERE id = ?", userId));
      for (const row of rows) {
        const date = isoDate(row.date, "date");
        const amount = amt(row.amount, "amount");
        const description = str(row.description, 120, "description", { required: true });
        const key = `${date}|${amount}|${description}|${row.seq ?? 0}`;
        const r = run(
          `INSERT OR IGNORE INTO payments (user_id, kind, source, payee_name, amount, category, instrument, status, date, import_key, created_at, updated_at)
           VALUES (?, 'merchant', 'import', ?, ?, ?, 'bank', 'success', ?, ?, ?, ?)`,
          userId, description, amount, guessCategory(description), date, key, now(), now(),
        );
        if (!r.changes) {
          skipped += 1;
          continue;
        }
        added += 1;
        if (roundups && diffDays(today(), date) <= 31) {
          const id = Number(r.lastInsertRowid);
          const ru = cappedRoundUp(amount, {
            step: stepFor(amount, s),
            multiplier: s.multiplier,
            monthlyCap: s.monthlyCap,
            usedThisMonth: roundupUsed(userId, monthOf(date)),
          });
          if (ru > 0) {
            run("INSERT INTO pledges (user_id, payment_id, reason, amount, date, created_at) VALUES (?, ?, 'roundup', ?, ?, ?)", userId, id, ru, date, now());
            run("UPDATE payments SET roundup = ? WHERE id = ?", ru, id);
            pledged += ru;
          }
        }
      }
    });
    return { added, skipped, pledged };
  }

  // ---------- pledges & sweeps ----------
  const unswept = (userId) =>
    get(
      `SELECT COALESCE(SUM(p.amount), 0) s FROM pledges p LEFT JOIN sweeps w ON w.id = p.sweep_id
       WHERE p.user_id = ? AND (p.sweep_id IS NULL OR w.status = 'failed')`,
      userId,
    ).s;

  function pledgeExtra(userId, body) {
    const amount = amt(body.amount, "amount", { max: 10_00_000_00 });
    const reason = body.reason === "payday" ? "payday" : "manual";
    const month = monthOf(today());
    if (reason === "payday") {
      const done = get("SELECT id FROM pledges WHERE user_id = ? AND reason = 'payday' AND substr(date, 1, 7) = ?", userId, month);
      if (done) throw bad("You've already set aside your payday saving this month");
    }
    run("INSERT INTO pledges (user_id, reason, amount, date, created_at) VALUES (?, ?, ?, ?, ?)", userId, reason, amount, today(), now());
  }

  function cancelPledge(userId, id) {
    const p = get("SELECT * FROM pledges WHERE id = ? AND user_id = ?", id, userId);
    if (!p) throw notFound("Not found");
    if (p.sweep_id && get("SELECT status FROM sweeps WHERE id = ?", p.sweep_id).status !== "failed") throw bad("Already moved");
    run("DELETE FROM pledges WHERE id = ?", id);
    if (p.payment_id) run("UPDATE payments SET roundup = 0 WHERE id = ?", p.payment_id);
  }

  function startSweep(userId, body = {}) {
    const user = get("SELECT * FROM users WHERE id = ?", userId);
    const s = settingsOf(user);
    if (!s.destVpa) throw bad("Add your savings account's UPI ID in Settings first", "destVpa");
    const goalId = body.goalId ?? s.defaultGoalId;
    if (!goalId || !get("SELECT id FROM goals WHERE id = ? AND user_id = ? AND archived = 0", goalId, userId)) {
      throw bad("Choose a goal for this money", "goalId");
    }
    return tx(db, () => {
      run("UPDATE sweeps SET status = 'failed', updated_at = ? WHERE user_id = ? AND status = 'initiated'", now(), userId);
      const amount = unswept(userId);
      if (amount < 1_00) throw bad("Nothing to move yet — set aside at least ₹1 first");
      const r = run(
        "INSERT INTO sweeps (user_id, amount, dest_vpa, dest_name, goal_id, status, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'initiated', ?, ?, ?)",
        userId, amount, s.destVpa, s.destName || "My savings", goalId, today(), now(), now(),
      );
      const id = Number(r.lastInsertRowid);
      run(
        `UPDATE pledges SET sweep_id = ? WHERE user_id = ? AND (sweep_id IS NULL OR sweep_id IN (SELECT id FROM sweeps WHERE status = 'failed'))`,
        id, userId,
      );
      return {
        id,
        amount,
        upiLink: buildUpiLink({ vpa: s.destVpa, name: s.destName || "My savings", amount, note: "Rove savings" }),
      };
    });
  }

  function settleSweep(userId, id, status, utr) {
    const w = get("SELECT * FROM sweeps WHERE id = ? AND user_id = ?", id, userId);
    if (!w) throw notFound("Transfer not found");
    if (w.status !== "initiated") throw bad("This transfer is already settled");
    if (!["success", "failed"].includes(status)) throw bad("Unknown status");
    const cleanUtr = utr ? str(utr, 22, "utr") : "";
    if (cleanUtr && !/^[A-Za-z0-9]{6,22}$/.test(cleanUtr)) throw bad("A UTR is 6–22 letters or digits", "utr");
    return tx(db, () => {
      run("UPDATE sweeps SET status = ?, utr = ?, updated_at = ? WHERE id = ?", status, cleanUtr, now(), id);
      if (status === "failed") return { coins: 0 };
      run(
        "INSERT INTO goal_entries (user_id, goal_id, sweep_id, amount, note, date, created_at) VALUES (?, ?, ?, ?, 'Moved to savings', ?, ?)",
        userId, w.goal_id, id, w.amount, today(), now(),
      );
      let coins = award(userId, "sweep", id, Math.min(COIN_RULES.sweepCap, Math.floor(w.amount / 10_00) * COIN_RULES.sweepPer10));
      const week = weekStart(today());
      const { weeks } = streak(userId);
      coins += award(userId, "streak", week, Math.min(COIN_RULES.streakBonusCap, weeks * COIN_RULES.streakBonusPerWeek));
      grantScratch(userId, "sweep", id);
      return { coins, streak: weeks };
    });
  }

  function streak(userId) {
    const weeks = all("SELECT DISTINCT date FROM sweeps WHERE user_id = ? AND status = 'success'", userId).map((r) => weekStart(r.date));
    const frozen = new Set(all("SELECT week FROM freezes_used WHERE user_id = ?", userId).map((r) => r.week));
    return streakFrom([...new Set(weeks)], weekStart(today()), (w) => addDays(w, -7), frozen);
  }

  /** Spend a streak freeze to cover last week, if last week was missed and the week before was saved. */
  function useFreeze(userId) {
    return tx(db, () => {
      const owned = get("SELECT qty FROM purchases WHERE user_id = ? AND item_id = 'freeze'", userId)?.qty ?? 0;
      if (owned < 1) throw bad("You don't have a streak freeze");
      const thisWeek = weekStart(today());
      const lastWeek = addDays(thisWeek, -7);
      const sweptWeeks = new Set(all("SELECT date FROM sweeps WHERE user_id = ? AND status = 'success'", userId).map((r) => weekStart(r.date)));
      const frozen = new Set(all("SELECT week FROM freezes_used WHERE user_id = ?", userId).map((r) => r.week));
      if (sweptWeeks.has(lastWeek) || frozen.has(lastWeek)) throw bad("Last week is already covered");
      const before = addDays(lastWeek, -7);
      if (!sweptWeeks.has(before) && !frozen.has(before)) throw bad("There's no streak to protect");
      run("INSERT INTO freezes_used (user_id, week) VALUES (?, ?)", userId, lastWeek);
      run("UPDATE purchases SET qty = qty - 1 WHERE user_id = ? AND item_id = 'freeze'", userId);
    });
  }

  // ---------- investments ----------
  async function addHolding(userId, body, mf) {
    const code = body.schemeCode;
    const fund = await mf.history(code);
    const buyDate = isoDate(body.date ?? today(), "date");
    if (buyDate > today()) throw bad("The date can't be in the future", "date");
    const row = navOn(fund.history, buyDate);
    if (!row) throw bad("No NAV for that date — the fund may be newer", "date");
    let units;
    let invested;
    if (body.units !== undefined && body.units !== null) {
      if (typeof body.units !== "number" || !(body.units > 0) || body.units > 1e8) throw bad("Enter units", "units");
      units = Math.round(body.units * UNIT_SCALE);
      invested = body.amount ? amt(body.amount, "amount") : valueOf(units, row.nav);
    } else {
      invested = amt(body.amount, "amount", { min: 100_00 });
      units = unitsFor(invested, row.nav);
    }
    let goalId = null;
    if (body.goalId) {
      if (!get("SELECT id FROM goals WHERE id = ? AND user_id = ?", body.goalId, userId)) throw bad("Choose a goal", "goalId");
      goalId = body.goalId;
    }
    const r = run(
      "INSERT INTO holdings (user_id, scheme_code, scheme_name, units, invested, buy_date, buy_nav, goal_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      userId, code, fund.name, units, invested, buyDate, row.nav, goalId, now(),
    );
    award(userId, "first-invest", "1", COIN_RULES.firstInvestment);
    return { id: Number(r.lastInsertRowid), units: units / UNIT_SCALE, nav: row.nav, navDate: row.date };
  }

  function deleteHolding(userId, id) {
    run("DELETE FROM holdings WHERE id = ? AND user_id = ?", id, userId);
  }

  async function portfolio(userId, mf) {
    const rows = all("SELECT * FROM holdings WHERE user_id = ? ORDER BY buy_date", userId);
    const codes = [...new Set(rows.map((r) => r.scheme_code))];
    const latest = new Map();
    await Promise.all(
      codes.map(async (c) => {
        try {
          const h = await mf.history(c);
          latest.set(c, h.history[0]);
        } catch {
          // Shown as "NAV unavailable"; never replaced with a guess.
        }
      }),
    );
    const holdings = rows.map((r) => {
      const l = latest.get(r.scheme_code);
      const value = l ? valueOf(r.units, l.nav) : null;
      const years = Math.max(diffDays(today(), r.buy_date) / 365, 0);
      return {
        id: r.id,
        schemeCode: r.scheme_code,
        name: r.scheme_name,
        units: r.units / UNIT_SCALE,
        invested: r.invested,
        buyDate: r.buy_date,
        buyNav: r.buy_nav,
        goalId: r.goal_id,
        nav: l?.nav ?? null,
        navDate: l?.date ?? null,
        value,
        gain: value == null ? null : value - r.invested,
        annualised: value != null && years >= 1 ? (value / r.invested) ** (1 / years) - 1 : null,
      };
    });
    const valued = holdings.filter((h) => h.value != null);
    return {
      holdings,
      invested: holdings.reduce((s, h) => s + h.invested, 0),
      value: valued.length === holdings.length ? valued.reduce((s, h) => s + h.value, 0) : null,
    };
  }

  // ---------- the dashboard ----------
  function summary(userId) {
    const user = get("SELECT * FROM users WHERE id = ?", userId);
    const s = settingsOf(user);
    const t = today();
    const month = monthOf(t);
    const week = weekStart(t);

    const payments = all("SELECT * FROM payments WHERE user_id = ? AND date >= ? ORDER BY created_at DESC", userId, addDays(t, -400));
    const goals = all("SELECT * FROM goals WHERE user_id = ? AND archived = 0 ORDER BY created_at", userId).map((g) => ({
      ...g,
      balance: goalBalance(g.id),
    }));
    const cards = all("SELECT * FROM cards WHERE user_id = ? AND archived = 0 ORDER BY created_at", userId).map((c) => {
      const st = cardStatus(c, payments, t);
      return {
        ...c,
        status: st,
        carryCost: st.remaining ? oneMonthCarryCost(st.remaining, c.rate_bp) : 0,
        trap: st.remaining ? minimumDueTrap(st.remaining, { rateBp: c.rate_bp }) : null,
      };
    });
    const bills = all("SELECT * FROM bills WHERE user_id = ? AND archived = 0 ORDER BY due_day", userId).map((b) => {
      const st = billStatus(b, payments, t);
      return { ...b, status: { ...st, paidCycles: undefined } };
    });
    const contacts = all("SELECT * FROM contacts WHERE user_id = ? ORDER BY name", userId);
    const pledgesOpen = all(
      `SELECT p.* FROM pledges p LEFT JOIN sweeps w ON w.id = p.sweep_id
       WHERE p.user_id = ? AND (p.sweep_id IS NULL OR w.status = 'failed') ORDER BY p.created_at DESC`,
      userId,
    );
    const pendingSweep = get("SELECT * FROM sweeps WHERE user_id = ? AND status = 'initiated' ORDER BY id DESC LIMIT 1", userId);
    const sweeps = all("SELECT * FROM sweeps WHERE user_id = ? AND status = 'success' ORDER BY created_at DESC", userId);
    const totalSwept = sweeps.reduce((n, w) => n + w.amount, 0);
    const monthSwept = sweeps.filter((w) => monthOf(w.date) === month).reduce((n, w) => n + w.amount, 0);
    const monthPledged = get("SELECT COALESCE(SUM(amount), 0) s FROM pledges WHERE user_id = ? AND substr(date, 1, 7) = ?", userId, month).s;

    // Spending through Rove this month (transfers to your own card or savings are not spending).
    const spent = payments.filter((p) => p.status === "success" && p.kind !== "card_bill" && monthOf(p.date) === month);
    const byCategory = {};
    for (const p of spent) byCategory[p.category] = (byCategory[p.category] ?? 0) + p.amount;
    const small = spent.filter((p) => p.amount < 200_00);

    const disputes = payments
      .filter((p) => p.status === "debited_failed" || (p.status === "refunded" && diffDays(t, p.refund_date) <= 30))
      .map((p) => ({ ...p, dispute: disputeStatus(p, t) }));
    const awaiting = payments.filter((p) => ["initiated", "pending"].includes(p.status));

    // Rewards
    const st = streak(userId);
    const challenges = weeklyChallenges(week).map((c) => {
      const inWeek = (d) => d >= week && d <= addDays(week, 6);
      let progress = 0;
      let applicable = true;
      if (c.metric === "sweeps") progress = sweeps.filter((w) => inWeek(w.date)).length;
      if (c.metric === "sweptAmount") progress = sweeps.filter((w) => inWeek(w.date)).reduce((n, w) => n + w.amount, 0);
      if (c.metric === "roundups") progress = payments.filter((p) => p.roundup > 0 && p.status === "success" && inWeek(p.date)).length;
      if (c.metric === "billsOnTime") {
        const due = bills.filter((b) => inWeek(b.status.paidFor ?? b.status.dueDate));
        applicable = due.length > 0;
        progress = applicable && due.every((b) => b.status.state === "paid") ? 1 : 0;
      }
      if (c.metric === "statementsFresh") {
        applicable = cards.length > 0;
        progress = applicable && cards.every((k) => k.statement_date && diffDays(t, k.statement_date) <= 35) ? 1 : 0;
      }
      if (c.metric === "cardsHealthy") {
        applicable = cards.length > 0;
        progress = applicable && cards.every((k) => k.status.utilization <= 0.3) ? 1 : 0;
      }
      if (c.metric === "paydayPledged") {
        progress = get("SELECT COUNT(*) n FROM pledges WHERE user_id = ? AND reason = 'payday' AND substr(date, 1, 7) = ?", userId, month).n ? 1 : 0;
      }
      const done = applicable && progress >= c.goal;
      if (done) award(userId, "challenge", `${week}:${c.id}`, c.coins);
      return { ...c, progress: Math.min(progress, c.goal), done, applicable };
    });

    const emergency = goals.filter((g) => g.kind === "emergency").reduce((n, g) => n + g.balance, 0);
    const emergencyMonths = s.essentials > 0 ? emergency / s.essentials : null;

    // Badges (idempotent)
    const earned = new Set(all("SELECT badge_id FROM badges WHERE user_id = ?", userId).map((r) => r.badge_id));
    const cardFullCount = get("SELECT COUNT(*) n FROM coins WHERE user_id = ? AND reason = 'card-full'", userId).n;
    const billOnTimeCount = get("SELECT COUNT(*) n FROM coins WHERE user_id = ? AND reason = 'bill'", userId).n;
    const holdingsCount = get("SELECT COUNT(*) n FROM holdings WHERE user_id = ?", userId).n;
    const refunds = get("SELECT COUNT(*) n FROM payments WHERE user_id = ? AND status = 'refunded'", userId).n;
    const qualifies = {
      "first-sweep": sweeps.length > 0,
      "saved-1k": totalSwept >= 1000_00,
      "saved-10k": totalSwept >= 10_000_00,
      "saved-1l": totalSwept >= 1_00_000_00,
      "streak-4": st.weeks >= 4,
      "streak-12": st.weeks >= 12,
      "card-full-3": cardFullCount >= 3,
      "bills-10": billOnTimeCount >= 10,
      "emergency-1": emergencyMonths != null && emergencyMonths >= 1,
      "emergency-6": emergencyMonths != null && emergencyMonths >= 6,
      "first-invest": holdingsCount > 0,
      "dispute-won": refunds > 0,
    };
    const fresh = [];
    for (const b of BADGES) {
      if (qualifies[b.id] && !earned.has(b.id)) {
        run("INSERT OR IGNORE INTO badges (user_id, badge_id, earned_at) VALUES (?, ?, ?)", userId, b.id, now());
        earned.add(b.id);
        fresh.push(b.id);
      }
    }

    // Habits score inputs over the last six months
    const sixMonths = addDays(t, -183);
    const billPays = payments.filter((p) => p.bill_id && p.status === "success" && p.date >= sixMonths);
    const billOnTime = billPays.filter((p) => {
      const b = get("SELECT due_day FROM bills WHERE id = ?", p.bill_id);
      return b && wasOnTime(p.date, b.due_day);
    }).length;
    const overdueNow = bills.filter((b) => b.status.state === "overdue").length;
    const billTotal = billPays.length + overdueNow;
    const pastStatements = all("SELECT * FROM statements WHERE user_id = ? AND due_date < ? AND due_date >= ?", userId, t, sixMonths);
    const fullOnTime = pastStatements.filter((stmt) => {
      const paid = get(
        "SELECT COALESCE(SUM(amount), 0) s FROM payments WHERE card_id = ? AND kind = 'card_bill' AND status = 'success' AND date >= ? AND date <= ?",
        stmt.card_id, stmt.statement_date, stmt.due_date,
      ).s;
      return paid >= stmt.balance;
    }).length;
    const utilizations = cards.map((c) => c.status.utilization);
    const score = habitsScore({
      hasData: billTotal + pastStatements.length + sweeps.length + cards.length > 0,
      billsOnTimeRatio: billTotal ? billOnTime / billTotal : null,
      cardsFullRatio: pastStatements.length ? fullOnTime / pastStatements.length : null,
      utilization: utilizations.length ? utilizations.reduce((a, b) => a + b, 0) / utilizations.length : null,
      emergencyMonths,
      streakWeeks: st.weeks,
    });

    // Average monthly saving over completed months (up to 3) plus this month, for projections.
    const byMonth = {};
    for (const w of sweeps) byMonth[monthOf(w.date)] = (byMonth[monthOf(w.date)] ?? 0) + w.amount;
    const months = Object.keys(byMonth).sort().slice(-3);
    const avgMonthly = months.length ? Math.round(months.reduce((n, m) => n + byMonth[m], 0) / months.length) : 0;

    // Read coins last: challenge awards above may have just added some.
    const balance = coinBalance(userId);
    const xp = xpOf(userId);
    const level = levelFor(xp);

    const paydayDone = Boolean(get("SELECT id FROM pledges WHERE user_id = ? AND reason = 'payday' AND substr(date, 1, 7) = ?", userId, month));
    const scratch = all("SELECT id, reason, created_at FROM scratch_cards WHERE user_id = ? AND revealed = 0 ORDER BY id", userId);
    const purchases = Object.fromEntries(all("SELECT item_id, qty FROM purchases WHERE user_id = ?", userId).map((r) => [r.item_id, r.qty]));

    return {
      today: t,
      user: { id: user.id, name: user.name, phone: user.demo ? null : user.phone, onboarded: Boolean(user.onboarded), demo: Boolean(user.demo) },
      settings: s,
      goals,
      cards,
      bills,
      contacts,
      payments: payments.slice(0, 200),
      awaiting,
      disputes,
      pot: {
        unswept: pledgesOpen.reduce((n, p) => n + p.amount, 0),
        pledges: pledgesOpen.slice(0, 50),
        pendingSweep: pendingSweep ?? null,
        totalSwept,
        monthSwept,
        monthPledged,
        roundupUsed: roundupUsed(userId, month),
        avgMonthly,
        sweeps: sweeps.slice(0, 50),
        paydayDone,
        paydayAmount: paydayAmount(s.salary, { mode: s.paydayMode, percent: s.paydayPercent, fixed: s.paydayFixed }),
      },
      insights: {
        monthSpent: spent.reduce((n, p) => n + p.amount, 0),
        byCategory,
        smallCount: small.length,
        smallTotal: small.reduce((n, p) => n + p.amount, 0),
        emergency,
        emergencyMonths,
      },
      rewards: {
        balance,
        xp,
        level,
        streak: st,
        challenges,
        badges: [...earned],
        freshBadges: fresh,
        scratch,
        purchases,
        owned: [...ownedItems(userId)],
      },
      score,
    };
  }

  return {
    today,
    settingsOf,
    updateSettings,
    completeOnboarding,
    createGoal,
    updateGoal,
    goalWithdraw,
    saveContact,
    deleteContact,
    createCard,
    updateCard,
    setStatement,
    createBill,
    updateBill,
    createPayment,
    settlePayment: (userId, id, status, utr) => tx(db, () => settlePayment(userId, id, status, utr)),
    editPayment,
    importRows,
    pledgeExtra,
    cancelPledge,
    startSweep,
    settleSweep,
    useFreeze,
    revealScratch,
    buy,
    addHolding,
    deleteHolding,
    portfolio,
    summary,
    award,
    grantScratch,
  };
}
