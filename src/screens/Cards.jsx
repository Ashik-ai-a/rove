import { Plus, ShieldCheck, FileText, Pencil, AlertTriangle } from "../icons.jsx";
import { money } from "../../shared/money.js";
import { addDays, nextMonthly, prettyDate } from "../../shared/dates.js";
import { utilizationBand } from "../../shared/cards.js";
import { Bar, Emoji, Money, Ring } from "../ui.jsx";
import { dueLabel } from "./Home.jsx";

const STATE = {
  "no-statement": ["", "Add statement"],
  "paid-full": ["tag-good", "Paid in full ✓"],
  due: ["tag-info", "Due"],
  "due-soon": ["tag-warn", "Due soon"],
  "partly-paid": ["tag-warn", "Partly paid"],
  overdue: ["tag-bad", "Overdue"],
};

export function cardBillPreset(c, amount) {
  return {
    kind: "card_bill",
    cardId: c.id,
    payeeName: `${c.issuer} card ••${c.last4}`,
    payeeVpa: c.pay_vpa,
    amount,
    lockPayee: true,
  };
}

export function Cards({ data, open }) {
  const cards = data.cards;
  if (!cards.length) {
    return (
      <div className="stack-lg">
        <section className="hero stack">
          <p className="eyebrow">Card Shield</p>
          <h1 className="h1">Use credit cards like the rich do. Never pay interest.</h1>
          <p className="faint">
            Cards give you up to ~50 days of free credit and rewards — if you pay the full statement every month. Miss that and interest runs at roughly 3.5–3.75% a month plus GST.
          </p>
        </section>
        <div className="card stack">
          {[
            ["🛡️", "Every card spend gets earmarked", "Rove shows exactly how much to keep untouched in your bank so the bill is always covered."],
            ["📅", "Due dates you can't miss", "Statement and due-date tracking, reminders, and a calendar file for your phone."],
            ["🏆", "The biggest rewards in Rove", "+100 coins and a scratch card every time you pay a statement in full, on time."],
            ["📉", "Utilization kept healthy", "Staying under 30% of your limit is good for your credit score. Rove watches it for you."],
          ].map(([e, t, b]) => (
            <div key={t} className="row" style={{ alignItems: "flex-start" }}>
              <span className="list-icon"><Emoji e={e} size={26} /></span>
              <span className="stack-sm grow"><b>{t}</b><span className="small muted">{b}</span></span>
            </div>
          ))}
          <button className="btn btn-primary btn-block" onClick={() => open("card")}><Plus size={18} /> Add a credit card</button>
          <p className="faint" style={{ textAlign: "center" }}>Only the last 4 digits. Never your full card number, CVV or OTP.</p>
        </div>
      </div>
    );
  }

  const shield = cards.reduce((n, c) => n + c.status.shieldTarget, 0);
  const limit = cards.reduce((n, c) => n + c.limit_amount, 0);
  const util = limit ? shield / limit : 0;
  const band = utilizationBand(util);
  const carry = cards.reduce((n, c) => n + c.carryCost, 0);

  return (
    <div className="stack-lg">
      <section className="hero">
        <div className="row-between">
          <div className="stack-sm">
            <p className="eyebrow">Card Shield</p>
            <p className="faint">Keep this untouched in your bank</p>
            <p className="hero-amount num" style={{ fontSize: 38 }}><Money value={Math.round(shield / 100) * 100} /></p>
          </div>
          <Ring value={util} size={76} stroke={8} color={util > 0.3 ? "var(--warn)" : "var(--good)"} track="rgb(255 255 255 / .14)">
            <span className="num" style={{ fontSize: 15 }}>{Math.round(util * 100)}%</span>
          </Ring>
        </div>
        <p className="faint" style={{ marginTop: 8 }}>
          {Math.round(util * 100)}% of {money(limit)} total limit in use · <b style={{ color: "inherit" }}>{band.label}</b>
        </p>
      </section>

      {carry > 0 && (
        <div className="alert alert-warn">
          <AlertTriangle size={18} />
          <span className="small">
            Carrying your unpaid statements to next month would cost about <b>{money(carry)}</b> in interest and GST — and you'd lose the interest-free period on new spends too. Pay in full to keep it at ₹0.
          </span>
        </div>
      )}

      {cards.map((c) => {
        const st = c.status;
        const [tone, label] = STATE[st.state];
        const b = utilizationBand(st.utilization);
        return (
          <section key={c.id} className="stack" aria-label={`${c.nickname} card`}>
            <div className="ccard" data-network={c.network}>
              <div className="row-between" style={{ position: "relative", zIndex: 1 }}>
                <b>{c.issuer}</b>
                <span className="small" style={{ opacity: 0.85 }}>{c.nickname}</span>
              </div>
              <div className="ccard-chip" aria-hidden="true" />
              <div className="row-between" style={{ position: "relative", zIndex: 1 }}>
                <span className="ccard-num num">•••• {c.last4}</span>
                <b style={{ textTransform: "uppercase", letterSpacing: ".06em", fontSize: 13 }}>{c.network}</b>
              </div>
            </div>

            <div className="card stack">
              <div className="row-between">
                <span className={`tag ${tone}`}>{label}</span>
                <span className={`small ${st.daysLeft < 0 ? "bad" : st.daysLeft <= 3 ? "warn" : "muted"}`}>
                  {st.state === "paid-full" ? `Next statement ~${prettyDate(nextMonthly(addDays(data.today, 1), c.statement_day))}` : `${dueLabel(st.daysLeft)} · ${prettyDate(st.dueDate)}`}
                </span>
              </div>
              {st.statementBalance != null ? (
                <div className="stack-sm">
                  <div className="kv"><span>Statement balance</span><span className="num">{money(st.statementBalance, true)}</span></div>
                  <div className="kv"><span>Paid since statement</span><span className="num good">{money(st.paidSince, true)}</span></div>
                  <div className="kv"><span>Left to pay in full</span><span className="num">{money(st.remaining, true)}</span></div>
                  {st.minDue > 0 && st.remaining > 0 && (
                    <div className="kv"><span>Minimum due <span className="faint">(trap)</span></span><span className="num faint">{money(st.minDue, true)}</span></div>
                  )}
                </div>
              ) : (
                <div className="alert alert-info">
                  <FileText size={18} />
                  <span className="small">Add your latest statement's balance and due date. Rove can't see spends you made outside Rove — your statement is the source of truth.</span>
                </div>
              )}
              <div className="kv"><span>New spends tracked since statement</span><span className="num">{money(st.unbilled, true)}</span></div>
              <div className="stack-sm">
                <div className="row-between small">
                  <span>Utilization</span>
                  <span className={b.id === "risk" || b.id === "watch" ? "warn" : "good"}>{Math.round(st.utilization * 100)}% · {b.label}</span>
                </div>
                <Bar value={st.utilization / 1} tone={b.id === "risk" ? "bad" : b.id === "watch" ? "warn" : "good"} label="Utilization" />
              </div>

              <div className="grid-2">
                <button
                  className="btn btn-primary"
                  disabled={!st.remaining}
                  onClick={() =>
                    c.pay_vpa
                      ? open("pay", { preset: cardBillPreset(c, st.remaining) })
                      : open("pay", { preset: cardBillPreset(c, st.remaining), manual: true })
                  }
                >
                  <ShieldCheck size={18} /> {st.remaining ? `Pay ${money(st.remaining)}` : "All paid"}
                </button>
                <button className="btn btn-soft" onClick={() => open("statement", { id: c.id })}>
                  <FileText size={18} /> Statement
                </button>
              </div>
              {!c.pay_vpa && st.remaining > 0 && (
                <p className="faint">No card payment UPI ID saved, so you can log a payment you make in your bank app. Add one in card settings to pay from Rove.</p>
              )}

              {c.trap && st.remaining > 0 && (
                <details className="card-flat">
                  <summary className="small" style={{ cursor: "pointer", fontWeight: 700 }}>What if I only pay the minimum?</summary>
                  <p className="small muted" style={{ marginTop: 8 }}>
                    Paying just the minimum (5% or ₹200) every month on {money(st.remaining)}, with no new spends, at {(c.rate_bp / 100).toFixed(2)}% a month plus 18% GST:
                  </p>
                  <div className="grid-2" style={{ marginTop: 8 }}>
                    <div><span className="faint">Time to clear</span><br /><b className="bad">{c.trap.months >= 600 ? "50+ years" : `${Math.floor(c.trap.months / 12)}y ${c.trap.months % 12}m`}</b></div>
                    <div><span className="faint">Interest + GST</span><br /><b className="bad num">{money(c.trap.interestPaid)}</b></div>
                  </div>
                  <p className="faint" style={{ marginTop: 8 }}>An estimate with a simplified formula; your issuer's exact method differs. The point stands: pay in full.</p>
                </details>
              )}

              <button className="link-btn" style={{ justifySelf: "start" }} onClick={() => open("card", { id: c.id })}>
                <Pencil size={14} /> Card settings
              </button>
            </div>
          </section>
        );
      })}

      <button className="btn btn-soft btn-block" onClick={() => open("card")}><Plus size={18} /> Add another card</button>
      <p className="faint" style={{ textAlign: "center" }}>
        Tip: RuPay credit cards can be linked to UPI in GPay, PhonePe, Paytm or BHIM — then pay any merchant QR from Rove with your card.
      </p>
    </div>
  );
}

