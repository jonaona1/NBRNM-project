import type { Deposit, Loan } from './data';
import { summary } from './finance';
import { byTotalCost, isBullet, needsDeposit, readTerms } from './terms';

export type Goal = 'home' | 'car' | 'personal' | 'green' | 'pension';
const GOALS: Record<Goal, (l: Loan) => boolean> = {
  home: (l) => l.loanTypeDescription === 'Станбени',
  car: (l) => l.loanTypeDescription === 'Потрошувачки-наменски' && /автомобил|возил/i.test(l.additionalData ?? ''),
  personal: (l) => l.loanTypeDescription === 'Потрошувачки-ненаменски',
  green: (l) => l.loanTypeDescription === 'Потрошувачки-наменски' && /зелен|енерг|ефикасност|PotKredEnerg|zelen/i.test(`${l.additionalData} ${l.urlLoan}`) && !/автомобил|возил/i.test(l.additionalData ?? ''),
  pension: (l) => l.loanTypeDescription === 'Потрошувачки-пензионери',
};

/** Some promotions stay in the data after their end date ("до 31.08.2026"). */
export const isExpired = (text: string | null, today = new Date()) => {
  const ends = [...(text ?? '').matchAll(/(?:важност|период)\s+до\s+(\d{2})\.(\d{2})\.(\d{4})/gi)].map((m) => new Date(+m[3], +m[2] - 1, +m[1], 23, 59));
  return ends.length > 0 && ends.every((d) => d < today);
};
const onePerBank = <T extends { bankDescription: string }>(list: T[]) => list.filter((x, i) => list.findIndex((y) => y.bankDescription === x.bankDescription) === i);

export type LoanNeed = { goal: Goal; cur: string; amount: number; months: number; salary: boolean; budget: number };
/** Best offer per bank, cheapest published total cost rate first. */
export const matchLoans = (loans: Loan[], n: LoanNeed, limit = 3) => {
  const fit = loans
    .filter((l) => GOALS[n.goal](l) && l.currencyDescription === n.cur && l.maxAmount >= n.amount && l.deadlineMonths >= n.months && (n.salary || l.incomeTypeDescription === 'Друга банка') && !isBullet(l) && !needsDeposit(l) && !isExpired(l.additionalData))
    .sort(byTotalCost)
    .map((loan) => { const s = summary(n.amount, n.months, readTerms(loan)); return { loan, bankDescription: loan.bankDescription, ...s, highest: Math.max(s.monthly, s.laterMonthly ?? 0) }; });
  const within = n.budget > 0 ? fit.filter((x) => x.highest <= n.budget) : fit;
  const over = within.length === 0 && fit.length > 0;
  const list = over ? [...fit].sort((a, b) => a.highest - b.highest) : within;
  return { over, offers: onePerBank(list).slice(0, limit) };
};

// Banks rarely offer exactly 12 or 24 months, so each choice covers the nearby terms.
export const SAVE_TERMS: Record<number, [number, number]> = { 6: [6, 9], 12: [12, 15], 24: [24, 30], 36: [36, 37], 60: [48, 60] };
const SPECIAL = /детск|деца|малолетни|до 18 години|Јуниор|ИНВЕСТИЦИСКИ ПАР|Инвестициски|vibe/i;
export const salaryOnly = (d: Deposit) => /плата\/пензија/i.test(d.additionalData ?? '');
export const matchDeposits = (deposits: Deposit[], n: { cur: string; amount: number; months: number; salary: boolean }, limit = 3) => {
  const [lo, hi] = SAVE_TERMS[n.months];
  // For deposits, maxAmount is really the minimum.
  const fit = deposits.filter((d) => d.currencyDescription === n.cur && !d.isSightDeposit && d.deadlineMonths >= lo && d.deadlineMonths <= hi && d.maxAmount <= n.amount && (n.salary || !salaryOnly(d)) && !SPECIAL.test(`${d.additionalData} ${d.urlDeposit}`) && !isExpired(d.additionalData));
  return onePerBank(fit.sort((a, b) => b.nominalInterestRate - a.nominalInterestRate || a.deadlineMonths - b.deadlineMonths)).slice(0, limit);
};
