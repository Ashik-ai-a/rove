import { useState } from "react";
import { ChevronRight, SlidersHorizontal, Gauge, CalendarPlus, FileUp, Download, KeyRound, LogOut, Trash2, Info, LifeBuoy } from "lucide-react";
import { PERSONAS, money, paiseToRupeeString, parseRupees } from "../../shared/money.js";
import { scoreBand } from "../../shared/rewards.js";
import { parseStatement } from "../../shared/statement.js";
import { isVpa } from "../../shared/upi.js";
import { del, patch, post } from "../api.js";
import { Bar, Emoji, Field, Ring, RupeeInput, Seg, Sheet, Switch, useAsync, useToast, ErrorNote } from "../ui.jsx";

export function Profile({ data, open, onClose, onSignedOut }) {
  const { user } = data;
  const { busy, run } = useAsync();
  const logout = () =>
    run(async () => {
      await post("/auth/logout");
      onSignedOut();
    }).catch(() => {});
  const items = [
    [SlidersHorizontal, "Saving rules & accounts", "Round-ups, savings account, payday, theme", () => open("settings")],
    [Gauge, "Habits score", "What it measures and how to raise it", () => open("score")],
    [LifeBuoy, "Failed payments", "Track refunds and compensation", () => open("disputes")],
    [CalendarPlus, "Add reminders to my calendar", "Bills and card due dates", () => open("calendar")],
    [FileUp, "Import a bank statement", "Catch spends made outside Rove", () => open("import")],
    [Download, "Download my data", "Everything Rove stores about you, as JSON", null, "/api/me/export"],
    ...(user.demo ? [] : [[KeyRound, "Change PIN", "", () => open("pin")]]),
    [Info, "How Rove works & what it can't do", "", () => open("about")],
  ];
  return (
    <Sheet title="" onClose={onClose}>
      <div className="stack">
        <div className="row">
          <span className="avatar" style={{ width: 56, height: 56, fontSize: 22 }}>{user.name.slice(0, 1).toUpperCase()}</span>
          <div className="grow">
            <h2 className="h2">{user.name}</h2>
            <p className="faint num">{user.demo ? "Sample account" : `+91 ${user.phone.slice(0, 5)} ${user.phone.slice(5)}`}</p>
          </div>
          <span className="tag tag-gold">{data.rewards.level.name}</span>
        </div>
        <div className="list">
          {items.map(([Icon, title, sub, onClick, href]) =>
            href ? (
              <a key={title} className="list-item" href={href} download style={{ color: "inherit", textDecoration: "none" }}>
                <span className="list-icon"><Icon size={20} /></span>
                <span className="grow"><span className="list-title" style={{ display: "block" }}>{title}</span>{sub && <span className="list-sub" style={{ display: "block" }}>{sub}</span>}</span>
                <ChevronRight size={18} />
              </a>
            ) : (
              <button key={title} className="list-item" onClick={onClick}>
                <span className="list-icon"><Icon size={20} /></span>
                <span className="grow"><span className="list-title" style={{ display: "block" }}>{title}</span>{sub && <span className="list-sub" style={{ display: "block" }}>{sub}</span>}</span>
                <ChevronRight size={18} />
              </button>
            ),
          )}
        </div>
        <button className="btn btn-soft btn-block" disabled={busy} onClick={logout}><LogOut size={18} /> Log out</button>
        <button className="link-btn" style={{ color: "var(--bad)" }} onClick={() => open("deleteAccount")}><Trash2 size={14} /> Delete my account</button>
      </div>
    </Sheet>
  );
}

const rupees = (p) => (p ? paiseToRupeeString(p) : "");

