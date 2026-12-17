
import { compareFinancial } from './comparison';
import type { Terms } from './finance';

export type TimeResult = {
  months: number;
  totalA: number;
  totalB: number;
  monthlyA: number;
  monthlyB: number;
  difference: number;
  winner: 'A' | 'B' | 'equal';
};

export const compareOverTime = (
  amount: number,
  maxMonths: number,
  termsA: Terms,
  termsB: Terms,
  /** Optional: a different one-time fee for each loan length (e.g. estimated from SVT). */
  feesAt?: (months: number) => { A: number; B: number }
) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Invalid loan amount');
  }

  if (!Number.isInteger(maxMonths) || maxMonths <= 0) {
    throw new Error('Invalid repayment period');
  }

  const results: TimeResult[] = [];

  // Recalculate the loan for every repayment period
  for (let months = 1; months <= maxMonths; months++) {
    const fees = feesAt?.(months);
    const result = compareFinancial(
      amount,
      months,
      fees ? { ...termsA, fee: fees.A } : termsA,
      fees ? { ...termsB, fee: fees.B } : termsB
    );

    results.push({
      months,
      totalA: result.A.total,
      totalB: result.B.total,
      monthlyA: result.A.monthly,
      monthlyB: result.B.monthly,
      difference: result.difference,
      winner: result.winner
    });
  }

  // Identify when the cheaper bank changes
  const switches: {
    month: number;
    from: 'A' | 'B';
    to: 'A' | 'B';
  }[] = [];

  let previousWinner: 'A' | 'B' | null = null;

  for (const result of results) {
    if (result.winner === 'equal') continue;

    if (
      previousWinner !== null &&
      previousWinner !== result.winner
    ) {
      switches.push({
        month: result.months,
        from: previousWinner,
        to: result.winner
      });
    }

    previousWinner = result.winner;
  }

  // Select useful periods for the interface
  const periods = [
    12, 24, 36, 60, 84,
    120, 180, 240, 300, 360,
    maxMonths,
    ...switches.map(s => s.month)
  ];

  const displayPeriods = [...new Set(periods)]
    .filter(m => m > 0 && m <= maxMonths)
    .sort((a, b) => a - b);

  const selectedResults = results.filter(
    r => displayPeriods.includes(r.months)
  );

  return {
    results,
    selectedResults,
    switches
  };
};
