import { useEffect, useState } from "react";
import { Building2, ArrowUpRight, X, Info } from "lucide-react";
import "./publicServices.css";

export function BankLookup() {
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [request, setRequest] = useState(null);
  useEffect(() => () => request?.abort(), [request]);
  const lookup = async (e) => {
    e.preventDefault();
    const ifsc = code.trim().toUpperCase();
    setError("");
    setResult(null);
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
      setError(
        "Enter an 11-character IFSC, such as HDFC0000001. This checks its format, not whether an account exists.",
      );
      return;
    }
    if (!consent) {
      setError("Allow this public-code lookup first.");
      return;
    }
    const controller = new AbortController();
    setRequest(controller);
    setBusy(true);
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(`/api/ifsc/${ifsc}`, {
        signal: controller.signal,
        credentials: "omit",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (response.status === 404)
        throw new Error(
          "This code was not found in the public directory. Check with your bank; no account has been marked invalid.",
        );
      if (response.status === 429)
        throw new Error("Too many lookups. Wait a minute, then try again.");
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("application/json")
      )
        throw new Error(
          "The directory service is unavailable. Your plans still work; try again later.",
        );
      const data = await response.json();
      if (
        data.ifsc !== ifsc ||
        typeof data.bank !== "string" ||
        typeof data.branch !== "string"
      )
        throw new Error(
          "The directory returned an unexpected result. Nothing was connected.",
        );
      setResult(data);
    } catch (err) {
      setError(
        err.name === "AbortError"
          ? "Lookup timed out or was cancelled. Nothing was connected. Try again when online."
          : err.message,
      );
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  };
  return (
    <section className="public-lookup" aria-labelledby="public-lookup-title">
      <div className="public-lookup-heading">
        <Building2 size={21} />
        <div>
          <p className="eyebrow">LIVE PUBLIC-DATA API</p>
          <h3 id="public-lookup-title">Find a bank branch.</h3>
        </div>
      </div>
      <p>
        Look up an IFSC in the public Razorpay directory. This finds a branch,
        not your account or its balance.
      </p>
      <form onSubmit={lookup}>
        <label className="field">
          <span>Branch IFSC</span>
          <input
            value={code}
            maxLength={11}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="HDFC0000001"
            disabled={busy}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setResult(null);
            }}
          />
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={consent}
            disabled={busy}
            onChange={(e) => {
              setConsent(e.target.checked);
              setResult(null);
            }}
          />
          Send only this public IFSC through Rove's server to the directory. No
          PAN, account number, balance or statement is sent.
        </label>
        <button className="button secondary" disabled={busy || !consent}>
          {busy ? "Looking up branch..." : "Look up branch"}
          <ArrowUpRight size={16} />
        </button>
      </form>
      {busy && <p role="status">Contacting the public branch directory...</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="lookup-result" role="status">
          <strong>{result.bank}</strong>
          <p>{result.branch}</p>
          <p>
            {[result.address, result.city, result.state]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <small>
            {result.ifsc} ·{" "}
            {result.cached ? "Cached public result" : "Fetched public result"} ·{" "}
            {result.fetchedAt
              ? new Date(result.fetchedAt).toLocaleString("en-IN")
              : ""}
          </small>
          <p className="note">
            Branch found. No account was verified or linked. This does not
            enable UPI or saving transfers.
          </p>
        </div>
      )}
    </section>
  );
}

// The component deliberately accepts no customer, goal, transaction or balance data.
export function SponsorSlot({ enabled, onOpenPlan, onDisable }) {
  const [campaign, setCampaign] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (!enabled || dismissed) return;
    try {
      if (sessionStorage.getItem("rove-sponsor-seen") === "yes") return;
    } catch {
      /* At most one mounted slot when storage is blocked. */
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    fetch("/api/sponsors", {
      signal: controller.signal,
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
      .then(async (r) => {
        if (
          !r.ok ||
          !r.headers.get("content-type")?.includes("application/json")
        )
          return;
        const data = await r.json();
        const c = data.campaign;
        if (
          controller.signal.aborted ||
          data.placement !== "insights-footer" ||
          !c ||
          c.action !== "money-plan" ||
          c.paid !== false ||
          typeof c.title !== "string" ||
          typeof c.body !== "string"
        )
          return;
        setCampaign(c);
        try {
          sessionStorage.setItem("rove-sponsor-seen", "yes");
        } catch {
          /* No tracking fallback. */
        }
      })
      .catch(() => {
        /* Advertising must fail silently without blocking the product. */
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, dismissed]);
  if (!enabled || dismissed || !campaign) return null;
  return (
    <aside className="sponsor-slot" aria-label="Optional sponsor placement">
      <div className="sponsor-label">
        <span>
          <Info size={13} />
          SPONSOR SPACE · ROVE HOUSE MESSAGE
        </span>
        <button
          aria-label="Dismiss sponsor message"
          onClick={() => setDismissed(true)}
        >
          <X size={17} />
        </button>
      </div>
      <h3>{campaign.title}</h3>
      <p>{campaign.body}</p>
      <div className="sponsor-actions">
        <button className="text-button" onClick={onOpenPlan}>
          Review my money plan
          <ArrowUpRight size={15} />
        </button>
        <button className="text-button" onClick={onDisable}>
          Turn off sponsor messages
        </button>
      </div>
      <small>
        No paid advertiser is running. No tracking or personalised targeting.
        One placement per tab session.
      </small>
    </aside>
  );
}