export function Settings({ data, onClose, refresh }) {
  const s = data.settings;
  const [step, setStep] = useState(s.roundupStep);
  const [mode, setMode] = useState(s.roundupMode);
  const [persona, setPersona] = useState(s.persona);
  const [multiplier, setMultiplier] = useState(s.multiplier);
  const [onCard, setOnCard] = useState(s.roundupOnCard);
  const [cap, setCap] = useState(rupees(s.monthlyCap));
  const [destName, setDestName] = useState(s.destName);
  const [destVpa, setDestVpa] = useState(s.destVpa);
  const [destKind, setDestKind] = useState(s.destKind);
  const [salary, setSalary] = useState(rupees(s.salary));
  const [paydayDay, setPaydayDay] = useState(s.paydayDay);
  const [paydayMode, setPaydayMode] = useState(s.paydayMode);
  const [percent, setPercent] = useState(s.paydayPercent);
  const [fixed, setFixed] = useState(rupees(s.paydayFixed));
  const [essentials, setEssentials] = useState(rupees(s.essentials));
  const [theme, setTheme] = useState(s.theme === "light" ? "system" : s.theme);
  const { busy, error, run } = useAsync();
  const toast = useToast();
  const canFive = data.rewards.level.index >= 2;
  const themes = [
    { value: "system", label: "Classic" },
    { value: "dark", label: "Dark" },
    ...data.rewards.owned.filter((o) => o.startsWith("theme-")).map((o) => ({ value: o.slice(6), label: o.slice(6)[0].toUpperCase() + o.slice(7) })),
  ];

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await patch("/me/settings", {
        roundupStep: step,
        roundupMode: mode,
        persona,
        multiplier,
        roundupOnCard: onCard,
        monthlyCap: cap ? parseRupees(cap) : 0,
        destName: destName.trim(),
        destVpa: destVpa.trim(),
        destKind,
        salary: salary ? parseRupees(salary) : 0,
        paydayDay,
        paydayMode,
        paydayPercent: percent,
        paydayFixed: fixed ? parseRupees(fixed) : 0,
        essentials: essentials ? parseRupees(essentials) : 0,
        theme,
      });
      toast("Settings saved");
      await refresh();
      onClose();
    }).catch(() => {});
  };

  return (
    <Sheet title="Saving rules & accounts" onClose={onClose}>
      <form className="stack-lg" onSubmit={save}>
        <section className="stack">
          <h3 className="h3">Round-ups</h3>
          <Seg label="Round-up style" value={mode} onChange={setMode} options={[{ value: "smart", label: "Smart (scales with payment)" }, { value: "fixed", label: "Fixed step" }]} />
          {mode === "smart" ? (
            <div className="stack-sm">
              <div className="chips" role="radiogroup" aria-label="Round-up profile">
                {Object.entries(PERSONAS).map(([id, x]) => (
                  <button type="button" key={id} className="chip" role="radio" aria-checked={persona === id} onClick={() => setPersona(id)}>{x.label}</button>
                ))}
              </div>
              <p className="faint">
                {PERSONAS[persona].bands.map(([below, st], i, all) => (i === all.length - 1 ? `bigger → next ₹${st.toLocaleString("en-IN")}` : `under ₹${below.toLocaleString("en-IN")} → next ₹${st.toLocaleString("en-IN")}`)).join(" · ")}
              </p>
            </div>
          ) : (
            <Seg label="Round up to the next" value={step} onChange={setStep} options={[10, 50, 100, 500, 1000].map((v) => ({ value: v, label: `₹${v.toLocaleString("en-IN")}` }))} />
          )}
          <Seg
            label="Multiplier"
            value={multiplier}
            onChange={setMultiplier}
            options={[1, 2, 3, ...(canFive ? [5] : [])].map((v) => ({ value: v, label: `${v}x` }))}
          />
          {!canFive && <p className="faint">5x unlocks at the Builder level.</p>}
          <label className="row-between">
            <span className="small">Round up credit card payments too</span>
            <Switch checked={onCard} onChange={setOnCard} label="Round up card payments" />
          </label>
          <Field label="Monthly round-up cap" hint="A ceiling so round-ups never squeeze your month. Leave empty for no cap.">
            {(p) => <RupeeInput {...p} value={cap} onChange={setCap} placeholder="No cap" />}
          </Field>
        </section>

        <section className="stack">
          <h3 className="h3">Where savings go</h3>
          <Seg label="Account type" value={destKind} onChange={setDestKind} options={[{ value: "savings", label: "Savings" }, { value: "investment", label: "Investment" }]} />
          <Field label="Account name">{(p) => <input {...p} className="input" value={destName} onChange={(e) => setDestName(e.target.value)} maxLength={60} />}</Field>
          <Field label="UPI ID" error={destVpa && !isVpa(destVpa) ? "That doesn't look like a UPI ID" : null} hint="Must be a different account from the one you pay from.">
            {(p) => <input {...p} className="input" value={destVpa} onChange={(e) => setDestVpa(e.target.value.trim())} autoCapitalize="none" spellCheck={false} />}
          </Field>
        </section>

        <section className="stack">
          <h3 className="h3">Payday & essentials</h3>
          <div className="grid-2">
            <Field label="Monthly income">{(p) => <RupeeInput {...p} value={salary} onChange={setSalary} />}</Field>
            <Field label="Payday">
              {(p) => (
                <select {...p} className="select" value={paydayDay} onChange={(e) => setPaydayDay(Number(e.target.value))}>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>Day {d}</option>)}
                </select>
              )}
            </Field>
          </div>
          <Seg label="Pay yourself first" value={paydayMode} onChange={setPaydayMode} options={[{ value: "percent", label: "% of income" }, { value: "fixed", label: "Fixed amount" }]} />
          {paydayMode === "percent" ? (
            <Field label="Set aside">
              {(p) => (
                <select {...p} className="select" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>
                  {[0, 5, 10, 15, 20, 25, 30, 40, 50].map((v) => <option key={v} value={v}>{v}%</option>)}
                </select>
              )}
            </Field>
          ) : (
            <Field label="Set aside each payday">{(p) => <RupeeInput {...p} value={fixed} onChange={setFixed} />}</Field>
          )}
          <Field label="Monthly essentials" hint="Rent, food, bills, EMIs, transport. Used to size your emergency fund (aim for 6 months).">
            {(p) => <RupeeInput {...p} value={essentials} onChange={setEssentials} />}
          </Field>
        </section>

        <section className="stack">
          <h3 className="h3">Appearance</h3>
          <Seg label="Theme" value={theme} onChange={setTheme} options={themes} />
        </section>

        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || (destVpa && !isVpa(destVpa))}>Save</button>
      </form>
    </Sheet>
  );
}

