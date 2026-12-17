
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { Text } from '../../ui/text';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CUR, Loan, money, pct, shortBank, useData } from '../../lib/data';
import { crossover, lead } from '../../lib/finance';
import { compareFinancial } from '../../lib/comparison';
import { useI18n } from '../../lib/i18n';
import { byTotalCost, isBullet, readTerms } from '../../lib/terms';
import { Chart } from '../../ui/Chart';
import {
  Badge, Body, C, Card, H, Icon,
  Button, Note, NumberField, P, R, Row, Screen
} from '../../ui/kit';
import { LoanCard } from '../../ui/offers';
import { compareOverTime } from '../../lib/timeComparison';
import { compareRisk } from '../../lib/riskComparison';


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
      <Screen title={t('tabTime')}>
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

  const fees: [number, number] = [manual[0] ?? 0, manual[1] ?? 0];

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
  const unknownRisk = unknownBank === a ? riskComparison?.A : unknownBank === b ? riskComparison?.B : undefined;
  // How long we can compare: the unknown bank's fixed period, when it is published
  const horizon = unknownRisk?.protectedMonths && unknownRisk.protectedMonths > 0 ? unknownRisk.protectedMonths : null;
  const allRows = timeComparison?.results ?? [];
  const rows = horizon ? allRows.filter(r => r.months <= horizon) : allRows;
  const lastSwitch = !unknownBank && timeComparison?.switches.length ? timeComparison.switches[timeComparison.switches.length - 1] : null;
  const end = rows[rows.length - 1];
  const bankOf = (w: 'A' | 'B') => shortBank((w === 'A' ? a : b).bankDescription);
  const sentence = !end ? '' : unknownBank
    ? `${horizon ? `${t('cantAfter')} ${formatDuration(horizon)}` : t('cantLong')}: ${shortBank(unknownBank.bankDescription)} ${t('noLaterRate')}`
    : lastSwitch
      ? `${t('upToLen')} ${formatDuration(lastSwitch.month - 1)} ${bankOf(lastSwitch.from)} ${t('upToThen')} ${bankOf(lastSwitch.to)}.`
      : end.winner === 'equal'
        ? t('same')
        : `${bankOf(end.winner)} ${t('everyPeriod')}`;
  const lineA = rows.length ? [amount + fees[0], ...rows.map(r => r.totalA)] : [];
  const lineB = rows.length ? [amount + fees[1], ...rows.map(r => r.totalB)] : [];
  const table = (timeComparison?.selectedResults ?? []).filter(r => !horizon || r.months <= horizon);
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

  const riskRows = (x: NonNullable<typeof riskComparison>['A']) => [
    [t('fixedFor'), x.protectedMonths == null ? t('notSpecified') : formatDuration(x.protectedMonths) || '0'],
    [t('rateAfter'), x.laterRate == null ? t('notSpecified') : pct(x.laterRate)],
    [t('payChange'), x.paymentChange == null ? t('notSpecified') : `${money(x.initialMonthly!, cur)} \u2192 ${money(x.futureMonthly!, cur)}`],
  ];

  return (
    <Screen title={t('tabTime')}>
      <Body>
        <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 18, lineHeight: 25, fontWeight: '600' }}>{t('timeQ')}</Text>
        {pick(a, 0)}
        {pick(b, 1)}
        <Card>
          <NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur] ?? cur} />
          {amount > maxAmount && <Note warn>{t('tooBig')}</Note>}
        </Card>
        {rows.length > 0 && (
          <Card>
            <Text style={{ color: C.ink, fontSize: 16, lineHeight: 23, fontWeight: '600' }}>{sentence}</Text>
            {!(unknownBank && !horizon) && <P style={{ fontSize: 12 }}>{t('totalByLength')}</P>}
            {!(unknownBank && !horizon) && <Chart fit yearWord={t('years')} marker={lastSwitch ? lastSwitch.month : null} label={sentence}
              series={[{ values: lineA, color: COLORS[0] }, { values: lineB, color: COLORS[1] }]} />}
            <P style={{ fontSize: 12 }}>{t('estimate')}</P>
          </Card>
        )}
        <Button ghost label={open ? t('hideDetails') : t('details')} onPress={() => setOpen(!open)} />
        {open && <>
          {table.length > 0 && <Card>
            <H>{t('timeComparison')}</H>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Text style={{ flex: 1.2, color: C.soft, fontSize: 12 }}>{t('period')}</Text>
              <Text style={{ flex: 1, textAlign: 'right', color: C.soft, fontSize: 12 }} numberOfLines={1}>{shortBank(a.bankDescription)}</Text>
              <Text style={{ flex: 1, textAlign: 'right', color: C.soft, fontSize: 12 }} numberOfLines={1}>{shortBank(b.bankDescription)}</Text>
            </View>
            {table.map(r => (
              <View key={r.months} style={{ flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: C.pale, paddingTop: 6 }}>
                <Text style={{ flex: 1.2, color: C.ink, fontSize: 13 }}>{formatDuration(r.months)}</Text>
                <Text style={{ flex: 1, textAlign: 'right', color: C.ink, fontSize: 13, fontWeight: r.winner === 'A' ? '700' : '400' }}>{money(r.totalA, cur)}</Text>
                <Text style={{ flex: 1, textAlign: 'right', color: C.ink, fontSize: 13, fontWeight: r.winner === 'B' ? '700' : '400' }}>{money(r.totalB, cur)}</Text>
              </View>
            ))}
          </Card>}
          {riskComparison && <Card>
            <H>{t('riskComparison')}</H>
            {[riskComparison.A, riskComparison.B].map(x => (
              <View key={x.loanId} style={{ gap: 2 }}>
                <Text style={{ color: C.deep, fontSize: 14, fontWeight: '600', marginTop: 4 }}>{shortBank(x.bank)}</Text>
                {riskRows(x).map(([label, value]) => <Row key={label} label={label} value={value} />)}
              </View>
            ))}
          </Card>}
          <Card>
            <H>{t('feeManual')}</H>
            {[a, b].map((l, i) => (
              <NumberField key={l.loanId} label={shortBank(l.bankDescription)} value={fees[i]}
                onChange={n => setManual(i === 0 ? [n, manual[1]] : [manual[0], n])} suffix={CUR[cur]} />
            ))}
            <P style={{ fontSize: 12 }}>{t('feeNotice')}</P>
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

