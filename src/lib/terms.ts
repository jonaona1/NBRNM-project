import type { Loan } from './data';
import type { Terms } from './finance';

const WORDS: Record<string, number> = { две: 2, три: 3, пет: 5 };
const num = (s: string) => Number(s.replace(',', '.'));
const YEARS = [/првите\s+(\d+|две|три|пет)\s+годин/i, /\((\d+)\s*год\.?\)/i, /фиксна каматна стапка-\s*(\d+)\s*години/i];
const LATER = [
  /(\d+[.,]\d+)%\s*\([^)]*\)\s*(?:годишна,\s*)?променлива/i,
  /Варијабилна каматна стапка\s+(\d+[.,]\d+)%/i,
  /(\d+[.,]\d+)%\s*променлива/i,
  /Потоа променлива(?: стапка)?\s+(\d+[.,]\d+)%/i,
  /односно\s+(\d+[.,]\d+)%\s*(?:фиксна|променлива)/i,
];
const first = (list: RegExp[], text: string) => list.map((r) => text.match(r)?.[1]).find(Boolean);

/**
 * The API has no field for "the rate changes after X years", but many banks write it in additionalData.
 * We read it from the text. `incomplete` = the rate does change, but we could not read when or to what.
 */
export const readTerms = (loan: Loan): Terms & { incomplete: boolean } => {
  const text = loan.additionalData ?? '';

  const base = { rate: loan.nominalInterestRate };


  // Recognize offers with alternative fixed periods
  // followed by a published variable rate.

  const options = [...text.matchAll(
    /(\d+(?:[.,]\d+)?)%\s*(?:фиксна каматна стапка\s*)?за првите\s+(\d+)\s+години/gi
  )];

  const selectedOption = options.find(
    option => Math.abs(
      num(option[1]) - base.rate
    ) < 0.000001
  );

  const variableRate = text.match(
    /за останатиот период\s*\((\d+(?:[.,]\d+)?)%\)/i
  );

  const minimumRate = text.match(
    /не пониско од\s*(\d+(?:[.,]\d+)?)%/i
  );

  if (selectedOption && variableRate) {
    const laterRate = num(variableRate[1]);
    const floor = minimumRate
      ? num(minimumRate[1])
      : 0;

    return {
      ...base,
      fixedMonths: Number(selectedOption[2]) * 12,
      laterRate: Math.max(laterRate, floor),
      incomplete: false
    };
  }


  if (loan.interesetRateTypeDescription === 'Варијабилна') return { ...base, incomplete: false };
  const y = first(YEARS, text);
  const r = first(LATER, text);
  const laterRate = r ? num(r) : undefined;
  if (y && laterRate != null && laterRate >= base.rate)
    return { ...base, fixedMonths: (WORDS[y.toLowerCase()] ?? Number(y)) * 12, laterRate, incomplete: false };
  return { ...base, incomplete: loan.interesetRateTypeDescription === 'Комбинирана' && !/за цел период/i.test(text) };
};

/** Loans where only interest is paid monthly and the whole amount is due at the end. */
export const isBullet = (loan: Loan) => /еднократно доспевање на главница/i.test(loan.additionalData ?? '');

/** Cheap-looking loans that only work if you lock your own money in the bank. */
export const needsDeposit = (loan: Loan) => /обезбед\S*(?:\s*[-–]\s*|\s+)?(?:со\s+)?(?:депозит|залог на наменска сметка)/i.test(loan.additionalData ?? '');

/** Cheapest total cost first, with deposit-backed loans after all others. */
export const byTotalCost = (a: Loan, b: Loan) => Number(needsDeposit(a)) - Number(needsDeposit(b)) || a.totalCostRate - b.totalCostRate;
