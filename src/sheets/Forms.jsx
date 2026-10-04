import { useState } from "react";
import { Star, Archive, ArrowRightLeft } from "lucide-react";
import { BILL_TYPES, billType } from "../../shared/bills.js";
import { money, paiseToRupeeString, parseRupees } from "../../shared/money.js";
import { lastMonthly, prettyDate } from "../../shared/dates.js";
import { isVpa } from "../../shared/upi.js";
import { patch, post, put } from "../api.js";
import { Emoji, Field, RupeeInput, Seg, Sheet, useAsync, useToast, ErrorNote } from "../ui.jsx";
import { Scanner } from "../components/Scanner.jsx";
import { billPreset, dueLabel } from "../screens/Home.jsx";

const days = Array.from({ length: 31 }, (_, i) => i + 1);
const rupees = (p) => (p ? paiseToRupeeString(p) : "");

export function BillForm({ data, id, onClose, refresh }) {
  const bill = data.bills.find((b) => b.id === id);
  const [name, setName] = useState(bill?.name ?? "");
  const [type, setType] = useState(bill?.type ?? "electricity");
  const [payeeVpa, setPayeeVpa] = useState(bill?.payee_vpa ?? "");
  const [payeeName, setPayeeName] = useState(bill?.payee_name ?? "");
  const [consumerRef, setConsumerRef] = useState(bill?.consumer_ref ?? "");
  const [dueDay, setDueDay] = useState(bill?.due_day ?? 5);
  const [typical, setTypical] = useState(rupees(bill?.typical_amount));
  const [remind, setRemind] = useState(bill?.remind_days ?? 3);
  const [scanning, setScanning] = useState(false);
  const { busy, error, run } = useAsync();
  const toast = useToast();

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const body = { name, type, payeeVpa, payeeName, consumerRef, dueDay, typicalAmount: typical ? parseRupees(typical) : 0, remindDays: remind };
      if (bill) await patch(`/bills/${bill.id}`, body);
      else await post("/bills", body);
      toast(bill ? "Bill updated" : "Bill added — we'll remind you before it's due");
      await refresh();
      onClose();
    }).catch(() => {});
  };

  if (scanning) {
    return (
      <Sheet title="Scan the QR on your bill" onClose={() => setScanning(false)}>
        <Scanner
          onScan={(q) => {
            setPayeeVpa(q.vpa);
            if (q.name) setPayeeName(q.name);
            if (q.name && !name) setName(q.name);
            setScanning(false);
          }}
        />
      </Sheet>
    );
  }

  return (
    <Sheet title={bill ? "Edit bill" : "Add a bill"} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <div className="chips">
          {BILL_TYPES.map((t) => (
            <button type="button" key={t.id} className="chip" aria-pressed={type === t.id} onClick={() => { setType(t.id); if (!name || BILL_TYPES.some((x) => x.label === name)) setName(t.label); }}>
              <Emoji e={t.emoji} size={18} /> {t.label}
            </button>
          ))}
        </div>
        <Field label="Name">{(p) => <input {...p} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="e.g. BESCOM electricity" />}</Field>
        <div className="grid-2">
          <Field label="Due every month on">
            {(p) => (
              <select {...p} className="select" value={dueDay} onChange={(e) => setDueDay(Number(e.target.value))}>
                {days.map((d) => <option key={d} value={d}>Day {d}</option>)}
              </select>
            )}
          </Field>
          <Field label="Usually about">{(p) => <RupeeInput {...p} value={typical} onChange={setTypical} />}</Field>
        </div>
        <Field label="Pay to UPI ID (optional)" hint="Many bills, landlords and societies have a UPI QR. Scan it once and paying takes two taps." error={payeeVpa && !isVpa(payeeVpa) ? "That doesn't look like a UPI ID" : null}>
          {(p) => (
            <div className="row">
              <input {...p} className="input grow" value={payeeVpa} onChange={(e) => setPayeeVpa(e.target.value.trim())} placeholder="biller@bank" autoCapitalize="none" spellCheck={false} />
              <button type="button" className="btn btn-soft" onClick={() => setScanning(true)}>Scan</button>
            </div>
          )}
        </Field>
        <Field label="Consumer / account number (optional)" hint="Kept for your reference, e.g. to quote to the biller.">
          {(p) => <input {...p} className="input" value={consumerRef} onChange={(e) => setConsumerRef(e.target.value)} maxLength={40} />}
        </Field>
        <Field label="Remind me">
          {(p) => (
            <select {...p} className="select" value={remind} onChange={(e) => setRemind(Number(e.target.value))}>
              {[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} day{d > 1 ? "s" : ""} before</option>)}
            </select>
          )}
        </Field>
        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || !name.trim() || (payeeVpa && !isVpa(payeeVpa))}>{bill ? "Save" : "Add bill"}</button>
      </form>
    </Sheet>
  );
}

