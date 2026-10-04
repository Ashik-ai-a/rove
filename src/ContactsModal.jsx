import { useState } from "react";
import { Search, Send, ArrowRight, UserPlus, Sparkles } from "lucide-react";
import "./ContactsModal.css";

const CONTACT_COLORS = [
  "linear-gradient(135deg, #3b82f6, #1d4ed8)",
  "linear-gradient(135deg, #10b981, #047857)",
  "linear-gradient(135deg, #8b5cf6, #6d28d9)",
  "linear-gradient(135deg, #f59e0b, #b45309)",
  "linear-gradient(135deg, #ec4899, #be185d)",
  "linear-gradient(135deg, #06b6d4, #0e7490)",
];

const SAMPLE_CONTACTS = [
  { id: "c1", name: "Rahul Sharma", phone: "+91 98201 44521", vpa: "rahul@okhdfcbank", initial: "R", frequent: true },
  { id: "c2", name: "Priya Nair", phone: "+91 98450 12890", vpa: "priya.nair@icici", initial: "P", frequent: true },
  { id: "c3", name: "Vikram Patel", phone: "+91 99002 87612", vpa: "vikram@axisbank", initial: "V", frequent: true },
  { id: "c4", name: "Sneha Rao", phone: "+91 97401 55210", vpa: "sneha.rao@ybl", initial: "S", frequent: true },
  { id: "c5", name: "Ananya Iyer", phone: "+91 98860 99412", vpa: "ananya@oksbi", initial: "A", frequent: false },
  { id: "c6", name: "Aditya Verma", phone: "+91 99405 61234", vpa: "aditya.v@paytm", initial: "A", frequent: false },
  { id: "c7", name: "Rohan Deshmukh", phone: "+91 98190 23456", vpa: "rohan.d@icici", initial: "R", frequent: false },
  { id: "c8", name: "Neha Kulkarni", phone: "+91 97654 89012", vpa: "neha.k@okhdfcbank", initial: "N", frequent: false },
  { id: "c9", name: "Arjun Mehta", phone: "+91 98220 77890", vpa: "arjun.m@axisbank", initial: "A", frequent: false },
];

export function ContactsModal({ onSelectContact, onClose }) {
  const [query, setQuery] = useState("");

  const filtered = SAMPLE_CONTACTS.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.replace(/\D/g, "").includes(query.replace(/\D/g, "")),
  );

  const frequent = SAMPLE_CONTACTS.filter((c) => c.frequent);

  return (
    <div className="contacts-modal">
      <div className="contacts-search-box">
        <Search size={18} className="contacts-search-icon" />
        <input
          type="text"
          className="contacts-search-input"
          placeholder="Search name or mobile number..."
          value={query}
          autoFocus
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {!query && (
        <>
          <div className="contacts-section-title">Frequent on Rove</div>
          <div className="contacts-frequent-grid">
            {frequent.map((c, i) => (
              <button
                key={c.id}
                type="button"
                className="contact-frequent-item"
                onClick={() => onSelectContact(c)}
              >
                <div
                  className="contact-avatar"
                  style={{ background: CONTACT_COLORS[i % CONTACT_COLORS.length] }}
                >
                  {c.initial}
                </div>
                <span className="contact-frequent-name">{c.name.split(" ")[0]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="contacts-section-title">
        {query ? `Search Results (${filtered.length})` : "All Phone Contacts"}
      </div>

      <div className="contacts-list">
        {filtered.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className="contact-list-row"
            onClick={() => onSelectContact(c)}
          >
            <div className="contact-row-left">
              <div
                className="contact-avatar"
                style={{
                  background: CONTACT_COLORS[i % CONTACT_COLORS.length],
                  width: "42px",
                  height: "42px",
                  fontSize: "1rem",
                }}
              >
                {c.initial}
              </div>
              <div className="contact-row-info">
                <span className="contact-row-name">{c.name}</span>
                <span className="contact-row-sub">{c.phone} · {c.vpa}</span>
              </div>
            </div>
            <span className="contact-row-badge">Pay ₹</span>
          </button>
        ))}

        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "30px 10px", color: "#64748b" }}>
            <p style={{ margin: 0, fontSize: "0.95rem" }}>No contact found for &ldquo;{query}&rdquo;</p>
            <button
              type="button"
              className="button secondary"
              style={{ marginTop: "12px" }}
              onClick={() => onSelectContact({ name: query, vpa: `${query.replace(/\s+/g, "").toLowerCase()}@upi`, phone: query })}
            >
              Pay &ldquo;{query}&rdquo; directly
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
