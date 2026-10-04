import {
  Users,
  Building2,
  Repeat,
  Landmark,
  Zap,
  Smartphone,
  Home,
  Car,
  Tv,
  Wifi,
  CreditCard,
  Grid,
  ChevronRight,
  ShieldCheck,
  Coins,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import "./PhonePeServicesGrid.css";

export function PhonePeServicesGrid({
  onOpenContacts,
  onOpenSend,
  onOpenSelfTransfer,
  onOpenCheckBalance,
  onOpenBills,
  onOpenCategory,
}) {
  return (
    <div className="phonepe-services" aria-label="Services Grid">
      {/* 1. Money Transfers Grid */}
      <section className="service-block">
        <div className="service-block-header">
          <div className="service-block-title">
            <span>Transfer Money</span>
          </div>
          <span className="live-badge" style={{ fontSize: "0.68rem" }}>
            <span className="live-dot" />
            UPI 2.0
          </span>
        </div>

        <div className="service-transfer-grid">
          <button
            type="button"
            className="service-transfer-item"
            onClick={onOpenContacts}
          >
            <div className="service-transfer-icon">
              <Users size={24} />
            </div>
            <span className="service-transfer-label">To Mobile Number</span>
          </button>

          <button
            type="button"
            className="service-transfer-item"
            onClick={onOpenSend}
          >
            <div className="service-transfer-icon blue">
              <Building2 size={24} />
            </div>
            <span className="service-transfer-label">To Bank / UPI ID</span>
          </button>

          <button
            type="button"
            className="service-transfer-item"
            onClick={onOpenSelfTransfer}
          >
            <div className="service-transfer-icon purple">
              <Repeat size={24} />
            </div>
            <span className="service-transfer-label">To Self Account</span>
          </button>

          <button
            type="button"
            className="service-transfer-item"
            onClick={onOpenCheckBalance}
          >
            <div className="service-transfer-icon amber">
              <Landmark size={24} />
            </div>
            <span className="service-transfer-label">Check Balance</span>
          </button>
        </div>
      </section>

      {/* 2. Recharge & Pay Bills Grid */}
      <section className="service-block">
        <div className="service-block-header">
          <div className="service-block-title">
            <span>Recharge & Pay Bills</span>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => onOpenBills?.()}
            style={{ fontSize: "0.82rem" }}
          >
            View All
            <ChevronRight size={15} />
          </button>
        </div>

        <div className="service-bills-grid">
          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("electricity")}
          >
            <div className="service-bill-icon" style={{ background: "#fef3c7", color: "#d97706" }}>
              <Zap size={22} />
            </div>
            <span className="service-bill-label">Electricity</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("mobile")}
          >
            <div className="service-bill-icon" style={{ background: "#dcfce7", color: "#16a34a" }}>
              <Smartphone size={22} />
            </div>
            <span className="service-bill-label">Mobile</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("rent")}
          >
            <div className="service-bill-icon" style={{ background: "#e0e7ff", color: "#4f46e5" }}>
              <Home size={22} />
            </div>
            <span className="service-bill-label">Rent</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("fastag")}
          >
            <div className="service-bill-icon" style={{ background: "#ffedd5", color: "#ea580c" }}>
              <Car size={22} />
            </div>
            <span className="service-bill-label">FASTag</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("dth")}
          >
            <div className="service-bill-icon" style={{ background: "#f3e8ff", color: "#9333ea" }}>
              <Tv size={22} />
            </div>
            <span className="service-bill-label">DTH</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("broadband")}
          >
            <div className="service-bill-icon" style={{ background: "#ccfbf1", color: "#0d9488" }}>
              <Wifi size={22} />
            </div>
            <span className="service-bill-label">Broadband</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenCategory?.("creditcard")}
          >
            <div className="service-bill-icon" style={{ background: "#f1f5f9", color: "#334155" }}>
              <CreditCard size={22} />
            </div>
            <span className="service-bill-label">Credit Card</span>
          </button>

          <button
            type="button"
            className="service-bill-item"
            onClick={() => onOpenBills?.()}
          >
            <div className="service-bill-icon" style={{ background: "rgba(16, 185, 129, 0.12)", color: "#059669" }}>
              <Grid size={22} />
            </div>
            <span className="service-bill-label">See All</span>
          </button>
        </div>
      </section>

      {/* 3. Promotional Cashless Banner */}
      <div className="service-banner-strip">
        <div className="service-banner-left">
          <strong>Save spare change on every utility bill</strong>
          <span>Turn electric, Wi-Fi & rent bills into gold and travel savings</span>
        </div>
        <button
          type="button"
          className="button secondary"
          style={{ background: "rgba(255, 255, 255, 0.15)", color: "#ffffff", borderColor: "rgba(255, 255, 255, 0.3)", padding: "8px 14px", fontSize: "0.82rem" }}
          onClick={() => onOpenBills?.()}
        >
          Pay a Bill
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
