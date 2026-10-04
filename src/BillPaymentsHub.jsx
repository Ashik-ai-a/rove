import { useState } from "react";
import {
  Zap,
  Home,
  Smartphone,
  Tv,
  Car,
  Wifi,
  Flame,
  Droplets,
  CreditCard,
  ShieldCheck,
  GraduationCap,
  Landmark,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Sparkles,
  Search,
} from "lucide-react";
import { money, parseMoney, calculateSaving } from "./savings.js";
import "./BillPaymentsHub.css";

const BILL_CATEGORIES = [
  { id: "electricity", label: "Electricity", icon: Zap, bg: "#fef3c7", color: "#d97706" },
  { id: "rent", label: "House Rent", icon: Home, bg: "#e0e7ff", color: "#4f46e5" },
  { id: "mobile", label: "Mobile Recharge", icon: Smartphone, bg: "#dcfce7", color: "#16a34a" },
  { id: "fastag", label: "FASTag", icon: Car, bg: "#ffedd5", color: "#ea580c" },
  { id: "dth", label: "DTH / Cable", icon: Tv, bg: "#f3e8ff", color: "#9333ea" },
  { id: "broadband", label: "Broadband", icon: Wifi, bg: "#ccfbf1", color: "#0d9488" },
  { id: "gas", label: "Piped Gas", icon: Flame, bg: "#fee2e2", color: "#dc2626" },
  { id: "water", label: "Water Bill", icon: Droplets, bg: "#e0f2fe", color: "#0284c7" },
  { id: "creditcard", label: "Credit Card", icon: CreditCard, bg: "#f1f5f9", color: "#334155" },
  { id: "insurance", label: "Insurance", icon: ShieldCheck, bg: "#ecfdf5", color: "#059669" },
  { id: "education", label: "Education Fees", icon: GraduationCap, bg: "#fef9c3", color: "#ca8a04" },
  { id: "tax", label: "Municipal Tax", icon: Landmark, bg: "#f3f4f6", color: "#4b5563" },
];

