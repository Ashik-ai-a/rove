import { useState } from "react";
import { ArrowLeft, ArrowRight, Landmark, Smartphone, PiggyBank, Trophy } from "lucide-react";
import { money, parseRupees, roundUp } from "../../shared/money.js";
import { isVpa } from "../../shared/upi.js";
import { post } from "../api.js";
import { Emoji, Field, RupeeInput, Seg, useAsync, ErrorNote } from "../ui.jsx";

const GOAL_TEMPLATES = [
  { kind: "emergency", emoji: "🛟", name: "Emergency fund", target: 100_000 },
  { kind: "travel", emoji: "🌴", name: "A trip", target: 30_000 },
  { kind: "gadget", emoji: "📱", name: "New phone", target: 40_000 },
  { kind: "home", emoji: "🏠", name: "Home deposit", target: 3_00_000 },
  { kind: "other", emoji: "🎯", name: "Something else", target: 20_000 },
];

export function Onboarding({ data, onDone }) {
  const [step, setStep] = useState(0);
  const [destName, setDestName] = useState("");
  const [destVpa, setDestVpa] = useState("");
  const [destKind, setDestKind] = useState("savings");
  const [roundupStep, setRoundupStep] = useState(10);
  const [multiplier, setMultiplier] = useState(1);
  const [salary, setSalary] = useState("");
  const [percent, setPercent] = useState(10);
  const [tpl, setTpl] = useState(GOAL_TEMPLATES[0]);
  const [goalName, setGoalName] = useState(GOAL_TEMPLATES[0].name);
  const [target, setTarget] = useState(String(GOAL_TEMPLATES[0].target));
  const { busy, error, run } = useAsync();

  const vpaOk = isVpa(destVpa);
  const targetPaise = parseRupees(target);
  const salaryPaise = salary ? parseRupees(salary) : 0;

  const finish = () =>
    run(async () => {
      await post("/me/onboarding", {
        settings: {
          destVpa: destVpa.trim(),
          destName: destName.trim() || "My savings account",
          destKind,
          roundupStep,
          multiplier,
          salary: salaryPaise ?? 0,
          paydayPercent: percent,
        },
        goal: { name: goalName.trim() || tpl.name, emoji: tpl.emoji, kind: tpl.kind, target: targetPaise },
      });
      await onDone();
    }).catch(() => {});

  const steps = [
    {
      ok: true,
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
                <span className="list-icon" style={{ color: "var(--accent)" }}>
                  <Icon size={20} />
                </span>
                <div className="stack-sm grow">
                  <b>{t}</b>
                  <span className="small muted">{b}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      ok: vpaOk,
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Step 1 of 3</p>
            <h1 className="h1">Where should your savings live?</h1>
            <p className="muted">
              Use a <b>different</b> account from the one you spend from — a second savings account, a high-interest savings account, or a small-finance bank account. Out of sight, out of spend.
            </p>
          </div>
          <Seg
            label="Account type"
            value={destKind}
            onChange={setDestKind}
            options={[
              { value: "savings", label: "Savings account" },
              { value: "investment", label: "Investment account" },
            ]}
          />
          <Field label="Name it">
            {(p) => <input {...p} className="input" value={destName} onChange={(e) => setDestName(e.target.value)} placeholder="e.g. Kotak savings" maxLength={60} />}
          </Field>
          <Field label="That account's UPI ID" hint="Find it in your UPI app under that bank account — like name@okicici or 98xxxxxx@ybl." error={destVpa && !vpaOk ? "That doesn't look like a UPI ID" : null}>
            {(p) => (
              <input
                {...p}
                className="input"
                value={destVpa}
                onChange={(e) => setDestVpa(e.target.value.trim())}
                placeholder="you@bank"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                inputMode="email"
              />
            )}
          </Field>
        </div>
      ),
    },
    {
      ok: true,
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Step 2 of 3</p>
            <h1 className="h1">Pick your pace.</h1>
            <p className="muted">Rove rounds each payment up to the next ₹{roundupStep} and sets the difference aside.</p>
          </div>
          <div className="stack-sm">
            <span className="h3">Round up to the next</span>
            <Seg label="Round up to" value={roundupStep} onChange={setRoundupStep} options={[10, 50, 100].map((v) => ({ value: v, label: `₹${v}` }))} />
          </div>
          <div className="stack-sm">
            <span className="h3">Multiply it</span>
            <Seg label="Multiplier" value={multiplier} onChange={setMultiplier} options={[1, 2, 3].map((v) => ({ value: v, label: `${v}x` }))} />
          </div>
          <div className="card-flat stack-sm">
            <span className="faint">On a ₹347 payment</span>
            <b className="h2 good">+{money(roundUp(34700, roundupStep, multiplier))} saved</b>
            <span className="faint">About {money(roundUp(34700, roundupStep, multiplier) * 30)} a month at one payment a day.</span>
          </div>
          <div className="stack-sm">
            <span className="h3">Pay yourself first on payday</span>
            <p className="small muted">Round-ups get you started. Setting aside a share of income on payday is what actually builds wealth.</p>
            <div className="grid-2">
              <Field label="Monthly income (optional)">
                {(p) => <RupeeInput {...p} value={salary} onChange={setSalary} placeholder="50,000" />}
              </Field>
              <Field label="Set aside">
                {(p) => (
                  <select {...p} className="select" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>
                    {[0, 5, 10, 15, 20, 25, 30].map((v) => (
                      <option key={v} value={v}>{v}%</option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
            {salaryPaise > 0 && percent > 0 && <p className="faint">That's {money(Math.floor((salaryPaise * percent) / 100 / 100) * 100)} each payday.</p>}
          </div>
        </div>
      ),
    },
    {
      ok: targetPaise >= 100_00 && goalName.trim(),
      body: (
        <div className="stack-lg">
          <div className="stack-sm">
            <p className="eyebrow">Step 3 of 3</p>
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
                  setTarget(String(g.target));
                }}
              >
                <Emoji e={g.emoji} size={18} /> {g.name}
              </button>
            ))}
          </div>
          <Field label="Goal name">
            {(p) => <input {...p} className="input" value={goalName} onChange={(e) => setGoalName(e.target.value)} maxLength={40} />}
          </Field>
          <Field label="Target amount">
            {(p) => <RupeeInput {...p} value={target} onChange={setTarget} />}
          </Field>
        </div>
      ),
    },
  ];

  const last = step === steps.length - 1;
  return (
    <div className="shell" style={{ paddingBottom: 24 }}>
      <div className="main" style={{ paddingTop: "calc(24px + env(safe-area-inset-top))" }}>
        <div className="step-dots" aria-hidden="true">
          {steps.map((_, i) => (
            <i key={i} data-on={i === step} />
          ))}
        </div>
        {steps[step].body}
        <ErrorNote error={error} />
        <div className="row">
          {step > 0 && (
            <button className="btn btn-soft" onClick={() => setStep(step - 1)} aria-label="Back">
              <ArrowLeft size={18} />
            </button>
          )}
          <button className="btn btn-primary grow" disabled={!steps[step].ok || busy} onClick={() => (last ? finish() : setStep(step + 1))}>
            {last ? (busy ? "Setting up…" : "Start saving") : step === 0 ? "Sounds fair" : "Continue"} <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