export function BillDetail({ data, id, onClose, open, refresh }) {
  const b = data.bills.find((x) => x.id === id);
  const { busy, run } = useAsync();
  const toast = useToast();
  if (!b) return null;
  const history = data.payments.filter((p) => p.bill_id === b.id && p.status === "success");
  const archive = () =>
    run(async () => {
      await patch(`/bills/${b.id}`, { archived: true });
      toast("Bill removed");
      await refresh();
      onClose();
    }).catch((e) => toast(e.message, "bad"));
  return (
    <Sheet title={<><Emoji e={billType(b.type).emoji} size={22} /> {b.name}</>} onClose={onClose}>
      <div className="stack">
        <div className="card-flat stack-sm">
          <div className="kv"><span>Status</span><span>{b.status.state === "paid" ? "Paid for this cycle ✓" : dueLabel(b.status.daysLeft)}</span></div>
          <div className="kv"><span>{b.status.state === "paid" ? "Next due" : "Due date"}</span><span>{prettyDate(b.status.dueDate, { day: "numeric", month: "long" })}</span></div>
          {b.typical_amount > 0 && <div className="kv"><span>Usually</span><span className="num">{money(b.typical_amount)}</span></div>}
          <div className="kv"><span>Pays to</span><span className="num">{b.payee_vpa || "Not set"}</span></div>
          {b.consumer_ref && <div className="kv"><span>Consumer no.</span><span className="num">{b.consumer_ref}</span></div>}
        </div>
        <button className="btn btn-primary btn-block" onClick={() => open("pay", { preset: billPreset(b) })}>{b.status.state === "paid" ? "Pay next bill early" : "Pay now"}</button>
        <button className="btn btn-soft btn-block" onClick={() => open("pay", { preset: billPreset(b), manual: true })}>I paid it elsewhere</button>
        {history.length > 0 && (
          <div className="stack-sm">
            <span className="eyebrow">History</span>
            {history.slice(0, 6).map((p) => (
              <div key={p.id} className="kv"><span>{prettyDate(p.date, { day: "numeric", month: "short", year: "numeric" })}</span><span className="num">{money(p.amount, true)}</span></div>
            ))}
          </div>
        )}
        <div className="row-between">
          <button className="link-btn" onClick={() => open("bill", { id: b.id })}>Edit</button>
          <button className="link-btn" style={{ color: "var(--bad)" }} disabled={busy} onClick={archive}><Archive size={14} /> Remove</button>
        </div>
      </div>
    </Sheet>
  );
}

const NETWORKS = [
  { value: "rupay", label: "RuPay" },
  { value: "visa", label: "Visa" },
  { value: "mastercard", label: "Mastercard" },
  { value: "amex", label: "Amex" },
];

