import assert from 'node:assert';
import { compareFinancial } from './comparison';
import deposits from '../data/deposit.json';
import loans from '../data/loan.json';
import { crossover, lead, payment, schedule, summary } from './finance';
import { depositLevel, extraCost, loanLevel, median } from './level';
import { isExpired, matchDeposits, matchLoans } from './match';
import { readTerms } from './terms';
import { compareOverTime } from './timeComparison';
import { readBankConditions } from './bankConditions';
import { analyzeRisk, compareRisk } from './riskComparison';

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

assert.equal(t(62184).incomplete, false);
assert.equal(t(62184).fixedMonths, 60);
near(t(62184).laterRate!, 5.019, 0.000001);

assert.equal(t(62042).incomplete, false);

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




// Test 9: Real Halkbank loan from National Bank data

const halkTerms = t(62184);

// Verify interest rate interpretation
assert.equal(halkTerms.rate, 3);
assert.equal(halkTerms.fixedMonths, 60);
near(halkTerms.laterRate!, 5.019, 0.000001);
assert.equal(halkTerms.incomplete, false);

// Calculate a 50,000 EUR loan for 20 years
const halkResult = summary(50000, 240, halkTerms);

// Verify financial calculations
near(halkResult.monthly, 277);
near(halkResult.laterMonthly!, 318);
near(halkResult.cost, 23866);
near(halkResult.total, 73866);

// Verify final balance
near(halkResult.plan[240].balance, 0, 0.01);

console.log('PASS: Halkbank interest rate parsing');
console.log('PASS: Halkbank initial monthly payment');
console.log('PASS: Halkbank future monthly payment');
console.log('PASS: Halkbank total repayment');
console.log('PASS: Halkbank final balance');


// Test 10: Real TTK housing loan

const ttkTerms = t(62053);

assert.equal(ttkTerms.rate, 3.3);
assert.equal(ttkTerms.fixedMonths, 120);
near(ttkTerms.laterRate!, 5.096, 0.000001);
assert.equal(ttkTerms.incomplete, false);

const ttkResult = summary(50000, 240, ttkTerms);

near(ttkResult.monthly, 285);
near(ttkResult.laterMonthly!, 310);
near(ttkResult.total, 71364);
near(ttkResult.plan[240].balance, 0, 0.01);

console.log('PASS: TTK real interest rate parsing');
console.log('PASS: TTK financial calculations');



// ==========================================
// AUTOMATIC TIME COMPARISON TESTS
// ==========================================

// Test 11: Cheaper bank changes over time

const timeResult = compareOverTime(
  600000,
  120,
  { rate: 4, fixedMonths: 24, laterRate: 7 },
  { rate: 5 }
);

assert.equal(timeResult.results.length, 120);
assert.equal(timeResult.results[23].winner, 'A');
assert.equal(timeResult.results[119].winner, 'B');
assert(timeResult.switches.length > 0);

console.log('PASS: Automatic time comparison');
console.log('Switching points:', timeResult.switches);


// Test 12: Same bank remains cheaper

const stableResult = compareOverTime(
  600000,
  120,
  { rate: 4 },
  { rate: 5 }
);

assert(stableResult.results.every(r => r.winner === 'A'));
assert.equal(stableResult.switches.length, 0);

console.log('PASS: Consistent cheaper bank');


// Test 13: Equal bank offers

const equalTime = compareOverTime(
  600000,
  60,
  { rate: 5 },
  { rate: 5 }
);

assert(equalTime.results.every(r => r.winner === 'equal'));
assert.equal(equalTime.switches.length, 0);

console.log('PASS: Equal offers over time');


// Test 14: Maximum repayment period

const limitedTime = compareOverTime(
  100000,
  84,
  { rate: 4 },
  { rate: 5 }
);

assert.equal(limitedTime.results.length, 84);

assert(
  limitedTime.selectedResults.every(r => r.months <= 84)
);

console.log('PASS: Maximum repayment period');


// Test 15: Invalid input

assert.throws(() =>
  compareOverTime(0, 120, { rate: 4 }, { rate: 5 })
);

assert.throws(() =>
  compareOverTime(600000, 0, { rate: 4 }, { rate: 5 })
);


// ==========================================
// REAL BANK RISK COMPARISON TESTS
// ==========================================

const halkLoan = all.find(
  x => x.loanId === 62184
);

const ttkLoan = all.find(
  x => x.loanId === 62053
);

assert(halkLoan);
assert(ttkLoan);


// Test 16: Halkbank published conditions

const halkConditions = readBankConditions(halkLoan);

assert.equal(halkConditions.fixedMonths, 60);
near(halkConditions.laterRate!, 5.019, 0.000001);
near(halkConditions.minimumRate!, 4.5);
near(halkConditions.bankMargin!, 2.5);

assert.equal(halkConditions.referenceRate, 'EURIBOR');
assert.equal(halkConditions.referenceMonths, 6);
assert.equal(halkConditions.incomeLimit, 45);

console.log('PASS: Real Halkbank conditions');


// Test 17: TTK published conditions

const ttkConditions = readBankConditions(ttkLoan);

assert.equal(ttkConditions.fixedMonths, 120);
near(ttkConditions.laterRate!, 5.096, 0.000001);
near(ttkConditions.minimumRate!, 4.7);
near(ttkConditions.bankMargin!, 2.5);

