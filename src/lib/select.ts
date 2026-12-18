// Rules for "My list": which offers can be chosen together, and which fit the amount. No UI here.
import type { Deposit, Loan } from './data';

export type Kind = 'loan' | 'deposit';
export type Item = Loan | Deposit;
export const MAX_SELECTED = 6;
export const MIN_SELECTED = 2;
/** Used only to check limits when no currency is chosen; the denar is pegged to the euro at about this rate. */
const MKD_PER_EUR = 61.5;
const HOUSING = 'Станбени';

export const idOf = (kind: Kind, x: Item) => (kind === 'loan' ? (x as Loan).loanId : (x as Deposit).depozitId);

/** Banks call the same deposit 12 or 13 months, 24 or 25, 36 or 37: one month more counts as the same period. */
export const periodOf = (months: number) => (months === 13 || months === 25 || months === 37 ? months - 1 : months);
/** Can the loan last this many years? Many banks stop one month short of a full year (95 months), which counts as 8 years. */
export const fitsYears = (x: Item, years: number) => x.deadlineMonths >= years * 12 - 1;
/** The longest whole number of years for a loan. */
export const yearsOf = (months: number) => Math.floor((months + 1) / 12);

/** Only similar offers can be compared. Loans: same type and currency. Deposits: same currency and period. */
export const groupOf = (kind: Kind, x: Item) =>
  kind === 'loan' ? `${(x as Loan).loanTypeDescription}|${x.currencyDescription}` : `${x.currencyDescription}|${periodOf(x.deadlineMonths)}`;

/**
 * Does the offer fit the amount? For loans maxAmount is the most you can borrow; for deposits the same field is the least you can save.
 * `cur` is the currency of the amount, empty when "All" is chosen: then the amount is in denars.
 */
export const fitsAmount = (kind: Kind, x: Item, amount: number, cur: string) => {
  let limit = x.maxAmount;
  if (!cur) {
    if (x.currencyDescription === 'ЕУР') limit *= MKD_PER_EUR;
    else if (x.currencyDescription !== 'МКД') return true; // no rate for other currencies: don't hide them
  }
  return kind === 'loan' ? amount <= limit : amount >= limit;
};

/** The same money in the other currency, rounded to a tidy number. Other currencies are left as they are. */
export const convert = (amount: number, from: string, to: string) =>
  from === 'МКД' && to === 'ЕУР' ? Math.max(100, Math.round(amount / MKD_PER_EUR / 100) * 100) : from === 'ЕУР' && to === 'МКД' ? Math.round((amount * MKD_PER_EUR) / 1000) * 1000 : amount;

/** A usual amount to start with, and three quick choices. */
export const amountsFor = (kind: Kind, cur: string, type = '') => {
  const mkd = !cur || cur === 'МКД';
  if (kind === 'deposit') return mkd ? { start: 100000, quick: [50000, 100000, 300000] } : { start: 5000, quick: [1000, 5000, 10000] };
  if (type === HOUSING) return mkd ? { start: 3000000, quick: [1500000, 3000000, 6000000] } : { start: 50000, quick: [30000, 50000, 100000] };
  return mkd ? { start: 300000, quick: [100000, 300000, 600000] } : { start: 5000, quick: [2000, 5000, 10000] };
};

/** What is already filled in when the search opens, so it can be used at once. */
export const usualYears = (type: string) => (type === HOUSING ? 20 : 5);
export const usualCurrency = (kind: Kind, type = '') => (kind === 'loan' && type === HOUSING ? 'ЕУР' : 'МКД');
export const startFilters = (kind: Kind): Record<string, string> => (kind === 'loan' ? { type: HOUSING, cur: 'ЕУР' } : { cur: 'МКД', per: '12' });

export type Refusal = 'max' | 'group' | null;
/** Why an offer can't be added to the chosen ones, or null when it can. */
export const refusal = (kind: Kind, chosen: Item[], x: Item): Refusal =>
  chosen.length && groupOf(kind, chosen[0]) !== groupOf(kind, x) ? 'group' : chosen.length >= MAX_SELECTED ? 'max' : null;
