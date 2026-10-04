import { useMemo } from "react";
import { CalendarDays, ArrowRight } from "lucide-react";
import { money } from "./savings.js";
import "./BillCalendarHome.css";

export function BillCalendarHome({ state, onEdit }) {
  const bills = useMemo(() => {
    const commitments = state.moneyPlan?.commitments || [];
    const today = state.demoDate;

    return commitments
      .filter((c) => c.dueDate >= today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4)
      .map((bill) => {
        const dueDate = new Date(`${bill.dueDate}T00:00:00`);
        const todayDate = new Date(`${today}T00:00:00`);
        const diffDays = Math.ceil((dueDate - todayDate) / (1000 * 60 * 60 * 24));

        let status = "upcoming";
        if (diffDays === 0) status = "today";
        else if (diffDays <= 3) status = "soon";
        else if (diffDays <= 7) status = "this-week";

        return {
          ...bill,
          diffDays,
          status,
        };
      });
  }, [state]);

  if (bills.length === 0) {
    return (
      <section className="bill-calendar-home" aria-label="Upcoming bills">
        <div className="bill-calendar-header">
          <h3>Upcoming Bills</h3>
        </div>
        <div className="bill-calendar-empty">
          <CalendarDays size={32} />
          <p>No upcoming bills</p>
          <span>Add bills in your money plan to see them here</span>
        </div>
      </section>
    );
  }

  return (
    <section className="bill-calendar-home" aria-label="Upcoming bills">
      <div className="bill-calendar-header">
        <h3>Upcoming Bills</h3>
        {onEdit && (
          <button type="button" className="text-button" onClick={onEdit}>
            View all
            <ArrowRight size={16} />
          </button>
        )}
      </div>

      <ul className="bill-list-home">
        {bills.map((bill) => (
          <li key={bill.id} className={`bill-item-home bill-${bill.status}`}>
            <div className="bill-status-indicator" />
            <div className="bill-info-home">
              <span className="bill-name-home">{bill.name}</span>
              <span className="bill-due-home">
                {bill.diffDays === 0
                  ? "Due today"
                  : bill.diffDays === 1
                    ? "Due tomorrow"
                    : `Due in ${bill.diffDays} days`}
              </span>
            </div>
            <span className="bill-amount-home">{money(bill.amount)}</span>
          </li>
        ))}
      </ul>

      <p className="bill-calendar-note">
        Bills are from your money plan. Not bank-verified.
      </p>
    </section>
  );
}
