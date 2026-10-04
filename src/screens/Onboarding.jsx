import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Landmark, Smartphone, PiggyBank, Trophy } from "lucide-react";
import { PERSONAS, money, parseRupees, roundUp, stepFor } from "../../shared/money.js";
import { isVpa } from "../../shared/upi.js";
import { post } from "../api.js";
import { Emoji, Field, RupeeInput, Seg, useAsync, ErrorNote } from "../ui.jsx";

const PERSONA_EMOJI = { student: "🎓", professional: "💼", business: "🏢", hni: "💎" };
const PLAN_FOR = { student: "a student", professional: "a working professional", business: "a business owner", hni: "a high-net-worth individual" };

// Monthly income bands per persona; the midpoint seeds the payday suggestion (editable later).
const INCOME = {
  student: [["Under ₹10k", 5_000], ["₹10k–25k", 17_500], ["₹25k+", 35_000]],
  professional: [["Under ₹30k", 20_000], ["₹30k–75k", 50_000], ["₹75k–2L", 1_20_000], ["₹2L+", 3_00_000]],
  business: [["Under ₹1L", 60_000], ["₹1L–5L", 3_00_000], ["₹5L+", 8_00_000]],
  hni: [["₹5L–20L", 10_00_000], ["₹20L+", 30_00_000]],
};

export const WORRIES = [
  { id: "small-spends", emoji: "🫗", label: "Small spends add up", tip: "Smart round-ups catch exactly these. Pay through Rove for a week and watch the pot." },
  { id: "card-debt", emoji: "💳", label: "Credit card bills", tip: "Add your card after setup. Card Shield shows what to keep aside so you always pay in full." },
  { id: "no-cushion", emoji: "🛟", label: "No emergency fund", tip: "Your first goal is an emergency fund. Aim for 3–6 months of essentials." },
  { id: "idle-money", emoji: "📈", label: "Money just sits idle", tip: "Once your cushion is set, the Grow tab shows real fund returns so savings can work harder." },
  { id: "irregular-income", emoji: "🌊", label: "My income is irregular", tip: "Set aside a share whenever income lands, not on a fixed date. Smart round-ups do the rest." },
];

const SERIOUS = [
  { value: 1, label: "Gentle", hint: "1x round-ups" },
  { value: 2, label: "Steady", hint: "2x round-ups" },
  { value: 3, label: "All-in", hint: "3x round-ups" },
];

const GOAL_TEMPLATES = [
  { kind: "emergency", emoji: "🛟", name: "Emergency fund" },
  { kind: "travel", emoji: "🌴", name: "A trip" },
  { kind: "gadget", emoji: "📱", name: "New phone" },
  { kind: "home", emoji: "🏠", name: "Home deposit" },
  { kind: "education", emoji: "🎓", name: "Education" },
  { kind: "other", emoji: "🎯", name: "Something else" },
];

const EXAMPLES = [347, 2_450, 18_600];

