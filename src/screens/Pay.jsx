import { ScanLine, AtSign, Plus, FileUp, PenLine, LifeBuoy, ChevronRight } from "lucide-react";
import { money } from "../../shared/money.js";
import { billType } from "../../shared/bills.js";
import { prettyDate } from "../../shared/dates.js";
import { Emoji, Empty } from "../ui.jsx";
import { billPreset, dueLabel } from "./Home.jsx";

const STATE_TAG = {
  overdue: ["tag-bad", "Overdue"],
  "due-soon": ["tag-warn", "Due soon"],
  upcoming: ["", "Upcoming"],
  paid: ["tag-good", "Paid"],
};

export function Pay({ data, open }) {
  const openDisputes = data.disputes.filter((d) => d.status === "debited_failed").length;
  return (
    <div className="stack-lg">
      <button className="hero" style={{ border: 0, textAlign: "left", width: "100%" }} onClick={() => open("scan")}>
        <div className="row-between">
          <div className="stack-sm">
            <p className="eyebrow">Scan & pay</p>
            <h1 className="h1">Scan any UPI QR</h1>
            <p className="faint">Shops, autos, friends, bills. Pays from your bank or RuPay credit card, and rounds up.</p>
          </div>
          <span className="tab-scan" style={{ margin: 0, width: 64, height: 64, flex: "none" }}>
            <ScanLine size={30} />
          </span>
        </div>
      </button>

      <section className="grid-2">
        <button className="card row" onClick={() => open("pay", { preset: { kind: "p2p" } })}>
          <span className="list-icon" style={{ color: "var(--accent)" }}><AtSign size={20} /></span>
          <span className="small" style={{ textAlign: "left" }}><b>Pay UPI ID</b><br /><span className="faint">Or a mobile UPI</span></span>
        </button>
        <button className="card row" onClick={() => open("pay", { manual: true })}>
          <span className="list-icon" style={{ color: "var(--accent)" }}><PenLine size={20} /></span>
          <span className="small" style={{ textAlign: "left" }}><b>Log a payment</b><br /><span className="faint">Paid elsewhere</span></span>
        </button>
      </section>

      {data.contacts.length > 0 && (
        <section className="stack">
          <h2 className="h2">People</h2>
          <div className="hscroll">
            {data.contacts.map((c) => (
              <button
                key={c.id}
                className="quick"
                style={{ width: 72 }}
                onClick={() => open("pay", { preset: { kind: "p2p", payeeName: c.name, payeeVpa: c.vpa, lockPayee: true, contactId: c.id, category: "people" } })}
              >
                <span className="avatar" style={{ width: 54, height: 54, fontSize: 20 }}>{c.name.slice(0, 1).toUpperCase()}</span>
                <span style={{ maxWidth: 72, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name.split(" ")[0]}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="stack">
        <div className="section-head">
          <h2 className="h2">Bills</h2>
          <button className="link-btn" onClick={() => open("bill")}><Plus size={14} /> Add bill</button>
        </div>
        {data.bills.length ? (
          <div className="list">
            {data.bills.map((b) => {
              const [tone, label] = STATE_TAG[b.status.state];
              return (
                <button key={b.id} className="list-item" onClick={() => open("billDetail", { id: b.id })}>
                  <span className="list-icon"><Emoji e={billType(b.type).emoji} size={24} /></span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="list-title" style={{ display: "block" }}>{b.name}</span>
                    <span className="list-sub" style={{ display: "block" }}>
                      {b.status.state === "paid" ? `Next due ${prettyDate(b.status.dueDate)}` : dueLabel(b.status.daysLeft)}
                      {b.typical_amount ? ` · usually ${money(b.typical_amount)}` : ""}
                    </span>
                  </span>
                  <span className={`tag ${tone}`}>{label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="card">
            <Empty emoji="🧾" title="Never pay a late fee again">
              Add rent, electricity, broadband, mobile or EMIs. Rove reminds you before each due date, rewards on-time payments, and can add them to your phone's calendar.
            </Empty>
            <button className="btn btn-primary btn-block" onClick={() => open("bill")}><Plus size={18} /> Add your first bill</button>
          </div>
        )}
        {data.bills.length > 0 && data.bills.some((b) => b.status.state !== "paid") && (
          <button className="btn btn-soft btn-block btn-sm" onClick={() => {
            const next = data.bills.filter((b) => b.status.state !== "paid").sort((a, b) => a.status.daysLeft - b.status.daysLeft)[0];
            open("pay", { preset: billPreset(next) });
          }}>
            Pay the next bill due
          </button>
        )}
      </section>

      <section className="list">
        <button className="list-item" onClick={() => open("disputes")}>
          <span className="list-icon" style={{ color: "var(--bad)" }}><LifeBuoy size={20} /></span>
          <span className="grow">
            <span className="list-title" style={{ display: "block" }}>Failed payments</span>
            <span className="list-sub" style={{ display: "block" }}>Money debited but payment failed? Track your refund.</span>
          </span>
          {openDisputes > 0 && <span className="tag tag-bad">{openDisputes}</span>}
          <ChevronRight size={18} />
        </button>
        <button className="list-item" onClick={() => open("import")}>
          <span className="list-icon"><FileUp size={20} /></span>
          <span className="grow">
            <span className="list-title" style={{ display: "block" }}>Import a bank statement</span>
            <span className="list-sub" style={{ display: "block" }}>Catch spends you made outside Rove (CSV)</span>
          </span>
          <ChevronRight size={18} />
        </button>
      </section>
    </div>
  );
}
