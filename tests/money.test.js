import test from "node:test";
import assert from "node:assert/strict";
import { cappedRoundUp, guessCategory, money, parseRupees, paydayAmount, roundUp, stepFor } from "../shared/money.js";
import { addMonths, lastMonthly, nextMonthly, weekStart, diffDays } from "../shared/dates.js";
import { cardStatus, dueDateFor, minimumDueTrap, oneMonthCarryCost, utilizationBand } from "../shared/cards.js";
import { billStatus, billsToIcs, cycleFor, wasOnTime } from "../shared/bills.js";
import { disputeStatus } from "../shared/disputes.js";
import { drawScratch, habitsScore, levelFor, streakFrom, weeklyChallenges, SCRATCH_TABLE } from "../shared/rewards.js";
import { cagr, futureValue, realValue, unitsFor, valueOf } from "../shared/returns.js";
import { appLink, buildUpiLink, isVpa, parseUpiQr } from "../shared/upi.js";
import { parseCsv, parseStatement, parseStatementDate } from "../shared/statement.js";

test("round-ups never invent money on exact amounts", () => {
  assert.equal(roundUp(34700, 10), 300);
  assert.equal(roundUp(34750, 10), 250);
  assert.equal(roundUp(35000, 10), 0);
  assert.equal(roundUp(34700, 100), 5300);
  assert.equal(roundUp(34700, 10, 3), 900);
  assert.equal(roundUp(0, 10), 0);
  assert.equal(roundUp(-500, 10), 0);
});

test("smart round-ups scale with the person and the payment", () => {
  const smart = (persona) => ({ roundupMode: "smart", persona });
  assert.equal(stepFor(34700, smart("student")), 10);
  assert.equal(stepFor(124500, smart("student")), 100);
  assert.equal(stepFor(34700, smart("professional")), 10);
  assert.equal(stepFor(245000, smart("professional")), 100);
  assert.equal(stepFor(1860000, smart("professional")), 500);
  assert.equal(stepFor(34700, smart("business")), 100);
  assert.equal(stepFor(1860000, smart("business")), 1000);
  assert.equal(stepFor(34700, smart("hni")), 100);
  assert.equal(stepFor(245000, smart("hni")), 1000);
  assert.equal(stepFor(47_500_00, smart("hni")), 10_000);
  // A ₹350 coffee rounds up ₹50 for an HNI — never a ₹9,650 "round-up".
  assert.equal(roundUp(35000, stepFor(35000, smart("hni"))), 5000);
  assert.equal(roundUp(34700, stepFor(34700, smart("hni"))), 5300);
  assert.equal(stepFor(34700, { roundupMode: "fixed", roundupStep: 500 }), 500);
});

test("monthly cap limits round-ups", () => {
  assert.equal(cappedRoundUp(34700, { step: 10, multiplier: 1, monthlyCap: 1000, usedThisMonth: 900 }), 100);
  assert.equal(cappedRoundUp(34700, { step: 10, multiplier: 1, monthlyCap: 1000, usedThisMonth: 1000 }), 0);
  assert.equal(cappedRoundUp(34700, { step: 10, multiplier: 1, monthlyCap: 0, usedThisMonth: 99999 }), 300);
});

test("rupee parsing and display", () => {
  assert.equal(parseRupees("1,234.5"), 123450);
  assert.equal(parseRupees("₹ 99"), 9900);
  assert.equal(parseRupees("12.345"), null);
  assert.equal(parseRupees("abc"), null);
  assert.equal(money(250), "₹2.50");
  assert.equal(money(1_00_000_00), "₹1,00,000");
  assert.equal(paydayAmount(65_000_00, { mode: "percent", percent: 10 }), 6_500_00);
  assert.equal(paydayAmount(0, { mode: "fixed", fixed: 2000_00 }), 2000_00);
});

test("category guesses", () => {
  assert.equal(guessCategory("SWIGGY BANGALORE"), "food");
  assert.equal(guessCategory("UPI/rapido"), "transport");
  assert.equal(guessCategory("Random person"), "other");
});

test("calendar helpers clamp to month length", () => {
  assert.equal(nextMonthly("2026-02-10", 31), "2026-02-28");
  assert.equal(nextMonthly("2026-01-31", 31), "2026-01-31");
  assert.equal(lastMonthly("2026-03-05", 20), "2026-02-20");
  assert.equal(addMonths("2026-01-31", 1, 31), "2026-02-28");
  assert.equal(weekStart("2026-10-04"), "2026-09-28");
  assert.equal(diffDays("2026-10-04", "2026-09-28"), 6);
});

