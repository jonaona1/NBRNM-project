import assert from 'node:assert';
import { compareFinancial } from './comparison';
import deposits from '../data/deposit.json';
import loans from '../data/loan.json';
import { crossover, lead, payment, schedule, summary } from './finance';
import { depositLevel, extraCost, loanLevel, median } from './level';
import { isExpired, matchDeposits, matchLoans } from './match';
import { readTerms } from './terms';

const near = (a: number, b: number, tol = 1) => assert(Math.abs(a - b) <= tol, `${a} is not ${b}`);
near(payment(600000, 6, 120), 6661.23);
near(summary(600000, 120, { rate: 6 }).cost, 199348);
near(summary(600000, 60, { rate: 6 }).cost, 95981);
near(schedule(600000, 120, { rate: 6 })[60].balance, 344556);
near(payment(1200, 0, 12), 100);
// Professor's example: X 6.5% no fee, Y 5.5% with a 12,000 fee
const l = lead(schedule(600000, 120, { rate: 6.5 }), schedule(600000, 120, { rate: 5.5, fee: 12000 }));
near(l[0], -12000); near(l[120], 24156); assert.equal(crossover(l), 40);
// A changing rate must still pay the loan off: discounted payments equal the amount
const s = schedule(500000, 95, { rate: 5, fixedMonths: 24, laterRate: 7.65 });
let left = 500000; for (let i = 1; i <= 95; i++) left = left * (1 + (i <= 24 ? 5 : 7.65) / 1200) - (s[i].paid - s[i - 1].paid);
near(left, 0, 0.01);
const t = (id: number) => readTerms((loans as any[]).find((x) => x.loanId === id));
assert.deepEqual([t(62045).fixedMonths, t(62045).laterRate], [24, 7.65]);
assert.deepEqual([t(62193).fixedMonths, t(62193).laterRate], [60, 5.0 + 0]);
assert.equal(t(62184).incomplete, true); assert.equal(t(62042).incomplete, false);
const all = loans as any[]; const need = { goal: 'car' as const, cur: 'МКД', amount: 600000, months: 60, salary: true, budget: 12000 };
const car = matchLoans(all, need); assert(car.offers.length >= 2 && !car.over); assert(car.offers.every((o) => o.highest <= 12000 && o.loan.maxAmount >= 600000 && /автомобил|возил/i.test(o.loan.additionalData)));
assert(matchLoans(all, { ...need, budget: 5000 }).over); assert(matchLoans(all, { ...need, salary: false }).offers.every((o) => o.loan.incomeTypeDescription === 'Друга банка'));
const dep = matchDeposits(deposits as any[], { cur: 'МКД', amount: 100000, months: 12, salary: false }); assert(dep.length === 3 && dep.every((d) => d.maxAmount <= 100000));
near(extraCost(300000, 60, 5.1), 39555); assert.equal(median([3, 1, 2, 4]), 2.5);
assert.deepEqual([loanLevel(5.1, 5.965), loanLevel(5.9, 5.965), loanLevel(6.31, 5.965)], ['good', 'mid', 'high']); assert.deepEqual([depositLevel(4, 3), depositLevel(3.1, 3), depositLevel(1, 3)], ['good', 'mid', 'high']);
assert(isExpired('со важност до 31.08.2026', new Date(2026, 11, 17))); assert(!isExpired('во промотивен период до 31.01.2027 година', new Date(2026, 11, 17))); assert(!isExpired('со важност од 01.06.2026'));
for (const goal of ['personal', 'home', 'car', 'green', 'pension'] as const) { const r = matchLoans(all, { goal, cur: goal === 'home' ? 'ЕУР' : 'МКД', amount: goal === 'home' ? 60000 : 150000, months: goal === 'home' ? 240 : 36, salary: true, budget: 0 }); console.log(goal, r.offers.map((o) => `${o.bankDescription} ${o.loan.loanId} ${o.loan.totalCostRate}% ${Math.round(o.monthly)}`)); }
for (const m of [6, 12, 24, 36, 60]) console.log('save', m, matchDeposits(deposits as any[], { cur: 'МКД', amount: 100000, months: m, salary: true }).map((d) => `${d.bankDescription} ${d.deadlineMonths}m ${d.nominalInterestRate}% ${d.additionalData.slice(0, 40)}`));
console.log('expired', (deposits as any[]).filter((d) => isExpired(d.additionalData)).length, all.filter((d) => isExpired(d.additionalData)).length);
console.log('All checks passed.', (loans as any[]).filter((x) => readTerms(x).fixedMonths).length, 'loans with a readable rate change,', (loans as any[]).filter((x) => readTerms(x).incomplete).length, 'unclear');

// ==========================================
// SMART FINANCIAL COMPARISON TESTS
// ==========================================

// Test 1: Lower interest rate
const comparison1 = compareFinancial(
  600000,
  120,
  { rate: 4 },
  { rate: 5 }
);

assert.equal(comparison1.winner, 'A');
console.log('PASS: Lower interest rate comparison');


// Test 2: Fees can change the cheaper bank
const comparison2 = compareFinancial(
  600000,
  24,
  { rate: 4, fee: 15000 },
  { rate: 5, fee: 0 }
);

assert.equal(comparison2.winner, 'B');
console.log('PASS: Additional fees comparison');


// Test 3: Equal offers
const comparison3 = compareFinancial(
  600000,
  60,
  { rate: 5 },
  { rate: 5 }
);

assert.equal(comparison3.winner, 'equal');
near(comparison3.difference, 0);

console.log('PASS: Equal bank offers');


// Test 4: Zero interest
const comparison4 = compareFinancial(
  120000,
  24,
  { rate: 0 },
  { rate: 5 }
);

near(comparison4.A.monthly, 5000);
near(comparison4.A.interest, 0);
near(comparison4.A.total, 120000);

console.log('PASS: Zero interest comparison');


// Test 5: Interest and fees separated
const comparison5 = compareFinancial(
  600000,
  120,
  { rate: 6, fee: 5000 },
  { rate: 5 }
);

near(comparison5.A.interest, 199348);
near(comparison5.A.fee, 5000);
near(comparison5.A.total, 804348);

console.log('PASS: Interest and fees separation');


// Test 6: Short-term comparison
const shortTerm = compareFinancial(
  600000,
  24,
  { rate: 4, fixedMonths: 24, laterRate: 7 },
  { rate: 5 }
);

assert.equal(shortTerm.winner, 'A');

console.log('PASS: Short-term comparison');


// Test 7: Long-term comparison
const longTerm = compareFinancial(
  600000,
  120,
  { rate: 4, fixedMonths: 24, laterRate: 7 },
  { rate: 5 }
);

assert.equal(longTerm.winner, 'B');

console.log('PASS: Long-term comparison');


// Test 8: Invalid input
assert.throws(() =>
  compareFinancial(0, 24, { rate: 4 }, { rate: 5 })
);

assert.throws(() =>
  compareFinancial(-1000, 24, { rate: 4 }, { rate: 5 })
);

assert.throws(() =>
  compareFinancial(600000, 0, { rate: 4 }, { rate: 5 })
);

console.log('PASS: Invalid input validation');

console.log('ALL SMART COMPARISON TESTS PASSED');
