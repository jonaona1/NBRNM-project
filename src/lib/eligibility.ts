import type { Loan } from './data';
import { isBullet, needsDeposit, readTerms } from './terms';

/** Over time compares only EUR and MKD loans. */
export const OVER_TIME_CURRENCIES = ['МКД', 'ЕУР'] as const;
export const isHousing = (type: string) => type === 'Станбени';
/** Shortest loan that is worth comparing over time: 10 years for housing, 3 for consumer and pensioner loans. */
export const minTermMonths = (type: string) => (isHousing(type) ? 120 : 36);
/** Loan lengths in the Over time table: housing 5, 10, 15, 20 years; the others 1, 3, 5, 7 years. */
export const tableMonths = (type: string) => (isHousing(type) ? [60, 120, 180, 240] : [12, 36, 60, 84]);

/**
 * The rate is known for the whole loan: fixed for the full term, a combined rate where we can read
 * how long it is fixed and what it becomes, or a combined rate fixed "for the whole period".
 * Variable rates have no published future rate, so they are never known.
 */
export const rateKnown = (loan: Loan) => {
  if (loan.interesetRateTypeDescription === 'Фиксна') return true;
  if (loan.interesetRateTypeDescription === 'Варијабилна') return false;
  const r = readTerms(loan);
  return !r.incomplete && (!!r.fixedMonths === (r.laterRate != null));
};

export type Need = { type: string; cur: string; amount: number };
export type Reason =
  | { kind: 'type' } | { kind: 'deposit' } | { kind: 'max'; max: number } | { kind: 'term'; years: number } | { kind: 'rate' };

/** Why a loan cannot be used in Over time, or null when it can. Checked in this order. */
export const whyNot = (l: Loan, n: Need): Reason | null => {
  if (l.loanTypeDescription !== n.type || l.currencyDescription !== n.cur || !(OVER_TIME_CURRENCIES as readonly string[]).includes(n.cur)) return { kind: 'type' };
  if (needsDeposit(l) || isBullet(l)) return { kind: 'deposit' };
  if (!(l.maxAmount >= n.amount)) return { kind: 'max', max: l.maxAmount };
  if (!(l.deadlineMonths >= minTermMonths(n.type))) return { kind: 'term', years: Math.floor(l.deadlineMonths / 12) };
  if (!rateKnown(l)) return { kind: 'rate' };
  return null;
};
export const eligible = (l: Loan, n: Need) => whyNot(l, n) === null;

/**
 * Why none of a bank's loans can be used: the reason of the offer that got furthest down the checks,
 * with the biggest amount or longest term among them.
 */
export const bankReason = (own: Loan[], n: Need): Reason => {
  const order = ['type', 'deposit', 'max', 'term', 'rate'];
  const reasons = own.map((l) => whyNot(l, n)).filter((r): r is Reason => r !== null);
  if (!reasons.length) return { kind: 'type' };
  const furthest = Math.max(...reasons.map((r) => order.indexOf(r.kind)));
  const same = reasons.filter((r) => order.indexOf(r.kind) === furthest);
  const top = same[0];
  if (top.kind === 'max') return { kind: 'max', max: Math.max(...same.map((r) => (r as { max: number }).max)) };
  if (top.kind === 'term') return { kind: 'term', years: Math.max(...same.map((r) => (r as { years: number }).years)) };
  return top;
};
