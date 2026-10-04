import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, Smartphone, CheckCircle2, XCircle, AlertTriangle, Clock } from "lucide-react";
import { device } from "../api.js";
import { UPI_APPS, appLink } from "../../shared/upi.js";
import { Money, useToast } from "../ui.jsx";

/**
 * Hands a payment to the user's own UPI app, then asks what happened. Browsers
 * cannot read a UPI app's result, so the user's answer is the record — we say so.
 */
export function UpiHandoff({ link, amount, payeeName, payeeVpa, mode = "payment", busy, onResult }) {
  const [step, setStep] = useState("open");
  const [qr, setQr] = useState("");
  const [utr, setUtr] = useState("");
  const left = useRef(false);
  const toast = useToast();

  useEffect(() => {
    if (device.mobile) return;
    // Loaded only on desktop, where a QR is shown for the phone to scan.
    import("qrcode")
      .then(({ default: QRCode }) => QRCode.toDataURL(link, { margin: 1, width: 440, errorCorrectionLevel: "M" }))
      .then(setQr)
      .catch(() => setQr(""));
  }, [link]);

  // When the user comes back from their UPI app, go straight to "what happened?".
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") left.current = true;
      else if (left.current) setStep("confirm");
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${what} copied`);
    } catch {
      toast("Couldn't copy — select it instead", "bad");
    }
  };

  const utrValue = utr.trim();
  const utrOk = !utrValue || /^[A-Za-z0-9]{6,22}$/.test(utrValue);
  const answer = (status) => onResult(status, utrOk ? utrValue : "");

  if (step === "confirm") {
    return (
      <div className="stack">
        <div className="stack-sm" style={{ textAlign: "center" }}>
          <p className="eyebrow">One quick check</p>
          <h3 className="h2">
            {mode === "sweep" ? "Did the money reach your savings account?" : <>Did <Money value={amount} exact={amount % 100 !== 0} /> reach {payeeName || payeeVpa}?</>}
          </h3>
          <p className="faint">Rove can't see inside your UPI app, so your answer updates your records. Check the app if you're unsure.</p>
        </div>
        <label className="field">
          <span>UPI reference / UTR (optional)</span>
          <input
            className="input num"
            inputMode="numeric"
            placeholder="12-digit number from your UPI app"
            value={utr}
            maxLength={22}
            onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))}
            aria-invalid={!utrOk}
          />
          <span className={utrOk ? "field-hint" : "field-error"}>
            {utrOk ? "Useful if you ever need to raise a dispute." : "A UTR is 6–22 letters or digits."}
          </span>
        </label>
        <button className="btn btn-primary btn-block" disabled={busy || !utrOk} onClick={() => answer("success")}>
          <CheckCircle2 size={18} /> {mode === "sweep" ? "Yes, it's in my savings" : "Yes, payment successful"}
        </button>
        {mode === "payment" && (
          <button className="btn btn-ghost btn-block" disabled={busy || !utrOk} onClick={() => answer("debited_failed")}>
            <AlertTriangle size={18} /> Money was debited, but it failed
          </button>
        )}
        <div className="grid-2">
          <button className="btn btn-soft" disabled={busy} onClick={() => answer("failed")}>
            <XCircle size={18} /> {mode === "sweep" ? "It didn't go" : "It failed"}
          </button>
          {mode === "payment" ? (
            <button className="btn btn-soft" disabled={busy} onClick={() => answer("pending")}>
              <Clock size={18} /> Still pending
            </button>
          ) : (
            <button className="btn btn-soft" disabled={busy} onClick={() => setStep("open")}>
              Back
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="card-flat stack-sm" style={{ textAlign: "center" }}>
        <p className="faint">{mode === "sweep" ? "Moving to your savings account" : "Paying"}</p>
        <div className="h1 num">
          <Money value={amount} exact={amount % 100 !== 0} />
        </div>
        <p className="small muted">
          {payeeName ? <b>{payeeName} · </b> : null}
          <span className="num">{payeeVpa}</span>
        </p>
      </div>

      {device.android && (
        <>
          <a className="btn btn-primary btn-block" href={link} onClick={() => (left.current = true)}>
            <Smartphone size={18} /> Open my UPI app
          </a>
          <details>
            <summary className="faint" style={{ cursor: "pointer", textAlign: "center" }}>Open a specific app</summary>
            <div className="grid-2" style={{ marginTop: 10 }}>
              {UPI_APPS.slice(1).map((a) => (
                <a key={a.id} className="btn btn-soft btn-sm" href={appLink(link, a.id)} onClick={() => (left.current = true)}>
                  {a.name}
                </a>
              ))}
            </div>
          </details>
        </>
      )}

      {device.ios && (
        <div className="stack-sm">
          <p className="small muted" style={{ textAlign: "center" }}>Choose the UPI app you use:</p>
          <div className="grid-2">
            {UPI_APPS.slice(1).map((a) => (
              <a key={a.id} className="btn btn-soft" href={appLink(link, a.id)} onClick={() => (left.current = true)}>
                {a.name} <ExternalLink size={14} />
              </a>
            ))}
          </div>
        </div>
      )}

      {!device.mobile && (
        <div className="stack-sm" style={{ textAlign: "center" }}>
          {qr ? (
            <div className="qr-box">
              <img src={qr} alt={`UPI payment QR for ${payeeVpa}`} />
            </div>
          ) : null}
          <p className="small muted">Scan with any UPI app on your phone — GPay, PhonePe, Paytm, BHIM or your bank's app.</p>
        </div>
      )}

      <div className="row" style={{ justifyContent: "center" }}>
        <button className="link-btn" onClick={() => copy(payeeVpa, "UPI ID")}>
          <Copy size={14} /> Copy UPI ID
        </button>
      </div>

      <button className="btn btn-dark btn-block" onClick={() => setStep("confirm")}>
        I've finished in my UPI app
      </button>
      <p className="faint" style={{ textAlign: "center" }}>
        Your UPI PIN is only ever entered in your UPI app. Rove never asks for it.
      </p>
    </div>
  );
}