export function Onboarding({ data, onDone }) {
  const [step, setStep] = useState(0);
  // About you
  const [persona, setPersona] = useState(null);
  const [income, setIncome] = useState(null); // rupees, 0 = prefer not to say
  const [worry, setWorry] = useState(null);
  const [multiplier, setMultiplier] = useState(1);
  // Plan (seeded from answers, editable)
  const [mode, setMode] = useState("smart");
  const [fixedStep, setFixedStep] = useState(10);
  const [cap, setCap] = useState("");
  const [percent, setPercent] = useState(10);
  // Savings account
  const [destName, setDestName] = useState("");
  const [destVpa, setDestVpa] = useState("");
  const [destKind, setDestKind] = useState("savings");
  // Goal
  const [tpl, setTpl] = useState(GOAL_TEMPLATES[0]);
  const [goalName, setGoalName] = useState(GOAL_TEMPLATES[0].name);
  const [target, setTarget] = useState("");
  const { busy, error, run } = useAsync();

  const p = persona ? PERSONAS[persona] : null;
  const settingsPreview = { roundupMode: mode, persona: persona ?? "professional", roundupStep: fixedStep };
  const examples = useMemo(
    () => EXAMPLES.map((r) => ({ spend: r * 100, saved: roundUp(r * 100, stepFor(r * 100, settingsPreview), multiplier) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, persona, fixedStep, multiplier],
  );

  // Seed the plan the moment the questions are answered.
  const buildPlan = () => {
    setCap(String(p.monthlyCap / 100));
    setPercent(worry === "irregular-income" ? Math.max(p.paydayPercent, 15) : p.paydayPercent);
    // Whatever the worry, a cushion comes first: it's what stops a surprise bill becoming card debt.
    setTpl(GOAL_TEMPLATES[0]);
    setGoalName(GOAL_TEMPLATES[0].name);
    // Six months of essentials, assuming essentials are about half of income.
    const suggested = income ? Math.round((income * 3) / 1000) * 1000 : 1_00_000;
    setTarget(String(Math.max(suggested, 10_000)));
  };

  const vpaOk = isVpa(destVpa);
  const targetPaise = parseRupees(target);
  const capPaise = cap ? parseRupees(cap) : 0;
  const paydayPaise = income ? Math.floor((income * percent) / 100) * 100 : 0;

  const finish = () =>
    run(async () => {
      await post("/me/onboarding", {
        settings: {
          persona,
          worry: worry ?? "",
          roundupMode: mode,
          roundupStep: fixedStep,
          multiplier,
          monthlyCap: capPaise ?? 0,
          salary: income ? income * 100 : 0,
          paydayPercent: percent,
          destVpa: destVpa.trim(),
          destName: destName.trim() || "My savings account",
          destKind,
        },
        goal: { name: goalName.trim() || tpl.name, emoji: tpl.emoji, kind: tpl.kind, target: targetPaise },
      });
      await onDone();
    }).catch(() => {});

  const worryInfo = WORRIES.find((w) => w.id === worry);

  const steps = [
    {
      ok: true,
      cta: "Sounds fair",
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Hi {data.user.name} <Emoji e="👋" size={16} /></p>
            <h1 className="h1">Here's the honest deal.</h1>
          </div>
          <div className="stack">
            {[
              [Smartphone, "You pay in your own UPI app", "Rove prepares the payment and opens GPay, PhonePe, Paytm or your bank app. You enter your UPI PIN there — never in Rove."],
              [PiggyBank, "Round-ups are set aside, then moved", "Each payment's spare change goes into your Future Pot. One tap moves it to your own savings account. Until then, it's a promise, not money."],
              [Landmark, "Rove never holds your money", "Savings sit in your bank account, in your name. Rove keeps the score."],
              [Trophy, "Rewards for habits, not spending", "Coins and streaks come from saving and paying in full — never from spending more."],
            ].map(([Icon, t, b]) => (
              <div key={t} className="row" style={{ alignItems: "flex-start" }}>
                <span className="list-icon" style={{ color: "var(--accent)" }}><Icon size={20} /></span>
                <div className="stack-sm grow"><b>{t}</b><span className="small muted">{b}</span></div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      ok: persona && income !== null && worry && multiplier,
      cta: "Build my plan",
      onNext: buildPlan,
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">About you · 4 quick taps</p>
            <h1 className="h1">Let's fit Rove to your life.</h1>
          </div>
          <div className="stack-sm">
            <span className="h3">I am a…</span>
            <div className="persona-grid" role="radiogroup" aria-label="I am a">
              {Object.entries(PERSONAS).map(([id, x]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={persona === id}
                  onClick={() => {
                    setPersona(id);
                    setIncome(null);
                  }}
                >
                  <Emoji e={PERSONA_EMOJI[id]} size={30} />
                  <b>{x.label}</b>
                  <span className="faint">{x.blurb}</span>
                </button>
              ))}
            </div>
          </div>
          {persona && (
            <div className="stack-sm">
              <span className="h3">{persona === "student" ? "Money I get each month" : persona === "business" ? "Typical monthly income" : "Monthly income"}</span>
              <div className="chips" role="radiogroup" aria-label="Monthly income">
                {[...INCOME[persona], ["Prefer not to say", 0]].map(([label, v]) => (
                  <button key={label} type="button" className="chip" role="radio" aria-checked={income === v} onClick={() => setIncome(v)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="stack-sm">
            <span className="h3">My biggest money worry</span>
            <div className="chips" role="radiogroup" aria-label="Biggest money worry">
              {WORRIES.map((w) => (
                <button key={w.id} type="button" className="chip" role="radio" aria-checked={worry === w.id} onClick={() => setWorry(w.id)}>
                  <Emoji e={w.emoji} size={18} /> {w.label}
                </button>
              ))}
            </div>
          </div>
          <div className="stack-sm">
            <span className="h3">How serious are you about saving?</span>
            <Seg label="How serious" value={multiplier} onChange={setMultiplier} options={SERIOUS.map((s) => ({ value: s.value, label: s.label }))} />
            <span className="faint">{SERIOUS.find((s) => s.value === multiplier).hint}. You can change this any time.</span>
          </div>
        </div>
      ),
    },
    {
      ok: true,
      cta: "Looks good",
      body: p && (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Your Rove plan</p>
            <h1 className="h1">Made for {PLAN_FOR[persona]}.</h1>
          </div>
          <div className="card stack">
            <div className="row-between">
              <b>Round-ups</b>
              <Seg label="Round-up style" value={mode} onChange={setMode} options={[{ value: "smart", label: "Smart" }, { value: "fixed", label: "Fixed" }]} />
            </div>
            {mode === "smart" ? (
              <p className="small muted">
                Scale with each payment:{" "}
                {p.bands.map(([below, s], i) => (i === p.bands.length - 1 ? `bigger payments → next ₹${s.toLocaleString("en-IN")}` : `under ₹${below.toLocaleString("en-IN")} → next ₹${s.toLocaleString("en-IN")}`)).join(" · ")}.
              </p>
            ) : (
              <Seg label="Round up to the next" value={fixedStep} onChange={setFixedStep} options={[10, 50, 100, 500, 1000].map((v) => ({ value: v, label: `₹${v.toLocaleString("en-IN")}` }))} />
            )}
            <div className="stack-sm">
              {examples.map((x) => (
                <div key={x.spend} className="kv">
                  <span>A {money(x.spend)} payment</span>
                  <span className="good">+{money(x.saved)} saved</span>
                </div>
              ))}
            </div>
            <Seg label="Multiplier" value={multiplier} onChange={setMultiplier} options={SERIOUS.map((s) => ({ value: s.value, label: `${s.value}x` }))} />
          </div>
          <div className="grid-2">
            <Field label="Monthly round-up cap" hint="Keeps round-ups from squeezing your month.">
              {(f) => <RupeeInput {...f} value={cap} onChange={setCap} />}
            </Field>
            <Field label={persona === "business" ? "Set aside when income lands" : "Pay yourself first on payday"} hint={paydayPaise ? `≈ ${money(paydayPaise)} a month` : "Add your income in Settings later"}>
              {(f) => (
                <select {...f} className="select" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>
                  {[0, 5, 10, 15, 20, 25, 30, 40].map((v) => <option key={v} value={v}>{v}% of income</option>)}
                </select>
              )}
            </Field>
          </div>
          {worryInfo && (
            <div className="alert alert-info">
              <Emoji e={worryInfo.emoji} size={20} />
              <span className="small"><b>For “{worryInfo.label.toLowerCase()}”:</b> {worryInfo.tip}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      ok: vpaOk,
      cta: "Continue",
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Where your savings live</p>
            <h1 className="h1">Pick a separate account.</h1>
            <p className="muted">
              Use a <b>different</b> account from the one you spend from — a second savings account, a high-interest savings account or a small-finance bank. Out of sight, out of spend.
            </p>
          </div>
          <Seg label="Account type" value={destKind} onChange={setDestKind} options={[{ value: "savings", label: "Savings account" }, { value: "investment", label: "Investment account" }]} />
          <Field label="Name it">{(f) => <input {...f} className="input" value={destName} onChange={(e) => setDestName(e.target.value)} placeholder="e.g. Kotak savings" maxLength={60} />}</Field>
          <Field label="That account's UPI ID" hint="Find it in your UPI app under that bank account — like name@okicici or 98xxxxxx@ybl." error={destVpa && !vpaOk ? "That doesn't look like a UPI ID" : null}>
            {(f) => (
              <input {...f} className="input" value={destVpa} onChange={(e) => setDestVpa(e.target.value.trim())} placeholder="you@bank" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" />
            )}
          </Field>
        </div>
      ),
    },
    {
      ok: targetPaise >= 100_00 && goalName.trim(),
      cta: busy ? "Setting up…" : "Start saving",
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Your first goal</p>
            <h1 className="h1">What are you saving for first?</h1>
            <p className="muted">Most people should start with an emergency fund: 3–6 months of essentials, so a surprise bill never becomes a loan.</p>
          </div>
          <div className="chips">
            {GOAL_TEMPLATES.map((g) => (
              <button
                key={g.kind}
                className="chip"
                aria-pressed={tpl.kind === g.kind}
                onClick={() => {
                  setTpl(g);
                  setGoalName(g.kind === "other" ? "" : g.name);
                }}
              >
                <Emoji e={g.emoji} size={18} /> {g.name}
              </button>
            ))}
          </div>
          <Field label="Goal name">{(f) => <input {...f} className="input" value={goalName} onChange={(e) => setGoalName(e.target.value)} maxLength={40} />}</Field>
          <Field label="Target amount" hint={tpl.kind === "emergency" && income ? "Suggested: about six months of essentials (assumed ~half your income)." : null}>
            {(f) => <RupeeInput {...f} value={target} onChange={setTarget} />}
          </Field>
        </div>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const current = steps[step];
  return (
    <div className="shell" style={{ paddingBottom: 24 }}>
      <div className="main" style={{ paddingTop: "calc(24px + env(safe-area-inset-top))" }}>
        <div className="step-dots" aria-hidden="true">
          {steps.map((_, i) => <i key={i} data-on={i === step} />)}
        </div>
        {current.body}
        <ErrorNote error={error} />
        <div className="row">
          {step > 0 && (
            <button className="btn btn-soft" onClick={() => setStep(step - 1)} aria-label="Back"><ArrowLeft size={18} /></button>
          )}
          <button
            className="btn btn-primary grow"
            disabled={!current.ok || busy}
            onClick={() => {
              if (last) return finish();
              current.onNext?.();
              setStep(step + 1);
            }}
          >
            {current.cta} <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
