
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CUR, Loan, money, pct, shortBank, useData } from '../lib/data';
import { crossover, feeFromSvt, lead } from '../lib/finance';
import { compareFinancial } from '../lib/comparison';
import { useI18n } from '../lib/i18n';
import { byTotalCost, isBullet, readTerms } from '../lib/terms';
import { Chart } from '../ui/Chart';
import {
  Badge, Body, C, Card, H, Icon,
  Button, Note, NumberField, P, R, Screen
} from '../ui/kit';
import { LoanCard } from '../ui/offers';
import { compareOverTime } from '../lib/timeComparison';
import { compareRisk } from '../lib/riskComparison';


const defaultAmount = (a: Loan, b: Loan) =>
  Math.min(
    a.maxAmount,
    b.maxAmount,
    a.currencyDescription === 'МКД' ? 600000 : 50000
  );

const similar = (a: Loan, b: Loan) =>


  a.currencyDescription === b.currencyDescription &&
  a.loanTypeDescription === b.loanTypeDescription &&
  a.bankDescription !== b.bankDescription &&
  a.loanId !== b.loanId;

const example = (all: Loan[]): [Loan, Loan] | null => {
  for (const a of all) {
    if (
      !readTerms(a).fixedMonths ||
      a.currencyDescription !== 'МКД' ||
      a.isLoanSecured
    ) continue;

    const b = all.find(x =>
      similar(a, x) &&
      !x.isLoanSecured &&
      x.deadlineMonths === a.deadlineMonths &&
      x.interesetRateTypeDescription === 'Фиксна' &&
      x.nominalInterestRate > a.nominalInterestRate &&
      x.nominalInterestRate < a.nominalInterestRate + 0.6 &&
      x.totalCostRate < a.totalCostRate &&
      x.incomeTypeDescription === a.incomeTypeDescription
    );

    if (b) return [a, b];
  }

  for (const a of all) {
    const b = all.find(x => similar(a, x));
    if (b) return [a, b];
  }

  return null;
};

