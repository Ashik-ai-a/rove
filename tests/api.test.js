import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";

// A fixed clock: Sunday 4 Oct 2026, 10:00 IST.
const NOW = Date.parse("2026-10-04T04:30:00Z");

const NAV = {
  meta: { scheme_name: "Test Nifty 50 Index Fund - Direct Plan - Growth", fund_house: "Test MF", scheme_category: "Index Funds" },
  data: [
    { date: "01-10-2026", nav: "121.0000" },
    { date: "01-10-2025", nav: "110.0000" },
    { date: "01-10-2024", nav: "100.0000" },
  ],
};
const fakeFetch = async (url) => {
  const u = String(url);
  if (u.includes("/search")) return new Response(JSON.stringify([{ schemeCode: 999, schemeName: "Test Nifty 50 Index Fund - Direct Plan - Growth" }]), { status: 200 });
  if (u.endsWith("/999")) return new Response(JSON.stringify(NAV), { status: 200 });
  return new Response("{}", { status: 404 });
};

async function start(opts = {}) {
  let clock = NOW;
  const { server } = createApp({ fetchImpl: fakeFetch, now: () => clock, random: () => 0, ...opts });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const client = () => {
    let cookie = "";
    const call = async (method, path, body, headers = {}) => {
      const res = await fetch(base + path, {
        method,
        headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}), ...(method !== "GET" ? { "x-rove": "1" } : {}), cookie, ...headers },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const set = res.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0];
      const text = await res.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
      return { status: res.status, data, headers: res.headers };
    };
    return call;
  };
  return { server, base, client, advance: (ms) => (clock += ms), close: () => new Promise((r) => server.close(r)) };
}

async function onboarded(app, phone = "9876501234") {
  const call = app.client();
  assert.equal((await call("POST", "/api/auth/register", { phone, name: "Asha", pin: "482913" })).status, 201);
  const ob = await call("POST", "/api/me/onboarding", {
    settings: { destVpa: "asha.save@okaxis", destName: "Savings", roundupStep: 10, multiplier: 1 },
    goal: { name: "Emergency", emoji: "🛟", kind: "emergency", target: 1_00_000_00 },
  });
  assert.equal(ob.status, 200, JSON.stringify(ob.data));
  return call;
}

test("accounts: weak PINs, duplicates, login lockout, logout", async () => {
  const app = await start();
  try {
    const call = app.client();
    assert.equal((await call("POST", "/api/auth/register", { phone: "9876501234", name: "A", pin: "123456" })).status, 400);
    assert.equal((await call("POST", "/api/auth/register", { phone: "1234567890", name: "A", pin: "482913" })).status, 400);
    assert.equal((await call("POST", "/api/auth/register", { phone: "+91 98765 01234", name: "A", pin: "482913" })).status, 201);
    assert.equal((await call("GET", "/api/me")).status, 200);
    assert.equal((await app.client()("POST", "/api/auth/register", { phone: "9876501234", name: "B", pin: "482913" })).status, 409);

    const other = app.client();
    for (let i = 0; i < 4; i += 1) assert.equal((await other("POST", "/api/auth/login", { phone: "9876501234", pin: "000111" })).status, 401);
    const locked = await other("POST", "/api/auth/login", { phone: "9876501234", pin: "000111" });
    assert.match(locked.data.error, /Locked/);
    assert.equal((await other("POST", "/api/auth/login", { phone: "9876501234", pin: "482913" })).status, 429);
    app.advance(16 * 60_000);
    assert.equal((await other("POST", "/api/auth/login", { phone: "9876501234", pin: "482913" })).status, 200);

    assert.equal((await call("POST", "/api/auth/logout", {})).status, 200);
    assert.equal((await call("GET", "/api/me")).status, 401);
  } finally {
    await app.close();
  }
});

test("security: CSRF header, cross-origin, auth required, no full card numbers", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const noHeader = await fetch(`${app.base}/api/goals`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    assert.equal(noHeader.status, 403);
    const cross = await call("POST", "/api/goals", {}, { origin: "https://evil.example" });
    assert.equal(cross.status, 403);
    assert.equal((await app.client()("GET", "/api/me")).status, 401);
    const full = await call("POST", "/api/cards", { nickname: "X", issuer: "4111 1111 1111 1111", last4: "1111", network: "visa", limit: 1_00_000_00, statementDay: 1, dueDay: 20 });
    assert.equal(full.status, 400);
    assert.match(full.data.error, /full card number/);
  } finally {
    await app.close();
  }
});

