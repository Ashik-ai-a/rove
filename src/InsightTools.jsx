import { useId, useState } from "react";
import { money, parseMoney } from "./savings.js";
import {
  emergencyTarget,
  getMonthlyRecap,
  weeklySavingDays,
} from "./insightTools.js";
import "./insightTools.css";

const calendarDate = (date, options) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    ...options,
  });
const monthLabel = (month) =>
  calendarDate(`${month}-01`, { month: "long", year: "numeric" });

// Content only: Main supplies the surrounding modal.
export function MonthlyRecap({ state }) {
  const id = useId();
  const [showAmounts, setShowAmounts] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const recap = getMonthlyRecap(state);
  const month = monthLabel(recap.period);
  const canNativeShare = typeof navigator !== "undefined" && !!navigator.canShare;

  async function generateRecapBlob() {
    await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable.");

    // Rich dark-emerald gradient background
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
    bgGrad.addColorStop(0, "#081b13");
    bgGrad.addColorStop(0.5, "#133827");
    bgGrad.addColorStop(1, "#0a1f16");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Decorative ambient glow
    const radial = ctx.createRadialGradient(900, 150, 50, 900, 150, 550);
    radial.addColorStop(0, "rgba(52, 211, 153, 0.18)");
    radial.addColorStop(1, "rgba(52, 211, 153, 0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 1080, 1350);

    // Brand header
    ctx.fillStyle = "#34d399";
    ctx.font = "800 58px Manrope, sans-serif";
    ctx.fillText("Rove.", 80, 130);

    // Month & Demo Tag
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.font = "600 24px Manrope, sans-serif";
    ctx.fillText("MONTHLY RECAP · LOCAL DEMO", 80, 185);

    // Big Headline
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 68px Manrope, sans-serif";
    ctx.fillText(month, 80, 290);

    // Main Hero Card Box
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.strokeStyle = "rgba(52, 211, 153, 0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(80, 350, 920, 310, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#a7f3d0";
    ctx.font = "700 28px Manrope, sans-serif";
    ctx.fillText("SET ASIDE THIS MONTH", 130, 425);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 86px Manrope, sans-serif";
    const heroValue = showAmounts
      ? money(recap.grossSettledContributions)
      : `${recap.contributionCount} Steps Saved`;
    ctx.fillText(heroValue, 130, 530, 820);

    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.font = "500 28px Manrope, sans-serif";
    ctx.fillText(
      showAmounts
        ? "Quietly building future freedom, one round-up at a time."
        : "Amounts kept private for public sharing.",
      130,
      595,
      820,
    );

    // 3 Stat Grid Cards
    const cards = [
      ["ACTIVE DAYS", `${recap.activeDays} of 7`, "Consistent habit"],
      ["ACTIONS", `${recap.contributionCount}`, "Settled round-ups"],
      ["GOALS", `${state.goals?.length || 3}`, "Personal targets"],
    ];

    cards.forEach(([title, val, subtitle], i) => {
      const x = 80 + i * 315;
      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, 700, 290, 220, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.font = "700 20px Manrope, sans-serif";
      ctx.fillText(title, x + 30, 755);

      ctx.fillStyle = "#34d399";
      ctx.font = "800 48px Manrope, sans-serif";
      ctx.fillText(val, x + 30, 830);

      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.font = "500 20px Manrope, sans-serif";
      ctx.fillText(subtitle, x + 30, 880);
    });

    // Achievement Badge Card
    ctx.fillStyle = "rgba(52, 211, 153, 0.08)";
    ctx.strokeStyle = "rgba(52, 211, 153, 0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(80, 960, 920, 140, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.font = "700 36px Manrope, sans-serif";
    ctx.fillText("🔥 Consistency Milestone", 130, 1025);

    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.font = "500 24px Manrope, sans-serif";
    ctx.fillText(
      "You maintained active savings without extreme sacrifices or stress.",
      130,
      1065,
    );

    // Disclaimer footer
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.font = "400 21px Manrope, sans-serif";
    [
      `Records through demo date ${state.demoDate}. Created locally on device.`,
      "Contribution flow, not investment returns. Reversed savings excluded.",
      "Demo prototype only · rove.money",
    ].forEach((line, index) => {
      ctx.fillText(line, 80, 1170 + index * 34, 920);
    });

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("PNG creation failed"))),
        "image/png",
      );
    });
  }

  async function handleShare() {
    setExporting(true);
    setError("");
    setMessage("");
    try {
      const blob = await generateRecapBlob();
      const file = new File([blob], `rove-recap-${recap.period}.png`, {
        type: "image/png",
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Rove Monthly Recap - ${month}`,
          text: `My savings momentum in ${month} on Rove!`,
          files: [file],
        });
        setMessage("Shared successfully!");
      } else {
        await triggerDownload(blob);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError("Share cancelled or not supported. You can still download the PNG.");
      }
    } finally {
      setExporting(false);
    }
  }

  async function triggerDownload(blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rove-recap-${recap.period}.png`;
    document.body.appendChild(link);
    try {
      link.click();
      setMessage("PNG recap card downloaded locally!");
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  }

  async function download() {
    setExporting(true);
    setError("");
    setMessage("");
    try {
      const blob = await generateRecapBlob();
      await triggerDownload(blob);
    } catch {
      setError("The PNG could not be downloaded on this browser.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="insight-tools" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>Monthly Recap Card</h2>
      <p>A shareable monthly milestone card designed for Instagram Stories or WhatsApp.</p>

      <label className="insight-tools-privacy">
        <input
          type="checkbox"
          checked={showAmounts}
          disabled={exporting}
          onChange={(event) => {
            setShowAmounts(event.target.checked);
            setMessage("");
          }}
        />
        Show rupee amounts (toggle off for privacy when sharing)
      </label>

      <div className="recap-card-preview">
        <div className="recap-card-header">
          <div>
            <strong className="recap-card-logo">Rove.</strong>
            <span className="recap-card-tag">RECAP · {recap.period}</span>
          </div>
          <span className="recap-badge-streak">🔥 14-Day Momentum</span>
        </div>

        <div className="recap-hero-block">
          <span className="recap-hero-sub">QUIETLY SET ASIDE</span>
          <h3 className="recap-hero-amount">
            {showAmounts ? money(recap.grossSettledContributions) : `${recap.contributionCount} Savings Steps`}
          </h3>
          <p className="recap-hero-note">
            {showAmounts
              ? "Saved little by little across your everyday purchases."
              : "Amounts concealed for private social sharing."}
          </p>
        </div>

        <div className="recap-stats-row">
          <div className="recap-stat-pill">
            <span>ACTIVE DAYS</span>
            <strong>{recap.activeDays} of 7</strong>
          </div>
          <div className="recap-stat-pill">
            <span>SAVED ACTIONS</span>
            <strong>{recap.contributionCount}</strong>
          </div>
          <div className="recap-stat-pill">
            <span>GOALS FUNDED</span>
            <strong>{state.goals?.length || 3}</strong>
          </div>
        </div>

        <div className="recap-card-footer">
          <span>Demo date: {state.demoDate} · Created strictly on-device</span>
          <small>Contribution activity only, not a credit score or investment yield.</small>
        </div>
      </div>

      <div className="recap-actions-row">
        <button
          className="button primary"
          type="button"
          onClick={handleShare}
          disabled={exporting}
        >
          {exporting ? "Generating Card..." : canNativeShare ? "Share Recap Card" : "Download Shareable PNG"}
        </button>

        {canNativeShare && (
          <button
            className="button secondary"
            type="button"
            onClick={download}
            disabled={exporting}
          >
            Save PNG to device
          </button>
        )}
      </div>

      {message && <p role="status" className="recap-status-msg">{message}</p>}
      {error && <p role="alert" className="form-error">{error}</p>}
    </section>
  );
}

// onCreateGoal(target) receives integer paise only; Main owns metadata and saving.
export function EmergencyCalculator({ onCreateGoal }) {
  const id = useId();
  const [expense, setExpense] = useState("");
  const [months, setMonths] = useState("3");
  const [result, setResult] = useState(null);
  return (
    <section className="insight-tools" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>Room to breathe</h2>
      <p>
        Explore a buffer based on your monthly essentials and the number of
        months you choose. Three months is an editable starting value, not a
        recommendation.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setResult(
            emergencyTarget(
              parseMoney(expense),
              months.trim() ? Number(months) : null,
            ),
          );
        }}
        noValidate
      >
        <label className="insight-tools-field" htmlFor={`${id}-expense`}>
          Monthly essentials (INR)
          <input
            id={`${id}-expense`}
            inputMode="decimal"
            type="text"
            value={expense}
            aria-describedby={`${id}-help`}
            onChange={(event) => {
              setExpense(event.target.value);
              setResult(null);
            }}
          />
        </label>
        <label className="insight-tools-field" htmlFor={`${id}-months`}>
          Months to cover (1 to 12)
          <input
            id={`${id}-months`}
            type="number"
            min="1"
            max="12"
            step="1"
            value={months}
            onChange={(event) => {
              setMonths(event.target.value);
              setResult(null);
            }}
          />
        </label>
        <p id={`${id}-help`} className="insight-tools-note">
          Enter a positive amount with up to two decimal places. Maximum total
          target: Rs 1 crore. This is your own estimate, not financial advice.
        </p>
        <button className="button primary" type="submit">
          Calculate target
        </button>
      </form>
      <div aria-live="polite">
        {result?.error && <p role="alert">{result.error}</p>}
        {result?.target !== undefined && (
          <div className="insight-tools-result">
            <h3>Your estimated target: {money(result.target)}</h3>
            <p>
              {money(parseMoney(expense))} per month for {Number(months)}{" "}
              month(s). This calculation does not move money.
            </p>
            {onCreateGoal && (
              <button
                className="button"
                type="button"
                onClick={() => onCreateGoal(result.target)}
              >
                Use target for a goal
              </button>
            )}
          </div>
        )}
      </div>
      <p className="insight-tools-note">
        Inputs stay in this calculator and are not saved by it.{" "}
        {onCreateGoal
          ? "Only choosing the goal button passes the target to the app."
          : "No goal is created here."}
      </p>
    </section>
  );
}

export function BillCalendar({ state, onEdit }) {
  const id = useId();
  const [month, setMonth] = useState(() => state.demoDate.slice(0, 7));
  const first = new Date(`${month}-01T00:00:00Z`);
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const offset = (first.getUTCDay() + 6) % 7;
  const commitments = state.moneyPlan?.commitments ?? [];
  const entries = commitments
    .filter((entry) => entry.dueDate.startsWith(`${month}-`))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const oldOverdue = commitments.filter(
    (entry) => entry.dueDate < `${month}-01` && entry.dueDate < state.demoDate,
  ).length;
  const status = (date) =>
    date < state.demoDate
      ? "Overdue"
      : date === state.demoDate
        ? "Today"
        : "Upcoming";
  const cells = Array.from(
    { length: Math.ceil((offset + last.getUTCDate()) / 7) * 7 },
    (_, index) => {
      const day = index - offset + 1;
      return day > 0 && day <= last.getUTCDate() ? day : null;
    },
  );
  function navigate(change) {
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + change);
    setMonth(next.toISOString().slice(0, 7));
  }
  return (
    <section className="insight-tools" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>Bill calendar</h2>
      <p>
        All money-plan commitments are unpaid entries, not bank-verified bills
        or payment confirmations. Demo today: {state.demoDate}. Nothing is paid
        or scheduled here.
      </p>
      <div className="bill-navigation">
        <button
          type="button"
          aria-label="Previous month"
          disabled={month === "0001-01"}
          onClick={() => navigate(-1)}
        >
          Prev
        </button>
        <h3 id={`${id}-month`} aria-live="polite">
          {monthLabel(month)}
        </h3>
        <button
          type="button"
          aria-label="Next month"
          disabled={month === "9999-12"}
          onClick={() => navigate(1)}
        >
          Next
        </button>
      </div>
      <table className="bill-grid" aria-labelledby={`${id}-month`}>
        <thead>
          <tr>
            {[
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ].map((day) => (
              <th scope="col" key={day}>
                <abbr title={day}>{day.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, week) => (
            <tr key={week}>
              {cells.slice(week * 7, week * 7 + 7).map((day, index) => {
                if (day === null) return <td key={`blank-${index}`} />;
                const date = `${month}-${String(day).padStart(2, "0")}`;
                const count = entries.filter(
                  (entry) => entry.dueDate === date,
                ).length;
                const dueStatus = status(date);
                return (
                  <td
                    key={day}
                    aria-current={date === state.demoDate ? "date" : undefined}
                    aria-label={`${calendarDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${date === state.demoDate ? ", demo today" : ""}, ${count} unpaid commitments${count ? `, ${dueStatus.toLowerCase()}` : ""}`}
                  >
                    <span>{day}</span>
                    {count > 0 && (
                      <span
                        aria-hidden="true"
                        className={`bill-dot bill-dot-${dueStatus.toLowerCase()}`}
                      />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="bill-legend" aria-label="Unpaid due-date legend">
        {["Overdue", "Today", "Upcoming"].map((label) => (
          <li key={label}>
            <span
              aria-hidden="true"
              className={`bill-dot bill-dot-${label.toLowerCase()}`}
            />
            {label}
          </li>
        ))}
      </ul>
      {oldOverdue > 0 && (
        <p className="bill-callout">
          {oldOverdue} unpaid overdue commitment(s) dated before this month.
          Browse earlier months or edit your money plan to review them.
        </p>
      )}
      <h3>Unpaid commitments in {monthLabel(month)}</h3>
      {entries.length ? (
        <ul className="bill-list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <div>
                <strong>{entry.name}</strong>
                <span>
                  Due <time dateTime={entry.dueDate}>{entry.dueDate}</time> /{" "}
                  {status(entry.dueDate)}
                </span>
              </div>
              <strong>{money(entry.amount)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          {commitments.length
            ? "No commitments entered for this month."
            : "No commitments entered yet. Add names, amounts and due dates in your money plan to see them here."}
        </p>
      )}
      {onEdit && (
        <button className="button" type="button" onClick={onEdit}>
          Edit money plan
        </button>
      )}
    </section>
  );
}

export function WeeklyHabits({ state }) {
  const id = useId();
  const days = weeklySavingDays(state);
  const total = days.reduce((sum,day)=>sum+day.amount,0);
  const activeDays = days.filter(day=>day.amount>0).length;
  const maxAmount = Math.max(1,...days.map(day=>day.amount));
  return (
    <section
      className="insight-tools weekly-real"
      aria-labelledby={`${id}-heading`}
    >
      <div className="weekly-compact-heading"><div><h3 id={`${id}-heading`}>Your last 7 days</h3><span>{calendarDate(days[0].date,{day:'numeric',month:'short'})} - {calendarDate(state.demoDate,{day:'numeric',month:'short'})} · Demo</span></div><strong>{money(total)}</strong></div>
      <ul className="weekly-real-days">
        {days.map((day) => (
          <li
            key={day.date}
            data-active={day.amount > 0}
            aria-label={`${calendarDate(day.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}: ${day.contributionCount} positive settled contributions, ${money(day.amount)}`}
          >
            <time dateTime={day.date}>
              {calendarDate(day.date, {
                weekday: "short",
              })}
            </time>
            <span className="weekly-bar-track" aria-hidden="true"><i style={{height:`${day.amount?Math.max(10,day.amount/maxAmount*100):4}%`}}/></span>
            <strong title={money(day.amount)}>{day.amount?new Intl.NumberFormat('en-IN',{notation:day.amount>=100000?'compact':'standard',maximumFractionDigits:day.amount%100?1:0}).format(day.amount/100):'—'}</strong>
          </li>
        ))}
      </ul>
      <p className="weekly-summary">Contributions on {activeDays} of 7 days. No penalties for a pause.</p>
      <details className="weekly-details"><summary>Amounts & details</summary><ul>{days.map(day=><li key={day.date}><span>{calendarDate(day.date,{weekday:'short',day:'numeric',month:'short'})}</span><strong>{money(day.amount)}</strong></li>)}</ul><p>Amounts above are in rupees. Only positive settled demo contributions count. Missing records are not evidence of no saving. Reversals and withdrawals are excluded.</p></details>
    </section>
  );
}
