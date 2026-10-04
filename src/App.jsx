import { useEffect, useRef, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCheck,
  ChevronRight,
  X,
  Plus,
  House,
  Flag,
  ListFilter,
  ChartNoAxesCombined,
  SlidersHorizontal,
  Bell,
  Pause,
  Play,
  ShieldCheck,
  CircleHelp,
  Settings,
  LogOut,
  Coffee,
  ShoppingBag,
  Car,
  CalendarDays,
  Laptop,
  Plane,
  Sprout,
  GraduationCap,
  Gamepad2,
  Send,
  Download,
  Copy,
  RotateCcw,
  CircleAlert,
  LockKeyhole,
  CircleCheck,
  ChevronDown,
  Building2,
  FileText,
  QrCode,
  Smartphone,
  Zap,
  Users,
} from "lucide-react";
import { BRAND, GOAL_EMOJIS, KIND_EMOJI } from "./brand";
import { LoginScreen, Connections } from "./ConnectedMoney";
import { isValidConnectionsState, isValidDemoDate } from "./connections";
import { MoneyPlanSummary, MoneyPlanForm } from "./MoneyPlan.jsx";
import { isValidMoneyPlanState } from "./moneyPlan.js";
import { SponsorSlot } from "./PublicServices";
import {QuickActions,GoalScroller,DailySummary,ServiceDirectory} from './Services.jsx';
import {UpiScan} from './UpiScan.jsx';
import {parseUpiQr} from './upiQr.js';
import { TravelCurrency } from "./TravelCurrency.jsx";
import {
  MonthlyRecap,
  EmergencyCalculator,
  BillCalendar,
  WeeklyHabits,
} from "./InsightTools.jsx";
import { QuickPay } from "./QuickPay.jsx";
import { MarketWatch } from "./MarketWatch.jsx";
import { DailyInsight } from "./DailyInsight.jsx";
import { BillCalendarHome } from "./BillCalendarHome.jsx";
import { FinancialHealthCard, FinancialHealthMini } from "./FinancialHealthCard.jsx";
import { GoalIntelligence } from "./GoalIntelligence.jsx";
import { PhonePeServicesGrid } from "./PhonePeServicesGrid.jsx";
import { BillPaymentsHub } from "./BillPaymentsHub.jsx";
import { ContactsModal } from "./ContactsModal.jsx";
import { AuthModal } from "./AuthModal.jsx";
import {
  PRESETS,
  money,
  parseMoney,
  calculateSaving,
  monthlySaved,
  applyPurchase,
  withdraw,
  reverseSaving,
  createInitialState,
  isValidStoredState,
} from "./savings";

const STORAGE = "saanjh-demo-v1";
const NAV = [
  ["home", House, "Home"],
  ["goals", Flag, "Goals"],
  ["activity", ListFilter, "Activity"],
  ["insights", ChartNoAxesCombined, "Insights"],
];
const KIND = {
  trip: Plane,
  laptop: Laptop,
  emergency: Sprout,
  education: GraduationCap,
  gaming: Gamepad2,
};
const LABELS = {
  trip: "Travel",
  laptop: "Laptop",
  emergency: "Safety net",
  education: "Education",
  gaming: "Gaming",
};
const pct = (g) => Math.min(100, Math.floor((g.saved / g.target) * 100));
const friendlyDate = (d) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
const totalSaved = (s) => s.goals.reduce((n, g) => n + g.saved, 0);

