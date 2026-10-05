import { ScanLine, AtSign, Receipt, CreditCard, PlusCircle, ArrowRight, AlertTriangle, Clock, CalendarClock, Flame, ChevronRight } from "../icons.jsx";
import { CATEGORIES, categoryOf, money } from "../../shared/money.js";
import { billType } from "../../shared/bills.js";
import { prettyDate } from "../../shared/dates.js";
import { scoreBand } from "../../shared/rewards.js";
import { Bar, Coin, Emoji, Money, Ring } from "../ui.jsx";
import { toneColor } from "../glyphs.jsx";

export function dueLabel(days) {
  if (days < 0) return `${-days} day${days === -1 ? "" : "s"} overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

export function PaymentRow({ p, onClick }) {
  const cat = categoryOf(p.category);
  const statusTag = {
    initiated: <span className="tag tag-warn">Confirm</span>,
    pending: <span className="tag tag-warn">Pending</span>,
    failed: <span className="tag">Failed</span>,
    abandoned: <span className="tag">Not completed</span>,
    debited_failed: <span className="tag tag-bad">Refund due</span>,
    refunded: <span className="tag tag-good">Refunded</span>,
  }[p.status];
  return (
    <button className="list-item" onClick={onClick}>
      <span className="list-icon"><Emoji e={cat.emoji} size={24} /></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <span className="list-title" style={{ display: "block" }}>{p.payee_name || p.payee_vpa}</span>
        <span className="list-sub" style={{ display: "block" }}>
          {prettyDate(p.date)} · {p.instrument === "card" ? "Credit card" : p.kind === "card_bill" ? "Card bill" : p.source === "import" ? "Imported" : p.source === "manual" ? "Logged" : "UPI"}
        </span>
      </span>
      <span className="list-end">
        <span className="num" style={{ display: "block", fontWeight: 700, textDecoration: ["failed", "abandoned"].includes(p.status) ? "line-through" : undefined }}>
          {money(p.amount, p.amount % 100 !== 0)}
        </span>
        {statusTag ?? (p.roundup > 0 ? <span className="small good num">+{money(p.roundup, p.roundup % 100 !== 0)}</span> : null)}
      </span>
    </button>
  );
}

export function Home({ data, open, setTab }) {
  const { pot, user, settings, insights, rewards, score } = data;
  const firstName = user.name.split(" ")[0];
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const dueItems = [
    ...data.bills
      .filter((b) => b.status.state === "overdue" || (b.status.state !== "paid" && b.status.daysLeft <= 7))
      .map((b) => ({ key: `b${b.id}`, emoji: billType(b.type).emoji, title: b.name, days: b.status.daysLeft, amount: b.typical_amount, onClick: () => open("pay", { preset: billPreset(b) }) })),
    ...data.cards
      .filter((c) => ["due", "due-soon", "overdue", "partly-paid"].includes(c.status.state) && c.status.daysLeft <= 10)
      .map((c) => ({ key: `c${c.id}`, emoji: "💳", title: `${c.nickname} ••${c.last4}`, days: c.status.daysLeft, amount: c.status.remaining, card: true, onClick: () => setTab("cards") })),
  ].sort((a, b) => a.days - b.days);

  const today = Number(data.today.slice(8, 10));
  const paydayDue = !pot.paydayDone && pot.paydayAmount > 0 && today >= settings.paydayDay;
  const spentCats = Object.entries(insights.byCategory).sort((a, b) => b[1] - a[1]);
  const maxCat = spentCats[0]?.[1] ?? 1;

  return (
    <div className="stack-lg">
      <div className="stack-sm">
        <p className="muted">
          {greet}, {firstName}
        </p>
      </div>

      <section className="hero" aria-labelledby="pot-h">
        <div className="row-between">
          <p className="eyebrow" id="pot-h">Future Pot · ready to move</p>
          {rewards.streak.weeks > 0 && (
            <span className="tag" style={{ background: "rgb(255 255 255 / .12)", color: "inherit" }}>
              <Flame size={13} /> {rewards.streak.weeks}w
            </span>
          )}
        </div>
        <p className="hero-amount num" style={{ marginTop: 10 }}>
          <Money value={pot.unswept} exact={pot.unswept % 100 !== 0} />
        </p>
        <p className="faint" style={{ marginTop: 6 }}>
          {pot.pendingSweep
            ? `You started moving ${money(pot.pendingSweep.amount, pot.pendingSweep.amount % 100 !== 0)} — confirm it went through.`
            : pot.unswept > 0
              ? "Set aside from your payments. Move it to make it real."
              : "Pay through Rove and your spare change collects here."}
        </p>
        <div className="row" style={{ marginTop: 16, gap: 10 }}>
          <button className="btn btn-light grow" onClick={() => open("sweep")} disabled={!pot.pendingSweep && pot.unswept < 100}>
            {pot.pendingSweep ? "Confirm transfer" : "Move to savings"} <ArrowRight size={18} />
          </button>
          <button className="btn" style={{ background: "rgb(255 255 255 / .12)", color: "inherit" }} onClick={() => open("boost")} aria-label="Add to Future Pot">
            <PlusCircle size={20} />
          </button>
        </div>
        <div className="hero-split">
          <div className="hero-chip">
            <span className="faint">Moved via Rove</span>
            <b className="num">{money(pot.totalSwept)}</b>
          </div>
          <div className="hero-chip">
            <span className="faint">Moved this month</span>
            <b className="num">{money(pot.monthSwept)}</b>
          </div>
        </div>
      </section>

      <section className="grid-4" aria-label="Quick actions">
        <button className="quick" onClick={() => open("scan")}>
          <span className="quick-icon"><ScanLine size={24} /></span>Scan QR
        </button>
        <button className="quick" onClick={() => open("pay", { preset: { kind: "p2p" } })}>
          <span className="quick-icon"><AtSign size={24} /></span>To UPI ID
        </button>
        <button className="quick" onClick={() => setTab("pay")}>
          <span className="quick-icon"><Receipt size={24} /></span>Bills
        </button>
        <button className="quick" onClick={() => setTab("cards")}>
          <span className="quick-icon"><CreditCard size={24} /></span>Card bill
        </button>
      </section>

      {(data.awaiting.length > 0 || data.disputes.some((d) => d.status === "debited_failed") || paydayDue) && (
        <section className="stack" aria-label="Needs your attention">
          {data.awaiting.slice(0, 3).map((p) => (
            <button key={p.id} className="alert alert-warn" style={{ border: 0, textAlign: "left", width: "100%" }} onClick={() => open("payment", { id: p.id })}>
              <Clock size={18} />
              <span className="grow">
                Did your <b>{money(p.amount, p.amount % 100 !== 0)}</b> to {p.payee_name || p.payee_vpa} go through? Tap to confirm.
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
          {data.disputes
            .filter((d) => d.status === "debited_failed")
            .map((d) => (
              <button key={d.id} className="alert alert-bad" style={{ border: 0, textAlign: "left", width: "100%" }} onClick={() => open("payment", { id: d.id })}>
                <AlertTriangle size={18} />
                <span className="grow">
                  <b>{money(d.amount)}</b> to {d.payee_name} was debited but failed.{" "}
                  {d.dispute.withinTat
                    ? `Refund due by ${prettyDate(d.dispute.deadline)}.`
                    : `Refund is ${d.dispute.lateDays} day${d.dispute.lateDays === 1 ? "" : "s"} late — your bank owes you ${money(d.dispute.compensationDue)}.`}
                </span>
                <ChevronRight size={18} />
              </button>
            ))}
          {paydayDue && (
            <button className="alert alert-good" style={{ border: 0, textAlign: "left", width: "100%" }} onClick={() => open("boost")}>
              <Emoji e="💰" size={20} />
              <span className="grow">
                Payday! Pay yourself first: set aside <b>{money(pot.paydayAmount)}</b> before spending starts.
              </span>
              <ChevronRight size={18} />
            </button>
          )}
        </section>
      )}

      <NextStep data={data} open={open} setTab={setTab} />

      {dueItems.length > 0 && (
        <section className="stack">
          <div className="section-head">
            <h2 className="h2">Due soon</h2>
            <button className="link-btn" onClick={() => open("calendar")}>
              <CalendarClock size={14} /> Add to calendar
            </button>
          </div>
          <div className="list">
            {dueItems.map((d) => (
              <button key={d.key} className="list-item" onClick={d.onClick}>
                <span className="list-icon"><Emoji e={d.emoji} size={24} /></span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="list-title" style={{ display: "block" }}>{d.title}</span>
                  <span className={`list-sub ${d.days < 0 ? "bad" : d.days <= 2 ? "warn" : ""}`} style={{ display: "block" }}>{dueLabel(d.days)}</span>
                </span>
                <span className="list-end">
                  {d.amount ? <b className="num">{money(d.amount)}</b> : null}
                  {d.card && <span className="small faint" style={{ display: "block" }}>pay in full</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card stack" aria-labelledby="week-h">
        <div className="row-between">
          <div className="row" style={{ gap: 10 }}>
            <Emoji e="🔥" size={30} />
            <div>
              <h2 className="h3" id="week-h">{rewards.streak.weeks ? `${rewards.streak.weeks}-week saving streak` : "Start a saving streak"}</h2>
              <p className="faint">{rewards.streak.activeThisWeek ? "This week is done ✓" : "Move savings once this week to keep it going"}</p>
            </div>
          </div>
          <button className="link-btn" onClick={() => setTab("rewards")}>Rewards</button>
        </div>
        <div className="stack-sm">
          {rewards.challenges.map((c) => (
            <div key={c.id} className="stack-sm">
              <div className="row-between small">
                <span className={c.done ? "muted" : ""} style={{ textDecoration: c.done ? "line-through" : undefined }}>{c.title}</span>
                <span className="tag tag-gold"><Coin size={14} /> {c.coins}</span>
              </div>
              <Bar value={c.applicable ? c.progress / c.goal : 0} tone={c.done ? "good" : "gold"} label={c.title} />
            </div>
          ))}
        </div>
      </section>

      <section className="grid-2">
        <button className="card stack-sm" style={{ textAlign: "left" }} onClick={() => open("score")}>
          <span className="eyebrow">Habits score</span>
          {score ? (
            <div className="row">
              <Ring value={(score.score - 300) / 600} size={58} stroke={6} color="var(--good)">
                <span className="num" style={{ fontSize: 15 }}>{score.score}</span>
              </Ring>
              <span className="small"><b>{scoreBand(score.score)}</b><br /><span className="faint">See what moves it</span></span>
            </div>
          ) : (
            <span className="small muted">Add a bill or card to get your score</span>
          )}
        </button>
        <button className="card stack-sm" style={{ textAlign: "left" }} onClick={() => setTab("grow")}>
          <span className="eyebrow">Emergency cushion</span>
          <b className="h2 num">{insights.emergencyMonths == null ? money(insights.emergency) : `${insights.emergencyMonths.toFixed(1)} mo`}</b>
          <span className="faint">{insights.emergencyMonths == null ? "Add monthly essentials to see months covered" : "of essentials covered · aim for 6"}</span>
        </button>
      </section>

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">This month</h2>
          <span className="faint num">{money(insights.monthSpent)} via Rove</span>
        </div>
        {spentCats.length ? (
          <div className="card stack">
            {spentCats.slice(0, 5).map(([id, v]) => {
              const c = CATEGORIES.find((x) => x.id === id) ?? categoryOf(id);
              return (
                <div key={id} className="stack-sm">
                  <div className="row-between small">
                    <span><Emoji e={c.emoji} size={16} /> {c.label}</span>
                    <b className="num">{money(v)}</b>
                  </div>
                  <Bar value={v / maxCat} label={c.label} color={toneColor(c.emoji)} />
                </div>
              );
            })}
            {insights.smallCount >= 5 && (
              <p className="small muted">
                <Emoji e="💡" size={16} /> {insights.smallCount} payments under ₹200 added up to <b>{money(insights.smallTotal)}</b>. Small spends are where most money quietly goes — and where round-ups catch the most.
              </p>
            )}
          </div>
        ) : (
          <div className="card small muted">Payments you make or log through Rove show up here, by category.</div>
        )}
      </section>

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">Recent activity</h2>
          <button className="link-btn" onClick={() => open("activity")}>See all</button>
        </div>
        {data.payments.length ? (
          <div className="list">
            {data.payments.slice(0, 6).map((p) => (
              <PaymentRow key={p.id} p={p} onClick={() => open("payment", { id: p.id })} />
            ))}
          </div>
        ) : (
          <div className="card stack-sm" style={{ textAlign: "center" }}>
            <p className="muted small">No payments yet. Scan a QR to make your first one — or log one you made today.</p>
            <div className="row" style={{ justifyContent: "center" }}>
              <button className="btn btn-primary btn-sm" onClick={() => open("scan")}>Scan a QR</button>
              <button className="btn btn-soft btn-sm" onClick={() => open("pay", { manual: true })}>Log a payment</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/** One concrete action tied to the worry the user named at sign-up. */
function NextStep({ data, open, setTab }) {
  const { settings, cards, goals, pot, payments } = data;
  let step = null;
  const emergency = goals.find((g) => g.kind === "emergency");
  switch (settings.worry) {
    case "card-debt":
      if (!cards.length) step = ["💳", "Put your credit card under Card Shield", "See exactly what to keep aside so you pay in full and never pay interest.", () => open("card")];
      else if (cards.some((c) => !c.statement_date)) step = ["🧾", "Add your latest card statement", "20 seconds a month keeps your due date and full-payment amount exact.", () => setTab("cards")];
      break;
    case "no-cushion":
      if (emergency && emergency.balance < emergency.target && pot.unswept >= 100)
        step = ["🛟", `Move ${money(pot.unswept)} into your emergency fund`, `It's ${Math.round((emergency.balance / emergency.target) * 100)}% of the way there.`, () => open("sweep")];
      break;
    case "idle-money":
      step = ["📈", "See what your savings could earn", "Compare real returns of low-cost index and liquid funds.", () => open("fund", { query: "nifty 50 index fund direct growth" })];
      break;
    case "irregular-income":
      if (!pot.paydayDone) step = ["🌊", "Income came in? Set some aside first", `Your plan: ${settings.paydayPercent}% of each inflow, before spending starts.`, () => open("boost")];
      break;
    case "small-spends":
      if (payments.filter((p) => p.roundup > 0).length < 5) step = ["🫗", "Pay your next chai or auto through Rove", "Smart round-ups catch the small spends that quietly add up.", () => open("scan")];
      break;
    default:
  }
  if (!step) return null;
  const [emoji, title, body, onClick] = step;
  return (
    <button className="card row" style={{ textAlign: "left", width: "100%", borderColor: "var(--accent)" }} onClick={onClick}>
      <Emoji e={emoji} size={36} />
      <span className="grow">
        <span className="eyebrow" style={{ display: "block" }}>Your next best step</span>
        <b style={{ display: "block" }}>{title}</b>
        <span className="small muted">{body}</span>
      </span>
      <ChevronRight size={18} />
    </button>
  );
}

export function billPreset(b) {
  return {
    kind: "bill",
    billId: b.id,
    payeeName: b.payee_name || b.name,
    payeeVpa: b.payee_vpa,
    amount: b.typical_amount || undefined,
    lockPayee: Boolean(b.payee_vpa),
  };
}
