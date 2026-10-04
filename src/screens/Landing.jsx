import { useState } from "react";
import { ShieldCheck, Lock, Sparkles, ArrowRight } from "lucide-react";
import { post } from "../api.js";
import { Field, Seg, useAsync, ErrorNote } from "../ui.jsx";

const PAINS = [
  {
    emoji: "🫗",
    title: "“Where did my salary go?”",
    body: "₹40 chai, ₹90 auto, ₹350 delivery. UPI made paying invisible. Rove rounds up every payment and actually moves the spare change into your own savings account.",
  },
  {
    emoji: "💳",
    title: "The minimum-due trap",
    body: "Paying only the minimum on a credit card costs around 3.5–3.75% a month plus 18% GST. Card Shield earmarks every card spend so you pay in full, and rewards you most for it.",
  },
  {
    emoji: "🛟",
    title: "“Money debited, payment failed”",
    body: "RBI rules say a failed UPI debit must come back by the next day, and banks owe ₹100 for every day it's late. Rove tracks it and tells you exactly who to escalate to.",
  },
];

const STEPS = [
  ["Pay as usual", "Scan any UPI QR or pay a UPI ID through Rove. Your own UPI app does the payment."],
  ["Spare change adds up", "₹347 becomes ₹350. The ₹3 (or 2x, 3x) is set aside in your Future Pot."],
  ["Move it for real", "One tap sends the pot to your own savings account with UPI. Nothing counts until it's moved."],
  ["Get rewarded for good habits", "Coins, weekly streaks, levels and scratch cards — for paying in full and saving, never for spending more."],
];

export function Landing({ onSignedIn }) {
  const [mode, setMode] = useState("register");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const { busy, error, setError, run } = useAsync();

  const phoneOk = /^[6-9]\d{9}$/.test(phone);
  const pinOk = /^\d{6}$/.test(pin);
  const ready = mode === "login" ? phoneOk && pinOk : phoneOk && pinOk && pin === pin2 && name.trim();

  const submit = (e) => {
    e.preventDefault();
    if (!ready) return;
    run(async () => {
      await post(mode === "login" ? "/auth/login" : "/auth/register", { phone, name: name.trim(), pin });
      await onSignedIn();
    }).catch(() => {});
  };
  const demo = () =>
    run(async () => {
      await post("/auth/demo");
      await onSignedIn();
    }).catch(() => {});

  return (
    <div className="landing">
      <header className="row-between">
        <div className="wordmark" style={{ fontSize: 28 }}>
          rove<span>.</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => { setMode("login"); setError(null); document.getElementById("auth")?.scrollIntoView({ behavior: "smooth" }); }}>
          Log in
        </button>
      </header>

      <section className="landing-hero">
        <div className="stack-lg">
          <span className="tag tag-accent" style={{ justifySelf: "start" }}>
            <Sparkles size={14} /> Payments that pay your future
          </span>
          <h1 className="landing-title">
            Spend like you do.
            <br />
            <em>Save like you mean it.</em>
          </h1>
          <p className="muted" style={{ fontSize: 17, maxWidth: 520 }}>
            Rove turns every UPI and card payment into a little real saving, keeps your credit cards interest-free, and makes good money habits feel like a game you're winning.
          </p>
          <div className="row wrap small muted" style={{ gap: 16 }}>
            <span className="row" style={{ gap: 6 }}><ShieldCheck size={16} /> Never holds your money</span>
            <span className="row" style={{ gap: 6 }}><Lock size={16} /> Never asks for your UPI PIN</span>
          </div>
        </div>

        <form id="auth" className="auth-card" onSubmit={submit}>
          <Seg
            label="Account"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError(null);
            }}
            options={[
              { value: "register", label: "Create account" },
              { value: "login", label: "Log in" },
            ]}
          />
          {mode === "register" && (
            <Field label="First name">
              {(p) => <input {...p} className="input" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />}
            </Field>
          )}
          <Field label="Mobile number">
            {(p) => (
              <div className="prefix-input">
                <span>+91</span>
                <input
                  {...p}
                  className="input num"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(-10))}
                  placeholder="98765 43210"
                />
              </div>
            )}
          </Field>
          <Field label={mode === "register" ? "Choose a 6-digit Rove PIN" : "Rove PIN"} hint={mode === "register" ? "Not your UPI PIN. Avoid 123456 or your birth year." : null}>
            {(p) => (
              <input
                {...p}
                className="input pin-input num"
                type="password"
                inputMode="numeric"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
              />
            )}
          </Field>
          {mode === "register" && (
            <Field label="Confirm PIN" error={pin2.length === 6 && pin !== pin2 ? "PINs don't match" : null}>
              {(p) => (
                <input
                  {...p}
                  className="input pin-input num"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  value={pin2}
                  onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  maxLength={6}
                />
              )}
            </Field>
          )}
          <ErrorNote error={error} />
          <button className="btn btn-primary btn-block" disabled={!ready || busy}>
            {busy ? "One moment…" : mode === "login" ? "Log in" : "Create my account"} <ArrowRight size={18} />
          </button>
          <div className="divider" />
          <button type="button" className="btn btn-soft btn-block" disabled={busy} onClick={demo}>
            Explore a sample account first
          </button>
          <p className="faint" style={{ textAlign: "center" }}>
            The sample uses made-up data and is deleted after 24 hours.
          </p>
        </form>
      </section>

      <section className="stack">
        <p className="eyebrow">Real problems, not features</p>
        <div className="pains">
          {PAINS.map((p) => (
            <div key={p.title} className="pain">
              <span style={{ fontSize: 28 }}>{p.emoji}</span>
              <b>{p.title}</b>
              <span className="small muted">{p.body}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="stack">
        <p className="eyebrow">How Rove works</p>
        <div className="pains">
          {STEPS.map(([t, b], i) => (
            <div key={t} className="pain">
              <span className="tag tag-accent" style={{ justifySelf: "start" }}>Step {i + 1}</span>
              <b>{t}</b>
              <span className="small muted">{b}</span>
            </div>
          ))}
        </div>
      </section>

      <footer className="faint stack-sm" style={{ textAlign: "center" }}>
        <p>Rove is a money-habits app. Payments are made in your own UPI app; savings move between your own bank accounts. Rove is not a bank and does not hold deposits.</p>
        <p>Mutual fund data is from AMFI via mfapi.in. Investments are subject to market risks. Nothing in Rove is investment advice.</p>
      </footer>
    </div>
  );
}