test("the core loop: pay → round-up → move to savings → goal, coins, streak, badge", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const p = await call("POST", "/api/payments", { kind: "merchant", payeeVpa: "chai@ybl", payeeName: "Chai", amount: 34700 });
    assert.equal(p.status, 200);
    assert.equal(p.data.upiLink, "upi://pay?pa=chai@ybl&pn=Chai&am=347&cu=INR");
    // Nothing counts until the user confirms.
    let me = (await call("GET", "/api/me")).data;
    assert.equal(me.pot.unswept, 0);
    assert.equal(me.awaiting.length, 1);

    const ok = await call("POST", `/api/payments/${p.data.id}/status`, { status: "success", utr: "426817390215" });
    assert.deepEqual(ok.data, { roundup: 300, coins: 2 });
    assert.equal((await call("POST", `/api/payments/${p.data.id}/status`, { status: "pending" })).status, 400);

    await call("POST", "/api/pledges", { amount: 5000_00, reason: "payday" });
    assert.equal((await call("POST", "/api/pledges", { amount: 100_00, reason: "payday" })).status, 400);

    const sweep = await call("POST", "/api/sweeps", {});
    assert.equal(sweep.data.amount, 5003_00);
    assert.match(sweep.data.upiLink, /pa=asha.save@okaxis.*am=5003/);
    me = (await call("GET", "/api/me")).data;
    assert.equal(me.pot.unswept, 0, "pledges are locked to the open transfer");
    assert.ok(me.pot.pendingSweep);

    const done = await call("POST", `/api/sweeps/${sweep.data.id}/status`, { status: "success" });
    assert.equal(done.data.streak, 1);
    me = (await call("GET", "/api/me")).data;
    assert.equal(me.goals[0].balance, 5003_00);
    assert.equal(me.pot.totalSwept, 5003_00);
    assert.ok(me.rewards.badges.includes("first-sweep"));
    assert.ok(me.rewards.badges.includes("saved-1k"));
    assert.equal(me.rewards.scratch.length, 1);
    const coinsBefore = me.rewards.balance;
    const s = await call("POST", `/api/scratch/${me.rewards.scratch[0].id}`);
    assert.equal(s.data.coins, 10); // random() = 0 → first row of the published table
    await call("POST", `/api/scratch/${me.rewards.scratch[0].id}`); // idempotent
    me = (await call("GET", "/api/me")).data;
    assert.equal(me.rewards.balance, coinsBefore + 10);

    // A swept payment can no longer be "un-paid".
    assert.equal((await call("POST", `/api/payments/${p.data.id}/status`, { status: "failed" })).status, 400);
  } finally {
    await app.close();
  }
});

test("failed sweeps release the money back to the pot", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    await call("POST", "/api/pledges", { amount: 250_00 });
    const sw = await call("POST", "/api/sweeps", {});
    await call("POST", `/api/sweeps/${sw.data.id}/status`, { status: "failed" });
    const me = (await call("GET", "/api/me")).data;
    assert.equal(me.pot.unswept, 250_00);
    assert.equal(me.goals[0].balance, 0);
  } finally {
    await app.close();
  }
});

test("card shield: card spends, statement, pay in full reward", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const card = await call("POST", "/api/cards", { nickname: "Daily", issuer: "Bank", last4: "4821", network: "rupay", limit: 1_00_000_00, statementDay: 25, dueDay: 14, payVpa: "cc4821@bank" });
    const spend = await call("POST", "/api/payments", { kind: "merchant", payeeVpa: "shop@ybl", amount: 1234_00, instrument: "card", cardId: card.data.id });
    await call("POST", `/api/payments/${spend.data.id}/status`, { status: "success" });
    assert.equal((await call("PUT", `/api/cards/${card.data.id}/statement`, { statementDate: "2026-10-05", balance: 100, minDue: 0 })).status, 400, "future statement");
    assert.equal((await call("PUT", `/api/cards/${card.data.id}/statement`, { statementDate: "2026-09-25", balance: 15_000_00, minDue: 750_00 })).status, 200);
    let me = (await call("GET", "/api/me")).data;
    const c = me.cards[0];
    assert.equal(c.status.dueDate, "2026-10-14");
    assert.equal(c.status.remaining, 15_000_00);
    assert.equal(c.status.unbilled, 1234_00);
    assert.ok(c.carryCost > 0);

    const pay = await call("POST", "/api/payments", { kind: "card_bill", cardId: card.data.id, amount: 15_000_00 });
    assert.match(pay.data.upiLink, /pa=cc4821@bank/);
    const res = await call("POST", `/api/payments/${pay.data.id}/status`, { status: "success" });
    assert.equal(res.data.roundup, 0, "paying your own card isn't spending");
    assert.equal(res.data.coins, 100);
    me = (await call("GET", "/api/me")).data;
    assert.equal(me.cards[0].status.state, "paid-full");
    assert.equal(me.insights.monthSpent, 1234_00);
  } finally {
    await app.close();
  }
});

test("bills: on-time payment earns coins once; manual logging works", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const bill = await call("POST", "/api/bills", { name: "Power", type: "electricity", dueDay: 8, typicalAmount: 1200_00, payeeVpa: "power@bank" });
    let me = (await call("GET", "/api/me")).data;
    assert.equal(me.bills[0].status.state, "upcoming");
    const p = await call("POST", "/api/payments", { kind: "bill", billId: bill.data.id, amount: 1187_00, source: "manual" });
    assert.equal(p.data.coins, 25 + 2);
    me = (await call("GET", "/api/me")).data;
    assert.equal(me.bills[0].status.state, "paid");
    const p2 = await call("POST", "/api/payments", { kind: "bill", billId: bill.data.id, amount: 13_00, source: "manual" });
    assert.equal(p2.data.coins, 2, "same cycle can't be rewarded twice");
    const ics = await call("GET", "/api/calendar.ics");
    assert.match(ics.headers.get("content-type"), /text\/calendar/);
    assert.match(ics.data, /SUMMARY:Pay Power/);
  } finally {
    await app.close();
  }
});

