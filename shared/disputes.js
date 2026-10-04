import { addDays, diffDays } from "./dates.js";

// RBI circular on Turn Around Time for failed transactions (DPSS.CO.PD No.629/02.01.014/2019-20,
// 20 Sept 2019): for UPI/IMPS where the customer's account is debited but the beneficiary is not
// credited, auto-reversal is due by T+1 (T = calendar date of the transaction). After that the
// bank owes ₹100 per day of delay, without the customer having to claim it.
export const COMPENSATION_PER_DAY = 100_00;

export function disputeStatus(payment, today) {
  const t = payment.date;
  const deadline = addDays(t, 1);
  const resolvedOn = payment.refund_date ?? null;
  const endDay = resolvedOn ?? today;
  const lateDays = Math.max(0, diffDays(endDay, deadline));
  const age = diffDays(today, t);
  let step = 0;
  if (!resolvedOn) {
    if (age >= 30) step = 3;
    else if (age >= 2) step = 2;
    else if (age >= 1) step = 1;
  }
  return {
    deadline,
    resolved: Boolean(resolvedOn),
    lateDays,
    compensationDue: lateDays * COMPENSATION_PER_DAY,
    withinTat: !resolvedOn && today <= deadline,
    step,
  };
}

export const ESCALATION = [
  {
    title: "Wait for auto-reversal",
    body: "Most failed UPI debits reverse on their own by the next day. Keep the UTR / reference number handy.",
  },
  {
    title: "Raise it in the UPI app you paid with",
    body: "Open the transaction and choose Help / Raise dispute. This creates a ticket with your bank through NPCI's system.",
  },
  {
    title: "Complain to your bank and NPCI",
    body: "Write to your bank's grievance desk with the UTR, and file at NPCI's UPI dispute redressal page. Ask for the ₹100/day compensation the RBI rule requires.",
  },
  {
    title: "Escalate to the RBI Ombudsman",
    body: "If the bank hasn't resolved it within 30 days of your complaint, file free at cms.rbi.org.in under the Integrated Ombudsman Scheme.",
  },
];
