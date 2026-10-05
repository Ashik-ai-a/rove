import { useEffect, useState } from "react";
import { Plus, TrendingUp, TrendingDown, Search, Star } from "../icons.jsx";
import { money, moneyCompact } from "../../shared/money.js";
import { prettyDate } from "../../shared/dates.js";
import { FUND_CATEGORIES, futureValue, realValue } from "../../shared/returns.js";
import { api } from "../api.js";
import { Bar, Emoji, Empty, Money, Seg, Spinner } from "../ui.jsx";

export function Grow({ data, open }) {
  const { goals, pot, settings } = data;
  const [portfolio, setPortfolio] = useState(null);
  const [pfError, setPfError] = useState("");
  const saved = goals.reduce((n, g) => n + g.balance, 0);

  useEffect(() => {
    let live = true;
    api("/portfolio")
      .then((p) => live && setPortfolio(p))
      .catch((e) => live && setPfError(e.message));
    return () => {
      live = false;
    };
  }, [data]);

  return (
    <div className="stack-lg">
      <section className="hero">
        <p className="eyebrow">Your money, growing</p>
        <p className="hero-amount num" style={{ marginTop: 10 }}>
          <Money value={saved + (portfolio?.value ?? 0)} />
        </p>
        <div className="hero-split">
          <div className="hero-chip">
            <span className="faint">In savings goals</span>
            <b className="num">{money(saved)}</b>
          </div>
          <div className="hero-chip">
            <span className="faint">In mutual funds</span>
            <b className="num">{portfolio ? (portfolio.value == null ? "NAV unavailable" : money(portfolio.value)) : "…"}</b>
          </div>
        </div>
      </section>

      <FutureYou data={data} />

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">Goals</h2>
          <button className="link-btn" onClick={() => open("goal")}><Plus size={14} /> New goal</button>
        </div>
        {goals.map((g) => {
          const pct = g.target ? g.balance / g.target : 0;
          return (
            <button key={g.id} className="card stack-sm" style={{ textAlign: "left" }} onClick={() => open("goal", { id: g.id })}>
              <div className="row">
                <span className="goal-emoji"><Emoji e={g.emoji} size={30} /></span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="list-title" style={{ display: "block" }}>
                    {g.name} {settings.defaultGoalId === g.id && <Star size={13} fill="currentColor" style={{ color: "var(--gold)", verticalAlign: "-1px" }} aria-label="Default goal" />}
                  </span>
                  <span className="list-sub num" style={{ display: "block" }}>{money(g.balance)} of {money(g.target)}</span>
                </span>
                <b className="num">{Math.min(100, Math.round(pct * 100))}%</b>
              </div>
              <Bar value={pct} tone={pct >= 1 ? "good" : ""} label={`${g.name} progress`} />
              {g.kind === "emergency" && settings.essentials > 0 && (
                <span className="faint">Covers {(g.balance / settings.essentials).toFixed(1)} months of essentials</span>
              )}
            </button>
          );
        })}
      </section>

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">Investments</h2>
          <button className="link-btn" onClick={() => open("fund")}><Plus size={14} /> Record</button>
        </div>
        {!portfolio && !pfError && (
          <div className="card row" style={{ justifyContent: "center" }}><Spinner /></div>
        )}
        {pfError && <div className="alert alert-bad small">{pfError}</div>}
        {portfolio && portfolio.holdings.length > 0 && (
          <div className="list">
            {portfolio.holdings.map((h) => (
              <button key={h.id} className="list-item" onClick={() => open("holding", { holding: h })}>
                <span className="list-icon">{h.gain == null ? <Emoji e="📈" size={24} /> : h.gain >= 0 ? <TrendingUp size={20} color="var(--good)" /> : <TrendingDown size={20} color="var(--bad)" />}</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="list-title" style={{ display: "block", whiteSpace: "normal", fontSize: 14 }}>{h.name}</span>
                  <span className="list-sub" style={{ display: "block" }}>
                    {h.units.toFixed(3)} units · NAV {h.nav ? `₹${h.nav.toFixed(2)} (${prettyDate(h.navDate)})` : "unavailable"}
                  </span>
                </span>
                <span className="list-end">
                  <b className="num" style={{ display: "block" }}>{h.value == null ? "—" : money(h.value)}</b>
                  {h.gain != null && (
                    <span className={`small num ${h.gain >= 0 ? "good" : "bad"}`}>
                      {h.gain >= 0 ? "+" : "−"}{money(Math.abs(h.gain))} ({((h.gain / h.invested) * 100).toFixed(1)}%)
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
        {portfolio && portfolio.holdings.length === 0 && (
          <div className="card stack">
            <Empty emoji="🌱" title="Savings are step one. Owning is step two.">
              Once your emergency fund is in place, money for goals 5+ years away usually belongs in low-cost funds, not a savings account. Look up any fund's real returns, then record what you buy on your own platform.
            </Empty>
          </div>
        )}
        <div className="stack-sm">
          {FUND_CATEGORIES.map((c) => (
            <button key={c.id} className="card-flat row" style={{ border: 0, textAlign: "left", width: "100%" }} onClick={() => open("fund", { query: c.query, category: c })}>
              <span className="grow">
                <b className="small">{c.name}</b>
                <br />
                <span className="faint">{c.use} · Risk: {c.risk}</span>
              </span>
              <Search size={18} />
            </button>
          ))}
        </div>
        <p className="faint">
          Live NAVs from AMFI via mfapi.in. Rove shows data so you can decide; it doesn't recommend specific funds and doesn't place orders. Mutual funds are subject to market risk.
        </p>
      </section>

      <section className="stack">
        <h2 className="h2">Money you've moved</h2>
        {pot.sweeps.length ? (
          <div className="list">
            {pot.sweeps.slice(0, 12).map((w) => {
              const goal = goals.find((g) => g.id === w.goal_id);
              return (
                <div key={w.id} className="list-item">
                  <span className="list-icon"><Emoji e={goal?.emoji ?? "🏦"} size={24} /></span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="list-title" style={{ display: "block" }}>To {w.dest_name}</span>
                    <span className="list-sub" style={{ display: "block" }}>
                      {prettyDate(w.date)}{goal ? ` · ${goal.name}` : ""}{w.utr ? ` · UTR ${w.utr}` : ""}
                    </span>
                  </span>
                  <b className="num good">+{money(w.amount, w.amount % 100 !== 0)}</b>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card small muted">Every time you move your Future Pot to savings, it's recorded here with its UPI reference.</div>
        )}
      </section>
    </div>
  );
}

function FutureYou({ data }) {
  const { pot, settings, goals } = data;
  // Start from what they actually save, or their payday plan if that's bigger.
  const suggested = Math.max(pot.avgMonthly, pot.paydayAmount, 1000_00);
  const [monthly, setMonthly] = useState(Math.round(suggested / 100_00) * 100_00 || 1000_00);
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState(settings.projectionRate ?? 0.1);
  const start = goals.reduce((n, g) => n + g.balance, 0);
  const nominal = futureValue({ monthly, years, rate, start });
  const real = realValue(nominal, years, 0.05);
  const contributed = start + monthly * years * 12;

  return (
    <section className="card stack" aria-labelledby="fy-h">
      <div className="stack-sm">
        <p className="eyebrow">Future you</p>
        <h2 className="h2" id="fy-h">
          {money(monthly)} a month for {years} years could become <span style={{ color: "var(--accent)" }}>{moneyCompact(nominal)}</span>
        </h2>
        <p className="small muted">
          That's about <b>{moneyCompact(real)}</b> in today's money after 5% inflation. You'd have put in {moneyCompact(contributed)}.
        </p>
      </div>
      <label className="stack-sm">
        <span className="row-between small"><span>Monthly saving</span><b className="num">{money(monthly)}</b></span>
        <input type="range" min={500_00} max={50_000_00} step={500_00} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} aria-label="Monthly saving" />
      </label>
      <Seg label="Years" value={years} onChange={setYears} options={[5, 10, 20, 30].map((v) => ({ value: v, label: `${v}y` }))} />
      <Seg
        label="Assumed yearly return"
        value={rate}
        onChange={setRate}
        options={[
          { value: 0.035, label: "3.5%" },
          { value: 0.07, label: "7%" },
          { value: 0.1, label: "10%" },
          { value: 0.12, label: "12%" },
        ]}
      />
      <p className="faint">
        3.5% ≈ a savings account. 7% ≈ debt/liquid funds over time. 10–12% ≈ what broad Indian equity indices have returned over long periods — with years of losses along the way. Assumptions, not promises.
      </p>
    </section>
  );
}
