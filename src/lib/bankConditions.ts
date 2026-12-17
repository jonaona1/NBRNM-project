
import type { Loan } from './data';
import { readTerms } from './terms';

const parseNumber = (value: string) =>
  Number(value.replace(',', '.'));

const extractNumber = (
  text: string,
  patterns: RegExp[]
): number | null => {
  for (const pattern of patterns) {
    const match = text.match(pattern);

    if (match?.[1]) {
      const value = parseNumber(match[1]);

      if (Number.isFinite(value)) {
        return value;
      }
    }
  }

  return null;
};

export const readBankConditions = (loan: Loan) => {
  const text = loan.additionalData ?? '';
  const terms = readTerms(loan);

  // Minimum published interest rate
  const minimumRate = extractNumber(text, [
    /не\s+пониск[оа]\s+од\s+(\d+(?:[.,]\d+)?)\s*%/i,
    /минимум\s+(\d+(?:[.,]\d+)?)\s*%/i
  ]);

  // Reference interest rate
  const referenceRate =
    /еурибор|euribor/i.test(text)
      ? 'EURIBOR'
      : null;

  // Reference rate duration
  const referenceMonths = extractNumber(text, [
    /(\d+)\s*м(?:есечен|есечна)?\.?\s*(?:еурибор|euribor)/i
  ]);

  // Bank margin in percentage points
  const bankMargin = extractNumber(text, [
    /(\d+(?:[.,]\d+)?)\s*процентни\s+поени/i
  ]);

  // Published income requirement
  const incomeLimit = extractNumber(text, [
    /кредитна\s+способност\s*:?\s*до\s*(\d+(?:[.,]\d+)?)\s*%/i
  ]);

  // Insurance information
  const withoutInsurance =
    /без\s+(?:ризико\s+)?животно\s+осигурување/i.test(text);

  const withInsurance =
    /со\s+(?:ризико\s+)?животно\s+осигурување/i.test(text);

  const insuranceMentioned =
    /животно\s+осигурување/i.test(text);

  const lifeInsurance =
    withoutInsurance && withInsurance
      ? 'mentioned'
      : withoutInsurance
        ? 'without'
        : withInsurance
          ? 'with'
          : insuranceMentioned
            ? 'mentioned'
            : 'unknown';

  return {
    loanId: loan.loanId,
    bank: loan.bankDescription,
    currency: loan.currencyDescription,

    rateType: loan.interesetRateTypeDescription,

    initialRate: loan.nominalInterestRate,

    fixedMonths:
      loan.interesetRateTypeDescription === 'Фиксна'
        ? loan.deadlineMonths
        : terms.fixedMonths ?? null,

    laterRate: terms.laterRate ?? null,

    minimumRate,
    referenceRate,
    referenceMonths,
    bankMargin,

    incomeLimit,
    lifeInsurance,

    foreignExchangeClause:
      loan.foreignExchangeClause ?? null,

    secured:
      loan.isLoanSecured ?? null,

    salaryCondition:
      loan.incomeTypeDescription,

    totalCostRate:
      loan.totalCostRate,

    maxAmount:
      loan.maxAmount,

    deadlineMonths:
      loan.deadlineMonths,

    incomplete:
      terms.incomplete,

    originalConditions: text,

    officialUrl: loan.urlLoan,

    updatedAt: loan.timestamp
  };
};
