import { addDays, lastMonthly, weekStart } from "../shared/dates.js";
import { cappedRoundUp, guessCategory, istDate, monthOf, stepFor } from "../shared/money.js";
import { dueDateFor } from "../shared/cards.js";
import { unitsFor, navOn } from "../shared/returns.js";
import { tx } from "./db.js";

// Six weeks of believable activity for a salaried 26-year-old in Bengaluru.
const SPENDS = [
  ["Third Wave Coffee", 287, "bank"],
  ["Namma Metro", 46, "bank"],
  ["Swiggy", 438, "card"],
  ["Blinkit", 612, "bank"],
  ["Rapido", 94, "bank"],
  ["Chai Point", 60, "bank"],
  ["Amazon", 1349, "card"],
  ["Zepto", 377, "bank"],
  ["BookMyShow", 520, "card"],
  ["Uber", 263, "bank"],
  ["Apollo Pharmacy", 186, "bank"],
  ["Zomato", 356, "card"],
  ["Local kirana", 143, "bank"],
  ["Indian Oil", 1500, "card"],
  ["Decathlon", 1799, "card"],
];

export async function seedDemo(db, userId, { now = Date.now, mf } = {}) {
  const t = istDate(now());
  const ts = now();
  const run = (sql, ...p) => db.prepare(sql).run(...p);
  const id = (r) => Number(r.lastInsertRowid);

  let fund = null;
  if (mf) {
    try {
      fund = await mf.history(120716); // a Nifty 50 index fund, used only as sample data
    } catch {
      fund = null;
    }
  }

  tx(db, () => {
    const settings = {
      roundupMode: "smart",
      persona: "professional",
      worry: "small-spends",
      roundupStep: 10,
      multiplier: 2,
      roundupOnCard: true,
      monthlyCap: 3000_00,
      sweepThreshold: 100_00,
      destVpa: "aarav.savings@demo",
      destName: "Aarav – savings account",
      destKind: "savings",
      paydayDay: 1,
      paydayMode: "percent",
      paydayPercent: 10,
      salary: 65_000_00,
      essentials: 28_000_00,
      theme: "system",
      projectionRate: 0.1,
    };
    const emergency = id(run("INSERT INTO goals (user_id, name, emoji, kind, target, created_at) VALUES (?, 'Emergency fund', '🛟', 'emergency', ?, ?)", userId, 1_68_000_00, ts - 50 * 864e5));
    const trip = id(run("INSERT INTO goals (user_id, name, emoji, kind, target, created_at) VALUES (?, 'Goa with the gang', '🌴', 'travel', ?, ?)", userId, 25_000_00, ts - 40 * 864e5));
    settings.defaultGoalId = emergency;
    run("UPDATE users SET settings = ? WHERE id = ?", JSON.stringify(settings), userId);

    // Latest statement 11 days ago, due in 9 days: the moment Card Shield matters most.
    const statementDate = addDays(t, -11);
    const statementDay = Number(statementDate.slice(8, 10));
    const dueDay = dayOf(t, 9);
    const card = id(
      run(
        `INSERT INTO cards (user_id, nickname, issuer, last4, network, limit_amount, statement_day, due_day, pay_vpa, rate_bp, statement_date, statement_balance, min_due, created_at)
         VALUES (?, 'Everyday card', 'Demo Bank', '4821', 'rupay', ?, ?, ?, 'card4821@demo', 375, ?, ?, ?, ?)`,
        userId, 1_50_000_00, statementDay, dueDay, statementDate, 18_640_00, 932_00, ts - 50 * 864e5,
      ),
    );
    run(
      "INSERT INTO statements (user_id, card_id, statement_date, balance, min_due, due_date) VALUES (?, ?, ?, ?, ?, ?)",
      userId, card, statementDate, 18_640_00, 932_00, dueDateFor(statementDate, dueDay),
    );

    const created = addDays(t, -50);
    const bill = (name, type, vpa, dueDay, amount) =>
      id(run(
        "INSERT INTO bills (user_id, name, type, payee_vpa, payee_name, due_day, typical_amount, remind_days, created_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 3, ?, ?)",
        userId, name, type, vpa, name, dueDay, amount, created, ts - 50 * 864e5,
      ));
    const rent = bill("Rent – Mrs. Rao", "rent", "landlord.rao@demo", 5, 18_000_00);
    const power = bill("BESCOM electricity", "electricity", "bescom.bill@demo", dayOf(t, 4), 1_240_00);
    const net = bill("ACT Fibernet", "broadband", "act.fibernet@demo", 20, 799_00);

    run("INSERT INTO contacts (user_id, name, vpa, created_at) VALUES (?, 'Riya (flatmate)', 'riya.k@demo', ?)", userId, ts);
    run("INSERT INTO contacts (user_id, name, vpa, created_at) VALUES (?, 'Amma', 'amma.home@demo', ?)", userId, ts);

    const pay = (date, kind, name, vpa, amount, instrument, extra = {}) => {
      const pid = id(run(
        `INSERT INTO payments (user_id, kind, source, payee_name, payee_vpa, amount, category, instrument, card_id, bill_id, status, utr, date, refund_date, created_at, updated_at)
         VALUES (?, ?, 'rove', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        userId, kind, name, vpa, amount, extra.category ?? guessCategory(name), instrument, instrument === "card" || kind === "card_bill" ? card : null,
        extra.billId ?? null, extra.status ?? "success", extra.utr ?? "", date, extra.refund ?? null,
        Date.parse(date) + 9 * 3600e3, Date.parse(date) + 9 * 3600e3,
      ));
      return pid;
    };

    // Round-ups pledged on each spend, swept every Sunday into the emergency fund.
    const used = {};
    let open = [];
    for (let d = 42; d >= 1; d -= 1) {
      const date = addDays(t, -d);
      const n = (d * 7) % 3 === 0 ? 2 : 1;
      for (let k = 0; k < n; k += 1) {
        const [name, base, instrument] = SPENDS[(d * 3 + k * 5) % SPENDS.length];
        const amount = base * 100 + ((d * 37 + k * 11) % 9) * 100 + ((d + k) % 4 === 0 ? 50 : 0);
        const pid = pay(date, "merchant", name, `${name.toLowerCase().replace(/[^a-z]/g, "")}@demo`, amount, instrument);
        const m = monthOf(date);
        const r = cappedRoundUp(amount, { step: stepFor(amount, { roundupMode: "smart", persona: "professional" }), multiplier: 2, monthlyCap: 3000_00, usedThisMonth: used[m] ?? 0 });
        if (r > 0) {
          used[m] = (used[m] ?? 0) + r;
          const pl = id(run("INSERT INTO pledges (user_id, payment_id, reason, amount, date, created_at) VALUES (?, ?, 'roundup', ?, ?, ?)", userId, pid, r, date, Date.parse(date)));
          run("UPDATE payments SET roundup = ? WHERE id = ?", r, pid);
          open.push([pl, r]);
          run("INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, 2, 'roundup', ?, ?, ?)", userId, String(pid), date, Date.parse(date));
        }
      }
      // Payday pledge on the 1st.
      // This month's payday saving is left in the pot, so the sample always has something to move.
      if (date.endsWith("-01")) {
        const pl = id(run("INSERT INTO pledges (user_id, reason, amount, date, created_at) VALUES (?, 'payday', ?, ?, ?)", userId, 6_500_00, date, Date.parse(date)));
        if (monthOf(date) !== monthOf(t)) open.push([pl, 6_500_00]);
      }
      // Every past Sunday is a saving day, which keeps the weekly streak unbroken up to today.
      const isSunday = weekStart(date) === addDays(date, -6);
      if (isSunday && open.length) {
        const total = open.reduce((s, [, a]) => s + a, 0);
        const goal = d > 20 ? emergency : trip;
        const sw = id(run(
          "INSERT INTO sweeps (user_id, amount, dest_vpa, dest_name, goal_id, status, date, created_at, updated_at) VALUES (?, ?, 'aarav.savings@demo', 'Aarav – savings account', ?, 'success', ?, ?, ?)",
          userId, total, goal, date, Date.parse(date), Date.parse(date),
        ));
        for (const [pl] of open) run("UPDATE pledges SET sweep_id = ? WHERE id = ?", sw, pl);
        run("INSERT INTO goal_entries (user_id, goal_id, sweep_id, amount, note, date, created_at) VALUES (?, ?, ?, ?, 'Moved to savings', ?, ?)", userId, goal, sw, total, date, Date.parse(date));
        run("INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, ?, 'sweep', ?, ?, ?)", userId, Math.min(500, Math.floor(total / 1000)), String(sw), date, Date.parse(date));
        run("INSERT OR IGNORE INTO scratch_cards (user_id, reason, ref, coins, revealed, created_at) VALUES (?, 'sweep', ?, 25, 1, ?)", userId, String(sw), Date.parse(date));
        open = [];
      }
    }
    // Opening balance from before the visible history.
    run("INSERT INTO goal_entries (user_id, goal_id, amount, note, date, created_at) VALUES (?, ?, ?, 'Opening balance', ?, ?)", userId, emergency, 31_500_00, addDays(t, -50), ts - 50 * 864e5);

    // Bills paid last cycle on time.
    const lastRent = lastMonthly(addDays(t, -1), 5);
    pay(addDays(lastRent, -1), "bill", "Rent – Mrs. Rao", "landlord.rao@demo", 18_000_00, "bank", { billId: rent, category: "rent" });
    run("INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, 25, 'bill', ?, ?, ?)", userId, `${rent}:${lastRent}`, lastRent, ts);
    const lastNet = lastMonthly(addDays(t, -1), 20);
    pay(addDays(lastNet, -2), "bill", "ACT Fibernet", "act.fibernet@demo", 799_00, "bank", { billId: net, category: "bills" });
    run("INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, 25, 'bill', ?, ?, ?)", userId, `${net}:${lastNet}`, lastNet, ts);
    // Electricity was paid last cycle; this cycle is due in four days and shows under "Due soon".
    const powerDay = dayOf(t, 4);
    const lastPower = lastMonthly(addDays(t, -1), powerDay);
    pay(addDays(lastPower, -1), "bill", "BESCOM electricity", "bescom.bill@demo", 1_187_00, "bank", { billId: power, category: "bills" });

    // A failed UPI payment where money was debited and hasn't come back.
    pay(addDays(t, -3), "p2p", "Riya (flatmate)", "riya.k@demo", 2_350_00, "bank", { status: "debited_failed", utr: "426817390215", category: "people" });

    // A few challenge and level coins earned along the way.
    run("INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, 60, 'challenge', ?, ?, ?)", userId, `${weekStart(addDays(t, -7))}:sweeps-2`, addDays(t, -7), ts);
    run("INSERT OR IGNORE INTO scratch_cards (user_id, reason, ref, coins, created_at) VALUES (?, 'welcome', 'demo', 100, ?)", userId, ts);

    if (fund) {
      const buy = addDays(t, -400);
      const row = navOn(fund.history, buy);
      if (row) {
        run(
          "INSERT INTO holdings (user_id, scheme_code, scheme_name, units, invested, buy_date, buy_nav, goal_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)",
          userId, fund.code, fund.name, unitsFor(20_000_00, row.nav), 20_000_00, row.date, row.nav, ts,
        );
        run("INSERT OR IGNORE INTO coins (user_id, delta, reason, ref, date, created_at) VALUES (?, 150, 'first-invest', '1', ?, ?)", userId, t, ts);
      }
    }
  });
}

function dayOf(today, ahead) {
  return Number(addDays(today, ahead).slice(8, 10));
}