const PROVIDERS_BY_CAT = {
  electricity: [
    { id: "bescom", name: "BESCOM - Bangalore", region: "Karnataka", sampleId: "4820194821", sampleAmount: 1840 },
    { id: "tatapower", name: "Tata Power", region: "Mumbai / Delhi", sampleId: "9001827361", sampleAmount: 2450 },
    { id: "adani", name: "Adani Electricity", region: "Mumbai", sampleId: "1500293812", sampleAmount: 1620 },
    { id: "msedcl", name: "MSEDCL (Mahavitaran)", region: "Maharashtra", sampleId: "0284719283", sampleAmount: 3100 },
    { id: "torrent", name: "Torrent Power", region: "Ahmedabad / Surat", sampleId: "5501928371", sampleAmount: 1290 },
    { id: "uppcl", name: "UPPCL (Urban)", region: "Uttar Pradesh", sampleId: "7701928374", sampleAmount: 1980 },
  ],
  rent: [
    { id: "rent_upi", name: "Pay House Rent to Landlord UPI", region: "Instant transfer with rent receipt", sampleId: "landlord@icici", sampleAmount: 15000 },
    { id: "society_maint", name: "Apartment Society Maintenance", region: "MyGate / ApnaComplex", sampleId: "SOCIETY-FLAT-402", sampleAmount: 4500 },
    { id: "deposit", name: "Security Deposit Installment", region: "Rental agreement verified", sampleId: "AGREEMENT-2026", sampleAmount: 10000 },
  ],
  mobile: [
    { id: "jio", name: "Jio Prepaid / Postpaid", region: "All India · 5G Unlimited", sampleId: "9876543210", sampleAmount: 349 },
    { id: "airtel", name: "Airtel Prepaid / Postpaid", region: "All India · Airtel Thanks", sampleId: "9845012345", sampleAmount: 379 },
    { id: "vi", name: "Vodafone Idea (Vi)", region: "All India · Binge All Night", sampleId: "9900123456", sampleAmount: 299 },
    { id: "bsnl", name: "BSNL Mobile", region: "National Roaming Free", sampleId: "9440123456", sampleAmount: 199 },
  ],
  fastag: [
    { id: "fastag_paytm", name: "Paytm Payments Bank FASTag", region: "Vehicle RC linked", sampleId: "KA05MH8821", sampleAmount: 500 },
    { id: "fastag_icici", name: "ICICI Bank FASTag", region: "Instant Toll Recharge", sampleId: "MH02CB4410", sampleAmount: 1000 },
    { id: "fastag_sbi", name: "SBI FASTag", region: "NHAI National Highway", sampleId: "DL01AB9901", sampleAmount: 500 },
    { id: "fastag_hdfc", name: "HDFC Bank FASTag", region: "Auto-debit available", sampleId: "KA03ND1234", sampleAmount: 1000 },
  ],
  dth: [
    { id: "tataplay", name: "Tata Play (Tata Sky)", region: "Subscriber ID / Mobile", sampleId: "1092837461", sampleAmount: 450 },
    { id: "airteldth", name: "Airtel Digital TV", region: "Customer ID", sampleId: "3001928374", sampleAmount: 399 },
    { id: "dishtv", name: "Dish TV", region: "Viewing Card Number", sampleId: "0251928371", sampleAmount: 350 },
    { id: "sundirect", name: "Sun Direct DTH", region: "Smart Card Number", sampleId: "7701928371", sampleAmount: 299 },
  ],
  broadband: [
    { id: "jiofiber", name: "JioFiber Broadband", region: "Fibre to the Home", sampleId: "0802938471", sampleAmount: 999 },
    { id: "airtelbroadband", name: "Airtel Xstream Fiber", region: "High Speed Broadband", sampleId: "0112938471", sampleAmount: 1199 },
    { id: "act", name: "ACT Fibernet", region: "Account Number", sampleId: "102938471", sampleAmount: 825 },
  ],
  gas: [
    { id: "indane", name: "Indane Gas (Indian Oil)", region: "17-digit LPG ID / Mobile", sampleId: "200000192837461", sampleAmount: 853 },
    { id: "bharatgas", name: "Bharat Gas (BPCL)", region: "LPG Cylinder Booking", sampleId: "192837461029384", sampleAmount: 855 },
    { id: "hpgas", name: "HP Gas (HPCL)", region: "LPG Consumer Number", sampleId: "281928374619283", sampleAmount: 852 },
    { id: "igl", name: "Indraprastha Gas (IGL)", region: "Piped Natural Gas (Delhi NCR)", sampleId: "5001928374", sampleAmount: 1140 },
  ],
  water: [
    { id: "bwssb", name: "Bangalore BWSSB", region: "RR Number", sampleId: "E-102938", sampleAmount: 520 },
    { id: "djb", name: "Delhi Jal Board", region: "K Number", sampleId: "9001928374", sampleAmount: 480 },
    { id: "mcgm", name: "MCGM Water (Mumbai)", region: "CCN 10 digits", sampleId: "1029384719", sampleAmount: 640 },
  ],
  creditcard: [
    { id: "hdfc_card", name: "HDFC Bank Credit Card", region: "Last 4 digits & OTP", sampleId: "4528", sampleAmount: 4890 },
    { id: "sbi_card", name: "SBI Credit Card", region: "Card Bill Payment", sampleId: "1092", sampleAmount: 3450 },
    { id: "icici_card", name: "ICICI Bank Credit Card", region: "Instant Settlement", sampleId: "8821", sampleAmount: 6200 },
  ],
  insurance: [
    { id: "lic", name: "Life Insurance Corporation (LIC)", region: "Policy Number", sampleId: "881029381", sampleAmount: 6500 },
    { id: "hdfclife", name: "HDFC Life Insurance", region: "Term / Savings Plan", sampleId: "19283746", sampleAmount: 4200 },
    { id: "starhealth", name: "Star Health Insurance", region: "Health Policy Renewal", sampleId: "SH-9019283", sampleAmount: 8900 },
  ],
};