test("card due dates and status", () => {
  assert.equal(dueDateFor("2026-09-15", 5), "2026-10-05");
  assert.equal(dueDateFor("2026-09-05", 25), "2026-09-25");
  const card = { id: 1, limit_amount: 100_000_00, due_day: 5, statement_date: "2026-09-15", statement_balance: 20_000_00, min_due: 1000_00 };
  const pays = [
    { card_id: 1, instrument: "card", status: "success", kind: "merchant", amount: 5_000_00, date: "2026-09-20" },
    { card_id: 1, instrument: "bank", status: "success", kind: "card_bill", amount: 8_000_00, date: "2026-09-25" },
  ];
  const s = cardStatus(card, pays, "2026-10-01");
  assert.equal(s.unbilled, 5_000_00);
  assert.equal(s.remaining, 12_000_00);
  assert.equal(s.state, "partly-paid"); // more than the minimum, less than in full
  assert.equal(cardStatus(card, pays.slice(0, 1), "2026-10-01").state, "due-soon");
  assert.equal(s.shieldTarget, 17_000_00);
  const paid = cardStatus(card, [...pays, { card_id: 1, status: "success", kind: "card_bill", amount: 12_000_00, date: "2026-09-30" }], "2026-10-01");
  assert.equal(paid.state, "paid-full");
  assert.equal(cardStatus(card, [], "2026-10-07").state, "overdue");
  assert.equal(utilizationBand(0.25).id, "good");
});

test("minimum-due trap is expensive", () => {
  const t = minimumDueTrap(20_000_00);
  assert.ok(t.cleared);
  assert.ok(t.months > 100, `took ${t.months} months`);
  assert.ok(t.interestPaid > 20_000_00);
  // 3.75% + 18% GST on ₹10,000
  assert.equal(oneMonthCarryCost(10_000_00), 375_00 + 67_50);
});

test("bill cycles: on-time, late and overdue", () => {
  const bill = { id: 7, due_day: 10, created_date: "2026-08-01", remind_days: 3 };
  assert.equal(cycleFor("2026-09-08", 10), "2026-09-10");
  assert.equal(cycleFor("2026-09-15", 10), "2026-09-10");
  assert.ok(wasOnTime("2026-09-10", 10));
  assert.ok(!wasOnTime("2026-09-12", 10));
  assert.equal(billStatus(bill, [], "2026-09-12").state, "overdue");
  assert.equal(billStatus(bill, [{ bill_id: 7, status: "success", date: "2026-09-09" }], "2026-09-12").state, "upcoming");
  const fresh = { ...bill, created_date: "2026-08-15" };
  assert.equal(billStatus(fresh, [{ bill_id: 7, status: "success", date: "2026-09-08" }], "2026-09-09").state, "paid");
  // The August cycle of a bill added on 1 Aug was never paid.
  assert.equal(billStatus(bill, [{ bill_id: 7, status: "success", date: "2026-09-08" }], "2026-09-09").state, "overdue");
  // A bill added after its due date isn't overdue for that past cycle.
  assert.equal(billStatus({ ...bill, created_date: "2026-09-11" }, [], "2026-09-12").state, "upcoming");
  const ics = billsToIcs([{ uid: "b1", title: "Pay rent; now", dueDate: "2026-10-31", dueDay: 31 }], "20261001T000000Z");
  assert.match(ics, /BYMONTHDAY=28,29,30,31;BYSETPOS=-1/);
  assert.match(ics, /SUMMARY:Pay rent\\; now/);
  assert.match(ics, /\r\n$/);
});

test("failed UPI debits follow the RBI T+1 rule", () => {
  const d = disputeStatus({ date: "2026-10-01" }, "2026-10-02");
  assert.equal(d.deadline, "2026-10-02");
  assert.ok(d.withinTat);
  assert.equal(d.compensationDue, 0);
  const late = disputeStatus({ date: "2026-10-01" }, "2026-10-05");
  assert.equal(late.lateDays, 3);
  assert.equal(late.compensationDue, 300_00);
  const resolved = disputeStatus({ date: "2026-10-01", refund_date: "2026-10-03" }, "2026-10-20");
  assert.equal(resolved.compensationDue, 100_00);
  assert.ok(resolved.resolved);
});

