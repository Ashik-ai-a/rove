import { useEffect, useMemo, useState } from "react";
import { Search, ArrowLeft, Trash2 } from "lucide-react";
import { money, parseRupees } from "../../shared/money.js";
import { prettyDate } from "../../shared/dates.js";
import { api, del, post } from "../api.js";
import { Field, RupeeInput, Seg, Sheet, Spinner, useAsync, useBurst, useToast, ErrorNote } from "../ui.jsx";

const pct = (v) => (v == null ? "—" : `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)}%`);

export function FundSheet({ data, query = "", category, onClose, refresh }) {
  const [q, setQ] = useState(query);
  const [results, setResults] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);

  const search = async (text) => {
    const s = text.trim();
    if (s.length < 3) return;
    setResults(null);
    setSearchError("");
    setSearching(true);
    try {
      const r = await api(`/funds/search?q=${encodeURIComponent(s)}`);
      setResults(r.results);
    } catch (e) {
      setSearchError(e.message);
      setResults([]);
    } finally {
      setSearching(false);
    }
  };
  useEffect(() => {
    if (query) search(query);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (selected) {
    return <FundDetail data={data} code={selected} onBack={() => setSelected(null)} onClose={onClose} refresh={refresh} />;
  }

  return (
    <Sheet title={category ? category.name : "Look up a fund"} onClose={onClose}>
      <div className="stack">
        {category && (
          <div className="card-flat stack-sm">
            <span className="small"><b>Good for:</b> {category.use}</span>
            <span className="small"><b>Risk:</b> {category.risk}</span>
            <span className="faint">{category.note}</span>
          </div>
        )}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            search(q);
          }}
        >
          <input className="input grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Fund name, e.g. nifty 50 index" aria-label="Search funds" autoFocus={!query} />
          <button className="btn btn-dark" aria-label="Search"><Search size={18} /></button>
        </form>
        <p className="faint">Direct plans (no distributor commission) and growth options are listed first — they typically cost less over time.</p>
        {searching && <div className="row" style={{ justifyContent: "center" }}><Spinner /></div>}
        {searchError && <div className="alert alert-bad small">{searchError}</div>}
        {results && results.length === 0 && !searchError && <p className="muted small">No funds matched. Try fewer words.</p>}
        {results && results.length > 0 && (
          <div className="list">
            {results.map((r) => (
              <button key={r.code} className="list-item" onClick={() => setSelected(r.code)}>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="list-title" style={{ display: "block", whiteSpace: "normal", fontSize: 14 }}>{r.name}</span>
                  <span className="list-sub" style={{ display: "block" }}>
                    Code {r.code}
                    {r.direct && r.growth ? " · Direct · Growth" : ""}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}

function Chart({ points }) {
  const path = useMemo(() => {
    if (!points?.length) return null;
    const navs = points.map((p) => p.nav);
    const min = Math.min(...navs);
    const max = Math.max(...navs);
    const w = 320;
    const h = 120;
    const xy = points.map((p, i) => [(i / (points.length - 1)) * w, h - ((p.nav - min) / (max - min || 1)) * (h - 8) - 4]);
    return { line: xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" "), w, h, up: navs.at(-1) >= navs[0] };
  }, [points]);
  if (!path) return null;
  return (
    <svg className="chart" viewBox={`0 0 ${path.w} ${path.h}`} preserveAspectRatio="none" role="img" aria-label="NAV over the last five years">
      <path d={path.line} fill="none" stroke={path.up ? "var(--good)" : "var(--bad)"} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function FundDetail({ data, code, onBack, onClose, refresh }) {
  const [fund, setFund] = useState(null);
  const [chart, setChart] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [mode, setMode] = useState("amount");
  const [amount, setAmount] = useState("");
  const [units, setUnits] = useState("");
  const [date, setDate] = useState(data.today);
  const [goalId, setGoalId] = useState("");
  const { busy, error, run } = useAsync();
  const toast = useToast();
  const burst = useBurst();

  useEffect(() => {
    api(`/funds/${code}`).then(setFund).catch((e) => setLoadError(e.message));
    api(`/funds/${code}/chart`).then((c) => setChart(c.points)).catch(() => setChart([]));
  }, [code]);

  const record = (e) => {
    e.preventDefault();
    run(async () => {
      const body = { schemeCode: code, date, goalId: goalId ? Number(goalId) : undefined };
      if (mode === "amount") body.amount = parseRupees(amount);
      else {
        body.units = Number(units);
        if (amount) body.amount = parseRupees(amount);
      }
      const r = await post("/holdings", body);
      toast(`Recorded ${r.units.toFixed(3)} units at NAV ₹${r.nav}`);
      burst();
      await refresh();
      onClose();
    }).catch(() => {});
  };

  return (
    <Sheet title="Fund details" onClose={onClose}>
      <div className="stack">
        <button className="link-btn" style={{ justifySelf: "start" }} onClick={onBack}><ArrowLeft size={14} /> Back to results</button>
        {loadError && <div className="alert alert-bad small">{loadError}</div>}
        {!fund && !loadError && <div className="row" style={{ justifyContent: "center" }}><Spinner /></div>}
        {fund && (
          <>
            <div className="stack-sm">
              <h3 className="h3">{fund.name}</h3>
              <span className="faint">{fund.house} · {fund.category}</span>
            </div>
            <div className="card-flat">
              <div className="row-between">
                <span className="small muted">NAV on {prettyDate(fund.navDate, { day: "numeric", month: "short", year: "numeric" })}</span>
                <b className="num">₹{fund.nav.toFixed(4)}</b>
              </div>
              {chart && <Chart points={chart} />}
              <div className="grid-4" style={{ gridTemplateColumns: "repeat(3, 1fr)", textAlign: "center", marginTop: 8 }}>
                {[["1 year", fund.returns.y1], ["3 years", fund.returns.y3], ["5 years", fund.returns.y5]].map(([l, v]) => (
                  <div key={l}>
                    <span className="faint">{l}</span>
                    <br />
                    <b className={`num ${v == null ? "" : v >= 0 ? "good" : "bad"}`}>{pct(v)}</b>
                  </div>
                ))}
              </div>
              <p className="faint" style={{ marginTop: 6 }}>Annualised (CAGR) from AMFI NAVs. Past returns don't predict future ones.</p>
            </div>

            <form className="stack" onSubmit={record}>
              <h4 className="h3">Record an investment you made</h4>
              <p className="small muted">Bought this fund on your investing app or the AMC's site? Record it here and Rove tracks its live value next to your goals.</p>
              <Seg label="Record by" value={mode} onChange={setMode} options={[{ value: "amount", label: "Amount invested" }, { value: "units", label: "Units bought" }]} />
              {mode === "amount" ? (
                <Field label="Amount" hint="Units are worked out from that day's NAV.">{(p) => <RupeeInput {...p} value={amount} onChange={setAmount} />}</Field>
              ) : (
                <div className="grid-2">
                  <Field label="Units">{(p) => <input {...p} className="input num" inputMode="decimal" value={units} onChange={(e) => setUnits(e.target.value.replace(/[^\d.]/g, ""))} />}</Field>
                  <Field label="Cost (optional)">{(p) => <RupeeInput {...p} value={amount} onChange={setAmount} />}</Field>
                </div>
              )}
              <div className="grid-2">
                <Field label="Date">{(p) => <input {...p} type="date" className="input" value={date} max={data.today} onChange={(e) => setDate(e.target.value)} />}</Field>
                <Field label="For goal">
                  {(p) => (
                    <select {...p} className="select" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                      <option value="">None</option>
                      {data.goals.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>)}
                    </select>
                  )}
                </Field>
              </div>
              <ErrorNote error={error} />
              <button className="btn btn-primary btn-block" disabled={busy || (mode === "amount" ? !(parseRupees(amount) >= 100_00) : !(Number(units) > 0))}>Record investment</button>
            </form>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function HoldingSheet({ holding: h, onClose, refresh }) {
  const { busy, run } = useAsync();
  const toast = useToast();
  const remove = () =>
    run(async () => {
      await del(`/holdings/${h.id}`);
      toast("Removed");
      await refresh();
      onClose();
    }).catch((e) => toast(e.message, "bad"));
  return (
    <Sheet title="Holding" onClose={onClose}>
      <div className="stack">
        <h3 className="h3">{h.name}</h3>
        <div className="stack-sm">
          <div className="kv"><span>Units</span><span className="num">{h.units.toFixed(4)}</span></div>
          <div className="kv"><span>Bought on</span><span>{prettyDate(h.buyDate, { day: "numeric", month: "short", year: "numeric" })} at ₹{h.buyNav.toFixed(4)}</span></div>
          <div className="kv"><span>Invested</span><span className="num">{money(h.invested, true)}</span></div>
          <div className="kv"><span>Value now</span><span className="num">{h.value == null ? "NAV unavailable" : money(h.value, true)}</span></div>
          {h.gain != null && <div className="kv"><span>Gain</span><span className={`num ${h.gain >= 0 ? "good" : "bad"}`}>{h.gain >= 0 ? "+" : "−"}{money(Math.abs(h.gain), true)}</span></div>}
          {h.annualised != null && <div className="kv"><span>Annualised</span><span className="num">{pct(h.annualised)}</span></div>}
          {h.navDate && <div className="kv"><span>Latest NAV</span><span>₹{h.nav.toFixed(4)} · {prettyDate(h.navDate)}</span></div>}
        </div>
        <button className="btn btn-danger btn-block" disabled={busy} onClick={remove}><Trash2 size={16} /> Remove (sold or entered by mistake)</button>
      </div>
    </Sheet>
  );
}
