import { useMemo, useState } from "react";
import { Sparkles, Info, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { calculateFinancialHealth } from "./financialHealth.js";
import "./FinancialHealthCard.css";

export function FinancialHealthCard({ state, onNavigateInsights }) {
  const [showInfo, setShowInfo] = useState(false);
  const health = useMemo(() => calculateFinancialHealth(state), [state]);

  const { score, tier, pillars, insights, disclaimer } = health;

  // SVG Ring calculation
  const radius = 45;
  const stroke = 8;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const colorMap = {
    emerald: "#10b981",
    teal: "#14b8a6",
    amber: "#f59e0b",
    slate: "#64748b",
  };
  const strokeColor = colorMap[tier.tone] || "#10b981";

  return (
    <section className="health-card" aria-label="Financial Health Score">
      <div className="health-card-header">
        <div className="health-card-title">
          <span className="eyebrow">ROVE INTELLIGENCE</span>
          <h3>Financial Health Score</h3>
        </div>
        <span className={`health-badge ${tier.tone}`}>
          <Sparkles size={13} />
          {tier.label}
        </span>
      </div>

      <div className="health-main-row">
        <div className="health-ring-wrap" aria-label={`Score: ${score} out of 100`}>
          <svg className="health-ring-svg" viewBox={`0 0 ${radius * 2} ${radius * 2}`}>
            <circle
              className="health-ring-bg"
              strokeWidth={stroke}
              fill="transparent"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
            <circle
              className="health-ring-meter"
              stroke={strokeColor}
              strokeWidth={stroke}
              strokeDasharray={`${circumference} ${circumference}`}
              style={{ strokeDashoffset }}
              strokeLinecap="round"
              fill="transparent"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
          </svg>
          <div className="health-ring-center">
            <span className="health-score-number">{score}</span>
            <span className="health-score-max">/ 100</span>
          </div>
        </div>

        <div className="health-summary-text">
          <strong>{tier.tagline}</strong>
          <p>
            Evaluates your saving consistency, goal momentum, buffer safety net,
            and planning commitments.
          </p>
        </div>
      </div>

      <div className="health-pillars-grid">
        <div className="health-pillar-item">
          <div className="health-pillar-label">
            <span>Consistency</span>
            <strong>{pillars.consistency} / 25</strong>
          </div>
          <div className="health-pillar-bar">
            <div
              className="health-pillar-fill"
              style={{ width: `${(pillars.consistency / 25) * 100}%` }}
            />
          </div>
        </div>

        <div className="health-pillar-item">
          <div className="health-pillar-label">
            <span>Goal Momentum</span>
            <strong>{pillars.momentum} / 25</strong>
          </div>
          <div className="health-pillar-bar">
            <div
              className="health-pillar-fill"
              style={{ width: `${(pillars.momentum / 25) * 100}%` }}
            />
          </div>
        </div>

        <div className="health-pillar-item">
          <div className="health-pillar-label">
            <span>Buffer & Safety</span>
            <strong>{pillars.buffer} / 25</strong>
          </div>
          <div className="health-pillar-bar">
            <div
              className="health-pillar-fill"
              style={{ width: `${(pillars.buffer / 25) * 100}%` }}
            />
          </div>
        </div>

        <div className="health-pillar-item">
          <div className="health-pillar-label">
            <span>Commitment Planning</span>
            <strong>{pillars.planning} / 25</strong>
          </div>
          <div className="health-pillar-bar">
            <div
              className="health-pillar-fill"
              style={{ width: `${(pillars.planning / 25) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {insights.length > 0 && (
        <div className="health-insights-list">
          {insights.map((text, i) => (
            <div className="health-insight-row" key={i}>
              <CheckCircle2 size={15} className="health-insight-icon" />
              <span>{text}</span>
            </div>
          ))}
        </div>
      )}

      <div>
        <button
          type="button"
          className="health-disclaimer-toggle"
          onClick={() => setShowInfo((prev) => !prev)}
        >
          <Info size={13} />
          {showInfo ? "Hide scoring details" : "How this score works"}
        </button>
      </div>

      {showInfo && <p className="health-disclaimer-box">{disclaimer}</p>}
    </section>
  );
}

/**
 * Compact summary badge widget for the Home screen
 */
export function FinancialHealthMini({ state, onClick }) {
  const health = useMemo(() => calculateFinancialHealth(state), [state]);
  const { score, tier } = health;

  return (
    <div
      className="health-mini-card"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick?.()}
      aria-label={`Financial Health: ${score} out of 100, ${tier.label}`}
    >
      <div className="health-mini-left">
        <div className="health-mini-ring">
          <span>{score}</span>
        </div>
        <div className="health-mini-info">
          <strong>Financial Health: {tier.label}</strong>
          <small>Tap for breakdown and habits</small>
        </div>
      </div>
      <ArrowUpRight size={18} className="text-secondary" />
    </div>
  );
}
