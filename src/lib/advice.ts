// "Which offer is best for me?" All rules of the Comparison page, without any UI.
import type { Deposit, Loan } from './data';
import { rateKnown } from './eligibility';
import { depositInterest, payoff, summary, Terms } from './finance';
import { isExpired } from './match';
import { Item, Kind } from './select';
import { isBullet, needsDeposit, readTerms } from './terms';

/** Offers closer than this are called "almost the same": the costs we can't see could change the order. */
export const NEAR = 0.05;
/** Up to this much worse than the best is "a little more", above it "much more". */
export const FAR = 0.2;

/** The monthly-compounded yearly rate that gives this SVT (SVT is an effective yearly rate). */
const nominalOf = (svt: number) => (Math.pow(1 + svt / 100, 1 / 12) - 1) * 1200;

/**
 * The loan's terms with the bank's other costs included. SVT is the official yearly cost with fees and required
 * insurance, and banks work it out from the starting rate. So the gap between SVT and the starting rate is added for
 * the whole loan, and the published later rate is added after the fixed years. With one rate for the whole loan
 * the order is therefore exactly the order of the SVT.
 */
export const allInTerms = (loan: Loan): Terms => {
  const t = readTerms(loan);
  const extra = Math.max(0, nominalOf(loan.totalCostRate) - t.rate);
  return { rate: t.rate + extra, fixedMonths: t.fixedMonths, laterRate: t.laterRate == null ? undefined : t.laterRate + extra };
};

/** A fair total needs the rate for the whole loan, and no own deposit or single payment at the end. */
export const comparable = (l: Loan) => rateKnown(l) && !needsDeposit(l) && !isBullet(l);
export type WhyNot = 'own' | 'variable' | 'unknown';
export const whyNotRanked = (l: Loan): WhyNot => (needsDeposit(l) || isBullet(l) ? 'own' : l.interesetRateTypeDescription === 'Варијабилна' ? 'variable' : 'unknown');

/** What the loan costs above the borrowed amount when all that is left is paid off at `atMonth` (the full term = no fee). */
export const loanCost = (loan: Loan, amount: number, months: number, atMonth: number, feePct: number) =>
  payoff(amount, months, allInTerms(loan), atMonth, { kind: 'pct', value: feePct }).total - amount;

/** The payment to the bank at its own rate, without the other costs: at the start, and after the rate changes. */
export const payments = (loan: Loan, amount: number, months: number) => {
  const s = summary(amount, months, readTerms(loan));
  return { first: s.monthly, later: s.laterMonthly };
};

/** One offer per bank: one that can be ranked if the bank has it, and of those the cheapest (deposits: the best paid). */
export const bestPerBank = (kind: Kind, items: Item[]) => {
  const better = (a: Item, b: Item) => kind === 'loan'
    ? Number(comparable(a as Loan)) - Number(comparable(b as Loan)) || (b as Loan).totalCostRate - (a as Loan).totalCostRate
    : a.nominalInterestRate - b.nominalInterestRate;
  const best = new Map<string, Item>();
  for (const x of items) {
    if (isExpired(x.additionalData) || (kind === 'loan' && (needsDeposit(x as Loan) || isBullet(x as Loan)))) continue;
    const now = best.get(x.bankDescription);
    if (!now || better(x, now) > 0) best.set(x.bankDescription, x);
  }
  return [...best.values()];
};

export type Row<T> = { item: T; value: number; /** Distance from the best, 0 = best */ gap: number };
/** Best first. `higher` = more is better (deposits). */
export const rank = <T,>(items: T[], value: (x: T) => number, higher = false): Row<T>[] => {
  const rows = items.map((item) => ({ item, value: value(item), gap: 0 })).sort((a, b) => (higher ? b.value - a.value : a.value - b.value));
  const best = rows[0]?.value ?? 0;
  return rows.map((r) => ({ ...r, gap: best > 0 ? Math.abs(r.value - best) / best : r.value === best ? 0 : 1 }));
};

/** Interest for the chosen period, before tax. The same length for every offer, so 12 and 13 months compare fairly. */
export const depositGain = (d: Deposit, amount: number, months: number) => depositInterest(amount, d.nominalInterestRate, months);