export function CardForm({ data, id, onClose, refresh }) {
  const card = data.cards.find((c) => c.id === id);
  const [nickname, setNickname] = useState(card?.nickname ?? "");
  const [issuer, setIssuer] = useState(card?.issuer ?? "");
  const [last4, setLast4] = useState(card?.last4 ?? "");
  const [network, setNetwork] = useState(card?.network ?? "rupay");
  const [limit, setLimit] = useState(rupees(card?.limit_amount));
  const [statementDay, setStatementDay] = useState(card?.statement_day ?? 15);
  const [dueDay, setDueDay] = useState(card?.due_day ?? 5);
  const [payVpa, setPayVpa] = useState(card?.pay_vpa ?? "");
  const [rate, setRate] = useState(String((card?.rate_bp ?? 375) / 100));
  const { busy, error, run } = useAsync();
  const toast = useToast();

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const body = {
        nickname,
        issuer,
        last4,
        network,
        limit: parseRupees(limit),
        statementDay,
        dueDay,
        payVpa,
        rateBp: Math.round(Number(rate) * 100),
      };
      if (card) await patch(`/cards/${card.id}`, body);
      else await post("/cards", body);
      toast(card ? "Card updated" : "Card added to Card Shield");
      await refresh();
      onClose();
    }).catch(() => {});
  };
  const remove = () =>
    run(async () => {
      await patch(`/cards/${card.id}`, { archived: true });
      await refresh();
      onClose();
    }).catch(() => {});

  return (
    <Sheet title={card ? "Card settings" : "Add a credit card"} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <div className="grid-2">
          <Field label="Bank / issuer">{(p) => <input {...p} className="input" value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="HDFC Bank" maxLength={40} />}</Field>
          <Field label="Nickname">{(p) => <input {...p} className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Shopping card" maxLength={30} />}</Field>
        </div>
        <div className="grid-2">
          <Field label="Last 4 digits" hint="Never the full number.">
            {(p) => <input {...p} className="input num" inputMode="numeric" value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1234" />}
          </Field>
          <Field label="Credit limit">{(p) => <RupeeInput {...p} value={limit} onChange={setLimit} placeholder="1,00,000" />}</Field>
        </div>
        <Seg label="Network" value={network} onChange={setNetwork} options={NETWORKS} />
        <div className="grid-2">
          <Field label="Statement generated on">
            {(p) => (
              <select {...p} className="select" value={statementDay} onChange={(e) => setStatementDay(Number(e.target.value))}>
                {days.map((d) => <option key={d} value={d}>Day {d}</option>)}
              </select>
            )}
          </Field>
          <Field label="Payment due on">
            {(p) => (
              <select {...p} className="select" value={dueDay} onChange={(e) => setDueDay(Number(e.target.value))}>
                {days.map((d) => <option key={d} value={d}>Day {d}</option>)}
              </select>
            )}
          </Field>
        </div>
        <Field label="Card bill UPI ID (optional)" hint="Many issuers accept card bill payments over UPI — check your bank's site or app for the exact ID for your card." error={payVpa && !isVpa(payVpa) ? "That doesn't look like a UPI ID" : null}>
          {(p) => <input {...p} className="input" value={payVpa} onChange={(e) => setPayVpa(e.target.value.trim())} autoCapitalize="none" spellCheck={false} placeholder="from your card issuer" />}
        </Field>
        <Field label="Monthly interest rate (%)" hint="On your statement as 'finance charges'. Most Indian cards: 3.5–3.75%.">
          {(p) => <input {...p} className="input num" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} />}
        </Field>
        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || !/^\d{4}$/.test(last4) || !issuer.trim() || !nickname.trim() || !parseRupees(limit)}>
          {card ? "Save" : "Add card"}
        </button>
        {card && (
          <button type="button" className="link-btn" style={{ color: "var(--bad)" }} onClick={remove} disabled={busy}>Remove this card</button>
        )}
      </form>
    </Sheet>
  );
}

