import { useId, useState } from "react";
import { money, parseMoney } from "./savings.js";
import { calculateMoneyPlan, isValidMoneyPlanState } from "./moneyPlan.js";

function PlanBreakdown({ result }) {
  return (
    <dl className="money-plan-breakdown">
      {[
        ["Available (entered)", result.available],
        ["Unpaid commitments in this horizon", result.commitmentTotal],
        ["Everyday essentials", result.essentials],
        ["Cushion", result.cushion],
        ["Planning remainder", result.remainder],
      ].map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{money(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlanWarnings({ result, asOf }) {
  return (
    <>
      {result.expired && (
        <p className="note warning">
          This plan has expired. Review your available amount and next income
          date; no income has been added.
        </p>
      )}
      {result.stale && (
        <p className="note warning">
          Your inputs are from {asOf}, before the demo date. These figures are
          stale; review them before using this estimate.
        </p>
      )}
      {result.shortfall > 0 && (
        <p className="note warning">
          Planning shortfall: {money(result.shortfall)}. Your entered amount
          does not cover these commitments, essentials and cushion. Review the
          inputs; there is no daily allowance in this plan.
        </p>
      )}
    </>
  );
}

export function MoneyPlanSummary({ state, onEdit, onSchedule }) {
  const id = useId();
  const result = calculateMoneyPlan(state.moneyPlan, state.demoDate);
  const plan = state.moneyPlan;
  return (
    <section className="daily-plan" aria-labelledby={`${id}-heading`}>
      <div className="daily-plan-heading">
        <div>
          <p className="eyebrow">A LITTLE EVERYDAY CLARITY</p>
          <h2 id={`${id}-heading`}>Until your next income.</h2>
        </div>
        <button type="button" className="text-button" onClick={onEdit}>
          {plan === undefined ? "Make a money plan" : "Review money plan"}
        </button>
      </div>
      <p className="caption">
        Separate advisory inputs, not bank verified. This is a planning
        estimate, not confirmation of what you can afford or a saving
        recommendation.
      </p>
      {!result ? (
        <p className="muted">
          Enter what is available, what is still due and a cushion. No amounts
          are assumed, and nothing changes your spending balance or savings.
        </p>
      ) : result.error ? (
        <p className="note warning">{result.error} No estimate is shown.</p>
      ) : (
        <>
          <p className="daily-plan-estimate">
            {result.expired ? (
              <strong>Time for a fresh plan.</strong>
            ) : result.stale ? (
              <strong>Reconfirm your available money.</strong>
            ) : result.shortfall > 0 ? (
              <strong>{money(result.shortfall)} planning shortfall</strong>
            ) : (
              <>
                <strong>{money(result.dailyAllowance)}</strong> / day as a
                planning estimate
              </>
            )}
            <span className="caption">
              {result.days} days to expected income on {plan.nextIncome}. Income
              is not included in your available amount.
            </span>
          </p>
          <PlanWarnings result={result} asOf={plan.asOf} />
          <PlanBreakdown result={result} />
          {result.includedCommitments.length > 0 && (
            <div className="daily-plan-next">
              <h3>Next up, including overdue</h3>
              <ul>
                {result.includedCommitments.slice(0, 2).map((entry) => (
                  <li key={entry.id}>
                    <span>
                      {entry.name} <small>due {entry.dueDate}</small>
                      {entry.dueDate < state.demoDate && (
                        <small> (overdue)</small>
                      )}
                    </span>
                    <strong>{money(entry.amount)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.excludedCommitments.length > 0 && (
            <p className="caption">
              {result.excludedCommitments.length} later commitment(s) excluded
              from this horizon. Review the plan to see them.
            </p>
          )}
        </>
      )}
      <div className="daily-plan-schedule">
        <p className="caption">
          Demo schedule: {state.schedule?.enabled ? "enabled" : "off"}.
          {state.paused ? " Saving is paused." : " Saving is not paused."} These
          settings are independent of this plan; no savings are scheduled here.
        </p>
        <button type="button" className="text-button" onClick={onSchedule}>
          Review schedule
        </button>
      </div>
    </section>
  );
}

// Content only: the caller supplies Modal and persists onSave(plan), not state.
export function MoneyPlanForm({ state, onSave, onCancel }) {
  const id = useId();
  const [draft, setDraft] = useState(() => {
    const plan = isValidMoneyPlanState(state) ? state.moneyPlan : undefined;
    return {
      asOf: plan?.asOf ?? state.demoDate,
      nextIncome: plan?.nextIncome ?? "",
      available: plan ? String(plan.available / 100) : "",
      essentials: plan ? String(plan.essentials / 100) : "",
      cushion: plan ? String(plan.cushion / 100) : "",
      commitments:
        plan?.commitments.map((entry) => ({
          ...entry,
          amount: String(entry.amount / 100),
        })) ?? [],
    };
  });
  const [error, setError] = useState("");
  const plan = {
    ...draft,
    available: parseMoney(draft.available),
    essentials: parseMoney(draft.essentials),
    cushion: parseMoney(draft.cushion),
    commitments: draft.commitments.map((entry) => ({
      ...entry,
      name: entry.name.trim(),
      amount: parseMoney(entry.amount),
    })),
  };
  const result = calculateMoneyPlan(plan, state.demoDate);
  const valid = !result.error;
  const update = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  };
  const updateCommitment = (entryId, key, value) => {
    setDraft((current) => ({
      ...current,
      commitments: current.commitments.map((entry) =>
        entry.id === entryId ? { ...entry, [key]: value } : entry,
      ),
    }));
    setError("");
  };
  return (
    <form
      className="money-plan-form"
      noValidate
      aria-describedby={`${id}-instructions`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) {
          setError(
            "Use real calendar dates, with income after the as-of date and the as-of date no later than the demo date. Fill every amount (zero is allowed), with at most two decimals. Each amount and total planned outgoings must be at most Rs 1 crore. Give each commitment a name of 1-80 characters and a valid due date.",
          );
          return;
        }
        if (result.expired) {
          setError(
            "Choose a next income date after the demo date to save a current plan.",
          );
          return;
        }
        onSave(plan);
      }}
    >
      <p className="note" id={`${id}-instructions`}>
        Separate advisory inputs, not bank verified. Enter amounts in rupees,
        including zero where appropriate. Nothing is taken from your bank,
        spending balance or savings. Expected income is a date, not money added.
        Demo date: {state.demoDate}.
      </p>
      <div className="form-grid">
        {[
          ["asOf", "Available amount as of"],
          ["nextIncome", "Next expected income date"],
        ].map(([key, label]) => (
          <label className="field" key={key}>
            <span>{label}</span>
            <input
              type="date"
              name={key}
              required
              value={draft[key]}
              onChange={(event) => update(key, event.target.value)}
            />
          </label>
        ))}
      </div>
      {[
        ["available", "Available amount (Rs, entered by you)"],
        ["essentials", "Everyday essentials until income (Rs)"],
        ["cushion", "Cushion to leave untouched (Rs)"],
      ].map(([key, label]) => (
        <label className="field" key={key}>
          <span>{label}</span>
          <input
            name={key}
            inputMode="decimal"
            autoComplete="off"
            required
            value={draft[key]}
            onChange={(event) => update(key, event.target.value)}
          />
        </label>
      ))}
      <h3>Unpaid commitments</h3>
      <p className="caption">
        Avoid counting essentials twice. All entered commitments are unpaid,
        including older overdue bills. Bills due on the income date are included
        conservatively; later bills are shown but excluded. Maximum 20 entries;
        total essentials, cushion and all commitments: Rs 1 crore.
      </p>
      {draft.commitments.map((entry, index) => (
        <fieldset className="money-plan-commitment" key={entry.id}>
          <legend>Commitment {index + 1}</legend>
          <label className="field">
            <span>Name</span>
            <input
              name={`commitments.${index}.name`}
              value={entry.name}
              maxLength={80}
              autoComplete="off"
              required
              onChange={(event) =>
                updateCommitment(entry.id, "name", event.target.value)
              }
            />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Amount (Rs)</span>
              <input
                name={`commitments.${index}.amount`}
                inputMode="decimal"
                autoComplete="off"
                required
                value={entry.amount}
                onChange={(event) =>
                  updateCommitment(entry.id, "amount", event.target.value)
                }
              />
            </label>
            <label className="field">
              <span>Due date</span>
              <input
                type="date"
                name={`commitments.${index}.dueDate`}
                required
                value={entry.dueDate}
                onChange={(event) =>
                  updateCommitment(entry.id, "dueDate", event.target.value)
                }
              />
            </label>
          </div>
          <button
            type="button"
            className="text-button"
            aria-label={`Remove commitment ${index + 1}${entry.name ? `: ${entry.name}` : ""}`}
            onClick={() =>
              update(
                "commitments",
                draft.commitments.filter((item) => item.id !== entry.id),
              )
            }
          >
            Remove
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="button secondary"
        disabled={draft.commitments.length >= 20}
        onClick={() => {
          if (draft.commitments.length >= 20) return;
          update("commitments", [
            ...draft.commitments,
            { id: crypto.randomUUID(), name: "", amount: "", dueDate: "" },
          ]);
        }}
      >
        Add commitment
      </button>
      <section
        className="money-plan-review"
        aria-label="Live planning breakdown"
        aria-live="polite"
      >
        <h3>Review your plan</h3>
        {!valid ? (
          <p className="caption">
            Complete valid dates, amounts and commitment names to see the
            breakdown. No draft has been saved.
          </p>
        ) : (
          <>
            <PlanBreakdown result={result} />
            <p>
              {result.expired || result.stale
                ? "Daily estimate unavailable until you refresh the plan's amount and as-of date."
                : `${money(result.dailyAllowance)} / day over ${result.days} days, rounded down to the paise.`}
            </p>
            <PlanWarnings result={result} asOf={plan.asOf} />
            {result.excludedCommitments.length > 0 && (
              <>
                <h3>Later, not included</h3>
                <ul className="money-plan-later">
                  {result.excludedCommitments.map((entry) => (
                    <li key={entry.id}>
                      {entry.name}: {money(entry.amount)}, due {entry.dueDate}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="caption">
              An estimate for financial planning only, not confirmation of
              affordability. No automatic saving is recommended or created.
            </p>
          </>
        )}
      </section>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button">
          Save money plan
        </button>
      </div>
    </form>
  );
}
