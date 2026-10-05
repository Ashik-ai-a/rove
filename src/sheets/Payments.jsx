import { useState } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Clock, Copy } from "../icons.jsx";
import { CATEGORIES, money } from "../../shared/money.js";
import { prettyDate } from "../../shared/dates.js";
import { ESCALATION, COMPENSATION_PER_DAY } from "../../shared/disputes.js";
import { patch, post } from "../api.js";
import { Emoji, Empty, Sheet, useAsync, useToast } from "../ui.jsx";
import { PaymentRow } from "../screens/Home.jsx";

const STATUS = {
  initiated: "Waiting for you to confirm",
  pending: "Pending at the bank",
  abandoned: "Not completed",
  success: "Successful",
  failed: "Failed — no money moved",
  debited_failed: "Debited but failed — refund due",
  refunded: "Refunded",
};

export function PaymentDetail({ data, id, onClose, refresh }) {
  const p = data.payments.find((x) => x.id === id) ?? data.disputes.find((x) => x.id === id);
  const dispute = data.disputes.find((x) => x.id === id)?.dispute;
  const [utr, setUtr] = useState(p?.utr ?? "");
  const { busy, run } = useAsync();
  const toast = useToast();
  if (!p) return <Sheet title="Payment" onClose={onClose}><Empty emoji="🔍" title="This payment is no longer in your recent history" /></Sheet>;
  const card = data.cards.find((c) => c.id === p.card_id);
  const utrOk = !utr || /^[A-Za-z0-9]{6,22}$/.test(utr);

  const setStatus = (status, msg) =>
    run(async () => {
      const r = await post(`/payments/${p.id}/status`, { status, utr: utrOk ? utr : "" });
      toast(msg ?? (r.roundup ? `Saved · +${money(r.roundup, r.roundup % 100 !== 0)} round-up set aside` : "Updated"));
      await refresh();
    }).catch((e) => toast(e.message, "bad"));
  const setCategory = (category) =>
    run(async () => {
      await patch(`/payments/${p.id}`, { category });
      await refresh();
    }).catch((e) => toast(e.message, "bad"));

  const open = ["initiated", "pending", "abandoned"].includes(p.status);

  return (
    <Sheet title={p.payee_name || p.payee_vpa} onClose={onClose}>
      <div className="stack">
        <div className="card-flat" style={{ textAlign: "center" }}>
          <p className="h1 num">{money(p.amount, true)}</p>
          <p className="small muted">{STATUS[p.status]}</p>
        </div>
        <div className="stack-sm">
          <div className="kv"><span>Date</span><span>{prettyDate(p.date, { day: "numeric", month: "long", year: "numeric" })}</span></div>
          {p.payee_vpa && <div className="kv"><span>UPI ID</span><span className="num">{p.payee_vpa}</span></div>}
          <div className="kv"><span>Paid with</span><span>{p.instrument === "card" ? `${card ? `${card.nickname} ••${card.last4}` : "Credit card"}` : "Bank account (UPI)"}</span></div>
          <div className="kv"><span>Recorded via</span><span>{{ rove: "Rove → your UPI app", manual: "Logged by you", import: "Statement import" }[p.source]}</span></div>
          {p.roundup > 0 && <div className="kv"><span>Round-up</span><span className="good num">+{money(p.roundup, true)}</span></div>}
          {p.utr && <div className="kv"><span>UTR</span><span className="num">{p.utr}</span></div>}
          {p.note && <div className="kv"><span>Note</span><span>{p.note}</span></div>}
        </div>

        {p.status === "success" && p.kind !== "card_bill" && (
          <div className="stack-sm">
            <span className="eyebrow">Category</span>
            <div className="chips">
              {CATEGORIES.filter((c) => c.id !== "card").map((c) => (
                <button key={c.id} className="chip" aria-pressed={p.category === c.id} disabled={busy} onClick={() => setCategory(c.id)}>
                  <Emoji e={c.emoji} size={18} /> {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {(open || p.status === "debited_failed") && (
          <label className="field">
            <span>UPI reference / UTR</span>
            <input className="input num" value={utr} maxLength={22} onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))} placeholder="From your UPI app" aria-invalid={!utrOk} />
          </label>
        )}

        {open && (
          <div className="stack-sm">
            <p className="small muted">Check your UPI app's history, then tell Rove what happened.</p>
            <button className="btn btn-primary btn-block" disabled={busy || !utrOk} onClick={() => setStatus("success")}><CheckCircle2 size={18} /> It was successful</button>
            <button className="btn btn-ghost btn-block" disabled={busy || !utrOk} onClick={() => setStatus("debited_failed", "Tracking your refund")}><AlertTriangle size={18} /> Money debited, but it failed</button>
            <div className="grid-2">
              <button className="btn btn-soft" disabled={busy} onClick={() => setStatus("failed", "Marked as failed")}><XCircle size={18} /> It failed</button>
              {p.status !== "pending" && <button className="btn btn-soft" disabled={busy} onClick={() => setStatus("pending", "Marked as pending")}><Clock size={18} /> Pending</button>}
            </div>
          </div>
        )}

        {p.status === "debited_failed" && dispute && <DisputeTracker p={p} d={dispute} busy={busy} onRefunded={() => setStatus("refunded", "Refund recorded. Nice work chasing it.")} onWentThrough={() => setStatus("success", "Marked as successful")} />}

        {p.status === "success" && (
          <button className="link-btn" style={{ color: "var(--bad)" }} disabled={busy} onClick={() => setStatus("failed", "Corrected to failed")}>
            This payment actually failed
          </button>
        )}
        {p.status === "failed" && (
          <button className="link-btn" disabled={busy} onClick={() => setStatus("success")}>
            It actually went through
          </button>
        )}
      </div>
    </Sheet>
  );
}

function DisputeTracker({ p, d, busy, onRefunded, onWentThrough }) {
  const toast = useToast();
  const letter = `Subject: Failed UPI transaction — refund and compensation request

My account was debited ${money(p.amount, true)} on ${prettyDate(p.date, { day: "numeric", month: "long", year: "numeric" })} for a UPI payment to ${p.payee_vpa || p.payee_name}${p.utr ? ` (UTR ${p.utr})` : ""}. The beneficiary was not credited.

Under the RBI circular on harmonisation of Turn Around Time for failed transactions (DPSS.CO.PD No.629/02.01.014/2019-20, 20 September 2019), the amount should have been reversed by T+1, with compensation of ₹100 per day of delay thereafter.

Please reverse ${money(p.amount, true)} and credit the compensation due${d.lateDays ? ` (currently ${d.lateDays} day${d.lateDays > 1 ? "s" : ""}, ${money(d.compensationDue)})` : ""}.`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(letter);
      toast("Complaint text copied");
    } catch {
      toast("Couldn't copy", "bad");
    }
  };
  return (
    <div className="stack">
      <div className={`alert ${d.withinTat ? "alert-warn" : "alert-bad"}`}>
        <AlertTriangle size={18} />
        <span className="small">
          {d.withinTat ? (
            <>Your bank must reverse this by <b>{prettyDate(d.deadline, { day: "numeric", month: "long" })}</b> (T+1 under RBI rules).</>
          ) : (
            <>
              The reversal deadline was {prettyDate(d.deadline, { day: "numeric", month: "long" })}. It's <b>{d.lateDays} day{d.lateDays === 1 ? "" : "s"} late</b>, so your bank owes you <b>{money(d.compensationDue)}</b> in compensation ({money(COMPENSATION_PER_DAY)}/day) on top of the refund.
            </>
          )}
        </span>
      </div>
      <ol className="stack-sm" style={{ paddingLeft: 0, listStyle: "none", margin: 0 }}>
        {ESCALATION.map((s, i) => (
          <li key={s.title} className="row" style={{ alignItems: "flex-start", opacity: i > d.step + 1 ? 0.55 : 1 }}>
            <span className={`tag ${i <= d.step ? "tag-accent" : ""}`} style={{ minWidth: 26, justifyContent: "center" }}>{i + 1}</span>
            <span className="small"><b>{s.title}</b><br /><span className="muted">{s.body}</span></span>
          </li>
        ))}
      </ol>
      <button className="btn btn-soft btn-block" onClick={copy}><Copy size={16} /> Copy a complaint you can send</button>
      <button className="btn btn-primary btn-block" disabled={busy} onClick={onRefunded}><CheckCircle2 size={18} /> The money came back</button>
      <button className="link-btn" disabled={busy} onClick={onWentThrough}>Actually, the payment reached them</button>
    </div>
  );
}

export function Disputes({ data, open, onClose }) {
  return (
    <Sheet title="Failed payments" onClose={onClose}>
      <div className="stack">
        <p className="small muted">
          If money left your account but the payment failed, RBI rules require your bank to reverse it by the next day (T+1) and pay you ₹100 for each day after that — automatically, without you asking. Most people never claim it. Rove keeps count.
        </p>
        {data.disputes.length ? (
          <div className="list">
            {data.disputes.map((p) => (
              <PaymentRow key={p.id} p={p} onClick={() => open("payment", { id: p.id })} />
            ))}
          </div>
        ) : (
          <Empty emoji="✨" title="No failed payments">When a payment fails after debiting you, choose “Money was debited, but it failed” and Rove will track it here.</Empty>
        )}
      </div>
    </Sheet>
  );
}

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "roundups", label: "Round-ups", test: (p) => p.roundup > 0 },
  { id: "card", label: "Card", test: (p) => p.instrument === "card" || p.kind === "card_bill" },
  { id: "bills", label: "Bills", test: (p) => p.kind === "bill" },
  { id: "issues", label: "Issues", test: (p) => !["success", "refunded"].includes(p.status) },
];

export function Activity({ data, open, onClose }) {
  const [filter, setFilter] = useState("all");
  const f = FILTERS.find((x) => x.id === filter);
  const items = data.payments.filter(f.test);
  return (
    <Sheet title="Activity" onClose={onClose}>
      <div className="stack">
        <div className="chips">
          {FILTERS.map((x) => (
            <button key={x.id} className="chip" aria-pressed={filter === x.id} onClick={() => setFilter(x.id)}>{x.label}</button>
          ))}
        </div>
        {items.length ? (
          <div className="list">
            {items.map((p) => (
              <PaymentRow key={p.id} p={p} onClick={() => open("payment", { id: p.id })} />
            ))}
          </div>
        ) : (
          <Empty emoji="🗂️" title="Nothing here yet" />
        )}
        <p className="faint">Showing the last 200 payments. Export everything from Profile → Download my data.</p>
      </div>
    </Sheet>
  );
}