export function StatementForm({ data, id, onClose, refresh }) {
  const card = data.cards.find((c) => c.id === id);
  const [date, setDate] = useState(card?.statement_date ?? lastMonthly(data.today, card?.statement_day ?? 1));
  const [balance, setBalance] = useState(rupees(card?.statement_balance));
  const [minDue, setMinDue] = useState(rupees(card?.min_due));
  const { busy, error, run } = useAsync();
  const toast = useToast();
  if (!card) return null;
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await put(`/cards/${card.id}/statement`, { statementDate: date, balance: parseRupees(balance || "0"), minDue: parseRupees(minDue || "0") });
      toast("Statement saved");
      await refresh();
      onClose();
    }).catch(() => {});
  };
  return (
    <Sheet title={`${card.nickname} ••${card.last4} statement`} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <p className="small muted">Copy these from your latest statement (email or bank app). It takes 20 seconds a month and keeps Card Shield exact.</p>
        <Field label="Statement date">{(p) => <input {...p} type="date" className="input" value={date} max={data.today} onChange={(e) => setDate(e.target.value)} />}</Field>
        <Field label="Total amount due">{(p) => <RupeeInput {...p} value={balance} onChange={setBalance} />}</Field>
        <Field label="Minimum amount due" hint="We show it so you know what to ignore. Always aim for the total.">{(p) => <RupeeInput {...p} value={minDue} onChange={setMinDue} />}</Field>
        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || !date || balance === ""}>Save statement</button>
      </form>
    </Sheet>
  );
}

const GOAL_ICONS = ["🛟", "🌴", "✈️", "🏖️", "🏠", "🏡", "🚗", "🛵", "🏍️", "📱", "💻", "📷", "🎓", "💍", "👶", "🎁", "🎂", "🪔", "💎", "👑", "🪙", "💰", "🌍", "🐶", "🎸", "🎮", "⚽", "🧘", "🩺", "💼", "🎯", "⭐"];

const GOAL_KINDS = [
  { kind: "emergency", emoji: "🛟", label: "Emergency" },
  { kind: "travel", emoji: "🌴", label: "Travel" },
  { kind: "gadget", emoji: "📱", label: "Gadget" },
  { kind: "home", emoji: "🏠", label: "Home" },
  { kind: "education", emoji: "🎓", label: "Education" },
  { kind: "wedding", emoji: "💍", label: "Wedding" },
  { kind: "vehicle", emoji: "🛵", label: "Vehicle" },
  { kind: "other", emoji: "🎯", label: "Other" },
];