test("rewards: levels, scratch odds, streaks, challenges", () => {
  assert.equal(levelFor(0).id, "spark");
  assert.equal(levelFor(1500).id, "builder");
  assert.equal(levelFor(99_999).next, null);
  assert.equal(drawScratch(0), 10);
  assert.equal(drawScratch(0.9999), 500);
  assert.equal(SCRATCH_TABLE.reduce((n, r) => n + r.weight, 0), 100);
  const prev = (w) => {
    const d = new Date(`${w}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 7);
    return d.toISOString().slice(0, 10);
  };
  assert.deepEqual(streakFrom(["2026-09-28", "2026-09-21"], "2026-09-28", prev), { weeks: 2, activeThisWeek: true });
  // Not saved yet this week: the streak from last week still counts.
  assert.equal(streakFrom(["2026-09-21", "2026-09-14"], "2026-09-28", prev).weeks, 2);
  assert.equal(streakFrom(["2026-09-14"], "2026-09-28", prev).weeks, 0);
  assert.equal(streakFrom(["2026-09-14"], "2026-09-28", prev, new Set(["2026-09-21"])).weeks, 2);
  const a = weeklyChallenges("2026-09-28");
  assert.equal(a.length, 3);
  assert.deepEqual(a, weeklyChallenges("2026-09-28"));
  assert.equal(new Set(a.map((c) => c.metric)).size, 3);
  assert.equal(habitsScore({ hasData: false }), null);
  const best = habitsScore({ hasData: true, billsOnTimeRatio: 1, cardsFullRatio: 1, utilization: 0.05, emergencyMonths: 6, streakWeeks: 8 });
  assert.equal(best.score, 900);
});

test("fund maths", () => {
  const history = [
    { date: "2026-10-01", nav: 121 },
    { date: "2025-10-01", nav: 110 },
    { date: "2024-10-01", nav: 100 },
  ];
  assert.ok(Math.abs(cagr(history, 1) - 0.1) < 1e-9);
  assert.ok(Math.abs(cagr(history, 2) - 0.1) < 1e-9);
  assert.equal(cagr(history, 5), null);
  assert.equal(futureValue({ monthly: 1000_00, years: 1, rate: 0 }), 12_000_00);
  assert.ok(futureValue({ monthly: 1000_00, years: 10, rate: 0.1 }) > 1000_00 * 120);
  assert.equal(realValue(110_00, 1, 0.1), 100_00);
  const units = unitsFor(10_000_00, 157.8901);
  assert.ok(Math.abs(valueOf(units, 157.8901) - 10_000_00) < 2);
});

test("UPI QR parsing keeps merchant fields and rejects tricks", () => {
  const q = parseUpiQr("upi://pay?pa=shop@ybl&pn=Corner%20Shop&mc=5411&tr=X1&am=12.50&cu=INR");
  assert.equal(q.vpa, "shop@ybl");
  assert.equal(q.amount, 1250);
  assert.ok(q.merchant);
  assert.throws(() => parseUpiQr("https://evil.example/pay"), /UPI/);
  assert.throws(() => parseUpiQr("upi://pay?pa=a@b&pa=c@d"), /repeats/);
  assert.throws(() => parseUpiQr("upi://pay?pa=shop@ybl&cu=USD"), /rupee/);
  assert.throws(() => parseUpiQr("upi://pay?pa=shop@ybl‮"), /hidden/);
  assert.ok(isVpa("98765.43210@paytm"));
  assert.ok(!isVpa("not a vpa"));
  const link = buildUpiLink({ vpa: "a.b@okaxis", name: "A B", amount: 34750, note: "Rent" });
  assert.equal(link, "upi://pay?pa=a.b@okaxis&pn=A%20B&am=347.50&cu=INR&tn=Rent");
  const merchant = buildUpiLink({ raw: "upi://pay?pa=shop@ybl&pn=Shop&mc=5411&tr=X1&sign=abc", amount: 9900 });
  assert.match(merchant, /mc=5411&tr=X1&sign=abc&am=99&cu=INR/);
  assert.ok(appLink(link, "phonepe").startsWith("phonepe://pay?"));
});

test("bank statements in common Indian formats", () => {
  assert.deepEqual(parseCsv('a,"b, c","d ""q"""\r\n1,2,3'), [["a", "b, c", 'd "q"'], ["1", "2", "3"]]);
  assert.equal(parseStatementDate("05/09/2026"), "2026-09-05");
  assert.equal(parseStatementDate("05-Sep-2026"), "2026-09-05");
  assert.equal(parseStatementDate("5 Sep 26"), "2026-09-05");
  assert.equal(parseStatementDate("31/02/2026"), null);
  const hdfc = `Statement of account\nDate,Narration,Chq./Ref.No.,Value Dt,Withdrawal Amt.,Deposit Amt.,Closing Balance\n01/09/26,UPI-SWIGGY-swiggy@icici,123,01/09/26,"1,234.50",,50000\n02/09/26,SALARY,,02/09/26,,65000.00,115000\n02/09/26,UPI-SWIGGY-swiggy@icici,124,02/09/26,"1,234.50",,113765.5\n02/09/26,UPI-SWIGGY-swiggy@icici,125,02/09/26,"1,234.50",,112531`;
  const r = parseStatement(hdfc);
  assert.equal(r.rows.length, 3);
  assert.equal(r.rows[0].amount, 123450);
  assert.deepEqual(r.rows.map((x) => x.seq), [0, 0, 1]);
  const signed = parseStatement("Txn Date,Description,Amount,Dr/Cr\n2026-09-01,Metro,40,DR\n2026-09-02,Refund,99,CR");
  assert.equal(signed.rows.length, 1);
  assert.throws(() => parseStatement("foo,bar\n1,2"), /columns/);
});