assert.equal(ttkConditions.referenceRate, 'EURIBOR');
assert.equal(ttkConditions.referenceMonths, 6);
assert.equal(ttkConditions.secured, true);
assert.equal(ttkConditions.foreignExchangeClause, true);
assert.equal(ttkConditions.lifeInsurance, 'with');

console.log('PASS: Real TTK conditions');


// Test 18: Fixed interest protection

const realRisk = compareRisk(
  halkLoan,
  ttkLoan,
  50000,
  240
);

assert.equal(realRisk.A.protectedMonths, 60);
assert.equal(realRisk.B.protectedMonths, 120);

assert.equal(realRisk.A.exposedMonths, 180);
assert.equal(realRisk.B.exposedMonths, 120);

assert.equal(realRisk.moreStable, 'B');
assert.equal(realRisk.protectionDifference, 60);

console.log('PASS: Real interest protection comparison');


// Test 19: Actual published rate changes

near(realRisk.A.rateChange!, 2.019, 0.000001);
near(realRisk.B.rateChange!, 1.796, 0.000001);

near(realRisk.A.initialMonthly!, 277);
near(realRisk.A.futureMonthly!, 318);

near(realRisk.B.initialMonthly!, 285);
near(realRisk.B.futureMonthly!, 310);

console.log('PASS: Published rate payment changes');


// Test 20: Short-term protection

const shortRisk = compareRisk(
  halkLoan,
  ttkLoan,
  50000,
  24
);

assert.equal(shortRisk.A.exposedMonths, 0);
assert.equal(shortRisk.B.exposedMonths, 0);
assert.equal(shortRisk.moreStable, 'equal');

console.log('PASS: Short-term interest protection');


// Test 21: Missing information

const missingConditions = readBankConditions({
  ...halkLoan,
  additionalData: ''
});

assert.equal(missingConditions.minimumRate, null);
assert.equal(missingConditions.bankMargin, null);
assert.equal(missingConditions.incomeLimit, null);
assert.equal(missingConditions.referenceRate, null);
assert.equal(missingConditions.lifeInsurance, 'unknown');

console.log('PASS: Missing conditions handling');


// Test 22: Invalid input

assert.throws(() =>
  analyzeRisk(halkLoan, 0, 240)
);

assert.throws(() =>
  analyzeRisk(halkLoan, 50000, 0)
);

console.log('PASS: Real risk input validation');

console.log('ALL REAL RISK COMPARISON TESTS PASSED');


console.log('PASS: Time comparison input validation');
console.log('ALL TIME COMPARISON TESTS PASSED');


console.log('ALL SMART COMPARISON TESTS PASSED');
// Early payoff: 10,000 at 6% over 10 years, paid off after 5 years
{
  const { payoff } = require('./finance') as typeof import('./finance');
  const r = payoff(10000, 120, { rate: 6 }, 60);
  near(r.full.monthly, 111.02, 0.01);
  near(r.paidSoFar, 6661.23, 0.5);
  near(r.left, 5742.60, 0.01);
  near(r.total, 12403.83, 0.01);
  near(r.full.total, 13322.46, 0.5);
  near(r.interestSaved, 918.63, 0.01);
  near(r.net, r.interestSaved);
  // A 1% fee on the remaining debt is 57.43, so the net saving drops by that much
  const f = payoff(10000, 120, { rate: 6 }, 60, { kind: 'pct', value: 1 });
  near(f.feeAmount, 57.43, 0.01); near(f.net, r.interestSaved - f.feeAmount, 0.001);
  const fx = payoff(10000, 120, { rate: 6 }, 60, { kind: 'fixed', value: 100 });
  near(fx.net, r.interestSaved - 100, 0.01);
  // Paying off at the very end saves nothing and charges no fee
  const end = payoff(10000, 120, { rate: 6 }, 120, { kind: 'pct', value: 1 });
  near(end.net, 0, 0.01); near(end.feeAmount, 0, 0.001);
  // A large fee can wipe out the saving
  assert(payoff(10000, 120, { rate: 6 }, 108, { kind: 'fixed', value: 500 }).net < 0);
  // The chart line drops to zero at the payoff month
  assert.equal(r.balances[60], 0); assert(r.balances[59] > 5700);
  console.log('Early payoff checks passed');
}

// Estimated costs from SVT
{
  const { feeFromSvt, schedule: plan } = require('./finance') as typeof import('./finance');
  // No costs: SVT is just 6% compounded monthly, so the estimate is zero
  near(feeFromSvt(600000, 120, { rate: 6 }, (Math.pow(1.005, 12) - 1) * 100), 0, 0.01);
  // Round trip: a 2% upfront fee gives some SVT; reading it back gives the same fee
  const s = plan(600000, 120, { rate: 6 }); let lo = 0, hi = 20;
  for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; const j = Math.pow(1 + mid / 100, 1 / 12) - 1; let pv = 0; for (let i = 1; i <= 120; i++) pv += (s[i].paid - s[i - 1].paid) / Math.pow(1 + j, i); pv > 588000 ? (lo = mid) : (hi = mid); }
  near(feeFromSvt(600000, 120, { rate: 6 }, lo), 12000, 1);
  // A published SVT lower than the rate itself never gives a negative cost
  assert.equal(feeFromSvt(600000, 120, { rate: 6 }, 5), 0);
  // Real offer: TTK housing 3.3% with SVT 3.35% has almost no extra costs
  near(feeFromSvt(50000, 360, { rate: 3.3 }, 3.35), 0, 50);
  console.log('SVT cost estimate checks passed');
}