export default function Compare() {
  const { t, v } = useI18n();
  const { loans: all } = useData();
  const inset = useSafeAreaInsets();

  const {
    loan: id,
    with: withId,
    amount: askAmount,
    months: askMonths
  } = useLocalSearchParams<{
    loan?: string;
    with?: string;
    amount?: string;
    months?: string;
  }>();

  const loans = useMemo(() =>
    all.filter(l =>
      !isBullet(l) &&
      Number.isInteger(l.deadlineMonths) &&
      l.deadlineMonths > 0 &&
      Number.isFinite(l.maxAmount) &&
      l.maxAmount > 0
    ).sort(byTotalCost),
    [all]
  );

  const [ids, setIds] = useState<[number, number] | null>(null);
  const [slot, setSlot] = useState<0 | 1 | null>(null);
  const [amount, setAmount] = useState(600000);
  const [selectedMonths, setSelectedMonths] = useState(60);
  // null = use the cost estimated from SVT; a number = the user typed it
  const [manual, setManual] = useState<[number | null, number | null]>([null, null]);
  const [open, setOpen] = useState(false);

  const availableCurrencies = useMemo(() =>
  [...new Set(loans.map(l => l.currencyDescription))]
    .filter(currency => {
      const offers = loans.filter(
        l => l.currencyDescription === currency
      );

      return offers.some(a =>
        offers.some(b => similar(a, b))
      );
    }),
  [loans]
);

  useEffect(() => {
    const from = loans.find(l => l.loanId === Number(id));

    const other = from && (
      loans.find(l =>
        l.loanId === Number(withId) && similar(from, l)
      ) ??
      loans.find(l =>
        similar(from, l) &&
        l.deadlineMonths === from.deadlineMonths &&
        l.isLoanSecured === from.isLoanSecured
      ) ??
      loans.find(l => similar(from, l))
    );

    const pair = from && other
      ? [from, other]
      : example(loans);

    if (pair) {
      const maximum = Math.min(
        pair[0].deadlineMonths,
        pair[1].deadlineMonths
      );

      const requestedMonths = Number(askMonths);

      setIds([pair[0].loanId, pair[1].loanId]);
      setManual([null, null]);

      setSelectedMonths(
        Number.isFinite(requestedMonths) && requestedMonths > 0
          ? Math.min(maximum, Math.max(1, Math.round(requestedMonths)))
          : maximum
      );

      setAmount(
        from && askAmount
          ? Number(askAmount)
          : Math.min(
              pair[0].maxAmount,
              pair[1].maxAmount,
              pair[0].currencyDescription === 'МКД'
                ? 600000
                : 50000
            )
      );
    }
  }, [id, withId, askAmount, askMonths, loans]);

  const a = loans.find(l => l.loanId === ids?.[0]);
  const b = loans.find(l => l.loanId === ids?.[1]);

  if (!a || !b) {
    return (
      <Screen title={t('compare')} onBack={() => router.back()}>
        <Body>
          <P>{all.length ? t('noMatch') : t('loading')}</P>
        </Body>
      </Screen>
    );
  }

  const maxMonths = Math.min(
    a.deadlineMonths,
    b.deadlineMonths
  );

  const months = Math.max(
    1,
    Math.min(selectedMonths, maxMonths)
  );

  const maxAmount = Math.min(a.maxAmount, b.maxAmount);
  const cur = a.currencyDescription;

  const formatDuration = (months: number) => {
  const years = Math.floor(months / 12);
  const remaining = months % 12;

  const parts: string[] = [];

  if (years > 0) {
    parts.push(`${years} ${t(years === 1 ? 'year' : 'years')}`);
  }

  if (remaining > 0) {
    parts.push(`${remaining} ${t(remaining === 1 ? 'month' : 'months')}`);
  }

  return parts.join(' ');
};

  const changeCurrency = (currency: string) => {
  if (currency === cur) return;

  const offers = loans.filter(
    l => l.currencyDescription === currency
  );

  // Prefer the current loan category
  const sameType = offers.filter(
    l => l.loanTypeDescription === a.loanTypeDescription
  );

  const pair = example(sameType) ?? example(offers);

  if (!pair) return;

  const [first, second] = pair;

  setIds([first.loanId, second.loanId]);

  setAmount(defaultAmount(first, second));

  setSelectedMonths(previous =>
    Math.max(
      1,
      Math.min(
        previous,
        first.deadlineMonths,
        second.deadlineMonths
      )
    )
  );

  setManual([null, null]);
  setSlot(null);
};

  const termsA = readTerms(a);
  const termsB = readTerms(b);

  // Extra costs estimated from the published SVT, over the longest common term.
  // Not for a bank whose later rate is unknown: there the SVT gap is mostly that unknown rate.
  const estimate = (l: Loan, terms: ReturnType<typeof readTerms>) =>
    terms.incomplete || !(amount > 0) ? 0 : Math.round(feeFromSvt(amount, maxMonths, terms, l.totalCostRate));
  const estimated: [number, number] = [estimate(a, termsA), estimate(b, termsB)];
  const fees: [number, number] = [manual[0] ?? estimated[0], manual[1] ?? estimated[1]];

  const validAmount =
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= maxAmount;

  const validFees = fees.every(
    fee => Number.isFinite(fee) && fee >= 0
  );

  const uncertain =
    termsA.incomplete ||
    termsB.incomplete ||
    a.interesetRateTypeDescription === 'Варијабилна' ||
    b.interesetRateTypeDescription === 'Варијабилна' ||
    (termsA.fixedMonths != null && months > termsA.fixedMonths) ||
    (termsB.fixedMonths != null && months > termsB.fixedMonths);

  let result: ReturnType<typeof compareFinancial> | null = null;

  if (validAmount && validFees) {
    try {
      result = compareFinancial(
        amount,
        months,
        { ...termsA, fee: fees[0] },
        { ...termsB, fee: fees[1] }
      );
    } catch {
      result = null;
    }
  }

  const winner = result?.winner === 'A'
    ? a
    : result?.winner === 'B'
      ? b
      : null;

  const line = result
    ? result.winner === 'B'
      ? lead(result.A.plan, result.B.plan)
      : lead(result.B.plan, result.A.plan)
    : [];

  const turn = line.length ? crossover(line) : null;

  const timeComparison = (() => {
  if (!result || !validAmount || !validFees) {
    return null;
  }

  try {
    return compareOverTime(
      amount,
      maxMonths,
      { ...termsA, fee: fees[0] },
      { ...termsB, fee: fees[1] }
    );
  } catch {
    return null;
  }


  
})();

const riskComparison = (() => {
  if (!result || !validAmount) return null;

  try {
    return compareRisk(a, b, amount, months);
  } catch {
    return null;
  }
})();

  // A switching point is only shown when both banks publish every rate they will charge.
  const unknownBank = termsA.incomplete ? a : termsB.incomplete ? b : null;
  const rows = timeComparison?.results ?? [];
  const lastSwitch = !unknownBank && timeComparison?.switches.length ? timeComparison.switches[timeComparison.switches.length - 1] : null;
  const end = rows[rows.length - 1];
  const bankOf = (w: 'A' | 'B') => shortBank((w === 'A' ? a : b).bankDescription);
  const sentence = !end ? '' : unknownBank
    ? `${shortBank(unknownBank.bankDescription)} ${t('laterUnknown')}`
    : lastSwitch
      ? `${bankOf(lastSwitch.from)} ${t('cheaperUpTo')} ${formatDuration(lastSwitch.month - 1)}. ${t('fromLen')} ${formatDuration(lastSwitch.month)}, ${bankOf(lastSwitch.to)} ${t('isCheaper')}.`
      : end.winner === 'equal'
        ? t('same')
        : `${bankOf(end.winner)} ${t('alwaysCheaper')} ${t('overLen')} ${formatDuration(end.months)}: ${money(Math.abs(end.totalA - end.totalB), cur)} ${t('lessWord')}.`;
  const lineA = rows.length ? [amount + fees[0], ...rows.map(r => r.totalA)] : [];
  const lineB = rows.length ? [amount + fees[1], ...rows.map(r => r.totalB)] : [];
  const COLORS = [C.blue, C.gold];
  const pick = (l: Loan, i: 0 | 1) => (
    <Pressable key={l.loanId} onPress={() => setSlot(i)} accessibilityRole="button" accessibilityLabel={`${t('change')} ${shortBank(l.bankDescription)}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderLeftWidth: 4, borderLeftColor: COLORS[i], borderRadius: R.sm, padding: 10 }}>
      <Badge bank={l.bankDescription} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.ink, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>{shortBank(l.bankDescription)}</Text>
        <Text style={{ color: C.soft, fontSize: 12 }} numberOfLines={1}>{pct(l.nominalInterestRate)} · {t('svtShort')} {pct(l.totalCostRate)}</Text>
      </View>
      <Text style={{ color: C.blue, fontSize: 13, fontWeight: '600' }}>{t('change')}</Text>
    </Pressable>
  );

  const pickList = loans.filter(l =>
    slot === 1
      ? similar(a, l)
      : loans.some(x => similar(l, x))
  );

  const choose = (l: Loan) => {
    const first = slot === 1 ? a : l;

    const second = slot === 1
      ? l
      : similar(l, b)
        ? b
        : loans.find(x => similar(l, x));

    if (!second) return;

    setIds([first.loanId, second.loanId]);

    setSelectedMonths(previous =>
      Math.min(
        previous,
        first.deadlineMonths,
        second.deadlineMonths
      )
    );

    setAmount(previous =>
      first.currencyDescription !== cur
        ? Math.min(
            first.maxAmount,
            second.maxAmount,
            first.currencyDescription === 'МКД' ? 600000 : 50000
          )
        : Math.min(previous, first.maxAmount, second.maxAmount)
    );

    setManual([null, null]);
    setSlot(null);
  };

  const side = (l: Loan, i: 0 | 1) => {
    const terms = readTerms(l);
    const r = i === 0 ? result?.A : result?.B;

    const best =
      !uncertain &&
      result?.winner === (i === 0 ? 'A' : 'B');

    return (
      <View style={{
        flex: 1,
        backgroundColor: best ? C.greenBg : '#fff',
        borderWidth: best ? 2 : 1,
        borderColor: best ? C.green : C.line,
        borderRadius: R.sm,
        padding: 12,
        gap: 8
      }}>
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Badge bank={l.bankDescription} />

          <Pressable
            onPress={() => setSlot(i)}
            hitSlop={12}
            accessibilityRole="button"
          >
            <Text style={{
              color: C.blue,
              fontWeight: '700'
            }}>
              {t('change')}
            </Text>
          </Pressable>
        </View>

        <Text style={{
          color: C.ink,
          fontSize: 16,
          fontWeight: '700',
          minHeight: 42
        }}>
          {shortBank(l.bankDescription)}
        </Text>

        <Text style={{
          color: C.deep,
          fontSize: 25,
          fontWeight: '700'
        }}>
          {pct(l.nominalInterestRate)}
        </Text>

        <P>{v(l.interesetRateTypeDescription)}</P>

        {terms.fixedMonths && terms.laterRate != null ? (
          <P style={{ fontSize: 12 }}>
            {pct(terms.laterRate)} {t('after')}{' '}
            {terms.fixedMonths / 12} {t('years')}
          </P>
        ) : null}

        <P style={{ fontSize: 12 }}>
          {t('initialMonthly')}
        </P>

        <Text style={{
          color: C.ink,
          fontSize: 16,
          fontWeight: '700'
        }}>
          {r ? money(r.monthly, cur) : '-'}
        </Text>

        <P style={{ fontSize: 12 }}>
          {t('futureMonthly')}
        </P>

        <Text style={{
          color: C.ink,
          fontSize: 16,
          fontWeight: '700'
        }}>
          {r?.laterMonthly != null
            ? money(r.laterMonthly, cur)
            : '-'}
        </Text>

        <P style={{ fontSize: 12 }}>{t('interest')}</P>

        <Text style={{ color: C.ink, fontWeight: '700' }}>
          {r ? money(r.interest, cur) : '-'}
        </Text>

        <P style={{ fontSize: 12 }}>{t('fee')}</P>

        <Text style={{ color: C.ink, fontWeight: '700' }}>
          {r ? money(r.fee, cur) : '-'}
        </Text>

        <P style={{ fontSize: 12 }}>{t('total')}</P>

        <Text style={{
          color: C.deep,
          fontSize: 18,
          fontWeight: '700'
        }}>
          {r ? money(r.total, cur) : '-'}
        </Text>

        <P style={{ fontSize: 12 }}>
          {t('svtShort')} {pct(l.totalCostRate)}
        </P>

        <P style={{ fontSize: 12 }}>
          {t('period')}: {formatDuration(l.deadlineMonths)}
        </P>

        {best && (
          <Text style={{
            color: C.green,
            fontWeight: '700',
            fontSize: 12
          }}>
            {t('lowerEstimatedCost')}
          </Text>
        )}
      </View>
    );
  };

  return (
    <Screen title={t('compare')} onBack={() => router.back()}>
      <Body>
        {pick(a, 0)}
        {pick(b, 1)}
        <Card>
          <NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur] ?? cur} />
          {amount > maxAmount && <Note warn>{t('tooBig')}</Note>}
        </Card>
        {rows.length > 0 && (
          <Card>
            <Text style={{ color: C.ink, fontSize: 16, lineHeight: 23, fontWeight: '600' }}>{sentence}</Text>
            <P style={{ fontSize: 12 }}>{t('totalByLength')}</P>
            <Chart fit yearWord={t('years')} marker={lastSwitch ? lastSwitch.month : null} label={sentence}
              series={[{ values: lineA, color: COLORS[0], dashed: termsA.incomplete }, { values: lineB, color: COLORS[1], dashed: termsB.incomplete }]} />
            <P style={{ fontSize: 12 }}>{t('inclCosts')}: {shortBank(a.bankDescription)} {money(fees[0], cur)}, {shortBank(b.bankDescription)} {money(fees[1], cur)}. {t('estimate')}</P>
          </Card>
        )}
        <Button ghost label={open ? t('hideDetails') : t('details')} onPress={() => setOpen(!open)} />
        {open && <>

        <Card>
          <H>{t('financialComparison')}</H>


<P>{t('currency')}</P>

<View style={{
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: 8
}}>
  {availableCurrencies.map(currency => {
    const active = currency === cur;

    return (
      <Pressable
        key={currency}
        onPress={() => changeCurrency(currency)}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        style={{
          flex: 1,
          minWidth: 70,
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: R.sm,
          borderWidth: 1,
          borderColor: active ? C.blue : C.line,
          backgroundColor: active ? C.blue : '#fff',
          alignItems: 'center'
        }}
      >
        <Text style={{
          color: active ? '#fff' : C.ink,
          fontWeight: '700',
          fontSize: 15
        }}>
          {CUR[currency] ?? currency}
        </Text>
      </Pressable>
    );
  })}
</View>


          <NumberField
  key={cur}
  label={t('amount')}
  value={amount}
  onChange={setAmount}
  suffix={CUR[cur]}
/>

          {!Number.isFinite(amount) || amount <= 0 ? (
            <Note warn>{t('invalidAmount')}</Note>
          ) : amount > maxAmount ? (
            <Note warn>{t('tooBig')}</Note>
          ) : null}

          <H>{t('repaymentPeriod')}</H>

          <Text style={{
            color: C.deep,
            fontSize: 24,
            fontWeight: '700'
          }}>
           {formatDuration(months)}
          </Text>

          {maxMonths > 1 && (
            <Slider
              minimumValue={1}
              maximumValue={maxMonths}
              step={1}
              value={months}
              onValueChange={setSelectedMonths}
              minimumTrackTintColor={C.blue}
              maximumTrackTintColor={C.line}
              thumbTintColor={C.blue}
            />
          )}

          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between'
          }}>
           <P>1 {t('month')}</P>
           <P>{formatDuration(maxMonths)}</P>
          </View>

          <P style={{ fontSize: 12 }}>
            {t('scenarioNotice')}
          </P>
        </Card>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {side(a, 0)}
          {side(b, 1)}
        </View>

        {result && (
          <Card>
            <H>{t('estimatedSavings')}</H>

            {winner ? (
              <>
                <Text style={{
                  color: C.ink,
                  fontSize: 20,
                  fontWeight: '700'
                }}>
                  {shortBank(winner.bankDescription)}
                </Text>

                <Text style={{
                  color: uncertain ? C.ink : C.green,
                  fontSize: 26,
                  fontWeight: '700'
                }}>
                  {money(result.difference, cur)}
                </Text>
              </>
            ) : (
              <H>{t('same')}</H>
            )}

            {uncertain && (
              <Note warn>{t('uncertainComparison')}</Note>
            )}

            <P>{t('estimate')}</P>
            <P>{t('feeNotice')}</P>
          </Card>
        )}

        {!result && validAmount && (
          <Note warn>{t('invalidComparison')}</Note>
        )}


{timeComparison && (
  <Card>
    <H>{t('timeComparison')}</H>

    <P>{t('timeComparisonSub')}</P>

    <View style={{
      backgroundColor: C.bg,
      borderRadius: R.sm,
      padding: 10,
      gap: 12
    }}>

      {timeComparison.selectedResults.map(row => {
        const bank =
          row.winner === 'A'
            ? a
            : row.winner === 'B'
              ? b
              : null;

        return (
          <View
            key={row.months}
            style={{
              borderBottomWidth: 1,
              borderBottomColor: C.line,
              paddingBottom: 12,
              gap: 6
            }}
          >
            <Text style={{
              color: C.deep,
              fontSize: 16,
              fontWeight: '700'
            }}>
              {formatDuration(row.months)}
            </Text>

            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              gap: 8
            }}>
              <View style={{ flex: 1 }}>
                <P>{shortBank(a.bankDescription)}</P>

                <Text style={{
                  color: C.ink,
                  fontWeight: '700'
                }}>
                  {money(row.totalA, cur)}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                <P>{shortBank(b.bankDescription)}</P>

                <Text style={{
                  color: C.ink,
                  fontWeight: '700'
                }}>
                  {money(row.totalB, cur)}
                </Text>
              </View>
            </View>

            <View style={{
              backgroundColor: '#fff',
              borderRadius: R.sm,
              padding: 8
            }}>
              <Text style={{
                color: C.deep,
                fontWeight: '700'
              }}>
                {bank
                  ? `${t('cheaperBank')}: ${
                      shortBank(bank.bankDescription)
                    }`
                  : t('same')}
              </Text>

              {bank && (
                <P>
                  {t('estimatedSavings')}:{' '}
                  {money(row.difference, cur)}
                </P>
              )}
            </View>
          </View>
        );
      })}
    </View>

    {!unknownBank && timeComparison.switches.map(point => {
      const fromBank = point.from === 'A' ? a : b;
      const toBank = point.to === 'A' ? a : b;

      return (
        <View
          key={point.month}
          style={{
            backgroundColor: C.bg,
            borderColor: C.line,
            borderWidth: 1,
            borderRadius: R.sm,
            padding: 12,
            gap: 6
          }}
        >
          <H>{t('switchingPoint')}</H>

          <P>

           {t('fromPeriod')} {formatDuration(point.month)}

          </P>

          <Text style={{
            color: C.deep,
            fontWeight: '700',
            fontSize: 16
          }}>
            {shortBank(fromBank.bankDescription)}
            {' \u2192 '}
            {shortBank(toBank.bankDescription)}
          </Text>
        </View>
      );
    })}

    <Note warn>{t('timeUncertainty')}</Note>

    <P style={{ fontSize: 12 }}>
      {t('scenarioNotice')}
    </P>

    <P style={{ fontSize: 12 }}>
      {t('feeNotice')}
    </P>

    <P style={{ fontSize: 12 }}>
      {t('estimate')}
    </P>
  </Card>
)}




{/* SMART RISK COMPARISON */}

{riskComparison && (
  <Card>
    <H>{t('riskComparison')}</H>
    <P>{t('riskComparisonSub')}</P>

    {[riskComparison.A, riskComparison.B].map(bank => (
      <View
        key={bank.loanId}
        style={{
          backgroundColor: C.bg,
          borderRadius: R.sm,
          padding: 14,
          gap: 8
        }}
      >
        <Text style={{
          color: C.deep,
          fontSize: 18,
          fontWeight: '700'
        }}>
          {shortBank(bank.bank)}
        </Text>

        <P>{t('fixedProtection')}</P>

        <Text style={{
          color: C.deep,
          fontSize: 24,
          fontWeight: '700'
        }}>
          {bank.protectedMonths === null
            ? t('notSpecified')
            : bank.protectedMonths === 0
              ? '0'
              : formatDuration(bank.protectedMonths)}
        </Text>

        {bank.protectionPercent !== null && (
          <View style={{
            height: 14,
            borderRadius: R.sm,
            backgroundColor: '#D6A052',
            overflow: 'hidden'
          }}>
            <View style={{
              height: 14,
              width: `${bank.protectionPercent}%`,
              backgroundColor: '#25836B'
            }} />
          </View>
        )}

        <P>
          {t('variableExposure')}:{' '}
          {bank.exposedMonths === null
            ? t('notSpecified')
            : bank.exposedMonths === 0
              ? '0'
              : formatDuration(bank.exposedMonths)}
        </P>

        <View style={{
          borderTopWidth: 1,
          borderTopColor: C.line,
          paddingTop: 10,
          gap: 8
        }}>
          {[
            [
              t('rateType'),
              v(bank.rateType)
            ],
            [
              t('rate'),
              pct(bank.initialRate)
            ],
            [
              t('later'),
              bank.laterRate === null
                ? t('notSpecified')
                : pct(bank.laterRate)
            ],
            [
              t('minimumRate'),
              bank.minimumRate === null
                ? t('notSpecified')
                : pct(bank.minimumRate)
            ],
            [
              t('referenceRate'),
              bank.referenceRate === null
                ? t('notSpecified')
                : `${bank.referenceRate}${
                    bank.referenceMonths !== null
                      ? ` (${bank.referenceMonths} ${t('months')})`
                      : ''
                  }`
            ],
            [
              t('bankMargin'),
              bank.bankMargin === null
                ? t('notSpecified')
                : `${bank.bankMargin} pp`
            ],
            [
              t('incomeLimit'),
              bank.incomeLimit === null
                ? t('notSpecified')
                : pct(bank.incomeLimit)
            ],
            [
              t('fx'),
              bank.foreignExchangeClause === null
                ? t('notSpecified')
                : bank.foreignExchangeClause
                  ? t('yes')
                  : t('no')
            ],
            [
              t('secured'),
              bank.secured === null
                ? t('notSpecified')
                : bank.secured
                  ? t('yes')
                  : t('no')
            ],
            [
              t('lifeInsurance'),
              bank.lifeInsurance === 'with'
                ? t('insuranceWith')
                : bank.lifeInsurance === 'without'
                  ? t('insuranceWithout')
                  : bank.lifeInsurance === 'mentioned'
                    ? t('insuranceMentioned')
                    : t('notSpecified')
            ],
            [
              t('svt'),
              pct(bank.totalCostRate)
            ]
          ].map(([label, value], index) => (
            <View
              key={index}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: 12
              }}
            >
              <View style={{ flex: 1 }}>
                <P>{label}</P>
              </View>

              <Text style={{
                flex: 1,
                textAlign: 'right',
                color: C.ink,
                fontWeight: '700'
              }}>
                {value}
              </Text>
            </View>
          ))}
        </View>

        {bank.paymentChange !== null && (
          <View style={{
            backgroundColor: '#FFFFFF',
            padding: 12,
            borderRadius: R.sm,
            gap: 4
          }}>
            <P>{t('paymentIncrease')}</P>

            <Text style={{
              color: C.deep,
              fontSize: 20,
              fontWeight: '700'
            }}>
              {money(bank.initialMonthly!, cur)}
              {' \u2192 '}
              {money(bank.futureMonthly!, cur)}
            </Text>

            <P>
              {bank.paymentChange > 0 ? '+' : ''}
              {money(bank.paymentChange, cur)}
              {' / '}
              {t('mo')}
            </P>
          </View>
        )}

        {bank.uncertain && (
          <Note warn>{t('riskUnknown')}</Note>
        )}
      </View>
    ))}

    <View style={{
      backgroundColor: C.bg,
      padding: 14,
      borderRadius: R.sm,
      gap: 6
    }}>
      <H>{t('moreStable')}</H>

      {riskComparison.moreStable === 'equal' ? (
        <P>{t('equalProtection')}</P>
      ) : riskComparison.moreStable === 'unknown' ? (
        <P>{t('riskUnknown')}</P>
      ) : (
        <>
          <Text style={{
            color: C.deep,
            fontSize: 18,
            fontWeight: '700'
          }}>
            {shortBank(
              riskComparison.moreStable === 'A'
                ? riskComparison.A.bank
                : riskComparison.B.bank
            )}
          </Text>

          <P>
            +{formatDuration(
              riskComparison.protectionDifference!
            )}
          </P>
        </>
      )}
    </View>

    <Note warn>{t('riskNotice')}</Note>
    <P>{t('estimate')}</P>
  </Card>
)}


        {result && winner && (
          <Card>
            <H>{t('cumulativeComparison')}</H>

            <Chart
              yearWord={t('years')}
              marker={turn}
              label={`${shortBank(winner.bankDescription)}: ${
                money(result.difference, cur)
              }`}
              series={[{
                values: line,
                color: C.green,
                fill: C.greenBg
              }]}
            />

            <P style={{ fontSize: 12 }}>
              {formatDuration(months)}. {t('estimate')}
            </P>
          </Card>
        )}

        {[a, b].map(l =>
          readTerms(l).incomplete ? (
            <Note key={l.loanId} warn>
              {shortBank(l.bankDescription)}: {t('unclear')}
            </Note>
          ) : null
        )}

        {winner && (
          winner === a
            ? a.totalCostRate > b.totalCostRate
            : b.totalCostRate > a.totalCostRate
        ) && (
          <Note>{t('svtDiffers')}</Note>
        )}

        <Card>
          <H>{t('feeEst')}</H>
          <P style={{ fontSize: 12 }}>{t('feeEstNote')}</P>

          {[a, b].map((l, i) => (
            <NumberField
              key={l.loanId}
              label={shortBank(l.bankDescription)}
              value={fees[i]}
              onChange={n =>
                setManual(i === 0
                  ? [n, manual[1]]
                  : [manual[0], n])
              }
              suffix={CUR[cur]}
            />
          ))}

          <P>{t('feeNotice')}</P>
        </Card>
        </>}
      </Body>

      <Modal
        visible={slot !== null}
        animationType="slide"
        onRequestClose={() => setSlot(null)}
      >
        <View style={{
          flex: 1,
          backgroundColor: C.bg,
          paddingTop: inset.top
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 16
          }}>
            <Text style={{
              flex: 1,
              fontSize: 22,
              fontWeight: '700',
              color: C.ink
            }}>
              {t('choose')}
            </Text>

            <Pressable
              onPress={() => setSlot(null)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Icon name="close" color={C.ink} />
            </Pressable>
          </View>

          <FlatList
            data={pickList}
            keyExtractor={l => String(l.loanId)}
            contentContainerStyle={{
              padding: 16,
              paddingTop: 0,
              gap: 12
            }}
            ListHeaderComponent={
              slot === 1
                ? <P>{t('onlySimilar')}</P>
                : undefined
            }
            renderItem={({ item }) => (
              <LoanCard
                loan={item}
                onPress={() => choose(item)}
              />
            )}
          />
        </View>
      </Modal>
    </Screen>
  );
}