export function ScoreSheet({ data, onClose }) {
  const { score } = data;
  return (
    <Sheet title="Habits score" onClose={onClose}>
      <div className="stack">
        {score ? (
          <>
            <div className="row" style={{ justifyContent: "center" }}>
              <Ring value={(score.score - 300) / 600} size={130} stroke={11} color="var(--good)">
                <span className="num" style={{ fontSize: 32 }}>{score.score}</span>
                <br />
                <span className="faint">{scoreBand(score.score)}</span>
              </Ring>
            </div>
            <div className="stack">
              {score.parts.map((p) => (
                <div key={p.id} className="stack-sm">
                  <div className="row-between small">
                    <span>{p.label} <span className="faint">({Math.round(p.weight * 100)}%)</span></span>
                    <b className="num">{Math.round(p.value * 100)}%</b>
                  </div>
                  <Bar value={p.value} tone={p.value >= 0.8 ? "good" : p.value >= 0.5 ? "warn" : "bad"} label={p.label} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="muted">Add a bill or a credit card, or move your first savings, and your score appears here.</p>
        )}
        <div className="card-flat stack-sm small">
          <b>What this is — and isn't</b>
          <span className="muted">
            A 300–900 score of the habits that predict financial resilience: paying bills on time, paying cards in full, keeping utilization low, having an emergency cushion and saving consistently. It's built only from what you track in Rove.
          </span>
          <span className="muted">
            It is <b>not</b> your CIBIL or any credit bureau score, and Rove never shares it. The same habits do tend to improve your bureau score over time.
          </span>
        </div>
      </div>
    </Sheet>
  );
}

export function CalendarSheet({ data, onClose }) {
  const count = data.bills.length + data.cards.length;
  return (
    <Sheet title="Reminders in your calendar" onClose={onClose}>
      <div className="stack">
        <p className="muted small">
          Download a calendar file with a monthly event for each of your {count} bill{count === 1 ? "" : "s"} and card{count === 1 ? "" : "s"}, with an alert a few days before. Open it with Google Calendar, Apple Calendar or Outlook.
        </p>
        <a className="btn btn-primary btn-block" href="/api/calendar.ics" download aria-disabled={!count} style={!count ? { pointerEvents: "none", opacity: 0.5 } : undefined}>
          <CalendarPlus size={18} /> Download reminders (.ics)
        </a>
        <p className="faint">If you add or change bills later, download it again. Your calendar app works offline and reminds you even when Rove is closed.</p>
      </div>
    </Sheet>
  );
}

export function ImportSheet({ onClose, refresh }) {
  const [parsed, setParsed] = useState(null);
  const [parseError, setParseError] = useState("");
  const [roundups, setRoundups] = useState(true);
  const [result, setResult] = useState(null);
  const { busy, error, run } = useAsync();

  const onFile = async (file) => {
    setParseError("");
    setParsed(null);
    if (!file) return;
    if (file.size > 2_000_000) return setParseError("That file is too large. Use a statement under 2 MB.");
    try {
      const text = await file.text();
      const r = parseStatement(text);
      if (!r.rows.length) throw new Error("No debits found in that file.");
      setParsed({ ...r, name: file.name });
    } catch (e) {
      setParseError(e.message);
    }
  };
  const doImport = () =>
    run(async () => {
      const r = await post("/import", { rows: parsed.rows, roundups });
      setResult(r);
      await refresh();
    }).catch(() => {});

  const total = parsed?.rows.reduce((n, r) => n + r.amount, 0) ?? 0;
  return (
    <Sheet title="Import a bank statement" onClose={onClose}>
      {result ? (
        <div className="stack" style={{ textAlign: "center" }}>
          <div><Emoji e="📥" size={64} /></div>
          <h3 className="h2">{result.added} payments imported</h3>
          {result.skipped > 0 && <p className="muted small">{result.skipped} were already in Rove and skipped.</p>}
          {result.pledged > 0 && <p className="good"><b>+{money(result.pledged, true)}</b> in round-ups set aside</p>}
          <button className="btn btn-primary btn-block" onClick={onClose}>Done</button>
        </div>
      ) : (
        <div className="stack">
          <p className="small muted">
            Download a CSV statement from your bank's net banking (most banks: Accounts → Statement → CSV/Excel, then save as CSV). Rove reads it on your device and only uploads the debits — date, description and amount.
          </p>
          <label className="btn btn-soft btn-block">
            <FileUp size={18} /> Choose CSV file
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {parseError && <div className="alert alert-bad small" role="alert">{parseError}</div>}
          {parsed && (
            <>
              <div className="card-flat stack-sm">
                <b className="small">{parsed.name}</b>
                <div className="kv"><span>Debits found</span><span>{parsed.rows.length}</span></div>
                <div className="kv"><span>Total spent</span><span className="num">{money(total, true)}</span></div>
                {parsed.skipped > 0 && <div className="kv"><span>Rows skipped (unreadable)</span><span>{parsed.skipped}</span></div>}
              </div>
              <div className="list" style={{ maxHeight: 200, overflow: "auto" }}>
                {parsed.rows.slice(0, 30).map((r, i) => (
                  <div key={i} className="list-item small">
                    <span className="grow" style={{ minWidth: 0 }}><span className="list-title" style={{ display: "block", fontSize: 13 }}>{r.description}</span><span className="list-sub">{r.date}</span></span>
                    <span className="num">{money(r.amount, true)}</span>
                  </div>
                ))}
              </div>
              <label className="row-between">
                <span className="small">Round up spends from the last 31 days</span>
                <Switch checked={roundups} onChange={setRoundups} label="Round up imported spends" />
              </label>
              <ErrorNote error={error} />
              <button className="btn btn-primary btn-block" disabled={busy} onClick={doImport}>Import {parsed.rows.length} payments</button>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

export function PinSheet({ onClose }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { busy, error, run } = useAsync();
  const toast = useToast();
  const pin = (v) => v.replace(/\D/g, "").slice(0, 6);
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await post("/auth/pin", { currentPin: current, newPin: next });
      toast("PIN changed. Other devices were logged out.");
      onClose();
    }).catch(() => {});
  };
  return (
    <Sheet title="Change PIN" onClose={onClose}>
      <form className="stack" onSubmit={save}>
        <Field label="Current PIN">{(p) => <input {...p} className="input pin-input" type="password" inputMode="numeric" autoComplete="current-password" value={current} onChange={(e) => setCurrent(pin(e.target.value))} />}</Field>
        <Field label="New PIN">{(p) => <input {...p} className="input pin-input" type="password" inputMode="numeric" autoComplete="new-password" value={next} onChange={(e) => setNext(pin(e.target.value))} />}</Field>
        <ErrorNote error={error} />
        <button className="btn btn-primary btn-block" disabled={busy || current.length !== 6 || next.length !== 6}>Change PIN</button>
      </form>
    </Sheet>
  );
}

export function DeleteAccount({ data, onClose, onSignedOut }) {
  const [confirm, setConfirm] = useState("");
  const { busy, error, run } = useAsync();
  const go = () =>
    run(async () => {
      await del("/me");
      onSignedOut();
    }).catch(() => {});
  return (
    <Sheet title="Delete account" onClose={onClose}>
      <div className="stack">
        <p className="muted small">
          This permanently deletes your Rove account and everything in it: payments, goals, cards, bills, coins and badges. Money in your bank accounts is not affected. Download your data first if you want a copy.
        </p>
        <Field label='Type "DELETE" to confirm'>{(p) => <input {...p} className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}</Field>
        <ErrorNote error={error} />
        <button className="btn btn-danger btn-block" disabled={busy || confirm !== "DELETE"} onClick={go}>Delete {data.user.demo ? "sample account" : "my account"} forever</button>
      </div>
    </Sheet>
  );
}

export function About({ onClose }) {
  const rows = [
    ["What's real", "Payments you make through Rove open your own UPI app with the payee and amount filled in, and the money really moves. Moving your Future Pot is a real UPI transfer to your own savings account. Fund NAVs and returns are live AMFI data."],
    ["What Rove can't see", "A web app can't read your UPI app or bank. Rove knows about a payment because you made it through Rove, logged it, or imported a statement, and it asks you to confirm each result. Statement figures for cards come from you."],
    ["Round-ups are honest", "Spare change is “set aside” (a promise) until you move it, then “saved” (real money in your account). An exact ₹100 payment rounds up by ₹0 — Rove never invents savings."],
    ["Your money stays yours", "Rove never holds funds, never asks for your UPI PIN, card number, CVV, OTP or net-banking password."],
    ["Investing", "Rove shows real fund data and tracks holdings you record. It doesn't recommend specific funds or place orders. Mutual fund investments are subject to market risks."],
    ["Your data", "Stored on Rove's server so it works across devices. Download it any time, or delete your account and it's gone."],
  ];
  return (
    <Sheet title="How Rove works" onClose={onClose}>
      <div className="stack">
        {rows.map(([t, b]) => (
          <div key={t} className="stack-sm">
            <b>{t}</b>
            <span className="small muted">{b}</span>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function LeaveDemo({ onClose, onSignedOut }) {
  const { busy, run } = useAsync();
  const go = () =>
    run(async () => {
      await post("/auth/logout");
      onSignedOut();
    }).catch(() => {});
  return (
    <Sheet title="Make it yours" onClose={onClose}>
      <div className="stack">
        <p className="muted">
          You're in a sample account with made-up data. Create your own account with your mobile number and a PIN — it takes under a minute, and your real payments and savings start from zero.
        </p>
        <button className="btn btn-primary btn-block" disabled={busy} onClick={go}>Leave sample & create account</button>
      </div>
    </Sheet>
  );
}
