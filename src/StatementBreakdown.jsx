import { useState } from "react";
import { money } from "./savings.js";

export function StatementBreakdown({ statement }) {
  const [category, setCategory] = useState("All");
  const rows = statement.rows.filter(
    (r) => r.debit > 0 && (category === "All" || r.category === category),
  );
  return (
    <section className="statement-breakdown">
      <h4>Where this snapshot went</h4>
      <p className="caption">
        Across this imported file only. Categories are estimates. There is no
        complete prior-month baseline, so no trend or national comparison is
        shown.
      </p>
      <div
        className="category-options"
        role="group"
        aria-label="Spending category"
      >
        <button
          className={category === "All" ? "selected" : ""}
          aria-pressed={category === "All"}
          onClick={() => setCategory("All")}
        >
          All spending
        </button>
        {Object.entries(statement.categoryTotals)
          .sort((a, b) => b[1] - a[1])
          .map(([name, amount]) => (
            <button
              key={name}
              className={category === name ? "selected" : ""}
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              <strong>{name}</strong>
              <span>
                {money(amount)} ·{" "}
                {statement.totalSpend
                  ? Math.round((amount / statement.totalSpend) * 100)
                  : 0}
                %
              </span>
            </button>
          ))}
      </div>
      <p className="caption">
        {rows.length} debit {rows.length === 1 ? "entry" : "entries"} ·{" "}
        {money(rows.reduce((sum, r) => sum + r.debit, 0))}
      </p>
      <div className="category-entries">
        {rows.slice(0, 20).map((r, i) => (
          <div key={`${r.date}-${i}`}>
            <span>
              {r.description}
              <small>
                {r.date} · {r.category}
              </small>
            </span>
            <strong>{money(r.debit)}</strong>
          </div>
        ))}
      </div>
      {rows.length > 20 && (
        <p className="caption">
          First 20 entries shown here. The full imported statement remains
          below.
        </p>
      )}
      {!rows.length && (
        <p className="caption">No debit entries in this selection.</p>
      )}
    </section>
  );
}