test("failed-debit tracking and refunds", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const p = await call("POST", "/api/payments", { kind: "p2p", payeeVpa: "friend@okhdfc", amount: 2000_00 });
    await call("POST", `/api/payments/${p.data.id}/status`, { status: "debited_failed", utr: "426817390215" });
    app.advance(4 * 86_400_000);
    let me = (await call("GET", "/api/me")).data;
    assert.equal(me.disputes[0].dispute.lateDays, 3);
    assert.equal(me.disputes[0].dispute.compensationDue, 300_00);
    assert.equal(me.pot.unswept, 0, "no round-up on a failed payment");
    const r = await call("POST", `/api/payments/${p.data.id}/status`, { status: "refunded" });
    assert.equal(r.data.coins, 30);
    me = (await call("GET", "/api/me")).data;
    assert.ok(me.rewards.badges.includes("dispute-won"));
  } finally {
    await app.close();
  }
});

test("statement import de-duplicates and rounds up recent spends", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const rows = [
      { date: "2026-10-01", description: "Swiggy", amount: 345_00, seq: 0 },
      { date: "2026-10-01", description: "Swiggy", amount: 345_00, seq: 1 },
      { date: "2026-06-01", description: "Old", amount: 99_00, seq: 0 },
    ];
    const a = await call("POST", "/api/import", { rows, roundups: true });
    assert.deepEqual(a.data, { added: 3, skipped: 0, pledged: 1000 });
    const b = await call("POST", "/api/import", { rows, roundups: true });
    assert.deepEqual(b.data, { added: 0, skipped: 3, pledged: 0 });
  } finally {
    await app.close();
  }
});

test("users can't see or touch each other's data", async () => {
  const app = await start();
  try {
    const asha = await onboarded(app, "9876501234");
    const ravi = await onboarded(app, "9123456780");
    const goal = (await asha("GET", "/api/me")).data.goals[0];
    assert.equal((await ravi("PATCH", `/api/goals/${goal.id}`, { name: "Mine now" })).status, 404);
    const p = await asha("POST", "/api/payments", { kind: "p2p", payeeVpa: "x@ybl", amount: 100_00 });
    assert.equal((await ravi("POST", `/api/payments/${p.data.id}/status`, { status: "success" })).status, 404);
    assert.equal((await ravi("POST", "/api/sweeps", { goalId: goal.id })).status, 400);
  } finally {
    await app.close();
  }
});

test("investments use real NAV maths; store and themes respect coins", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const search = await call("GET", "/api/funds/search?q=nifty%2050");
    assert.equal(search.data.results[0].code, 999);
    const fund = await call("GET", "/api/funds/999");
    assert.ok(Math.abs(fund.data.returns.y1 - 0.1) < 1e-9);
    const h = await call("POST", "/api/holdings", { schemeCode: 999, amount: 11_000_00, date: "2025-10-01" });
    assert.equal(h.data.nav, 110);
    const pf = await call("GET", "/api/portfolio");
    assert.equal(pf.data.value, 12_100_00);
    assert.equal((await call("POST", "/api/store/theme-gold")).status, 400, "level-locked");
    assert.equal((await call("PATCH", "/api/me/settings", { theme: "sunset" })).status, 400, "not owned");
    const me = (await call("GET", "/api/me")).data;
    assert.equal(me.rewards.balance, 150, "first investment bonus");
    assert.equal((await call("POST", "/api/store/freeze")).status, 400, "not enough coins");
  } finally {
    await app.close();
  }
});

test("sample account is seeded, logged in and throwaway", async () => {
  const app = await start();
  try {
    const call = app.client();
    assert.equal((await call("POST", "/api/auth/demo", {})).status, 201);
    const me = (await call("GET", "/api/me")).data;
    assert.ok(me.user.demo);
    assert.equal(me.user.phone, null);
    assert.ok(me.goals.length >= 2);
    assert.ok(me.pot.totalSwept > 0);
    assert.equal(me.rewards.freshBadges.length, 0);
    assert.equal(me.disputes.length, 1);
  } finally {
    await app.close();
  }
});

test("data export and account deletion", async () => {
  const app = await start();
  try {
    const call = await onboarded(app);
    const ex = await call("GET", "/api/me/export");
    assert.equal(ex.data.profile.phone, "9876501234");
    assert.ok(!JSON.stringify(ex.data).includes("pin_hash"));
    assert.equal((await call("DELETE", "/api/me")).status, 200);
    assert.equal((await call("GET", "/api/me")).status, 401);
    assert.equal((await app.client()("POST", "/api/auth/login", { phone: "9876501234", pin: "482913" })).status, 401);
  } finally {
    await app.close();
  }
});
