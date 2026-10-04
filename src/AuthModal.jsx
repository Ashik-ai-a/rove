import { useState, useRef, useEffect } from "react";
import { ShieldCheck, Bell, Users, CheckCircle2, ArrowRight, Sparkles, Smartphone } from "lucide-react";
import "./AuthModal.css";

export function AuthModal({ onComplete, onClose, initialPhone = "" }) {
  const [step, setStep] = useState(initialPhone ? "otp" : "phone"); // 'phone' | 'otp' | 'notifications' | 'contacts' | 'done'
  const [phone, setPhone] = useState(initialPhone || "9876543210");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [timer, setTimer] = useState(30);
  const otpInputsRef = useRef([]);

  useEffect(() => {
    let interval;
    if (step === "otp" && timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  function handlePhoneSubmit(e) {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number");
      return;
    }
    setError("");
    setStep("otp");
    setTimer(30);
  }

  function handleOtpChange(index, val) {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[index] = val.slice(-1);
    setOtp(next);
    if (val && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index, e) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  }

  function handleAutoFill() {
    setOtp(["8", "4", "9", "2", "0", "1"]);
    setError("");
  }

  function handleOtpSubmit(e) {
    e.preventDefault();
    const entered = otp.join("");
    if (entered.length < 6) {
      setError("Please enter the complete 6-digit OTP");
      return;
    }
    setError("");
    setStep("notifications");
  }

  async function handleAllowNotifications() {
    try {
      if (typeof Notification !== "undefined" && Notification.requestPermission) {
        await Notification.requestPermission();
      }
    } catch {
      // safe fallback
    }
    setStep("contacts");
  }

  function handleAllowContacts() {
    setStep("done");
    setTimeout(() => {
      onComplete?.({ phone, name: "Aarav Sharma", verified: true });
    }, 1200);
  }

  return (
    <div className="auth-modal">
      {step === "phone" && (
        <>
          <div className="auth-header">
            <h3>Enter your mobile number</h3>
            <p>We will send a one-time verification code (OTP) via SMS.</p>
          </div>

          <form onSubmit={handlePhoneSubmit} className="auth-phone-field">
            <div className="auth-phone-input-wrap">
              <span className="auth-phone-prefix">🇮🇳 +91</span>
              <input
                type="tel"
                className="auth-phone-input"
                placeholder="98765 43210"
                maxLength={10}
                value={phone}
                autoFocus
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, ""));
                  setError("");
                }}
              />
            </div>

            {error && <p role="alert" className="form-error">{error}</p>}

            <button type="submit" className="button primary full" style={{ marginTop: "10px" }}>
              Proceed with OTP
              <ArrowRight size={17} />
            </button>
          </form>

          <div className="auth-secure-tag">
            <ShieldCheck size={14} />
            <span>Bank-grade 256-bit encryption · Official UPI Simulation</span>
          </div>
        </>
      )}

      {step === "otp" && (
        <>
          <div className="auth-header">
            <h3>Verify phone number</h3>
            <p>
              Enter the 6-digit code sent to <strong>+91 {phone}</strong>
              <button
                type="button"
                className="text-button"
                style={{ marginLeft: "8px", fontSize: "0.85rem" }}
                onClick={() => setStep("phone")}
              >
                Change
              </button>
            </p>
          </div>

          <form onSubmit={handleOtpSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="auth-otp-grid">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (otpInputsRef.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className="auth-otp-box"
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                />
              ))}
            </div>

            <button
              type="button"
              className="auth-autofill-chip"
              onClick={handleAutoFill}
            >
              <Sparkles size={14} />
              Demo: Auto-fill OTP (849201)
            </button>

            {error && <p role="alert" className="form-error" style={{ textAlign: "center" }}>{error}</p>}

            <button type="submit" className="button primary full">
              Verify & Proceed
              <ArrowRight size={17} />
            </button>

            <div style={{ textAlign: "center", fontSize: "0.82rem", color: "#64748b" }}>
              {timer > 0 ? (
                <span>Resend OTP in {timer}s</span>
              ) : (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setTimer(30)}
                >
                  Resend OTP
                </button>
              )}
            </div>
          </form>
        </>
      )}

      {step === "notifications" && (
        <div className="auth-permission-card">
          <div className="auth-permission-icon">
            <Bell size={28} />
          </div>
          <h3>Never miss a round-up saving</h3>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "#475569" }}>
            Get instant alerts when spare change from your purchases is added to your goals, and gentle reminders before bills are due.
          </p>

          <div className="auth-permission-actions">
            <button
              type="button"
              className="button primary full"
              onClick={handleAllowNotifications}
            >
              Allow Notifications
            </button>
            <button
              type="button"
              className="button secondary full"
              onClick={() => setStep("contacts")}
            >
              Maybe Later
            </button>
          </div>
        </div>
      )}

      {step === "contacts" && (
        <div className="auth-permission-card">
          <div className="auth-permission-icon">
            <Users size={28} />
          </div>
          <h3>Pay friends directly</h3>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "#475569" }}>
            Enable contacts access to quickly send money to anyone in your phonebook via UPI, without memorizing VPA handles.
          </p>

          <div className="auth-permission-actions">
            <button
              type="button"
              className="button primary full"
              onClick={handleAllowContacts}
            >
              Sync Phone Contacts
            </button>
            <button
              type="button"
              className="button secondary full"
              onClick={handleAllowContacts}
            >
              Skip for Now
            </button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="auth-permission-card" style={{ padding: "30px 20px" }}>
          <div className="auth-permission-icon" style={{ background: "rgba(16, 185, 129, 0.2)" }}>
            <CheckCircle2 size={36} color="#059669" />
          </div>
          <h3>Welcome to Rove!</h3>
          <p style={{ margin: 0, fontSize: "0.92rem", color: "#475569" }}>
            Phone verified: +91 {phone} · UPI ID linked: {phone}@rove
          </p>
        </div>
      )}
    </div>
  );
}