export function BillPaymentsHub({ state, onPaymentComplete, onClose }) {
  const [selectedCat, setSelectedCat] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [consumerId, setConsumerId] = useState("");
  const [fetchedBill, setFetchedBill] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [paying, setPaying] = useState(false);
  const [successReceipt, setSuccessReceipt] = useState(null);

  const goal = state.goals[0];

  function handleSelectProvider(provider) {
    setSelectedProvider(provider);
    setConsumerId(provider.sampleId);
    setFetchedBill(null);
  }

  async function handleFetchBill() {
    setFetching(true);
    await new Promise((r) => setTimeout(r, 600));
    setFetchedBill({
      customerName: state.profile?.name || "Aarav Sharma",
      consumerId,
      billNumber: "INV-" + Math.floor(100000 + Math.random() * 900000),
      dueDate: "2026-09-18",
      amount: selectedProvider.sampleAmount * 100, // in paise
    });
    setFetching(false);
  }

  async function handlePayBill() {
    if (!fetchedBill) return;
    setPaying(true);

    const billPaise = fetchedBill.amount;
    // Calculate round-up saving
    const calc = calculateSaving({
      amount: billPaise,
      category: "Bills",
      rules: state.rules,
      balance: state.balance,
      monthSaved: 0,
      goalRemaining: goal ? goal.target - goal.saved : 0,
      paused: state.paused,
      weekend: false,
    });

    const savingPaise = calc.saving || 0;
    const utr = "UPI" + Math.floor(100000000000 + Math.random() * 900000000000);

    await new Promise((r) => setTimeout(r, 1000));

    const receipt = {
      utr,
      provider: selectedProvider.name,
      amount: billPaise,
      saved: savingPaise,
      goalName: goal?.name || "Savings Goal",
      date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    };

    setSuccessReceipt(receipt);
    setPaying(false);

    onPaymentComplete?.({
      amount: billPaise + savingPaise,
      spent: billPaise,
      saved: savingPaise,
      merchant: selectedProvider.name,
      category: "Bills",
      goalId: goal?.id,
      utr,
    });
  }

  if (successReceipt) {
    return (
      <div className="bill-success-card">
        <div className="bill-success-tick">
          <Check size={40} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
            Bill Paid Successfully
          </span>
          <h3 style={{ margin: 0, fontSize: "1.6rem", fontWeight: 800 }}>
            {money(successReceipt.amount)}
          </h3>
          <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
            Paid to {successReceipt.provider}
          </span>
        </div>

        {successReceipt.saved > 0 && (
          <div className="bill-roundup-box" style={{ width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sparkles size={16} color="#059669" />
              <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#059669" }}>
                +{money(successReceipt.saved)} saved into {successReceipt.goalName}
              </span>
            </div>
            <span style={{ fontSize: "0.75rem", color: "#047857", fontWeight: 600 }}>Round-up</span>
          </div>
        )}

        <div className="bill-fetch-card" style={{ width: "100%", textAlign: "left" }}>
          <div className="bill-detail-row">
            <span>Transaction UTR</span>
            <strong>{successReceipt.utr}</strong>
          </div>
          <div className="bill-detail-row">
            <span>Payment Mode</span>
            <strong>UPI · Rove Smart Balance</strong>
          </div>
          <div className="bill-detail-row">
            <span>Date & Time</span>
            <span>{successReceipt.date}, {successReceipt.time}</span>
          </div>
          <div className="bill-detail-row">
            <span>BBPS Status</span>
            <span style={{ color: "#059669", fontWeight: 700 }}>Assured by Bharat BillPay</span>
          </div>
        </div>

        <button type="button" className="button primary full" onClick={onClose}>
          Done
        </button>
      </div>
    );
  }

  // Provider & Bill Fetch view
  if (selectedProvider) {
    return (
      <div className="bill-hub">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setSelectedProvider(null);
              setFetchedBill(null);
            }}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{selectedProvider.name}</h3>
            <span style={{ fontSize: "0.78rem", color: "#64748b" }}>{selectedProvider.region}</span>
          </div>
        </div>

        {!fetchedBill ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <label htmlFor="consumer-id" style={{ fontSize: "0.82rem", fontWeight: 700, color: "#475569" }}>
                Consumer Number / Mobile / Account ID
              </label>
              <input
                id="consumer-id"
                type="text"
                className="auth-phone-input"
                style={{
                  border: "1px solid #cbd5e1",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  fontSize: "1rem",
                }}
                value={consumerId}
                onChange={(e) => setConsumerId(e.target.value)}
                placeholder="Enter account number..."
              />
            </div>

            <button
              type="button"
              className="button primary full"
              onClick={handleFetchBill}
              disabled={fetching || !consumerId.trim()}
            >
              {fetching ? "Fetching Bill from BBPS..." : "Fetch Bill"}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="bill-fetch-card">
              <div className="bill-detail-row">
                <span>Consumer Name</span>
                <strong>{fetchedBill.customerName}</strong>
              </div>
              <div className="bill-detail-row">
                <span>Bill Number</span>
                <span>{fetchedBill.billNumber}</span>
              </div>
              <div className="bill-detail-row">
                <span>Due Date</span>
                <strong style={{ color: "#d97706" }}>{fetchedBill.dueDate}</strong>
              </div>
              <div className="bill-detail-row" style={{ paddingTop: "8px", borderTop: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "1rem", fontWeight: 700 }}>Bill Amount</span>
                <strong style={{ fontSize: "1.3rem", color: "#0f172a" }}>{money(fetchedBill.amount)}</strong>
              </div>
            </div>

            {goal && (
              <div className="bill-roundup-box">
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sparkles size={16} color="#059669" />
                  <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                    Round-up saving into <strong>{goal.name}</strong>
                  </span>
                </div>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#059669" }}>
                  Active
                </span>
              </div>
            )}

            <button
              type="button"
              className="button primary full"
              onClick={handlePayBill}
              disabled={paying}
            >
              {paying ? "Paying Bill via UPI..." : `Pay ${money(fetchedBill.amount)}`}
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Category Selected -> Providers list
  if (selectedCat) {
    const providers = PROVIDERS_BY_CAT[selectedCat.id] || [];
    return (
      <div className="bill-hub">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button type="button" className="text-button" onClick={() => setSelectedCat(null)}>
            <ArrowLeft size={18} />
          </button>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.15rem" }}>Select {selectedCat.label} Biller</h3>
            <span style={{ fontSize: "0.78rem", color: "#64748b" }}>Powered by Bharat BillPay (BBPS)</span>
          </div>
        </div>

        <div className="bill-provider-list">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              className="bill-provider-row"
              onClick={() => handleSelectProvider(p)}
            >
              <div className="bill-provider-info">
                <span className="bill-provider-name">{p.name}</span>
                <span className="bill-provider-region">{p.region}</span>
              </div>
              <ArrowRight size={16} className="text-secondary" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Main Categories Grid
  return (
    <div className="bill-hub">
      <div className="bill-hub-header">
        <h3>Recharge & Pay Bills</h3>
        <p>Pay any bill across India with BBPS instant confirmation and automatic round-up savings.</p>
      </div>

      <div className="bill-categories-grid">
        {BILL_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              type="button"
              className="bill-cat-btn"
              onClick={() => setSelectedCat(cat)}
            >
              <div className="bill-cat-icon" style={{ background: cat.bg, color: cat.color }}>
                <Icon size={22} />
              </div>
              <span className="bill-cat-label">{cat.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
