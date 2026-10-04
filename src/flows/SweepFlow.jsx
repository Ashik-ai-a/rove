import { useState } from "react";
import { ArrowRight, Info } from "lucide-react";
import { money } from "../../shared/money.js";
import { buildUpiLink } from "../../shared/upi.js";
import { post } from "../api.js";
import { Coin, Emoji, Money, Sheet, useAsync, useBurst, useToast, ErrorNote } from "../ui.jsx";
import { UpiHandoff } from "../components/UpiHandoff.jsx";

const REASONS = { roundup: "Round-ups", payday: "Payday saving", manual: "Extra you added" };

export function SweepFlow({ data, onClose, onDone, onOpenSettings }) {
  const { pot, goals, settings } = data;
  const [goalId, setGoalId] = useState(settings.defaultGoalId ?? goals[0]?.id ?? null);
  // A transfer started earlier but never confirmed is resumed, never duplicated.
  const [handoff, setHandoff] = useState(() => {
    const w = pot.pendingSweep;
    if (!w) return null;
    return {
      id: w.id,
      amount: w.amount,
      destVpa: w.dest_vpa,
      destName: w.dest_name,
      upiLink: buildUpiLink({ vpa: w.dest_vpa, name: w.dest_name, amount: w.amount, note: "Rove savings" }),
    };
  });
  const [done, setDone] = useState(null);
  const { busy, error, run } = useAsync();
  const toast = useToast();
  const burst = useBurst();

  const groups = {};
  for (const p of pot.pledges) groups[p.reason] = (groups[p.reason] ?? 0) + p.amount;

  async function start() {
    await run(async () => {
      const res = await post("/sweeps", { goalId });
      setHandoff(res);
    }).catch(() => {});
  }

  async function settle(status, utr) {
    await run(async () => {
      const res = await post(`/sweeps/${handoff.id}/status`, { status, utr });
      onDone?.();
      if (status === "success") {
        burst();
        setDone({ ...res, amount: handoff.amount });
      } else {
        toast("No problem — your round-ups are still set aside.");
        onClose();
      }
    }).catch((e) => toast(e.message, "bad"));
  }

  if (done) {
    return (
      <Sheet title="" onClose={onClose}>
        <div className="stack" style={{ textAlign: "center" }}>
          <div><Emoji e="🎉" size={72} /></div>
          <h3 className="h1 num">{money(done.amount, done.amount % 100 !== 0)}</h3>
          <p className="muted">is now in your savings account. That's real money, working for future you.</p>
          <div className="row" style={{ justifyContent: "center", gap: 8 }}>
            {done.coins > 0 && <span className="tag tag-gold"><Coin size={16} /> +{done.coins} coins</span>}
            {done.streak > 0 && <span className="tag tag-accent"><Emoji e="🔥" size={14} /> {done.streak}-week streak</span>}
          </div>
          <p className="faint">A scratch card is waiting for you in Rewards.</p>
          <button className="btn btn-primary btn-block" onClick={onClose}>Lovely</button>
        </div>
      </Sheet>
    );
  }

  if (handoff) {
    return (
      <Sheet title="Move to savings" onClose={onClose}>
        <UpiHandoff
          link={handoff.upiLink}
          amount={handoff.amount}
          payeeName={handoff.destName ?? (settings.destName || "My savings")}
          payeeVpa={handoff.destVpa ?? settings.destVpa}
          mode="sweep"
          busy={busy}
          onResult={settle}
        />
      </Sheet>
    );
  }

  const noDest = !settings.destVpa;
  return (
    <Sheet title="Move to savings" onClose={onClose}>
      <div className="stack">
        <div className="card-flat" style={{ textAlign: "center" }}>
          <p className="eyebrow">Ready to move</p>
          <p className="h1 num" style={{ fontSize: 40 }}>
            <Money value={pot.unswept} exact={pot.unswept % 100 !== 0} />
          </p>
          <div className="stack-sm" style={{ marginTop: 10 }}>
            {Object.entries(groups).map(([k, v]) => (
              <div key={k} className="kv">
                <span>{REASONS[k] ?? k}</span>
                <span className="num">{money(v, v % 100 !== 0)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="stack-sm">
          <span className="h3" style={{ fontSize: 14 }}>Put it towards</span>
          <div className="chips">
            {goals.map((g) => (
              <button key={g.id} className="chip" aria-pressed={goalId === g.id} onClick={() => setGoalId(g.id)}>
                <Emoji e={g.emoji} size={18} /> {g.name}
              </button>
            ))}
          </div>
        </div>

        <div className="row card-flat">
          <span className="small grow">
            From your bank <ArrowRight size={14} style={{ verticalAlign: "middle" }} /> <b>{settings.destName || "Savings account"}</b>
            <br />
            <span className="faint num">{settings.destVpa || "No savings account added yet"}</span>
          </span>
          <button className="link-btn" onClick={onOpenSettings}>Change</button>
        </div>

        <div className="alert alert-info">
          <Info size={18} />
          <span className="small">
            This is a UPI transfer from your spending account to your <b>own</b> savings{settings.destKind === "investment" ? "/investment" : ""} account. Rove never holds your money.
          </span>
        </div>

        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || noDest || pot.unswept < 100 || !goalId} onClick={start}>
          {noDest ? "Add your savings account first" : `Move ${money(pot.unswept, pot.unswept % 100 !== 0)}`}
        </button>
      </div>
    </Sheet>
  );
}

export function BoostFlow({ data, onClose, onDone }) {
  const { pot, settings } = data;
  const [mode, setMode] = useState(!pot.paydayDone && pot.paydayAmount > 0 ? "payday" : "manual");
  const [text, setText] = useState(mode === "payday" ? String(pot.paydayAmount / 100) : "");
  const { busy, error, run } = useAsync();
  const toast = useToast();
  const amount = Math.round(Number(text.replace(/,/g, "")) * 100);
  const save = () =>
    run(async () => {
      await post("/pledges", { amount, reason: mode });
      toast(mode === "payday" ? "Paid yourself first. Future you says thanks." : "Added to your Future Pot");
      onDone?.();
      onClose();
    }).catch(() => {});
  return (
    <Sheet title="Add to Future Pot" onClose={onClose}>
      <div className="stack">
        <div className="seg" role="radiogroup" aria-label="Type">
          <button role="radio" aria-checked={mode === "payday"} disabled={pot.paydayDone} onClick={() => { setMode("payday"); setText(String(pot.paydayAmount / 100)); }}>
            Payday {pot.paydayDone ? "✓" : ""}
          </button>
          <button role="radio" aria-checked={mode === "manual"} onClick={() => setMode("manual")}>Extra</button>
        </div>
        {mode === "payday" ? (
          <p className="small muted">
            Pay yourself first: set aside {settings.paydayMode === "percent" ? `${settings.paydayPercent}% of your income` : "your fixed amount"} the day salary lands, before spending starts. It's the single habit that moves the needle most — round-ups alone are a start, not a plan.
          </p>
        ) : (
          <p className="small muted">Got a bonus, refund or cashback? Send part of it to future you.</p>
        )}
        <div className="prefix-input">
          <span>₹</span>
          <input className="input num" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Amount" placeholder="0" />
        </div>
        {mode === "payday" && !settings.salary && <p className="faint">Tip: add your monthly income in Settings and Rove will suggest this amount.</p>}
        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || !(amount >= 100)} onClick={save}>
          Set aside {amount >= 100 ? money(amount, amount % 100 !== 0) : ""}
        </button>
        <p className="faint">Set-aside money is a promise until you move it — then it's real.</p>
      </div>
    </Sheet>
  );
}
