import { useEffect, useRef, useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { money } from "./savings.js";

export function TravelCurrency({ goal }) {
  const [currency, setCurrency] = useState("INR");
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  const load = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setQuote(null);
    setError("");
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch(`/api/currency/INR/${currency}`, {
        signal: controller.signal,
        cache: "no-store",
        credentials: "omit",
        headers: { Accept: "application/json" },
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("application/json")
      )
        throw new Error(
          "Currency reference data is unavailable. Your rupee goal is unchanged. Try again later.",
        );
      const data = await response.json();
      if (
        data.from !== "INR" ||
        data.to !== currency ||
        !Number.isFinite(data.rate) ||
        data.rate <= 0 ||
        typeof data.rateDate !== "string"
      )
        throw new Error(
          "The reference rate could not be validated. No estimate is shown.",
        );
      if (request.current === controller) setQuote(data);
    } catch (err) {
      if (request.current === controller)
        setError(
          err.name === "AbortError"
            ? "Lookup timed out or was cancelled. Your goal is still available in rupees."
            : err.message,
        );
    } finally {
      clearTimeout(timer);
      if (request.current === controller) setBusy(false);
    }
  };
  const format = (n) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format((n / 100) * quote.rate);
  return (
    <section className="travel-reference">
      <p className="eyebrow">TRAVEL BUDGET / OPTIONAL REFERENCE</p>
      <h3>A different currency, same goal.</h3>
      <p className="caption">
        Goa and other Indian destinations use INR. Choose another currency only
        for an overseas budget. Your savings remain rupees, not foreign-currency
        holdings.
      </p>
      <label className="field">
        <span>Budget currency</span>
        <select
          value={currency}
          onChange={(e) => {
            request.current?.abort();
            request.current = null;
            setBusy(false);
            setCurrency(e.target.value);
            setQuote(null);
            setError("");
          }}
        >
          {[
            ["INR", "India · INR"],
            ["USD", "US dollar · USD"],
            ["EUR", "Euro · EUR"],
            ["GBP", "British pound · GBP"],
            ["JPY", "Japanese yen · JPY"],
            ["THB", "Thai baht · THB"],
            ["SGD", "Singapore dollar · SGD"],
            ["AUD", "Australian dollar · AUD"],
            ["CAD", "Canadian dollar · CAD"],
          ].map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {currency === "INR" ? (
        <p className="note">
          Your goal is {money(goal.target)}. No currency conversion or API
          request is needed.
        </p>
      ) : (
        <>
          <p className="caption">
            Only the INR/{currency} currency pair is sent to Rove's server. Your
            goal name, target and saved amount stay on this device. Conversion
            uses daily reference rates, not a live exchange quote.
          </p>
          <button className="button secondary" disabled={busy} onClick={load}>
            {busy
              ? "Fetching reference rate..."
              : quote
                ? "Refresh reference"
                : "Get reference conversion"}
            {quote ? <RefreshCw size={16} /> : <ArrowRight size={16} />}
          </button>
        </>
      )}
      {busy && (
        <p role="status" className="caption">
          Looking up public currency data...
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {quote && (
        <div className="calculation" role="status">
          <div>
            <span>Saved amount, estimated</span>
            <strong>{format(goal.saved)}</strong>
          </div>
          <div>
            <span>Goal target, estimated</span>
            <strong>{format(goal.target)}</strong>
          </div>
          <p>
            {quote.source} · Rate date {quote.rateDate} ·{" "}
            {quote.stale
              ? "LAST KNOWN RATE / STALE"
              : quote.cached
                ? "Cached daily reference"
                : "Daily reference"}
          </p>
          <p>
            {quote.stale
              ? "The provider is unavailable. This older rate is shown for context only. "
              : ""}
            Fees, spreads and card/bank charges are excluded. This is not gold
            valuation, investment growth or an executable quote.
          </p>
        </div>
      )}
    </section>
  );
}
