// All loan and deposit maths lives here. Results are estimates.
import type { Loan } from './data';
import { readTerms } from './terms';
export type Terms = { rate: number; fixedMonths?: number; laterRate?: number; fee?: number };
export type Point = { month: number; balance: number; paid: number };

/** Equal monthly payment (annuity). rate is yearly %, e.g. 5.5 */
export const payment = (amount: number, rate: number, months: number) => {
  const m = rate / 1200;
  return m === 0 ? amount / months : (amount * m) / (1 - Math.pow(1 + m, -months));
};

/** Month-by-month plan. If the rate changes, the payment is recalculated for the months left. */
export const schedule = (amount: number, months: number, t: Terms): Point[] => {
  let balance = amount;
  let paid = t.fee ?? 0;
  const out: Point[] = [{ month: 0, balance, paid }];
  let rate = t.rate;
  let p = payment(amount, rate, months);
  for (let i = 1; i <= months; i++) {
    if (t.fixedMonths && t.laterRate != null && i === t.fixedMonths + 1) {
      rate = t.laterRate;
      p = payment(balance, rate, months - i + 1);
    }
    const interest = (balance * rate) / 1200;
    balance = i === months ? 0 : balance + interest - p;
    paid += p;
    out.push({ month: i, balance, paid });
  }
  return out;
};

export const summary = (amount: number, months: number, t: Terms) => {
  const plan = schedule(amount, months, t);
  const total = plan[months].paid;
  const change = t.fixedMonths && t.laterRate != null && t.fixedMonths < months ? t.fixedMonths : 0;
  return {
    plan,
    monthly: plan[1].paid - plan[0].paid,
    laterMonthly: change ? plan[change + 1].paid - plan[change].paid : undefined,
    total,
    cost: total - amount,
  };
};

/** How far ahead B is compared with A each month. Negative = B has cost more so far. */
export const lead = (a: Point[], b: Point[]) => a.map((p, i) => p.paid - b[i].paid);

/** Month from which the line stays on its final side, if it ever changed side. */
export const crossover = (line: number[]): number | null => {
  const end = Math.sign(Math.round(line[line.length - 1]));
  if (!end) return null;
  for (let i = line.length - 1; i > 0; i--) if (Math.sign(Math.round(line[i])) === -end) return i + 1;
  return null;
};

/** Simple interest, before tax. */
export const depositInterest = (amount: number, rate: number, months: number) => (amount * rate * months) / 1200;

export type EarlyFee = { kind: 'pct' | 'fixed'; value: number };
/**
 * Pay the same loan normally until `atMonth`, then pay off what is left in one go.
 * The fee is a % of the remaining debt or a fixed amount. Results are estimates.
 */
export const payoff = (amount: number, months: number, t: Terms, atMonth: number, fee: EarlyFee = { kind: 'pct', value: 0 }) => {
  const full = summary(amount, months, t);
  const at = Math.max(0, Math.min(months, Math.round(atMonth)));
  const paidSoFar = full.plan[at].paid;
  const left = at === months ? 0 : full.plan[at].balance;
  const feeAmount = left <= 0 ? 0 : fee.kind === 'pct' ? (left * Math.max(0, fee.value)) / 100 : Math.max(0, fee.value);
  const total = paidSoFar + left + feeAmount;
  const interestSaved = full.total - (paidSoFar + left);
  return {
    full, at, paidSoFar, left, feeAmount, total, interestSaved,
    net: full.total - total,
    /** Debt left each month: same as the plan until payoff, then zero. */
    balances: full.plan.map((p) => (p.month < at ? p.balance : 0)),
  };
};

/**
 * Estimated extra costs hidden in the published total cost rate (SVT), as one upfront amount.
 * SVT is an effective yearly rate: with no costs at all, 6% nominal already gives 6.17%.
 * We find the upfront cost that, with the planned payments, gives exactly the published SVT.
 * It can include insurance and recurring charges, so it is an estimate, not the bank's fee.
 */
export const feeFromSvt = (amount: number, months: number, t: Terms, svt: number) => {
  if (!(amount > 0) || !(months > 0) || !Number.isFinite(svt) || svt <= 0) return 0;
  const plan = schedule(amount, months, { ...t, fee: 0 });
  const j = Math.pow(1 + svt / 100, 1 / 12) - 1;
  let pv = 0;
  for (let i = 1; i <= months; i++) pv += (plan[i].paid - plan[i - 1].paid) / Math.pow(1 + j, i);
  return Math.max(0, amount - pv);
};

/**
 * One-time upfront cost F hidden in an offer's published SVT, for a loan of `months`.
 * SVT is an effective yearly rate, so the monthly rate is j = (1 + SVT/100)^(1/12) - 1.
 * F is the cost for which you get (amount - F) today and pay the planned instalments (with readTerms'
 * rate change), and those cash flows have exactly the published SVT. Found by bisection on F:
 * the value of the flows at j falls as F grows, and is zero at the answer.
 * Returns 0 when the SVT is not above the nominal rate's own effective rate, or there is no answer.
 */
export const estimateFee = (loan: Loan, amount: number, months: number) => {
  const svt = loan.totalCostRate;
  if (!(amount > 0) || !(months > 0) || !Number.isFinite(svt) || svt <= 0) return 0;
  const t = readTerms(loan);
  const plan = schedule(amount, months, { ...t, fee: 0 });
  const j = Math.pow(1 + svt / 100, 1 / 12) - 1;
  let pv = 0;
  for (let i = 1; i <= months; i++) pv += (plan[i].paid - plan[i - 1].paid) / Math.pow(1 + j, i);
  const value = (fee: number) => amount - fee - pv; // value of the flows at the SVT rate
  if (value(0) <= 0) return 0; // SVT at or below the nominal rate: no hidden costs
  let lo = 0, hi = amount;
  for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; value(mid) > 0 ? (lo = mid) : (hi = mid); }
  return (lo + hi) / 2;
};
