import { Plus, ArrowRight } from "lucide-react";
import { money } from "./savings.js";
import { KIND_EMOJI } from "./brand.js";
import "./GoalScroller.css";

const pct = (g) => Math.min(100, Math.floor((g.saved / g.target) * 100));

export function GoalScroller({ state, onGoalClick, onNewGoal }) {
  const goals = state.goals || [];

  if (goals.length === 0) {
    return (
      <section className="goal-scroller" aria-label="Your goals">
        <div className="goal-scroller-header">
          <h3>Your Goals</h3>
          <button type="button" className="text-button" onClick={onNewGoal}>
            View all
            <ArrowRight size={16} />
          </button>
        </div>
        <div className="goal-scroller-empty">
          <p>No goals yet. Create your first goal to start saving!</p>
          <button type="button" className="button secondary" onClick={onNewGoal}>
            <Plus size={17} />
            New goal
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="goal-scroller" aria-label="Your goals">
      <div className="goal-scroller-header">
        <h3>Your Goals</h3>
        {goals.length > 3 && (
          <button type="button" className="text-button" onClick={onNewGoal}>
            View all
            <ArrowRight size={16} />
          </button>
        )}
      </div>
      <div className="goal-scroller-track">
        {goals.map((goal) => (
          <GoalCard key={goal.id} goal={goal} onClick={() => onGoalClick(goal.id)} />
        ))}
        <button
          type="button"
          className="goal-card goal-card-add"
          onClick={onNewGoal}
        >
          <Plus size={24} />
          <span>New goal</span>
        </button>
      </div>
    </section>
  );
}

function GoalCard({ goal, onClick }) {
  const percentage = pct(goal);
  const isComplete = percentage >= 100;

  return (
    <button type="button" className="goal-card" onClick={onClick}>
      <div className="goal-card-emoji">
        {goal.emoji || KIND_EMOJI[goal.kind]}
      </div>
      <div className="goal-card-info">
        <span className="goal-card-name">{goal.name}</span>
        <span className="goal-card-progress">
          {percentage}%
        </span>
      </div>
      <div className="goal-card-bar">
        <div
          className="goal-card-bar-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
      {isComplete && (
        <div className="goal-card-complete">
          ✓ Complete
        </div>
      )}
    </button>
  );
}
