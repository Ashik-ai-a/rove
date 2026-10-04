import { useEffect } from "react";
import { badgeById } from "../shared/rewards.js";
import { Sheet, useBurst } from "./ui.jsx";
import { Scanner } from "./components/Scanner.jsx";
import { ScratchSheet } from "./components/ScratchCard.jsx";
import { PaymentFlow } from "./flows/PaymentFlow.jsx";
import { BoostFlow, SweepFlow } from "./flows/SweepFlow.jsx";
import { BillDetail, BillForm, CardForm, GoalSheet, StatementForm } from "./sheets/Forms.jsx";
import { Activity, Disputes, PaymentDetail } from "./sheets/Payments.jsx";
import { FundSheet, HoldingSheet } from "./sheets/Funds.jsx";
import { About, CalendarSheet, DeleteAccount, ImportSheet, LeaveDemo, PinSheet, Profile, ScoreSheet, Settings } from "./sheets/Profile.jsx";

function ScanSheet({ open, onClose }) {
  return (
    <Sheet title="Scan any UPI QR" onClose={onClose}>
      <Scanner
        onScan={(q) =>
          open("pay", {
            preset: {
              kind: q.merchant ? "merchant" : "p2p",
              payeeName: q.name,
              payeeVpa: q.vpa,
              amount: q.amount ?? undefined,
              fixedAmount: q.amount != null,
              raw: q.raw,
              merchant: q.merchant,
              lockPayee: true,
            },
          })
        }
      />
      <p className="faint" style={{ marginTop: 12, textAlign: "center" }}>
        Works with every UPI QR — shops, autos, friends, and bills with a QR printed on them.
      </p>
    </Sheet>
  );
}

function BadgeSheet({ ids, onClose }) {
  const burst = useBurst();
  useEffect(() => burst(), [burst]);
  const badges = ids.map(badgeById).filter(Boolean);
  return (
    <Sheet title="" onClose={onClose}>
      <div className="stack" style={{ textAlign: "center" }}>
        <p className="eyebrow">New badge{badges.length > 1 ? "s" : ""} earned</p>
        {badges.map((b) => (
          <div key={b.id} className="stack-sm">
            <div style={{ fontSize: 64 }} aria-hidden="true">{b.emoji}</div>
            <h3 className="h1">{b.name}</h3>
            <p className="muted">{b.blurb}</p>
          </div>
        ))}
        <button className="btn btn-primary btn-block" onClick={onClose}>Nice</button>
      </div>
    </Sheet>
  );
}

export function Sheets({ sheet, data, refresh, open, close, onSignedOut }) {
  const p = sheet.props;
  const common = { data, refresh, open, onClose: close };
  switch (sheet.name) {
    case "scan":
      return <ScanSheet open={open} onClose={close} />;
    case "pay":
      return <PaymentFlow key={JSON.stringify(p)} data={data} preset={p.preset} manual={p.manual} onClose={close} onDone={refresh} />;
    case "sweep":
      return <SweepFlow data={data} onClose={close} onDone={refresh} onOpenSettings={() => open("settings")} />;
    case "boost":
      return <BoostFlow data={data} onClose={close} onDone={refresh} />;
    case "payment":
      return <PaymentDetail {...common} id={p.id} />;
    case "disputes":
      return <Disputes {...common} />;
    case "activity":
      return <Activity {...common} />;
    case "bill":
      return <BillForm {...common} id={p.id} />;
    case "billDetail":
      return <BillDetail {...common} id={p.id} />;
    case "card":
      return <CardForm {...common} id={p.id} />;
    case "statement":
      return <StatementForm {...common} id={p.id} />;
    case "goal":
      return <GoalSheet {...common} id={p.id} />;
    case "fund":
      return <FundSheet {...common} query={p.query} category={p.category} />;
    case "holding":
      return <HoldingSheet {...common} holding={p.holding} />;
    case "scratch":
      return <ScratchSheet {...common} id={p.id} />;
    case "badge":
      return <BadgeSheet ids={p.ids} onClose={close} />;
    case "profile":
      return <Profile {...common} onSignedOut={onSignedOut} />;
    case "settings":
      return <Settings {...common} />;
    case "score":
      return <ScoreSheet {...common} />;
    case "calendar":
      return <CalendarSheet {...common} />;
    case "import":
      return <ImportSheet {...common} />;
    case "pin":
      return <PinSheet {...common} />;
    case "deleteAccount":
      return <DeleteAccount {...common} onSignedOut={onSignedOut} />;
    case "about":
      return <About {...common} />;
    case "leaveDemo":
      return <LeaveDemo {...common} onSignedOut={onSignedOut} />;
    default:
      return null;
  }
}
