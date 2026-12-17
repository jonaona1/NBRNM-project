
import { summary, Terms } from './finance';

export const compareFinancial = (
  amount: number,
  months: number,
  termsA: Terms,
  termsB: Terms
) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Invalid loan amount');
  }

  if (!Number.isInteger(months) || months <= 0) {
    throw new Error('Invalid repayment period');
  }

  for (const terms of [termsA, termsB]) {
    const values = [
      terms.rate,
      terms.laterRate ?? 0,
      terms.fee ?? 0
    ];

    if (values.some(n => !Number.isFinite(n) || n < 0)) {
      throw new Error('Invalid interest rate or fee');
    }

    if (
      terms.fixedMonths !== undefined &&
      (!Number.isInteger(terms.fixedMonths) ||
        terms.fixedMonths <= 0)
    ) {
      throw new Error('Invalid fixed interest period');
    }
  }

  const A = summary(amount, months, termsA);
  const B = summary(amount, months, termsB);

  const feeA = termsA.fee ?? 0;
  const feeB = termsB.fee ?? 0;

  const difference = Math.abs(A.total - B.total);

  const winner: 'A' | 'B' | 'equal' =
  difference < 1
    ? 'equal'
    : A.total < B.total
      ? 'A'
      : 'B';

  return {
    A: {
      ...A,
      interest: A.total - amount - feeA,
      fee: feeA
    },
    B: {
      ...B,
      interest: B.total - amount - feeB,
      fee: feeB
    },
    difference,
    winner
  };
};
