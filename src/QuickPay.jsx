import { useState, useRef, useEffect } from "react";
import {
  QrCode,
  Send,
  Receipt,
  Camera,
  ArrowRight,
  X,
  Check,
  AlertCircle,
} from "lucide-react";
import { money, parseMoney, calculateSaving } from "./savings.js";
import "./QuickPay.css";

function QRScanner({ onScan, onClose }) {
  const videoRef = useRef(null);
  const [scanning, setScanning] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let stream = null;
    let animFrame = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setError("Camera access denied. Please allow camera access to scan QR codes.");
        setScanning(false);
      }
    }

    startCamera();

    return () => {
      if (animFrame) cancelAnimationFrame(animFrame);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div className="qr-scanner">
      <div className="qr-scanner-header">
        <h3>Scan UPI QR Code</h3>
        <button type="button" onClick={onClose} className="close-btn">
          <X size={20} />
        </button>
      </div>
      <div className="qr-scanner-viewfinder">
        <video ref={videoRef} autoPlay playsInline muted />
        <div className="qr-scanner-overlay">
          <div className="qr-scanner-frame" />
        </div>
      </div>
      {error && (
        <div className="qr-scanner-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      <p className="qr-scanner-hint">
        Point your camera at a UPI QR code
      </p>
      <button
        type="button"
        className="button secondary"
        onClick={() => {
          // Demo: simulate scanning a QR code
          onScan({
            pa: "merchant@upi",
            pn: "Demo Merchant",
            am: "447",
          });
        }}
      >
        Demo: Simulate QR Scan
      </button>
    </div>
  );
}

function PaymentScreen({ payment, state, onConfirm, onClose }) {
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const goal = state.goals[0];
  const amount = parseMoney(payment.amount);
  const calc = calculateSaving(state, amount, payment.date || state.demoDate);
  const roundedAmount = amount + (calc.roundUp || 0);
  const savedAmount = calc.saving || 0;

  async function handleConfirm() {
    setProcessing(true);
    setError("");
    
    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    // 90% success rate for demo
    if (Math.random() > 0.1) {
      setSuccess(true);
      onConfirm({
        amount: roundedAmount,
        saved: savedAmount,
        goalId: goal?.id,
        merchant: payment.merchant,
      });
    } else {
      setError("Payment failed. Please try again.");
      setProcessing(false);
    }
  }

  if (success) {
    return (
      <div className="payment-success">
        <div className="success-icon">
          <Check size={48} />
        </div>
        <h3>Payment Successful</h3>
        <div className="payment-details">
          <div className="detail-row">
            <span>Paid to</span>
            <strong>{payment.merchant}</strong>
          </div>
          <div className="detail-row">
            <span>Amount</span>
            <strong>{money(amount)}</strong>
          </div>
          <div className="detail-row highlight">
            <span>Saved</span>
            <strong>{money(savedAmount)}</strong>
          </div>
          {goal && (
            <div className="detail-row">
              <span>Goal</span>
              <strong>{goal.name}</strong>
            </div>
          )}
        </div>
        <button type="button" className="button full" onClick={onClose}>
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="payment-screen">
      <div className="payment-header">
        <h3>Confirm Payment</h3>
        <button type="button" onClick={onClose} className="close-btn">
          <X size={20} />
        </button>
      </div>
      
      <div className="payment-to">
        <div className="merchant-avatar">
          {payment.merchant?.charAt(0) || "M"}
        </div>
        <div>
          <strong>{payment.merchant}</strong>
          <span>{payment.vpa || "merchant@upi"}</span>
        </div>
      </div>

      <div className="payment-amount">
        <span className="label">Amount</span>
        <span className="amount">{money(amount)}</span>
      </div>

      <div className="roundup-preview">
        <div className="preview-header">
          <QrCode size={16} />
          <span>Round-up Preview</span>
        </div>
        <div className="preview-calculation">
          <div className="calc-row">
            <span>Original amount</span>
            <span>{money(amount)}</span>
          </div>
          <div className="calc-row">
            <span>Rounded to</span>
            <span>{money(roundedAmount)}</span>
          </div>
          <div className="calc-row highlight">
            <span>Amount saved</span>
            <strong>{money(savedAmount)}</strong>
          </div>
          {goal && (
            <div className="calc-row">
              <span>Destination</span>
              <span>{goal.emoji} {goal.name}</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="payment-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        className="button full"
        onClick={handleConfirm}
        disabled={processing}
      >
        {processing ? (
          <>
            <span className="spinner" />
            Processing...
          </>
        ) : (
          <>
            Pay {money(amount)} + Save {money(savedAmount)}
            <ArrowRight size={17} />
          </>
        )}
      </button>

      <p className="payment-disclaimer">
        Demo payment. No real money is transferred.
      </p>
    </div>
  );
}

export function QuickPay({ state, onPaymentComplete }) {
  const [mode, setMode] = useState(null); // null, 'scan', 'send', 'bill'
  const [payment, setPayment] = useState(null);
  const [recentPayment, setRecentPayment] = useState(null);

  function handleScan(data) {
    setPayment({
      merchant: data.pn,
      vpa: data.pa,
      amount: data.am || "500",
      date: state.demoDate,
    });
    setMode(null);
  }

  function handleSend(amount, vpa) {
    setPayment({
      merchant: vpa.split("@")[0],
      vpa,
      amount,
      date: state.demoDate,
    });
    setMode(null);
  }

  function handlePayBill(bill) {
    setPayment({
      merchant: bill.name,
      vpa: "bill@upi",
      amount: String(bill.amount / 100),
      date: state.demoDate,
    });
    setMode(null);
  }

  function handleConfirm(result) {
    setRecentPayment({
      merchant: payment.merchant,
      amount: parseMoney(payment.amount),
      saved: result.saved,
      goal: state.goals.find((g) => g.id === result.goalId),
      time: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    setPayment(null);
    if (onPaymentComplete) {
      onPaymentComplete(result);
    }
  }

  return (
    <section className="quick-pay" aria-label="Quick pay">
      <div className="quick-pay-header">
        <h3>Quick Pay</h3>
        <span className="demo-badge">DEMO</span>
      </div>

      <div className="quick-pay-buttons">
        <button
          type="button"
          onClick={() => setMode("scan")}
          className="quick-pay-btn"
        >
          <Camera size={24} />
          <span>Scan QR</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("send")}
          className="quick-pay-btn"
        >
          <Send size={24} />
          <span>Send ₹</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("bill")}
          className="quick-pay-btn"
        >
          <Receipt size={24} />
          <span>Pay Bill</span>
        </button>
      </div>

      {recentPayment && (
        <div className="recent-payment">
          <span className="recent-label">Last payment</span>
          <div className="recent-details">
            <span className="recent-merchant">{recentPayment.merchant}</span>
            <span className="recent-amount">
              {money(recentPayment.amount)} → {money(recentPayment.amount + recentPayment.saved)}
            </span>
            <span className="recent-saved">
              {money(recentPayment.saved)} saved → {recentPayment.goal?.name}
            </span>
            <span className="recent-time">{recentPayment.time}</span>
          </div>
        </div>
      )}

      {mode === "scan" && (
        <QRScanner onScan={handleScan} onClose={() => setMode(null)} />
      )}

      {mode === "send" && (
        <SendMoney onSend={handleSend} onClose={() => setMode(null)} />
      )}

      {mode === "bill" && (
        <PayBill
          state={state}
          onPay={handlePayBill}
          onClose={() => setMode(null)}
        />
      )}

      {payment && (
        <PaymentScreen
          payment={payment}
          state={state}
          onConfirm={handleConfirm}
          onClose={() => setPayment(null)}
        />
      )}
    </section>
  );
}

function SendMoney({ onSend, onClose }) {
  const [vpa, setVpa] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!vpa || !amount || parseMoney(amount) <= 0) {
      setError("Enter a valid VPA and amount");
      return;
    }
    onSend(amount, vpa);
  }

  return (
    <div className="send-money">
      <div className="send-header">
        <h3>Send Money</h3>
        <button type="button" onClick={onClose} className="close-btn">
          <X size={20} />
        </button>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="vpa">To (VPA or name)</label>
          <input
            id="vpa"
            type="text"
            placeholder="friend@upi"
            value={vpa}
            onChange={(e) => setVpa(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="amount">Amount (₹)</label>
          <input
            id="amount"
            type="number"
            min="1"
            placeholder="500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="button full">
          Send & Save
          <ArrowRight size={17} />
        </button>
      </form>
    </div>
  );
}

function PayBill({ state, onPay, onClose }) {
  const commitments = state.moneyPlan?.commitments || [];
  const upcoming = commitments
    .filter((c) => c.dueDate >= state.demoDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  return (
    <div className="pay-bill">
      <div className="pay-bill-header">
        <h3>Pay Bill</h3>
        <button type="button" onClick={onClose} className="close-btn">
          <X size={20} />
        </button>
      </div>
      {upcoming.length === 0 ? (
        <p className="no-bills">No upcoming bills. Add bills in your money plan.</p>
      ) : (
        <ul className="bill-list">
          {upcoming.map((bill) => (
            <li key={bill.id}>
              <div className="bill-info">
                <strong>{bill.name}</strong>
                <span>Due {bill.dueDate}</span>
              </div>
              <button
                type="button"
                className="button small"
                onClick={() => onPay(bill)}
              >
                Pay {money(bill.amount)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
