
import type { Loan } from './data';
import { summary } from './finance';
import { readTerms } from './terms';
import { readBankConditions } from './bankConditions';

export const analyzeRisk = (
  loan: Loan,
  amount: number,
  months: number
) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Invalid amount');
  }

  if (!Number.isInteger(months) || months <= 0) {
    throw new Error('Invalid period');
  }

  if (
    amount > loan.maxAmount ||
    months > loan.deadlineMonths
  ) {
    throw new Error('Outside published loan limits');
  }

  const conditions = readBankConditions(loan);
  const terms = readTerms(loan);

  const fixed =
    conditions.rateType === 'Фиксна';

  const variable =
    conditions.rateType === 'Варијабилна';

  const combined =
    conditions.rateType === 'Комбинирана';

  const protectedMonths = fixed
    ? months
    : variable
      ? 0
      : combined && conditions.fixedMonths !== null
        ? Math.min(conditions.fixedMonths, months)
        : null;

  const exposedMonths =
    protectedMonths === null
      ? null
      : months - protectedMonths;

  const complete =
    fixed ||
    variable ||
    (
      combined &&
      protectedMonths !== null &&
      (
        protectedMonths === months ||
        (
          !conditions.incomplete &&
          conditions.laterRate !== null
        )
      )
    );

  const result = complete
    ? summary(amount, months, terms)
    : null;

  const paymentChange =
    result?.laterMonthly != null
      ? result.laterMonthly - result.monthly
      : null;

  const rateChange =
    conditions.laterRate !== null &&
    exposedMonths !== null &&
    exposedMonths > 0
      ? conditions.laterRate - conditions.initialRate
      : null;

  return {
    ...conditions,

    protectedMonths,
    exposedMonths,

    protectionPercent:
      protectedMonths === null
        ? null
        : protectedMonths / months * 100,

    initialMonthly:
      result?.monthly ?? null,

    futureMonthly:
      result?.laterMonthly ?? null,

    paymentChange,
    rateChange,

    estimatedTotal:
      result?.total ?? null,

    uncertain: !complete
  };
};

export const compareRisk = (
  loanA: Loan,
  loanB: Loan,
  amount: number,
  months: number
) => {
  if (
    loanA.currencyDescription !==
    loanB.currencyDescription
  ) {
    throw new Error('Currencies must match');
  }

  const A = analyzeRisk(loanA, amount, months);
  const B = analyzeRisk(loanB, amount, months);

  const protectionDifference =
    A.protectedMonths !== null &&
    B.protectedMonths !== null
      ? Math.abs(
          A.protectedMonths - B.protectedMonths
        )
      : null;

  const moreStable =
    A.protectedMonths === null ||
    B.protectedMonths === null
      ? 'unknown'
      : A.protectedMonths === B.protectedMonths
        ? 'equal'
        : A.protectedMonths > B.protectedMonths
          ? 'A'
          : 'B';

  return {
    A,
    B,
    protectionDifference,
    moreStable
  };
};