export function GoalSheet({ data, id, onClose, refresh }) {
  const goal = data.goals.find((g) => g.id === id);
  const [kind, setKind] = useState(goal?.kind ?? "travel");
  const [emoji, setEmoji] = useState(goal?.emoji ?? "🌴");
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState(rupees(goal?.target));
  const [mode, setMode] = useState("edit");
  const [amount, setAmount] = useState("");
  const [toGoal, setToGoal] = useState("");
  const { busy, error, run } = useAsync();
  const toast = useToast();
  const isDefault = goal && data.settings.defaultGoalId === goal.id;

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      if (goal) await patch(`/goals/${goal.id}`, { name, emoji, target: parseRupees(target) });
      else await post("/goals", { name, emoji, kind, target: parseRupees(target) });
      toast(goal ? "Goal updated" : "Goal created");
      await refresh();
      onClose();
    }).catch(() => {});
  };
  const withdraw = (e) => {
    e.preventDefault();
    run(async () => {
      await post(`/goals/${goal.id}/withdraw`, { amount: parseRupees(amount), toGoalId: toGoal ? Number(toGoal) : undefined, note: toGoal ? "" : "Spent from savings" });
      toast(toGoal ? "Moved between goals" : "Withdrawal recorded");
      await refresh();
      onClose();
    }).catch(() => {});
  };
  const makeDefault = () =>
    run(async () => {
      await patch("/me/settings", { defaultGoalId: goal.id });
      toast("New savings will go here by default");
      await refresh();
    }).catch(() => {});
  const archive = () =>
    run(async () => {
      await patch(`/goals/${goal.id}`, { archived: true });
      await refresh();
      onClose();
    }).catch(() => {});

  if (goal && mode === "withdraw") {
    const others = data.goals.filter((g) => g.id !== goal.id);
    return (
      <Sheet title={`Take money out of ${goal.name}`} onClose={onClose}>
        <form className="stack" onSubmit={withdraw}>
          <p className="small muted">Record money you took out of your savings account for this goal, or reassign it to another goal. Rove only updates its records — move the actual money in your bank app.</p>
          <Field label="Amount" hint={`Up to ${money(goal.balance)}`}>{(p) => <RupeeInput {...p} value={amount} onChange={setAmount} />}</Field>
          {others.length > 0 && (
            <Field label="Where to">
              {(p) => (
                <select {...p} className="select" value={toGoal} onChange={(e) => setToGoal(e.target.value)}>
                  <option value="">I spent / withdrew it</option>
                  {others.map((g) => <option key={g.id} value={g.id}>Move to {g.name}</option>)}
                </select>
              )}
            </Field>
          )}
          <ErrorNote error={error} />
          <button className="btn btn-primary btn-block" disabled={busy || !(parseRupees(amount) > 0)}>Confirm</button>
          <button type="button" className="btn btn-soft btn-block" onClick={() => setMode("edit")}>Back</button>
        </form>
      </Sheet>
    );
  }

  return (
    <Sheet title={goal ? <><Emoji e={goal.emoji} size={22} /> {goal.name}</> : "New goal"} onClose={onClose}>
      <form className="stack" onSubmit={save}>
        {goal && (
          <div className="card-flat stack-sm">
            <div className="kv"><span>Saved</span><span className="num">{money(goal.balance)}</span></div>
            <div className="kv"><span>Still to go</span><span className="num">{money(Math.max(0, goal.target - goal.balance))}</span></div>
            {data.pot.avgMonthly > 0 && goal.balance < goal.target && (
              <div className="kv"><span>At your current pace</span><span>~{Math.ceil((goal.target - goal.balance) / data.pot.avgMonthly)} months</span></div>
            )}
          </div>
        )}
        {!goal && (
          <div className="chips">
            {GOAL_KINDS.map((g) => (
              <button type="button" key={g.kind} className="chip" aria-pressed={kind === g.kind} onClick={() => { setKind(g.kind); setEmoji(g.emoji); }}>
                <Emoji e={g.emoji} size={18} /> {g.label}
              </button>
            ))}
          </div>
        )}
        <Field label="Name">{(p) => <input {...p} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Goa with friends" />}</Field>
        <div className="stack-sm">
          <span className="h3" style={{ fontSize: 14 }}>Icon</span>
          <div className="emoji-grid" role="radiogroup" aria-label="Goal icon">
            {GOAL_ICONS.map((e) => (
              <button type="button" key={e} role="radio" aria-checked={emoji === e} onClick={() => setEmoji(e)}>
                <Emoji e={e} size={30} />
              </button>
            ))}
          </div>
        </div>
        <Field label="Target">{(p) => <RupeeInput {...p} value={target} onChange={setTarget} />}</Field>
        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || !name.trim() || !(parseRupees(target) >= 100_00)}>{goal ? "Save" : "Create goal"}</button>
        {goal && (
          <div className="stack-sm">
            {!isDefault && <button type="button" className="btn btn-soft btn-block" onClick={makeDefault} disabled={busy}><Star size={16} /> Make this my default goal</button>}
            {goal.balance > 0 && <button type="button" className="btn btn-soft btn-block" onClick={() => setMode("withdraw")}><ArrowRightLeft size={16} /> Withdraw or move money</button>}
            {goal.balance === 0 && data.goals.length > 1 && (
              <button type="button" className="link-btn" style={{ color: "var(--bad)" }} onClick={archive} disabled={busy}><Archive size={14} /> Archive goal</button>
            )}
          </div>
        )}
      </form>
    </Sheet>
  );
}
