// The "traffic light": how an offer compares with the typical bank.
import type { Loan } from './data';
import { needsDeposit } from './terms';

export type Level = 'good' | 'mid' | 'high';
export const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Loans: lower is better, within 5% of typical is the middle. Deposits: higher is better, within 10% is the middle. */
export const loanLevel = (svt: number, typical: number): Level => (svt < typical * 0.95 ? 'good' : svt > typical * 1.05 ? 'high' : 'mid');
export const depositLevel = (rate: number, typical: number): Level => (rate > typical * 1.1 ? 'good' : rate < typical * 0.9 ? 'high' : 'mid');

/** Extra money paid back when the yearly total cost rate (SVT) is `svt`. */
export const extraCost = (amount: number, months: number, svt: number) => {
  const m = Math.pow(1 + svt / 100, 1 / 12) - 1;
  return m === 0 ? 0 : ((amount * m) / (1 - Math.pow(1 + m, -months))) * months - amount;
};

/** Typical total cost for a purpose and currency: the middle value of each bank's cheapest offer. */
export const typicalSvt = (loans: Loan[], like: Loan): number | null => {
  const best = new Map<string, number>();
  for (const l of loans) if (l.currencyDescription === like.currencyDescription && l.loanTypeDescription === like.loanTypeDescription && !needsDeposit(l)) best.set(l.bankDescription, Math.min(best.get(l.bankDescription) ?? Infinity, l.totalCostRate));
  return best.size >= 4 ? median([...best.values()]) : null;
};