function Logo({ small = false }) {
  return (
    <span className={`brand ${small ? "small" : ""}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path
          d="M9 31V8h11c13 0 13 16 0 16H9m12 0 11 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <path
          d="M29 5h7v7m-7 0 7-7"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span>
        {BRAND.wordmark}
        <span className="brand-dot">.</span>
      </span>
    </span>
  );
}

function GoalArt({ kind = "trip", className = "" }) {
  return (
    <div className={`goal-art art-${kind} ${className}`} aria-hidden="true">
      {kind === "trip" ? (
        <svg viewBox="0 0 600 350" preserveAspectRatio="xMidYMid slice">
          <rect width="600" height="350" fill="#E7CEAA" />
          <circle cx="412" cy="112" r="53" fill="#F8E5BC" />
          <path d="M0 173Q135 149 300 174T600 164V350H0Z" fill="#759B91" />
          <path d="M0 204Q169 182 328 209T600 199V350H0Z" fill="#557F79" />
          <path d="M0 262Q161 202 343 261T600 268V350H0Z" fill="#E6C097" />
          <path d="M0 290Q165 239 365 290T600 305V350H0Z" fill="#D7AC80" />
          <path
            d="M121 350Q136 235 112 112"
            fill="none"
            stroke="#554D35"
            strokeWidth="15"
          />
          <path
            d="M113 124Q55 50 0 100Q67 79 113 124M113 124Q154 41 226 77Q163 74 113 124M113 124Q195 98 232 158Q165 116 113 124M113 124Q53 100 12 166Q81 116 113 124M113 124Q97 34 44 28Q90 74 113 124M113 124Q117 35 160 24Q133 70 113 124"
            fill="#3E5543"
          />
          <path d="M408 240l46-5-21 10Z" fill="#F7EEE0" />
          <path d="M430 235v-35l-20 34Z" fill="#F7EEE0" />
          <path
            d="M274 188h32M330 223h44M466 191h50"
            stroke="#AEC4B7"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : kind === "laptop" ? (
        <svg viewBox="0 0 600 350">
          <rect width="600" height="350" fill="#DADDD3" />
          <circle cx="443" cy="86" r="92" fill="#C5CFBB" />
          <rect
            x="148"
            y="69"
            width="300"
            height="192"
            rx="10"
            fill="#525A50"
          />
          <rect x="160" y="81" width="276" height="166" rx="3" fill="#EFECE2" />
          <path
            d="M183 205l66-85 60 50 53-42 49 77"
            fill="none"
            stroke="#AD674C"
            strokeWidth="9"
          />
          <path d="M148 261h300l42 26H109Z" fill="#8C9487" />
          <path d="M110 287h380" stroke="#525A50" strokeWidth="7" />
          <path d="M268 261h60l9 9h-80Z" fill="#BDC3B7" />
        </svg>
      ) : (
        <svg viewBox="0 0 600 350">
          <rect
            width="600"
            height="350"
            fill={kind === "emergency" ? "#E7DCC3" : "#DED9CE"}
          />
          <circle cx="300" cy="175" r="116" fill="#D0C5AA" />
          <path d="M300 259V134" stroke="#59644E" strokeWidth="7" />
          <path
            d="M300 186Q199 186 205 109Q292 111 300 186M300 156Q386 152 387 79Q303 91 300 156M300 231Q384 239 402 161Q315 160 300 231"
            fill="#68765A"
          />
          <path d="M233 249h136l-22 70h-92Z" fill="#AC654A" />
          <path d="M228 249h146" stroke="#8D503B" strokeWidth="9" />
        </svg>
      )}
    </div>
  );
}

function Modal({ title, eyebrow, children, close, wide = false }) {
  const panel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const nodes = panel.current?.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, a[href], [tabindex="0"]',
        );
        if (!nodes?.length) {
          e.preventDefault();
          return;
        }
        if (
          e.shiftKey &&
          (document.activeElement === nodes[0] ||
            document.activeElement === panel.current)
        ) {
          e.preventDefault();
          nodes[nodes.length - 1].focus();
        } else if (
          !e.shiftKey &&
          (document.activeElement === nodes[nodes.length - 1] ||
            document.activeElement === panel.current)
        ) {
          e.preventDefault();
          nodes[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <section
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? "wide" : ""}`}
      >
        <button
          className="icon-button modal-close"
          onClick={close}
          aria-label="Close dialog"
        >
          <X size={21} />
        </button>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  );
}

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="toggle-row">
      <span>
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-track" aria-hidden="true" />
    </label>
  );
}
function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Note({ children, warning = false }) {
  return (
    <div className={`note ${warning ? "warning" : ""}`}>
      <CircleAlert size={17} />
      <span>{children}</span>
    </div>
  );
}
function Empty({ title, body, action, onAction }) {
  return (
    <div className="empty">
      <Sprout size={32} />
      <h3>{title}</h3>
      <p>{body}</p>
      {action && (
        <button className="button secondary" onClick={onAction}>
          {action}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

function Onboarding({ complete, close }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [income, setIncome] = useState("45000");
  const [payday, setPayday] = useState("1");
  const [goal, setGoal] = useState("My next adventure");
  const [target, setTarget] = useState("30000");
  const [mode, setMode] = useState("balanced");
  const [demo, setDemo] = useState(false);
  const [local, setLocal] = useState(false);
  const [error, setError] = useState("");
  const next = () => {
    if (
      step === 1 &&
      (!name.trim() ||
        !parseMoney(income) ||
        !Number.isInteger(Number(payday)) ||
        Number(payday) < 1 ||
        Number(payday) > 28)
    ) {
      setError(
        "Add your name, positive monthly income and a payday from 1 to 28.",
      );
      return;
    }
    if (
      step === 2 &&
      (!goal.trim() ||
        !parseMoney(target) ||
        Number(target) < 1 ||
        Number(target) > 10000000)
    ) {
      setError(
        "Give your goal a name and a target between Rs 1 and Rs 1 crore.",
      );
      return;
    }
    setError("");
    setStep(step + 1);
  };
  return (
    <Modal
      title={
        [
          "Less someday.\nMore soon.",
          "First, a little about you.",
          "What are you looking forward to?",
          "Find your comfortable pace.",
          "You stay in control.",
        ][step]
      }
      eyebrow={`ROVE / ${step + 1} OF 5`}
      close={close}
    >
      <div className="onboarding-dots" aria-label={`Step ${step + 1} of 5`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={i <= step ? "active" : ""} />
        ))}
      </div>
      {step === 0 && (
        <>
          <GoalArt />
          <p className="lead">
            Small amounts, set aside for things that matter. No spreadsheets. No
            pressure.
          </p>
          <Note>
            This is an interactive demo. No bank is connected and no real money
            moves. Use fictional details only.
          </Note>
        </>
      )}
      {step === 1 && (
        <>
          <Field label="What should we call you?">
            <input
              value={name}
              maxLength={30}
              placeholder="Your first name"
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Monthly take-home income (demo)">
            <input
              inputMode="decimal"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
            />
          </Field>
          <Field
            label="Usual payday"
            hint="Set a separate contribution plan in Connections. Nothing runs automatically in the background."
          >
            <input
              type="number"
              min="1"
              max="28"
              value={payday}
              onChange={(e) => setPayday(e.target.value)}
            />
          </Field>
        </>
      )}
      {step === 2 && (
        <>
          <Field label="Goal name">
            <input
              value={goal}
              maxLength={45}
              onChange={(e) => setGoal(e.target.value)}
            />
          </Field>
          <Field label="Target amount (rupees)">
            <input
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
          <p className="muted">
            Start with one thing. You can add more later. Your new goal starts
            at zero. This replaces the sample demo, clears its balances, history
            and connections, and pauses saving. Export any existing demo you
            want to keep before continuing.
          </p>
        </>
      )}
      {step === 3 && (
        <div className="personality-list">
          {Object.entries(PRESETS).map(([key, p]) => (
            <button
              key={key}
              className={`personality ${key === mode ? "selected" : ""}`}
              onClick={() => setMode(key)}
            >
              <span>
                <strong>{p.label}</strong>
                <small>{p.description}</small>
              </span>
              <span>
                {money(p.step * 100)}
                <small>rounding step</small>
              </span>
            </button>
          ))}
          <Note>
            Your monthly limit and balance buffer always take priority.
            Ambitious does not mean better.
          </Note>
        </div>
      )}
      {step === 4 && (
        <>
          <div className="trust-list">
            <p>
              <Check size={18} /> Pause whenever you want
            </p>
            <p>
              <Check size={18} /> See the reason for every contribution
            </p>
            <p>
              <Check size={18} /> Planning inputs stay on this device
            </p>
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={demo}
              onChange={(e) => setDemo(e.target.checked)}
            />
            I understand these are simulated balances, not deposits or
            investments.
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={local}
              onChange={(e) => setLocal(e.target.checked)}
            />
            Store my demo settings on this device. I can erase them in Settings.
          </label>
          <p className="caption">
            No marketing consent. No bank permissions. This does not create a
            payment mandate.
          </p>
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        {step > 0 && (
          <button
            className="button secondary"
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft size={17} />
            Back
          </button>
        )}
        {step < 4 ? (
          <button className="button" onClick={next}>
            {step === 0 ? "Make room for something good" : "Continue"}
            <ArrowRight size={17} />
          </button>
        ) : (
          <button
            className="button"
            disabled={!demo}
            onClick={() =>
              complete({
                name: name.trim(),
                income: Number(income),
                payday: Number(payday),
                goal: goal.trim(),
                target: parseMoney(target),
                mode,
                local,
              })
            }
          >
            Start my demo
            <ArrowRight size={17} />
          </button>
        )}
      </div>
      {step === 0 && (
        <button className="text-button skip" onClick={close}>
          Just explore the sample account
        </button>
      )}
    </Modal>
  );
}

function Rules({ state, save, close }) {
  const [rules, setRules] = useState({ ...state.rules });
  const [error, setError] = useState("");
  const change = (key, value) => setRules((r) => ({ ...r, [key]: value }));
  const submit = (e) => {
    e.preventDefault();
    if (
      ![rules.step, rules.cap, rules.floor].every((x) =>
        Number.isSafeInteger(Number(x)),
      ) ||
      rules.step < 1 ||
      rules.step > 5000 ||
      rules.cap < 1 ||
      rules.cap > 100000 ||
      rules.floor < 0 ||
      rules.floor > 10000000
    ) {
      setError(
        "Use whole rupees: step 1-5,000, monthly limit 1-1,00,000, buffer 0-1,00,00,000.",
      );
      return;
    }
    save({
      ...rules,
      step: Number(rules.step),
      cap: Number(rules.cap),
      floor: Number(rules.floor),
    });
  };
  return (
    <Modal
      title="Small rules. Your rules."
      eyebrow="SAVING RULES"
      close={close}
    >
      <form onSubmit={submit}>
        <p className="muted">
          Set a comfortable pace. The buffer and monthly limit always win.
        </p>
        <div className="segmented four">
          {[...Object.keys(PRESETS), "custom"].map((mode) => (
            <button
              type="button"
              key={mode}
              className={rules.mode === mode ? "active" : ""}
              onClick={() =>
                setRules((r) => ({
                  ...r,
                  mode,
                  ...(PRESETS[mode]
                    ? { step: PRESETS[mode].step, cap: PRESETS[mode].cap }
                    : {}),
                }))
              }
            >
              {PRESETS[mode]?.label || "Custom"}
            </button>
          ))}
        </div>
        <div className="form-grid">
          <Field label="Round to the next (rupees)">
            <input
              inputMode="numeric"
              value={rules.step}
              onChange={(e) => {
                change("step", e.target.value);
                change("mode", "custom");
              }}
            />
          </Field>
          <Field label="Monthly saving limit (rupees)">
            <input
              inputMode="numeric"
              value={rules.cap}
              onChange={(e) => change("cap", e.target.value)}
            />
          </Field>
        </div>
        <Field
          label="Keep this much in spending (rupees)"
          hint="Measured after the simulated purchase. Saving never pushes the balance below this buffer."
        >
          <input
            inputMode="numeric"
            value={rules.floor}
            onChange={(e) => change("floor", e.target.value)}
          />
        </Field>
        <Field label="Send new savings to">
          <select
            value={rules.goalId}
            onChange={(e) => change("goalId", e.target.value)}
          >
            {state.goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
                {pct(g) === 100 ? " (complete)" : ""}
              </option>
            ))}
          </select>
        </Field>
        <Toggle
          label="A little extra with food"
          description="Add Rs 50 after the base round-up for Food purchases."
          checked={rules.food}
          onChange={(v) => change("food", v)}
        />
        <Toggle
          label="Weekend pace"
          description="Double the round-up plus food addition on Saturday and Sunday."
          checked={rules.weekend}
          onChange={(v) => change("weekend", v)}
        />
        <Note>
          Order: round-up + food addition, then weekend multiplier, then balance
          buffer, monthly cap and remaining goal target. Exact multiples add
          zero round-up. Existing savings never change.
        </Note>
        <p className="caption">
          In a real product, payment observation and debit authorisation are
          separate. These rules only run when you simulate a purchase.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="button full" type="submit">
          Save my rules
          <Check size={17} />
        </button>
      </form>
    </Modal>
  );
}

function Payment({ state, commit, close, upi = false, recipient = null, sandbox = false }) {
  const [amount, setAmount] = useState(recipient?.amount ? String(recipient.amount/100) : "1847");
  const [merchant, setMerchant] = useState(recipient?.name || "Everyday purchase");
  const [vpa,setVpa] = useState(recipient?.vpa || 'corner-store@demo');
  const [acknowledged,setAcknowledged] = useState(false);
  const [category, setCategory] = useState("Shopping");
  const [date, setDate] = useState(state.demoDate);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const goal = state.goals.find((g) => g.id === state.rules.goalId);
  const parsed = parseMoney(amount);
  const calc = goal
    ? calculateSaving({
        amount: parsed,
        category,
        rules: state.rules,
        balance: state.balance,
        monthSaved: monthlySaved(state, date),
        goalRemaining: goal.target - goal.saved,
        paused: state.paused,
        weekend: [0, 6].includes(new Date(`${date}T12:00:00`).getDay()),
      })
    : { error: "Choose a goal first." };
  const submit = (e) => {
    e.preventDefault();
    if (!isValidDemoDate(date) || date < state.demoDate) {
      setError("Choose a valid demo date on or after the current demo day.");
      return;
    }
    if (upi && sandbox) {
      try {parseUpiQr(`upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(merchant||'Unverified recipient')}&am=${encodeURIComponent(amount)}&cu=INR`);} catch(error) {setError(error.message);return;}
      if(!acknowledged){setError('Confirm that this is a simulation, not a payment.');return;}
    }
    if (upi && !sandbox && (!state.connections?.upi || !state.connections?.bank)) {
      setError(
        "Connect a demo bank and enable the UPI demo in Connections first.",
      );
      return;
    }
    if (calc.error) {
      setError(calc.error);
      return;
    }
    if (upi && !review) {
      setReview(true);
      setError("");
      return;
    }
    const result = commit({
      amount: parsed,
      merchant: sandbox ? 'QR / send payment demo' : upi ? `${merchant} (UPI demo)` : merchant,
      category,
      date,
    });
    if (result?.error) setError(result.error);
  };
  return (
    <Modal
      title={
        upi
          ? "One payment. Two clear amounts."
          : "Everyday spend. A little saved."
      }
      eyebrow={upi ? "UPI CHECKOUT / SIMULATION" : "PURCHASE SIMULATOR"}
      close={close}
    >
      <Note>
        Demo only. The merchant payment and saving are separate simulated
        movements, not a live UPI payment.
      </Note>
      <form onSubmit={submit}>
        {upi && (
          <div className="upi-recipient">
            <QrCode size={29} />
            <div>
              <strong>{sandbox ? merchant || 'Unverified recipient' : 'Corner Store'}</strong>
              <small>
                {sandbox ? `${vpa} · Unverified QR or entered recipient. No bank lookup performed.` : 'corner-store@demo · Fictional recipient, not a payment address'}
              </small>
            </div>
          </div>
        )}
        {upi && !sandbox && (!state.connections?.upi || !state.connections?.bank) && (
          <Note warning>
            Set up the demo bank and UPI permission in Connections before
            confirming. No real UPI PIN is ever requested.
          </Note>
        )}
        <fieldset disabled={review} className="payment-fields">
          {sandbox && <Field label="Recipient UPI ID (preview only)"><input value={vpa} maxLength={256} autoComplete="off" spellCheck={false} onChange={e=>setVpa(e.target.value)}/></Field>}
          <Field label="Purchase amount (rupees)">
            <input
              className="amount-input"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <div className="form-grid">
            <Field label="Merchant">
              <input
                maxLength={50}
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
              />
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {["Shopping", "Food", "Travel", "Other"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Demo day">
            <input
              type="date"
              min={state.demoDate}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </fieldset>
        {sandbox && <label className="check-row"><input type="checkbox" checked={acknowledged} disabled={review} onChange={e=>setAcknowledged(e.target.checked)}/>I understand this will only change fictional demo balances. Nothing is paid, no UPI PIN is needed, and recipient details are not stored in activity.</label>}
        <div className="calculation">
          <div>
            <span>Merchant receives</span>
            <strong>{money(parsed || 0)}</strong>
          </div>
          <div>
            <span>Base round-up to {money(state.rules.step * 100)}</span>
            <strong>{money(calc.roundUp || 0)}</strong>
          </div>
          {calc.food > 0 && (
            <div>
              <span>Food rule</span>
              <strong>+{money(calc.food)}</strong>
            </div>
          )}
          {calc.multiplier > 1 && (
            <div>
              <span>Weekend multiplier</span>
              <strong>2x</strong>
            </div>
          )}
          <div className="calculation-total">
            <span>To your goal</span>
            <strong>{money(calc.saving || 0)}</strong>
          </div>
          <p>{calc.error || calc.reason}</p>
        </div>
        <p className="caption">
          After purchase and saving:{" "}
          {money(calc.error ? state.balance : calc.afterPurchase - calc.saving)}{" "}
          in demo spending. Destination: {goal?.name}.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {review && (
          <Note>
            Review only: {money(parsed)} to the fictional merchant,{" "}
            {money(calc.saving)} to {goal.name}. A real UPI payment needs
            bank/PSP confirmation; a client-side return is not proof of payment.
          </Note>
        )}
        <button
          className="button full"
          disabled={
            Boolean(calc.error) ||
            (upi && !sandbox && (!state.connections?.upi || !state.connections?.bank)) ||
            (sandbox && !acknowledged)
          }
        >
          {upi
            ? review
              ? "Confirm successful demo payment"
              : "Review UPI demo payment"
            : "Simulate purchase & saving"}
          <ArrowRight size={17} />
        </button>
        {review && (
          <div className="detail-links">
            <button
              type="button"
              className="text-button"
              onClick={() => setReview(false)}
            >
              Edit payment
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setReview(false);
                setError(
                  "Demo payment failed. No purchase or saving was recorded. You can retry or close this screen.",
                );
              }}
            >
              Simulate failure
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}

function GoalForm({ goal, save, close }) {
  const [name, setName] = useState(goal?.name || "");
  const [target, setTarget] = useState(
    goal ? String(goal.target / 100) : "30000",
  );
  const [kind, setKind] = useState(goal?.kind || "trip");
  const [emoji, setEmoji] = useState(
    goal?.emoji || KIND_EMOJI[goal?.kind || "trip"],
  );
  const [date, setDate] = useState(goal?.date || "2027-03-01");
  const [error, setError] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const amount = parseMoney(target);
    if (
      !name.trim() ||
      !amount ||
      amount < (goal?.saved || 0) ||
      amount > 1000000000 ||
      !date ||
      date < "2026-09-09"
    ) {
      setError(
        "Add a name, a future date, and a positive target at least as large as the saved balance (maximum Rs 1 crore).",
      );
      return;
    }
    save({
      ...(goal || { id: crypto.randomUUID(), saved: 0 }),
      name: name.trim(),
      target: amount,
      kind,
      emoji,
      date,
    });
  };
  return (
    <Modal
      title={goal ? "Make it yours." : "Something worth looking forward to."}
      eyebrow={goal ? "EDIT GOAL" : "NEW GOAL"}
      close={close}
    >
      <form onSubmit={submit}>
        <Field label="Goal name">
          <input
            placeholder="A little Goa getaway"
            maxLength={45}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <div className="field">
          <span>Your goal, your mood</span>
          <div
            className="emoji-picker"
            role="group"
            aria-label="Choose goal emoji"
          >
            {GOAL_EMOJIS.map(([symbol, label]) => (
              <button
                type="button"
                key={label}
                aria-label={label}
                aria-pressed={emoji === symbol}
                className={emoji === symbol ? "selected" : ""}
                onClick={() => setEmoji(symbol)}
              >
                <span aria-hidden="true">{symbol}</span>
              </button>
            ))}
          </div>
        </div>
        <Field label="Choose a cover">
          <span className="cover-options">
            {Object.entries(KIND).map(([k, Icon]) => (
              <button
                type="button"
                aria-label={LABELS[k]}
                aria-pressed={kind === k}
                className={kind === k ? "selected" : ""}
                key={k}
                onClick={() => setKind(k)}
              >
                <Icon size={23} />
              </button>
            ))}
          </span>
        </Field>
        <div className="form-grid">
          <Field label="Target (rupees)">
            <input
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
          <Field label="Hope to get there by">
            <input
              type="date"
              min="2026-09-09"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
        <p className="muted">
          A date is a direction, not a deadline to feel bad about. Change it
          whenever life changes.
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="button full">
          {goal ? "Update goal" : "Create my goal"}
          <ArrowRight size={17} />
        </button>
      </form>
    </Modal>
  );
}

function Transfer({ state, goalId, commit, close }) {
  const [selected, setSelected] = useState(goalId || state.goals[0]?.id || "");
  const [amount, setAmount] = useState("500");
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const goal = state.goals.find((g) => g.id === selected);
  const submit = (e) => {
    e.preventDefault();
    const n = parseMoney(amount);
    if (!n || !goal || n > goal.saved) {
      setError("Enter a positive amount within this goal's saved balance.");
      return;
    }
    if (!review) {
      setReview(true);
      setError("");
      return;
    }
    const result = commit(selected, n);
    if (result?.error) setError(result.error);
  };
  return (
    <Modal
      title={review ? "Check before you move it." : "Your savings. Your call."}
      eyebrow="SIMULATED TRANSFER"
      close={close}
    >
      <form onSubmit={submit}>
        {!review ? (
          <>
            <Field label="From goal">
              <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {state.goals.map((g) => (
                  <option value={g.id} key={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </Field>
            <p className="muted">
              Available in this goal: {money(goal?.saved || 0)}
            </p>
            <Field label="Amount (rupees)">
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
          </>
        ) : (
          <div className="calculation">
            <div>
              <span>From</span>
              <strong>{goal.name}</strong>
            </div>
            <div>
              <span>To</span>
              <strong>Demo spending balance</strong>
            </div>
            <div>
              <span>Amount</span>
              <strong>{money(parseMoney(amount))}</strong>
            </div>
            <div>
              <span>Goal balance after</span>
              <strong>{money(goal.saved - parseMoney(amount))}</strong>
            </div>
          </div>
        )}
        <Note>
          No bank transfer occurs. In a live product, timing and restrictions
          depend on the bank product. This does not cancel your saving rules.
        </Note>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          {review && (
            <button
              type="button"
              className="button secondary"
              onClick={() => setReview(false)}
            >
              Edit
            </button>
          )}
          <button className="button">
            {review ? "Confirm demo transfer" : "Review transfer"}
            <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Coach({ state, close }) {
  const [messages, setMessages] = useState([
    {
      role: "coach",
      text: `You have set aside ${money(monthlySaved(state))} in this sample month. What would you like to understand?`,
    },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const end = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, busy]);
  const send = (question = text) => {
    if (!question.trim() || busy) return;
    setMessages((m) => [...m, { role: "you", text: question.trim() }]);
    setText("");
    setBusy(true);
    timer.current = setTimeout(() => {
      const q = question.toLowerCase();
      const goal = state.goals.find((g) => g.id === state.rules.goalId);
      let reply;
      if (/fund|stock|return|invest|gold|crypto/.test(q))
        reply =
          "I can explain your saving rules, not recommend investments or promise returns. A short-term cash goal and a market-risk investment are different things. For personalised investment advice, use an appropriately registered adviser.";
      else if (/limit|cap|buffer/.test(q))
        reply = `Your monthly cap is ${money(state.rules.cap * 100)}. You have ${money(Math.max(0, state.rules.cap * 100 - monthlySaved(state)))} left this month. Your ${money(state.rules.floor * 100)} spending buffer takes priority over every saving rule.`;
      else if (/goal|when|trip|closer/.test(q) && goal)
        reply = `${goal.name} is ${pct(goal)}% funded, with ${money(goal.target - goal.saved)} to go. At an illustrative Rs 2,000 per month, that is about ${Math.ceil((goal.target - goal.saved) / 200000)} more months. That is arithmetic, not a prediction. You can change the target or pace without penalty.`;
      else if (/pause|stop/.test(q))
        reply = `Saving is currently ${state.paused ? "paused" : "on"}. Use the visible pause control on Home to change it. I cannot change your rules or move money for you.`;
      else if (/compare|last month|more/.test(q))
        reply =
          "Historical data is incomplete, so a month-on-month percentage would be misleading. The demo can summarise its contributions, not establish a reliable growth trend.";
      else
        reply = `Your confirmed demo contributions this month total ${money(monthlySaved(state))}. ${money(totalSaved(state))} is currently allocated across ${state.goals.length} goals. These are different measures: this month's contributions versus your total saved balance. Try asking about your limit or goal.`;
      setMessages((m) => [...m, { role: "coach", text: reply }]);
      setBusy(false);
    }, 650);
  };
  return (
    <Modal title="A little clarity." eyebrow="MONEY COACH / DEMO" close={close}>
      <p className="caption">
        Scripted explanations using local demo data, not a live AI model or
        financial adviser. Nothing is sent to a server.
      </p>
      <div className="chat-log" role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`chat-message ${m.role}`}>
            <span>{m.role === "you" ? "YOU" : "ROVE"}</span>
            <p>{m.text}</p>
          </div>
        ))}
        {busy && (
          <div className="coach-loading" role="status">
            Looking at your demo numbers<span>...</span>
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="prompt-chips">
        {[
          "How close is my goal?",
          "Explain my limit",
          "Compare last month",
        ].map((q) => (
          <button disabled={busy} key={q} onClick={() => send(q)}>
            {q}
          </button>
        ))}
      </div>
      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          aria-label="Ask the money coach"
          placeholder="Ask about your savings"
          value={text}
          maxLength={400}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          className="icon-button"
          aria-label="Send message"
          disabled={busy || !text.trim()}
        >
          <Send size={19} />
        </button>
      </form>
    </Modal>
  );
}

function App() {
  const [signedIn, setSignedIn] = useState(() => {
    try {
      return sessionStorage.getItem("rove-demo-session") === "open";
    } catch {
      return false;
    }
  });
  const [storageWarning, setStorageWarning] = useState(false);
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE));
      if (
        isValidStoredState(saved) &&
        isValidConnectionsState(saved) &&
        isValidMoneyPlanState(saved)
      )
        return saved;
    } catch {
      /* A fresh demo is safer than partially restored financial state. */
    }
    return createInitialState();
  });
  const [page, setPage] = useState("home");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [flight, setFlight] = useState(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [onboarding, setOnboarding] = useState(false);
  const [profileDraft, setProfileDraft] = useState(null);
  const [profileError, setProfileError] = useState("");
  const toastTimer = useRef(null);
  const flightTimer = useRef(null);
  const savingLock = useRef(false);
  const close = () => setModal(null);
  useEffect(() => {
    if (!state.consent.local) return;
    try {
      localStorage.setItem(STORAGE, JSON.stringify(state));
    } catch {
      setStorageWarning(true);
    }
  }, [state]);
  useEffect(
    () => () => {
      clearTimeout(toastTimer.current);
      clearTimeout(flightTimer.current);
    },
    [],
  );
  useEffect(() => {
    document.title = `${signedIn ? NAV.find((n) => n[0] === page)?.[2] || "Profile" : "Welcome"} | ${BRAND.name}`;
    window.scrollTo({ top: 0 });
  }, [page, signedIn]);
  const notify = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  };
  const goal =
    state.goals.find((g) => g.id === state.rules.goalId) || state.goals[0];
  const month = monthlySaved(state);
  const monthLabel = new Date(`${state.demoDate}T12:00:00`).toLocaleDateString(
    "en-IN",
    { month: "long" },
  );
  const recent = [...state.transactions].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const navigate = (p) => {
    setPage(p);
    close();
  };
  const openService = id => {
    if(id==='goals'){navigate('goals');return;}
    if(id==='send'){setModal({type:'quick-send'});return;}
    if(id==='schedule'){setModal({type:'connections',tab:'autopay'});return;}
    if(id==='statements'){setModal({type:'connections',tab:'statements'});return;}
    setModal({type:id});
  };
  const saveGoal = (g) => {
    setState((s) => ({
      ...s,
      goals: s.goals.some((x) => x.id === g.id)
        ? s.goals.map((x) => (x.id === g.id ? g : x))
        : [...s.goals, g],
    }));
    close();
    notify("A little future, made yours.");
  };
  const purchase = (values) => {
    if (savingLock.current)
      return { error: "This purchase is already being processed." };
    const result = applyPurchase(state, values);
    if (result.error) return result;
    savingLock.current = true;
    setState(result.state);
    close();
    const saved = result.transaction.saved;
    const newGoal = result.state.goals.find((g) => g.id === goal.id);
    const milestone =
      Math.floor(pct(newGoal) / 25) > Math.floor(pct(goal) / 25);
    if (saved > 0) {
      setFlight({ amount: saved, goal: goal.name });
      clearTimeout(flightTimer.current);
      flightTimer.current = setTimeout(() => setFlight(null), 1900);
    }
    notify(
      saved
        ? `${money(saved)} closer to ${goal.name}.${milestone ? ` ${Math.floor(pct(newGoal) / 25) * 25}% milestone reached.` : ""}`
        : `Purchase recorded. ${result.calculation.reason}.`,
    );
    setTimeout(() => {
      savingLock.current = false;
    }, 300);
    return result;
  };
  const transfer = (id, amount) => {
    const result = withdraw(state, id, amount);
    if (result.error) return result;
    setState(result.state);
    close();
    notify(`${money(amount)} returned to your demo spending balance.`);
    return result;
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rove-demo-data.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Demo data exported. Keep the file private.");
  };
  const share = async (g) => {
    const text = `${BRAND.tagline} My Rove demo goal is ${pct(g)}% funded. No amounts, no account details. Simulated progress only.`;
    try {
      await navigator.clipboard.writeText(text);
      notify("Milestone copied. Amounts and your goal name stay private.");
    } catch {
      setModal({ type: "share", text });
    }
  };
  const openProfile = () => {
    setProfileDraft({ ...state.profile });
    setProfileError("");
    setModal({ type: "profile" });
  };

  const activityRows = (transactions, compact = false) => (
    <div className={`activity-list ${compact ? "compact" : ""}`}>
      {transactions.map((t) => {
        const Icon =
          t.type === "withdrawal"
            ? ArrowUpRight
            : t.category === "Food"
              ? Coffee
              : t.category === "Travel"
                ? Car
                : t.category === "Scheduled"
                  ? CalendarDays
                  : ShoppingBag;
        const target = state.goals.find((g) => g.id === t.goalId);
        return (
          <button
            className="transaction-row"
            key={t.id}
            onClick={() => setModal({ type: "transaction", id: t.id })}
          >
            <span
              className={`transaction-icon ${t.type === "withdrawal" ? "withdrawal" : ""}`}
            >
              <Icon size={19} />
            </span>
            <span className="transaction-name">
              <strong>{t.merchant}</strong>
              <small>
                {compact
                  ? t.spent > 0
                    ? `${money(t.spent)} spent`
                    : t.type === "withdrawal"
                      ? "Returned to spending"
                      : "Scheduled contribution"
                  : `${friendlyDate(t.date)} · ${target?.name || "Goal"}`}
              </small>
            </span>
            <span
              className={`transaction-value ${t.status === "reversed" ? "reversed" : ""}`}
            >
              <strong>
                {t.status === "reversed"
                  ? "Reversed"
                  : `${t.saved >= 0 ? "+" : "-"}${money(Math.abs(t.saved))}`}
              </strong>
              <small>
                {t.status === "reversed"
                  ? "Saving returned"
                  : t.type === "withdrawal"
                    ? "transferred"
                    : t.saved
                      ? "saved"
                      : "not saved"}
              </small>
            </span>
            <ChevronRight className="row-chevron" size={15} />
          </button>
        );
      })}
    </div>
  );

  if (!signedIn)
    return (
      <LoginScreen
        onEnter={(name) => {
          if (name)
            setState((s) => ({ ...s, profile: { ...s.profile, name } }));
          try {
            sessionStorage.setItem("rove-demo-session", "open");
          } catch {
            /* Local demo still works in memory. */
          }
          setSignedIn(true);
        }}
      />
    );

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="demo-bar">
        <span className="demo-dot" />
        {state.onboarded
          ? "Personal demo · Bank balance unknown."
          : "Sample account · These balances are not yours."}
        <span className="demo-desktop"> This is a prototype, not a bank.</span>
        <button onClick={() => setModal({ type: "disclosures" })}>
          Demo only. No real money
          <ArrowUpRight size={12} />
        </button>
      </div>
      <div className="app-shell">
        <aside className="sidebar">
          <button
            className="brand-button"
            aria-label="Rove home"
            onClick={() => navigate("home")}
          >
            <Logo />
          </button>
          <p className="sidebar-caption">
            LESS SOMEDAY.
            <br />
            MORE SOON.
          </p>
          <nav aria-label="Main navigation">
            {NAV.map(([id, Icon, label]) => (
              <button
                key={id}
                aria-label={label}
                onClick={() => navigate(id)}
                className={page === id ? "active" : ""}
                aria-current={page === id ? "page" : undefined}
              >
                <Icon size={21} />
                <span>{label}</span>
                {page === id && <span className="nav-dot" />}
              </button>
            ))}
          </nav>
          <button
            className="sidebar-rules"
            onClick={() => setModal({ type: "rules" })}
          >
            <SlidersHorizontal size={19} />
            Saving rules
            <ArrowUpRight size={15} />
          </button>
          <div className="sidebar-bottom">
            <div className="quiet-promise">
              <Logo small />
              <p>
                For the things
                <br />
                you really want.
              </p>
              <span>Made for a little more living.</span>
            </div>
            <button className="profile-button" onClick={openProfile}>
              <span className="avatar">
                {state.profile.name.charAt(0).toUpperCase()}
              </span>
              <span>
                <strong>{state.profile.name}</strong>
                <small>Your little corner</small>
              </span>
              <Settings size={18} />
            </button>
          </div>
        </aside>
        <div className="main-shell">
          <header className="topbar">
            <div className="mobile-logo">
              <button
                className="brand-button"
                onClick={() => navigate("home")}
                aria-label="Rove home"
              >
                <Logo small />
              </button>
            </div>
            <div className="desktop-breadcrumb">
              Your everyday, a little more intentional.
            </div>
            <div className="topbar-actions">
              <span className="date-label">
                {new Date(`${state.demoDate}T12:00:00`).toLocaleDateString(
                  "en-IN",
                  { day: "numeric", month: "long", year: "numeric" },
                )}{" "}
                <span>/ Demo day</span>
              </span>
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                onClick={() => setModal({ type: "notifications" })}
              >
                <Bell size={20} />
                {state.notifications.milestones && <i />}
              </button>
              <button
                className="avatar mobile-profile"
                onClick={openProfile}
                aria-label="Your profile"
              >
                {state.profile.name.charAt(0).toUpperCase()}
              </button>
            </div>
          </header>
          <main id="main" tabIndex={-1}>
            {storageWarning && (
              <Note warning>
                Device storage is unavailable. Changes work for this session but
                will not survive a reload.
              </Note>
            )}
            {page === "home" && (
              <div className="page-enter">
                <div className="page-heading">
                  <div>
                    <p className="eyebrow">SMALL STEPS, GOOD THINGS</p>
                    <h1>A little closer, {state.profile.name}.</h1>
                  </div>
                  <button
                    className={`status-pill ${state.paused ? "paused" : ""}`}
                    onClick={() => setModal({ type: "pause" })}
                  >
                    <span />
                    {state.paused ? "Saving paused" : "Demo saving active"}
                    <ChevronDown size={13} />
                  </button>
                </div>
                <QuickActions onOpen={openService}/>
                <section className="first-steps">
                  <h2>
                    {state.onboarded
                      ? "Your plan starts with your numbers."
                      : "First visit? Start with one useful thing."}
                  </h2>
                  <p>
                    {state.onboarded
                      ? "Your goal balance starts at zero. Your real bank balance is unknown; the spending figure below is simulation money only."
                      : "The amounts below belong to a sample account, not you. Planning needs no bank connection, PAN or payment permission."}
                  </p>
                  <div className="first-steps-actions">
                    <button
                      className="text-button"
                      onClick={() => setModal({ type: "money-plan" })}
                    >
                      Create a money plan
                      <ArrowRight size={15} />
                    </button>
                    {!state.onboarded && (
                      <button
                        className="text-button"
                        onClick={() => setOnboarding(true)}
                      >
                        Start my own demo
                        <ArrowRight size={15} />
                      </button>
                    )}
                    {state.onboarded && state.balance === 0 && (
                      <button
                        className="text-button"
                        onClick={() => setModal({ type: "demo-funds" })}
                      >
                        Add fictional test funds
                        <Plus size={15} />
                      </button>
                    )}
                  </div>
                </section>
                <MoneyPlanSummary
                  state={state}
                  onEdit={() => setModal({ type: "money-plan" })}
                  onSchedule={() =>
                    setModal({ type: "connections", tab: "autopay" })
                  }
                />
                <div className="home-grid">
                  <section className="savings-overview">
                    <p className="overline">QUIETLY SAVED THIS MONTH</p>
                    <div className="hero-amount">
                      {money(month)}
                      <span className="little-spark" aria-hidden="true">
                        <svg viewBox="0 0 44 44">
                          <path d="M22 3v12m0 14v12M3 22h12m14 0h12M9 9l8 8m10 10 8 8M9 35l8-8m10-10 8-8" />
                        </svg>
                      </span>
                    </div>
                    <p className="hero-subtitle">
                      Not another task.
                      <br />
                      Just a little more for your future.
                    </p>
                    <div className="month-milestone">
                      <span className="mini-check">
                        <Check size={14} />
                      </span>
                      <span>
                        {Math.round(
                          Math.min(
                            100,
                            (month / (state.rules.cap * 100)) * 100,
                          ),
                        )}
                        % of your monthly saving limit
                        <span className="muted">
                          {" "}
                          · {money(state.rules.cap * 100)}
                        </span>
                      </span>
                    </div>
                    <div className="monthly-track">
                      <span
                        style={{
                          width: `${Math.min(100, (month / (state.rules.cap * 100)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="hero-actions">
                      <button
                        className="button"
                        onClick={() => setModal({ type: "payment" })}
                      >
                        <Plus size={17} />
                        Try a demo purchase
                      </button>
                      <button
                        className="text-button"
                        onClick={() => setModal({ type: "rules" })}
                      >
                        Your rules
                        <ArrowUpRight size={15} />
                      </button>
                    </div>
                    <p className="demo-footnote">
                      <LockKeyhole size={13} />
                      Simulated savings. Always in your control.
                    </p>
                  </section>
                  <section className="primary-goal">
                    <button
                      className="goal-image-button"
                      onClick={() => setModal({ type: "goal", id: goal.id })}
                      aria-label={`View ${goal.name}`}
                    >
                      <GoalArt kind={goal.kind} />
                      <span className="image-tag">
                        <Flag size={12} />
                        YOUR NEXT GOOD THING
                      </span>
                      <span className="postcard-location">
                        {goal.kind === "trip"
                          ? "Somewhere, by the sea."
                          : "A little room for possibility."}
                      </span>
                      <span className="image-open">
                        <ArrowUpRight size={19} />
                      </span>
                    </button>
                    <div className="primary-goal-info">
                      <div>
                        <p className="eyebrow">
                          {LABELS[goal.kind] || "YOUR GOAL"}
                        </p>
                        <button
                          className="goal-title-button"
                          onClick={() =>
                            setModal({ type: "goal", id: goal.id })
                          }
                        >
                          <h2>
                            <span className="goal-emoji" aria-hidden="true">
                              {goal.emoji || KIND_EMOJI[goal.kind]}
                            </span>
                            {goal.name}
                          </h2>
                        </button>
                        <p>
                          <strong>{money(goal.saved)}</strong>
                          <span> of {money(goal.target)}</span>
                        </p>
                      </div>
                      <div
                        className="progress-ring"
                        style={{ "--progress": `${pct(goal)}%` }}
                        role="img"
                        aria-label={`${pct(goal)} percent funded`}
                      >
                        <span>
                          {pct(goal)}
                          <small>%</small>
                        </span>
                      </div>
                    </div>
                    <div className="goal-footer">
                      <span>
                        {money(goal.target - goal.saved)} to your kind of happy.
                      </span>
                      <ArrowRight size={16} />
                    </div>
                  </section>
                </div>
                <PhonePeServicesGrid
                  onOpenContacts={() => setModal({ type: "contacts" })}
                  onOpenSend={() => setModal({ type: "send" })}
                  onOpenSelfTransfer={() => setModal({ type: "transfer" })}
                  onOpenCheckBalance={() => setModal({ type: "check-balance" })}
                  onOpenBills={() => setModal({ type: "bill-payments" })}
                  onOpenCategory={(cat) => setModal({ type: "bill-payments", cat })}
                />
                <QuickPay state={state} onPaymentComplete={(result) => {
                  purchase({
                    amount: result.spent,
                    merchant: result.merchant,
                    category: result.category || "Payment",
                    reason: "Quick payment via UPI",
                  });
                }} />
                <section className="balance-strip">
                  <div>
                    <span className="balance-icon">
                      <ArrowDownLeft size={19} />
                    </span>
                    <span>
                      <small>Total in demo goals</small>
                      <strong>{money(totalSaved(state))}</strong>
                    </span>
                  </div>
                  <div>
                    <span>
                      <small>Demo spending balance</small>
                      <strong>{money(state.balance)}</strong>
                    </span>
                    <button
                      className="text-button"
                      onClick={() => setModal({ type: "disclosures" })}
                    >
                      Where is it?
                      <CircleHelp size={14} />
                    </button>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setModal({ type: "transfer" })}
                  >
                    Move savings
                    <ArrowUpRight size={16} />
                  </button>
                </section>
                <div className="lower-grid">
                  <section>
                    <div className="section-heading">
                      <div>
                        <p className="eyebrow">LITTLE BY LITTLE</p>
                        <h2>Your recent activity</h2>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => navigate("activity")}
                      >
                        View all
                        <ArrowRight size={16} />
                      </button>
                    </div>
                    {activityRows(recent.slice(0, 4), true)}
                    <p className="ledger-caption">
                      Each contribution has a story. Tap one to see it.
                    </p>
                  </section>
                  <aside className="weekly-note">
                    <div className="note-top">
                      <span className="eyebrow">A GOOD KIND OF HABIT</span>
                      <Sprout size={23} />
                    </div>
                    <h2>
                      Small is
                      <br />
                      still something.
                    </h2>
                    <p>
                      You don't need a perfect month.
                      <br />
                      Just a pace that feels like you.
                    </p>
                    <WeeklyHabits state={state} />
                    <button
                      className="text-button"
                      onClick={() => setModal({ type: "challenge" })}
                    >
                      Find your next small step
                      <ArrowRight size={16} />
                    </button>
                  </aside>
                </div>
                <FinancialHealthMini
                  state={state}
                  onClick={() => navigate("insights")}
                />
                <MarketWatch state={state} />
                <BillCalendarHome
                  state={state}
                  onEdit={() => setModal({ type: "money-plan" })}
                />
                <DailyInsight state={state} />
                <DailySummary state={state} onActivity={()=>navigate('activity')} onBills={()=>setModal({type:'bill-calendar'})}/>
                {!state.onboarded && (
                  <div className="onboarding-invite">
                    <span>
                      <strong>This could look a little more like you.</strong>
                      <small>
                        Make a goal, choose your pace, keep control.
                      </small>
                    </span>
                    <button
                      className="button secondary"
                      onClick={() => setOnboarding(true)}
                    >
                      Make it mine
                      <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
            {page === "goals" && (
              <div className="page-enter">
                <div className="page-heading">
                  <div>
                    <p className="eyebrow">NOT JUST NUMBERS. POSSIBILITIES.</p>
                    <h1>Your kind of tomorrow.</h1>
                  </div>
                  <button
                    className="button"
                    onClick={() => setModal({ type: "new-goal" })}
                  >
                    <Plus size={17} />
                    New goal
                  </button>
                </div>
                <div className="page-intro">
                  <p>
                    {money(totalSaved(state))} set aside for things that matter.
                  </p>
                  <span>All balances are simulated.</span>
                </div>
                <div className="goals-grid">
                  {state.goals.map((g) => {
                    const Icon = KIND[g.kind] || Flag;
                    return (
                      <button
                        className="goal-tile"
                        key={g.id}
                        onClick={() => setModal({ type: "goal", id: g.id })}
                      >
                        <div className="tile-image">
                          <GoalArt kind={g.kind} />
                          <span className="tile-kind">
                            <Icon size={16} />
                            {LABELS[g.kind]}
                          </span>
                          {state.rules.goalId === g.id && (
                            <span className="active-goal-tag">
                              {pct(g) === 100
                                ? "Complete · choose your next goal"
                                : "Receiving savings"}
                            </span>
                          )}
                        </div>
                        <div className="tile-content">
                          <div className="tile-title">
                            <h2>
                              <span className="goal-emoji" aria-hidden="true">
                                {g.emoji || KIND_EMOJI[g.kind]}
                              </span>
                              {g.name}
                            </h2>
                            <ArrowUpRight size={20} />
                          </div>
                          <p>
                            <strong>{money(g.saved)}</strong>
                            <span> / {money(g.target)}</span>
                          </p>
                          <div className="milestone-line">
                            {[25, 50, 75, 100].map((n) => (
                              <span
                                key={n}
                                className={pct(g) >= n ? "reached" : ""}
                              >
                                <i />
                                <small>{n}%</small>
                              </span>
                            ))}
                            <div
                              className="milestone-fill"
                              style={{ width: `${pct(g)}%` }}
                            />
                          </div>
                          <div className="tile-meta">
                            <span>{pct(g)}% there</span>
                            <span>
                              By{" "}
                              {new Date(
                                `${g.date}T12:00:00`,
                              ).toLocaleDateString("en-IN", {
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="social-strip">
                  <span className="social-icon">
                    <Flag size={25} />
                  </span>
                  <div>
                    <h3>Better with a little company.</h3>
                    <p>
                      Share a milestone, not your balance. Everyone keeps their
                      own money.
                    </p>
                  </div>
                  <button
                    className="button secondary"
                    onClick={() => setModal({ type: "social" })}
                  >
                    Save alongside friends
                    <ArrowUpRight size={16} />
                  </button>
                </div>
              </div>
            )}
            {page === "activity" && (
              <div className="page-enter">
                <div className="page-heading">
                  <div>
                    <p className="eyebrow">EVERY RUPEE, EXPLAINED</p>
                    <h1>A clear little paper trail.</h1>
                  </div>
                  <button className="button secondary" onClick={exportData}>
                    <Download size={17} />
                    Export
                  </button>
                </div>
                <div className="activity-summary">
                  <div>
                    <small>Saved in {monthLabel}</small>
                    <strong>{money(month)}</strong>
                  </div>
                  <div>
                    <small>In your goals now</small>
                    <strong>{money(totalSaved(state))}</strong>
                  </div>
                  <div>
                    <small>Account type</small>
                    <strong className="text-value">Demo, not a deposit</strong>
                  </div>
                </div>
                <div className="activity-toolbar">
                  <div className="segmented">
                    {["All", "Savings", "Transfers", "Reversed"].map((f) => (
                      <button
                        key={f}
                        className={f === filter ? "active" : ""}
                        onClick={() => setFilter(f)}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <input
                    aria-label="Search activity"
                    placeholder="Find a merchant or goal"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="table-heading">
                  <span>TRANSACTION / GOAL</span>
                  <span>SAVED AMOUNT</span>
                </div>
                {(() => {
                  const filtered = recent.filter(
                    (t) =>
                      (filter === "All" ||
                        (filter === "Savings" &&
                          t.type === "saving" &&
                          t.status !== "reversed") ||
                        (filter === "Transfers" && t.type === "withdrawal") ||
                        (filter === "Reversed" && t.status === "reversed")) &&
                      `${t.merchant} ${state.goals.find((g) => g.id === t.goalId)?.name}`
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  );
                  return filtered.length ? (
                    activityRows(filtered)
                  ) : (
                    <Empty
                      title="Nothing here. That's okay."
                      body="Try another search or filter. Your savings history has not gone anywhere."
                      action="Clear filters"
                      onAction={() => {
                        setSearch("");
                        setFilter("All");
                      }}
                    />
                  );
                })()}
                <Note>
                  Sample opening balances predate this activity list. Settled
                  contributions count toward the monthly limit; withdrawals do
                  not reset it. Reversed savings release that contribution's cap
                  usage.
                </Note>
              </div>
            )}
            {page === "insights" && (
              <div className="page-enter">
                <div className="page-heading">
                  <div>
                    <p className="eyebrow">LESS GUESSWORK. MORE CLARITY.</p>
                    <h1>Look how little adds up.</h1>
                  </div>
                  <span className="outline-label">
                    {monthLabel.toUpperCase()} / DEMO
                  </span>
                </div>
                <FinancialHealthCard
                  state={state}
                  onNavigateInsights={() => navigate("insights")}
                />
                <div className="insights-grid">
                  <section className="insight-main">
                    <p className="overline">YOUR MONTH, SO FAR</p>
                    <h2 className="insight-amount">{money(month)}</h2>
                    <p>quietly set aside. One less thing to think about.</p>
                    <div
                      className="bar-chart"
                      aria-label="Settled savings by sample week"
                    >
                      {[
                        [1, 7],
                        [8, 14],
                        [15, 21],
                        [22, 30],
                      ].map(([start, end], i) => {
                        const n = state.transactions
                          .filter(
                            (t) =>
                              t.date.startsWith(state.demoDate.slice(0, 7)) &&
                              Number(t.date.slice(-2)) >= start &&
                              Number(t.date.slice(-2)) <= end &&
                              t.type === "saving" &&
                              t.status === "settled",
                          )
                          .reduce((sum, t) => sum + t.saved, 0);
                        return (
                          <div className="chart-column" key={start}>
                            <span>{money(n)}</span>
                            <div
                              className={`chart-bar ${i > 1 ? "future" : ""}`}
                              style={{
                                height: `${Math.max(3, Math.min(160, (n / Math.max(month, 1)) * 180))}px`,
                              }}
                            />
                            <small>
                              {`${monthLabel.slice(0, 3)} ${start}-${end}`}
                            </small>
                          </div>
                        );
                      })}
                    </div>
                    <p className="caption">
                      Sample data, not a forecast. Historical data is
                      incomplete, so we do not show a growth claim.
                    </p>
                  </section>
                  <section className="insight-side">
                    <p className="eyebrow">ROOM TO BREATHE</p>
                    <h2>{money(Math.max(0, state.rules.cap * 100 - month))}</h2>
                    <p>left before your monthly saving limit.</p>
                    <div className="thin-divider" />
                    <div className="insight-fact">
                      <ShieldCheck size={22} />
                      <span>
                        <strong>{money(state.rules.floor * 100)} buffer</strong>
                        <small>Your spending balance comes first.</small>
                      </span>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setModal({ type: "rules" })}
                    >
                      Adjust your pace
                      <ArrowRight size={16} />
                    </button>
                  </section>
                </div>
                <div className="coach-strip">
                  <div className="coach-mark">
                    <Logo small />
                  </div>
                  <div>
                    <p className="eyebrow">A LITTLE CLARITY</p>
                    <h2>Numbers, in plain language.</h2>
                    <p>
                      Understand your habits. No judgement, no hot stock tips.
                    </p>
                  </div>
                  <button
                    className="button"
                    onClick={() => setModal({ type: "coach" })}
                  >
                    Ask a question
                    <ArrowRight size={17} />
                  </button>
                </div>
                <section
                  className="insight-tool-links"
                  aria-label="Planning tools"
                >
                  <button
                    onClick={() => setModal({ type: "emergency-calculator" })}
                  >
                    <ShieldCheck size={21} />
                    <span>
                      <strong>Find your breathing room</strong>
                      <small>Build a user-defined emergency cash target</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                  <button onClick={() => setModal({ type: "bill-calendar" })}>
                    <CalendarDays size={21} />
                    <span>
                      <strong>See what is due</strong>
                      <small>Your entered bills, on one calendar</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                  <button
                    onClick={() =>
                      setModal({ type: "connections", tab: "statements" })
                    }
                  >
                    <FileText size={21} />
                    <span>
                      <strong>Explore spending categories</strong>
                      <small>Private, imported statement breakdown</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                </section>
                <div className="insight-bottom">
                  <section>
                    <p className="eyebrow">PROGRESS WITHOUT PRESSURE</p>
                    <h2>Consistency beats intensity.</h2>
                    <p className="muted">
                      A saving habit shouldn't make you spend more. Your next
                      milestone is a plan you can actually keep.
                    </p>
                    <button
                      className="button secondary"
                      onClick={() => setModal({ type: "challenge" })}
                    >
                      <Flag size={17} />
                      View habit challenge
                    </button>
                  </section>
                  <section className="recap">
                    <p className="eyebrow">YOUR MONTHLY POSTCARD</p>
                    <h3>
                      A little more future.
                      <br />A little less effort.
                    </h3>
                    <p>
                      {money(month)} saved · {state.goals.length} personal goals
                    </p>
                    <button className="text-button" onClick={() => share(goal)}>
                      Share a private milestone
                      <ArrowUpRight size={16} />
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setModal({ type: "monthly-recap" })}
                    >
                      Create monthly recap
                      <Download size={16} />
                    </button>
                  </section>
                </div>
                <SponsorSlot
                  enabled={state.sponsorMessages !== false && !modal}
                  onOpenPlan={() => setModal({ type: "money-plan" })}
                  onDisable={() => {
                    setState((s) => ({ ...s, sponsorMessages: false }));
                    notify(
                      "Sponsor messages turned off. Core features stay available.",
                    );
                  }}
                />
              </div>
            )}
            <footer className="page-footer">
              <Logo small />
              <span>Less effort. More living.</span>
              <button onClick={() => setModal({ type: "disclosures" })}>
                Prototype & disclosures
                <ArrowUpRight size={12} />
              </button>
            </footer>
          </main>
        </div>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {NAV.map(([id, Icon, label]) => (
          <button
            key={id}
            className={page === id ? "active" : ""}
            aria-current={page === id ? "page" : undefined}
            onClick={() => navigate(id)}
          >
            <Icon size={21} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {toast && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          <span>{toast}</span>
          <button onClick={() => setToast("")} aria-label="Dismiss message">
            <X size={16} />
          </button>
        </div>
      )}
      {flight && (
        <div className="saving-flight" aria-hidden="true">
          <span>+{money(flight.amount)}</span>
          <small>closer to your goal</small>
          <ArrowUpRight size={22} />
        </div>
      )}
      {onboarding && (
        <Onboarding
          close={() => setOnboarding(false)}
          complete={(data) => {
            const id = crypto.randomUUID();
            if (!data.local) {
              try {
                localStorage.removeItem(STORAGE);
              } catch {
                setStorageWarning(true);
              }
            }
            setState((s) => ({
              ...s,
              onboarded: true,
              balance: 0,
              paused: true,
              transactions: [],
              connections: { bank: false, identity: false, upi: false },
              schedule: undefined,
              scheduleRuns: [],
              moneyPlan: undefined,
              consent: { demo: true, local: data.local },
              profile: {
                name: data.name,
                income: data.income,
                payday: data.payday,
              },
              goals: [
                {
                  id,
                  name: data.goal,
                  target: data.target,
                  saved: 0,
                  kind: "trip",
                  emoji: "🌴",
                  date: "2027-03-01",
                },
              ],
              rules: {
                ...s.rules,
                goalId: id,
                mode: data.mode,
                step: PRESETS[data.mode].step,
                cap: PRESETS[data.mode].cap,
              },
            }));
            setOnboarding(false);
            notify("Your own little beginning. Your new goal starts at zero.");
          }}
        />
      )}
      {modal?.type === "demo-funds" && (
        <Modal
          title="Test money. Not a deposit."
          eyebrow="SIMULATION ONLY"
          close={close}
        >
          <p>
            Add Rs 10,000 of fictional spending funds so you can test purchases
            and savings. No bank balance is read or changed. Saving stays paused
            until you resume it.
          </p>
          <button
            className="button full"
            onClick={() => {
              setState((s) =>
                s.balance === 0 ? { ...s, balance: 1000000 } : s,
              );
              close();
              notify(
                "Rs 10,000 in fictional starting funds added. Not a bank credit.",
              );
            }}
          >
            Add Rs 10,000 demo funds
          </button>
        </Modal>
      )}
      {modal?.type === "money-plan" && (
        <Modal
          title="A plan for the in-between."
          eyebrow="MONEY PLAN / YOUR ESTIMATES"
          close={close}
          wide
        >
          <MoneyPlanForm
            state={state}
            onSave={(moneyPlan) => {
              setState((s) => ({ ...s, moneyPlan }));
              close();
              notify(
                "Money plan saved. Your balances and saving rules are unchanged.",
              );
            }}
            onCancel={close}
          />
        </Modal>
      )}
      {modal?.type === "rules" && (
        <Rules
          state={state}
          close={close}
          save={(rules) => {
            setState((s) => ({ ...s, rules }));
            close();
            notify("Your pace, updated. Past contributions stay unchanged.");
          }}
        />
      )}
      {modal?.type === "connections" && (
        <Modal
          title="Your money. Connected, clearly."
          eyebrow="CONNECTIONS / DEMO"
          close={close}
          wide
        >
          <Connections
            state={state}
            setState={setState}
            notify={notify}
            close={close}
            initialTab={modal.tab}
          />
          <button
            className="button secondary full"
            onClick={() => setModal({ type: "upi-payment" })}
          >
            <QrCode size={17} />
            Open UPI payment simulator
          </button>
        </Modal>
      )}
      {modal?.type === "upi-payment" && (
        <Payment state={state} commit={purchase} close={close} upi />
      )}
      {modal?.type === "payment" && (
        <Payment state={state} commit={purchase} close={close} />
      )}
      {modal?.type === "new-goal" && <GoalForm close={close} save={saveGoal} />}
      {modal?.type === "edit-goal" && (
        <GoalForm
          goal={state.goals.find((g) => g.id === modal.id)}
          close={close}
          save={saveGoal}
        />
      )}
      {modal?.type === "transfer" && (
        <Transfer
          state={state}
          goalId={modal.id}
          close={close}
          commit={transfer}
        />
      )}
      {modal?.type === "coach" && <Coach state={state} close={close} />}
      {modal?.type === 'services' && <Modal title="The useful stuff. In one place." eyebrow="ALL SERVICES" close={close}><ServiceDirectory onOpen={openService}/></Modal>}
      {modal?.type === 'scan' && <Modal title="Scan it. Check it. Demo only." eyebrow="UPI QR / LOCAL PREVIEW" close={close}><UpiScan onReview={recipient=>setModal({type:'quick-send',recipient})}/></Modal>}
      {modal?.type === 'quick-send' && <Payment state={state} commit={purchase} close={close} upi sandbox recipient={modal.recipient}/>}
      {modal?.type === "contacts" && (
        <Modal
          title="Pay to Contacts"
          eyebrow="UPI PAYMENTS / CONTACTS"
          close={close}
          wide
        >
          <ContactsModal
            onSelectContact={(contact) => {
              close();
              setModal({
                type: "payment",
                recipient: contact.name,
                vpa: contact.vpa || `${contact.name.toLowerCase().replace(/\s+/g, "")}@upi`,
              });
            }}
            onClose={close}
          />
        </Modal>
      )}
      {modal?.type === "bill-payments" && (
        <Modal
          title="Recharge & Pay Bills"
          eyebrow="BHARAT BILLPAY (BBPS)"
          close={close}
          wide
        >
          <BillPaymentsHub
            state={state}
            onClose={close}
            onPaymentComplete={(result) => {
              purchase({
                amount: result.spent,
                merchant: result.merchant,
                category: "Bills",
                reason: `Bill paid via BBPS (${result.merchant}) - UTR ${result.utr}`,
              });
              notify(`Paid ${money(result.spent)} to ${result.merchant} · Saved +${money(result.saved)}`);
            }}
          />
        </Modal>
      )}
      {modal?.type === "check-balance" && (
        <Modal
          title="Bank Balance"
          eyebrow="UPI LINKED ACCOUNTS"
          close={close}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: "var(--surface-muted, #f8fafc)", padding: "16px", borderRadius: "14px", border: "1px solid var(--border-subtle, #e2e8f0)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: "1rem" }}>HDFC Bank - 4528</strong>
                <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "#64748b" }}>Primary UPI Account · Savings A/c</p>
              </div>
              <strong style={{ fontSize: "1.2rem", color: "#10b981" }}>{money(state.balance)}</strong>
            </div>
            <div style={{ background: "var(--surface-muted, #f8fafc)", padding: "16px", borderRadius: "14px", border: "1px solid var(--border-subtle, #e2e8f0)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <strong style={{ fontSize: "1rem" }}>State Bank of India - 9901</strong>
                <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "#64748b" }}>Secondary UPI Account</p>
              </div>
              <strong style={{ fontSize: "1.2rem", color: "#64748b" }}>₹14,500.00</strong>
            </div>
            <p style={{ fontSize: "0.78rem", color: "#64748b", margin: 0, textAlign: "center" }}>
              Simulated 4-digit UPI PIN verified · Balances reflect demo spending reserves
            </p>
            <button type="button" className="button primary full" onClick={close}>Done</button>
          </div>
        </Modal>
      )}
      {modal?.type === "auth" && (
        <Modal
          title="Login / Verification"
          eyebrow="PHONE & OTP"
          close={close}
        >
          <AuthModal
            initialPhone={state.profile?.phone || "9876543210"}
            onComplete={({ phone, name }) => {
              setState((s) => ({
                ...s,
                profile: { ...s.profile, phone, name },
              }));
              close();
              notify(`Welcome ${name}! Mobile verified: +91 ${phone}`);
            }}
            onClose={close}
          />
        </Modal>
      )}
      {modal?.type === "monthly-recap" && (
        <Modal
          title="Your month, in small steps."
          eyebrow="MONTHLY RECAP / DEMO"
          close={close}
        >
          <MonthlyRecap state={state} />
        </Modal>
      )}
      {modal?.type === "emergency-calculator" && (
        <Modal
          title="A buffer that fits your life."
          eyebrow="EMERGENCY CASH / ESTIMATE"
          close={close}
        >
          <EmergencyCalculator
            onCreateGoal={(target) => {
              const date = new Date(`${state.demoDate}T12:00:00Z`);
              date.setUTCFullYear(date.getUTCFullYear() + 1);
              saveGoal({
                id: crypto.randomUUID(),
                name: "Room to breathe",
                kind: "emergency",
                emoji: "🛟",
                target,
                saved: 0,
                date: date.toISOString().slice(0, 10),
              });
            }}
          />
        </Modal>
      )}
      {modal?.type === "bill-calendar" && (
        <Modal
          title="A little heads-up."
          eyebrow="BILL CALENDAR / YOUR ENTRIES"
          close={close}
          wide
        >
          <BillCalendar
            state={state}
            onEdit={() => setModal({ type: "money-plan" })}
          />
        </Modal>
      )}
      {modal?.type === "goal" &&
        (() => {
          const g = state.goals.find((x) => x.id === modal.id);
          return (
            <Modal title={g.name} eyebrow="YOUR GOAL" close={close}>
              <GoalArt kind={g.kind} />
              <div className="goal-detail-amount">
                <strong>{money(g.saved)}</strong>
                <span>of {money(g.target)}</span>
                <span className="outline-label">{pct(g)}% THERE</span>
              </div>
              <div className="monthly-track">
                <span style={{ width: `${pct(g)}%` }} />
              </div>
              <p className="lead">
                {pct(g) === 100
                  ? "You made room for it. Take a moment."
                  : `${money(g.target - g.saved)} to go. A little at a time is still forward.`}
              </p>
              <div className="milestone-badges">
                {[25, 50, 75, 100].map((n) => (
                  <span key={n} className={pct(g) >= n ? "earned" : ""}>
                    {pct(g) >= n ? <Check size={16} /> : <Flag size={16} />}
                    <strong>{n}%</strong>
                  </span>
                ))}
              </div>
              <div className="form-actions">
                <button
                  className="button"
                  disabled={state.rules.goalId === g.id}
                  onClick={() => {
                    setState((s) => ({
                      ...s,
                      rules: { ...s.rules, goalId: g.id },
                    }));
                    notify("New contributions will go to this goal.");
                  }}
                >
                  {state.rules.goalId === g.id
                    ? pct(g) === 100
                      ? "Complete. Choose another goal."
                      : "Receiving new savings"
                    : "Save toward this goal"}
                </button>
                <button
                  className="button secondary"
                  onClick={() => setModal({ type: "edit-goal", id: g.id })}
                >
                  Edit goal
                </button>
              </div>
              <div className="detail-links">
                <button
                  className="text-button"
                  onClick={() => setModal({ type: "transfer", id: g.id })}
                >
                  Move savings
                  <ArrowUpRight size={15} />
                </button>
                <button className="text-button" onClick={() => share(g)}>
                  Share milestone
                  <Copy size={15} />
                </button>
              </div>
              {g.saved === 0 && (
                <Empty
                  title="The first little step is waiting."
                  body="Choose this as your saving goal, then try a demo purchase. No countdown, no pressure."
                />
              )}
              <p className="caption">
                Personal demo allocation, not a separate bank account. Sharing
                never creates joint ownership.
              </p>
              <GoalIntelligence goal={g} demoDate={state.demoDate} />
              {g.kind === "trip" && <TravelCurrency goal={g} />}
            </Modal>
          );
        })()}
      {modal?.type === "transaction" &&
        (() => {
          const t = state.transactions.find((x) => x.id === modal.id);
          const g = state.goals.find((x) => x.id === t.goalId);
          return (
            <Modal
              title={t.merchant}
              eyebrow="TRANSACTION DETAILS / DEMO"
              close={close}
            >
              <div
                className={`transaction-detail-value ${t.status === "reversed" ? "reversed" : ""}`}
              >
                {t.saved >= 0 ? "+" : "-"}
                {money(Math.abs(t.saved))}
              </div>
              <span className="outline-label">
                {t.status === "reversed" ? "REVERSED" : "SIMULATED / SETTLED"}
              </span>
              <div className="calculation">
                <div>
                  <span>Purchase amount</span>
                  <strong>{money(t.spent)}</strong>
                </div>
                <div>
                  <span>
                    {t.type === "withdrawal" ? "From goal" : "Destination"}
                  </span>
                  <strong>{g?.name}</strong>
                </div>
                <div>
                  <span>Date</span>
                  <strong>
                    {friendlyDate(t.date)} {t.date.slice(0, 4)}
                  </strong>
                </div>
                {t.spent > 0 && (
                  <div>
                    <span>Round-up step at the time</span>
                    <strong>{money(t.ruleStep * 100)}</strong>
                  </div>
                )}
                <div>
                  <span>Source / destination</span>
                  <strong>Demo spending balance</strong>
                </div>
              </div>
              <Note>
                {t.reason}. {t.status !== "reversed" && "No real money moved."}
              </Note>
              <p className="caption reference">Reference: {t.id}</p>
              {t.type === "saving" && t.status === "settled" && t.saved > 0 && (
                <button
                  className="button secondary full"
                  onClick={() => {
                    const result = reverseSaving(state, t.id);
                    if (result.error) notify(result.error);
                    else {
                      setState(result.state);
                      close();
                      notify(
                        "Demo saving reversed. The original purchase is unchanged.",
                      );
                    }
                  }}
                >
                  <RotateCcw size={16} />
                  Simulate saving reversal
                </button>
              )}
            </Modal>
          );
        })()}
      {modal?.type === "pause" && (
        <Modal
          title={
            state.paused
              ? "Ready when you are."
              : "Life happens. Take a breather."
          }
          eyebrow="AUTOPILOT CONTROL"
          close={close}
        >
          <p className="lead">
            {state.paused
              ? "Resume with the same rules, buffer and monthly limit. No catching up on missed savings."
              : "Pause new simulated contributions. Your goal balances stay exactly where they are."}
          </p>
          <Note>
            This is a local demo control. In production, stopping app
            submissions and cancelling a bank mandate are distinct actions that
            must each be confirmed.
          </Note>
          <button
            className="button full"
            onClick={() => {
              setState((s) => ({ ...s, paused: !s.paused }));
              close();
              notify(
                state.paused
                  ? "Saving resumed. At your own pace."
                  : "Saving paused. No guilt, no lost progress.",
              );
            }}
          >
            {state.paused ? <Play size={17} /> : <Pause size={17} />}
            {state.paused ? "Resume saving" : "Pause saving"}
          </button>
        </Modal>
      )}
      {modal?.type === "profile" && (
        <Modal title="Your little corner." eyebrow="PROFILE" close={close}>
          <div className="profile-header">
            <span className="avatar large">
              {state.profile.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <h3>{state.profile.name}</h3>
              <p className="muted">
                {state.connections?.bank
                  ? "Demo bank linked · No real bank access"
                  : "Sample account · No bank connected"}
              </p>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                !profileDraft.name.trim() ||
                !parseMoney(profileDraft.income) ||
                !Number.isInteger(Number(profileDraft.payday)) ||
                Number(profileDraft.payday) < 1 ||
                Number(profileDraft.payday) > 28
              ) {
                setProfileError(
                  "Add a name, positive income and a whole-number payday from 1 to 28.",
                );
                return;
              }
              setState((s) => ({
                ...s,
                profile: {
                  name: profileDraft.name.trim(),
                  income: Number(profileDraft.income),
                  payday: Number(profileDraft.payday),
                },
              }));
              setProfileError("");
              notify("Demo profile updated.");
            }}
          >
            <Field label="First name">
              <input
                maxLength={30}
                value={profileDraft.name}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, name: e.target.value }))
                }
              />
            </Field>
            <div className="form-grid">
              <Field label="Monthly income (rupees)">
                <input
                  inputMode="decimal"
                  value={profileDraft.income}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, income: e.target.value }))
                  }
                />
              </Field>
              <Field label="Payday (1-28)">
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={profileDraft.payday}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, payday: e.target.value }))
                  }
                />
              </Field>
            </div>
            {profileError && (
              <p role="alert" className="form-error">
                {profileError}
              </p>
            )}
            <button className="button secondary full">Update profile</button>
          </form>
          <div className="menu-list">
            {[
              ["auth", Smartphone, "Switch account / Mobile & OTP"],
              ["contacts", Users, "All phone contacts & UPI"],
              ["bill-payments", Zap, "Bharat BillPay (BBPS) hub"],
              ["connections", Building2, "Bank, UPI & identity"],
              ["settings", Settings, "Preferences & data"],
              ["rules", SlidersHorizontal, "Saving rules"],
              ["security", ShieldCheck, "Security & privacy"],
              ["help", CircleHelp, "Help & support"],
              ["disclosures", ListFilter, "Consent & disclosures"],
              ["logout", LogOut, "Leave demo session"],
            ].map(([type, Icon, label]) => (
              <button key={type} onClick={() => setModal({ type })}>
                <Icon size={19} />
                {label}
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {modal?.type === "logout" && (
        <Modal
          title="Catch you on the next plan."
          eyebrow="LEAVE DEMO"
          close={close}
        >
          <p>
            Your saved demo stays on this device only if you enabled local
            storage. Leaving this session is not a security lock or remote
            sign-out.
          </p>
          <button
            className="button full"
            onClick={() => {
              close();
              setOnboarding(false);
              try {
                sessionStorage.removeItem("rove-demo-session");
              } catch {
                /* No server session. */
              }
              setSignedIn(false);
            }}
          >
            Leave demo session
            <LogOut size={17} />
          </button>
        </Modal>
      )}
      {modal?.type === "settings" && (
        <Modal
          title="A little more your way."
          eyebrow="PREFERENCES & DATA"
          close={close}
        >
          <p className="muted">
            In-app demo preferences only. No push permission is requested.
          </p>
          <Toggle
            label="Optional sponsor messages"
            description="One generic placement below Insights, at most once per tab session. No tracking or targeting. Never shown in payment or consent dialogs."
            checked={state.sponsorMessages !== false}
            onChange={(value) =>
              setState((s) => ({ ...s, sponsorMessages: value }))
            }
          />
          {[
            [
              "recaps",
              "Monthly postcards",
              "A simple recap, not a stream of nudges.",
            ],
            [
              "milestones",
              "Goal milestones",
              "Celebrate 25%, 50%, 75% and all the way.",
            ],
            ["reminders", "Gentle reminders", "Optional. Never a guilt trip."],
          ].map(([key, label, description]) => (
            <Toggle
              key={key}
              label={label}
              description={description}
              checked={state.notifications[key]}
              onChange={(v) =>
                setState((s) => ({
                  ...s,
                  notifications: { ...s.notifications, [key]: v },
                }))
              }
            />
          ))}
          <Toggle
            label="Remember this demo on this device"
            description="Local storage is not encrypted. Use fictional details on a private device."
            checked={state.consent.local}
            onChange={(v) => {
              if (!v) {
                try {
                  localStorage.removeItem(STORAGE);
                } catch {
                  setStorageWarning(true);
                }
              }
              setState((s) => ({ ...s, consent: { ...s.consent, local: v } }));
            }}
          />
          <div className="menu-list">
            <button onClick={exportData}>
              <Download size={18} />
              Export demo data
              <ArrowUpRight size={16} />
            </button>
            <button
              onClick={() => {
                close();
                setOnboarding(true);
              }}
            >
              <Play size={18} />
              Explore onboarding
              <ArrowUpRight size={16} />
            </button>
            <button
              className="danger-text"
              onClick={() => setModal({ type: "reset" })}
            >
              <RotateCcw size={18} />
              Erase and reset demo
              <ChevronRight size={16} />
            </button>
          </div>
          <Note>
            Light mode is the considered default. There are no real account
            credentials, bank integrations or analytics in this prototype.
          </Note>
        </Modal>
      )}
      {modal?.type === "reset" && (
        <Modal
          title="Start with a clean page?"
          eyebrow="RESET DEMO"
          close={close}
        >
          <p className="lead">
            This permanently removes your local demo goals, rules and activity,
            and restores the sample account. It cannot be undone.
          </p>
          <button
            className="button danger full"
            onClick={() => {
              try {
                localStorage.removeItem(STORAGE);
              } catch {
                setStorageWarning(true);
              }
              setState(createInitialState());
              close();
              setPage("home");
              notify("Your demo has been reset. No real account was affected.");
            }}
          >
            Erase local demo & reset
          </button>
        </Modal>
      )}
      {modal?.type === "security" && (
        <Modal
          title="Trust needs specifics."
          eyebrow="SECURITY & PRIVACY"
          close={close}
        >
          <div className="security-list">
            <section>
              <LockKeyhole size={23} />
              <h3>No bank credentials</h3>
              <p>
                We never ask for a UPI PIN, OTP, Aadhaar, PAN or password. There
                is no bank connection in this demo.
              </p>
            </section>
            <section>
              <ShieldCheck size={23} />
              <h3>Local, not production-secure</h3>
              <p>
                Optional browser storage is not encrypted and is accessible to
                scripts on this origin and people using your browser profile. Do
                not enter sensitive information.
              </p>
            </section>
            <section>
              <LogOut size={23} />
              <h3>You can leave cleanly</h3>
              <p>
                Export or erase your demo in Preferences. Demo entry is not
                authentication and does not protect local data. There is no
                remote account or biometric security.
              </p>
            </section>
          </div>
          <button
            className="button secondary full"
            onClick={() => setModal({ type: "settings" })}
          >
            Manage my demo data
            <ArrowRight size={17} />
          </button>
          <p className="caption">
            A real product requires independent security review, authenticated
            access, partner controls, audit logs and incident response. This
            prototype has none of those production assurances.
          </p>
        </Modal>
      )}
      {modal?.type === "disclosures" && (
        <Modal
          title="No fine-print surprises."
          eyebrow="PROTOTYPE & DISCLOSURES"
          close={close}
        >
          <div className="disclosure-block">
            <h3>Where is the money?</h3>
            <p>
              Nowhere. Every amount is fictional. Goal balances are numbers in
              this browser, not bank deposits, investment units or a wallet.
            </p>
            <h3>What does autopilot mean here?</h3>
            <p>
              Rules run when you simulate a purchase or explicitly run a due
              demo contribution in Connections. No background payment
              monitoring, live mandates or real scheduled debits are running.
              Contributions settle instantly only in this simulation.
            </p>
            <h3>What would a live product need?</h3>
            <p>
              An approved regulated partner and product, KYC, separate data and
              payment permissions, confirmed settlement, reconciliation and
              direct access to your funds through the partner.
            </p>
            <h3>Is this deposit-insured?</h3>
            <p>
              No. This demo is not a deposit. Eligible real bank deposits may
              have DICGC cover up to Rs 5 lakh per depositor per bank in the
              same right and capacity, across accounts, not per goal.
            </p>
            <h3>Your permissions</h3>
            <p>
              Local storage: {state.consent.local ? "enabled" : "off"}. Demo
              acknowledgement:{" "}
              {state.consent.demo
                ? "completed in onboarding"
                : "not yet completed; sample exploration only"}
              . No marketing or bank permissions requested.
            </p>
            <h3>No advice or assured returns</h3>
            <p>
              The scripted coach explains arithmetic and habits. It does not
              recommend securities, promise outcomes or act as a regulated
              adviser.
            </p>
          </div>
          <button
            className="button secondary full"
            onClick={() => setModal({ type: "settings" })}
          >
            Manage local consent
            <ArrowRight size={17} />
          </button>
        </Modal>
      )}
      {modal?.type === "notifications" && (
        <Modal
          title="Just the things that matter."
          eyebrow="YOUR UPDATES"
          close={close}
        >
          {!state.notifications.milestones &&
          !state.notifications.recaps &&
          !state.notifications.reminders ? (
            <Empty
              title="A quiet little corner."
              body="Your updates are switched off. Change that whenever you like."
            />
          ) : (
            <div className="notification-list">
              {state.notifications.milestones && (
                <section>
                  <Flag size={20} />
                  <div>
                    <h3>
                      {goal.name} is {pct(goal)}% there.
                    </h3>
                    <p>
                      {money(goal.saved)} in simulated savings. Every little bit
                      counts.
                    </p>
                    <small>Sample goal update</small>
                  </div>
                </section>
              )}
              {state.notifications.recaps && (
                <section>
                  <CalendarDays size={20} />
                  <div>
                    <h3>Your {monthLabel}, so far.</h3>
                    <p>
                      {money(month)} contributed. Tap Insights for the
                      plain-language version.
                    </p>
                    <small>Demo recap</small>
                  </div>
                </section>
              )}
              {state.notifications.reminders && (
                <section>
                  <SlidersHorizontal size={20} />
                  <div>
                    <h3>Does your pace still feel right?</h3>
                    <p>
                      Your rules should fit your life, not the other way around.
                    </p>
                    <small>Sample reminder</small>
                  </div>
                </section>
              )}
            </div>
          )}
          <button
            className="text-button"
            onClick={() => setModal({ type: "settings" })}
          >
            Choose what you hear about
            <ArrowRight size={16} />
          </button>
        </Modal>
      )}
      {modal?.type === "challenge" && (
        <Modal
          title="Seven days. A little intention."
          eyebrow="HABIT CLUB / DEMO"
          close={close}
        >
          <div className="challenge-number">
            01<span>/ YOUR NEXT SMALL STEP</span>
          </div>
          <h3>Make a plan you can keep.</h3>
          <p className="lead">
            Choose one cash goal. Check your buffer. Let a week pass without
            increasing your contribution just to chase a badge.
          </p>
          <div className="challenge-checks">
            <p>
              <CheckCheck size={20} />
              Your goal is chosen
            </p>
            <p>
              <ShieldCheck size={20} />
              Your buffer is {money(state.rules.floor * 100)}
            </p>
            <p>
              <Pause size={20} />
              Pausing never breaks your progress
            </p>
          </div>
          <button
            className="button full"
            onClick={() => {
              setState((s) => ({ ...s, challenge: !s.challenge }));
              notify(
                state.challenge
                  ? "Challenge left. Your savings are unchanged."
                  : "Intention set. No spending required.",
              );
            }}
          >
            {state.challenge
              ? "Leave this demo challenge"
              : "Set this intention"}
          </button>
          <Note>
            {state.challenge ? "You joined this local demo challenge. " : ""}No
            financial rewards, ranking by wealth or automatic completion claims.
            XP, cash prizes and competitive saving streaks are deliberately
            excluded.
          </Note>
        </Modal>
      )}
      {modal?.type === "social" && (
        <Modal
          title="Your goals. Good company."
          eyebrow="SAVING ALONGSIDE FRIENDS"
          close={close}
        >
          <p className="lead">A shared intention, not a shared account.</p>
          <GoalArt kind="trip" />
          <p>
            Start a conversation about a trip or a no-spend weekend. Share a
            percentage milestone without your balance, income or account
            information.
          </p>
          <button className="button full" onClick={() => share(goal)}>
            <Copy size={17} />
            Copy my private milestone
          </button>
          <Note>
            This demo copies text only. No invitations are sent, no contacts are
            uploaded, and no group fund or multiplayer challenge is created.
          </Note>
        </Modal>
      )}
      {modal?.type === "share" && (
        <Modal
          title="A milestone, without the numbers."
          eyebrow="SHARE PREVIEW"
          close={close}
        >
          <p className="muted">
            Clipboard access is unavailable in this browser. Your preview is
            below.
          </p>
          <textarea
            readOnly
            aria-label="Milestone text"
            rows={5}
            value={modal.text}
          />
        </Modal>
      )}
      {modal?.type === "help" && (
        <Modal
          title="Let's make it clear."
          eyebrow="HELP & SUPPORT"
          close={close}
        >
          <div className="faq">
            {[
              [
                "Why did my purchase not save anything?",
                "Saving might be paused, your goal may be complete, your monthly limit may be reached, or your post-purchase balance may be at the buffer. An exact multiple also adds zero base round-up. Tap the transaction for the reason.",
              ],
              [
                "Why does Rs 1,847 not always save Rs 153?",
                "It depends on the rounding step. A Rs 10 step saves Rs 3, a Rs 100 step saves Rs 53, and a Rs 1,000 step saves Rs 153, before custom rules and safety limits.",
              ],
              [
                "Can I withdraw at any time?",
                "In this demo, use Move savings and confirm a transfer back to the fictional spending balance. A live product would disclose bank-specific timing, limits and any premature-closure terms.",
              ],
              [
                "Is the money coach really AI?",
                "No. It is a local, scripted interaction using your demo numbers. It makes no network requests and cannot change your rules or move funds.",
              ],
              [
                "Why does total saved differ from this month?",
                "Total saved is the current goal balance, including sample opening balances and minus transfers and reversals. This month is settled contributions made during the demo month.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={17} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
          <Note>
            There is no live support team behind this prototype. For a real
            unauthorised payment, contact your bank immediately using its
            official channels. Never share your PIN or OTP.
          </Note>
        </Modal>
      )}
    </>
  );
}

export default App;
