import { useMemo } from "react";
import { TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { money } from "./savings.js";
import "./DailyInsight.css";

const CATEGORY_ICONS = {
  food: "🍕",
  grocery: "🛒",
  transport: "🚗",
  shopping: "🛍️",
  entertainment: "🎮",
  bills: "📱",
  health: "💊",
  education: "📚",
  travel: "✈️",
  other: "📦",
};

const CATEGORY_NAMES = {
  food: "Food & Dining",
  grocery: "Groceries",
  transport: "Transport",
  shopping: "Shopping",
  entertainment: "Entertainment",
  bills: "Bills & Utilities",
  health: "Health",
  education: "Education",
  travel: "Travel",
  other: "Other",
};

export function DailyInsight({ state }) {
  const insight = useMemo(() => {
    const activity = state.activity || [];
    const today = state.demoDate;

    // Get today's transactions
    const todayTransactions = activity.filter(
      (t) => t.date === today && t.amount < 0
    );

    // Calculate today's spending
    const todaySpending = todayTransactions.reduce(
      (sum, t) => sum + Math.abs(t.amount),
      0
    );

    // Calculate today's savings
    const todaySavings = activity
      .filter((t) => t.date === today && t.type === "contribution")
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    // Get last 7 days of activity
    const last7Days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const dayTransactions = activity.filter(
        (t) => t.date === dateStr && t.amount < 0
      );
      const daySpending = dayTransactions.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0
      );
      last7Days.push({ date: dateStr, spending: daySpending });
    }

    // Calculate average daily spending
    const avgDailySpending =
      last7Days.reduce((sum, d) => sum + d.spending, 0) / 7;

    // Get category breakdown for this week
    const categoryBreakdown = {};
    last7Days.forEach((day) => {
      const dayTransactions = activity.filter(
        (t) => t.date === day.date && t.amount < 0
      );
      dayTransactions.forEach((t) => {
        const category = t.category || "other";
        if (!categoryBreakdown[category]) {
          categoryBreakdown[category] = 0;
        }
        categoryBreakdown[category] += Math.abs(t.amount);
      });
    });

    // Sort categories by spending
    const sortedCategories = Object.entries(categoryBreakdown)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    // Calculate potential savings
    const foodSpending = categoryBreakdown.food || 0;
    const potentialSavings = Math.round(foodSpending * 0.1); // 10% of food spending

    return {
      todaySpending,
      todaySavings,
      avgDailySpending,
      sortedCategories,
      potentialSavings,
      transactionCount: todayTransactions.length,
    };
  }, [state]);

  if (insight.todaySpending === 0 && insight.todaySavings === 0) {
    return (
      <section className="daily-insight" aria-label="Today's insight">
        <div className="insight-header">
          <span className="eyebrow">TODAY'S INSIGHT</span>
        </div>
        <div className="insight-empty">
          <p>No transactions recorded today yet.</p>
          <p className="hint">Try a demo purchase to see insights!</p>
        </div>
      </section>
    );
  }

  return (
    <section className="daily-insight" aria-label="Today's insight">
      <div className="insight-header">
        <span className="eyebrow">TODAY'S INSIGHT</span>
      </div>

      <div className="insight-main">
        <div className="insight-stat">
          <span className="stat-label">You saved today</span>
          <span className="stat-value">{money(insight.todaySavings)}</span>
          <span className="stat-sub">
            from {insight.transactionCount} transaction{insight.transactionCount !== 1 ? "s" : ""}
          </span>
        </div>

        {insight.todaySpending > 0 && (
          <div className="insight-stat">
            <span className="stat-label">Spent today</span>
            <span className="stat-value">{money(insight.todaySpending)}</span>
          </div>
        )}
      </div>

      {insight.sortedCategories.length > 0 && (
        <div className="insight-categories">
          <span className="categories-label">Top categories this week</span>
          {insight.sortedCategories.map(([category, amount]) => (
            <div key={category} className="category-item">
              <span className="category-icon">
                {CATEGORY_ICONS[category] || "📦"}
              </span>
              <span className="category-name">
                {CATEGORY_NAMES[category] || category}
              </span>
              <span className="category-amount">{money(amount)}</span>
            </div>
          ))}
        </div>
      )}

      {insight.potentialSavings > 0 && (
        <div className="insight-tip">
          <span className="tip-icon">💡</span>
          <span className="tip-text">
            Ordering 2 fewer meals/week would save {money(insight.potentialSavings)}/month toward your goals.
          </span>
        </div>
      )}

      <button type="button" className="insight-action">
        See full analysis
        <ArrowRight size={16} />
      </button>
    </section>
  );
}
