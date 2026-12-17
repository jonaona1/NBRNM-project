// All loan and deposit maths lives here. Results are estimates.
export type Terms = { rate: number; fixedMonths?: number; laterRate?: number; fee?: number };
export type Point = { month: number; balance: number; paid: number };

/** Equal monthly payment (annuity). rate is yearly %, e.g. 5.5 */
export const payment = (amount: number, rate: number, months: number) => {
  const m = rate / 1200;
  return m === 0 ? amount / months : (amount * m) / (1 - Math.pow(1 + m, -months));
};

/** Month-by-month plan. If the rate changes, the payment is recalculated for the months left. */
export const schedule = (amount: number, months: number, t: Terms): Point[] => {
  let balance = amount;
  let paid = t.fee ?? 0;
  const out: Point[] = [{ month: 0, balance, paid }];
  let rate = t.rate;
  let p = payment(amount, rate, months);
  for (let i = 1; i <= months; i++) {
    if (t.fixedMonths && t.laterRate != null && i === t.fixedMonths + 1) {
      rate = t.laterRate;
      p = payment(balance, rate, months - i + 1);
    }
    const interest = (balance * rate) / 1200;
    balance = i === months ? 0 : balance + interest - p;
    paid += p;
    out.push({ month: i, balance, paid });
  }
  return out;
};

export const summary = (amount: number, months: number, t: Terms) => {
  const plan = schedule(amount, months, t);
  const total = plan[months].paid;
  const change = t.fixedMonths && t.laterRate != null && t.fixedMonths < months ? t.fixedMonths : 0;
  return {
    plan,
    monthly: plan[1].paid - plan[0].paid,
    laterMonthly: change ? plan[change + 1].paid - plan[change].paid : undefined,
    total,
    cost: total - amount,
  };
};

/** How far ahead B is compared with A each month. Negative = B has cost more so far. */
export const lead = (a: Point[], b: Point[]) => a.map((p, i) => p.paid - b[i].paid);

/** Month from which the line stays on its final side, if it ever changed side. */
export const crossover = (line: number[]): number | null => {
  const end = Math.sign(Math.round(line[line.length - 1]));
  if (!end) return null;
  for (let i = line.length - 1; i > 0; i--) if (Math.sign(Math.round(line[i])) === -end) return i + 1;
  return null;
};

/** Simple interest, before tax. */
export const depositInterest = (amount: number, rate: number, months: number) => (amount * rate * months) / 1200;
