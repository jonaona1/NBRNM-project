
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { Text } from '../../ui/text';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CUR, Loan, money, pct, shortBank, useData } from '../../lib/data';
import { compareFinancial } from '../../lib/comparison';
import { useI18n } from '../../lib/i18n';
import { byTotalCost, isBullet, readTerms } from '../../lib/terms';
import { Chart } from '../../ui/Chart';
import { Badge, Body, C, Card, Disclosure, H, Icon, Note, NumberField, P, R, Row, Screen, sliderStyle, T } from '../../ui/kit';
import { LoanCard } from '../../ui/offers';
import { compareOverTime } from '../../lib/timeComparison';
import { compareRisk } from '../../lib/riskComparison';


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

  useEffect(() => {
    const from = loans.find(l => l.loanId === Number(id));

    const other = from && (
      loans.find(l =>
        l.loanId === Number(withId) && similar(from, l)
      ) ??
      // Prefer a partner that publishes every rate it will charge, so a switching point can be shown
      loans.find(l =>
        similar(from, l) &&
        !readTerms(l).incomplete &&
        l.deadlineMonths === from.deadlineMonths &&
        l.isLoanSecured === from.isLoanSecured
      ) ??
      loans.find(l => similar(from, l) && !readTerms(l).incomplete) ??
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
    ? horizon
      ? `${t('afterWord')} ${formatDuration(horizon)} ${shortBank(unknownBank.bankDescription)} ${t('stopsHere')}`
      : `${t('cantLong')}: ${shortBank(unknownBank.bankDescription)} ${t('noLaterRate')}`
    : lastSwitch
      ? `${t('upToLen')} ${formatDuration(lastSwitch.month - 1)} ${bankOf(lastSwitch.from)} ${t('upToThen')} ${bankOf(lastSwitch.to)}.`
      : end.winner === 'equal'
        ? t('same')
        : `${bankOf(end.winner)} ${t('everyPeriod')}`;
  const lineA = rows.length ? [amount + fees[0], ...rows.map(r => r.totalA)] : [];
  const lineB = rows.length ? [amount + fees[1], ...rows.map(r => r.totalB)] : [];
  const table = (timeComparison?.selectedResults ?? []).filter(r => !horizon || r.months <= horizon);
  // Bank A is always navy and bank B always gold: cards, chart and table.
  const COLORS = [C.navy, C.gold];
  const light = { color: '#C9D5EA', fontSize: T.small, fontWeight: '600' } as const;
  const pick = (l: Loan, i: 0 | 1) => (
    <Pressable key={l.loanId} onPress={() => setSlot(i)} accessibilityRole="button" accessibilityLabel={`${t('change')} ${shortBank(l.bankDescription)}`}
      style={{ flex: 1, gap: 8, backgroundColor: '#fff', borderRadius: R.sm, padding: 12 }}>
      <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: COLORS[i] }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Badge bank={l.bankDescription} size={34} />
        <Text style={{ flex: 1, color: C.ink, fontSize: T.small, fontWeight: '700' }} numberOfLines={2}>{shortBank(l.bankDescription)}</Text>
      </View>
      <Text style={{ color: C.soft, fontSize: T.small }} numberOfLines={1}>{pct(l.nominalInterestRate)}</Text>
      <Text style={{ color: C.blue, fontSize: T.small, fontWeight: '700' }}>{t('change')} <Text style={{ color: C.gold }}>{'→'}</Text></Text>
    </Pressable>
  );

  const pickList = loans.filter(l => slot === 1 ? similar(a, l) : loans.some(x => similar(l, x)));

  const choose = (l: Loan) => {
    const first = slot === 1 ? a : l;
    const second = slot === 1 ? l : similar(l, b) ? b : loans.find(x => similar(l, x));
    if (!second) return;
    setIds([first.loanId, second.loanId]);
    setSelectedMonths(previous => Math.min(previous, first.deadlineMonths, second.deadlineMonths));
    setAmount(previous =>
      first.currencyDescription !== cur
        ? Math.min(first.maxAmount, second.maxAmount, first.currencyDescription === 'МКД' ? 600000 : 50000)
        : Math.min(previous, first.maxAmount, second.maxAmount)
    );
    setManual([null, null]);
    setSlot(null);
  };

  const riskRows = (x: NonNullable<typeof riskComparison>['A']) => [
    [t('fixedFor'), x.protectedMonths == null ? t('notSpecified') : formatDuration(x.protectedMonths) || '0'],
    [t('rateAfter'), x.laterRate == null ? t('notSpecified') : pct(x.laterRate)],
    [t('payChange'), x.paymentChange == null ? t('notSpecified') : `${money(x.initialMonthly!, cur)} → ${money(x.futureMonthly!, cur)}`],
  ];
  // Two columns, one per bank, for the chosen length
  const Two = ({ label, A, B, win }: { label: string; A: string; B: string; win?: 'A' | 'B' | 'equal' }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.pale }}>
      <Text style={{ flex: 1.1, color: C.soft, fontSize: T.small }}>{label}</Text>
      <Text style={{ flex: 1, textAlign: 'right', color: C.ink, fontSize: T.small, fontWeight: win === 'A' ? '700' : '500' }}>{A}</Text>
      <Text style={{ flex: 1, textAlign: 'right', color: C.ink, fontSize: T.small, fontWeight: win === 'B' ? '700' : '500' }}>{B}</Text>
    </View>
  );
  const Head = () => (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1.1 }} />
      {[a, b].map((l, i) => <View key={l.loanId} style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS[i] }} />
        <Text style={{ color: C.ink, fontSize: T.small, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>{shortBank(l.bankDescription)}</Text>
      </View>)}
    </View>
  );
  const showChart = rows.length > 0 && !(unknownBank && !horizon);

  const panel = (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>{pick(a, 0)}{pick(b, 1)}</View>
      <NumberField dark label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur] ?? cur} />
      {amount > maxAmount && <Text style={{ color: C.gold, fontSize: T.small }}>{t('tooBig')}</Text>}
      <Text style={light}>{t('feeOptional')}</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: -8 }}>
        {[a, b].map((l, i) => (
          <NumberField dark key={l.loanId} label={shortBank(l.bankDescription)} value={fees[i]}
            onChange={n => setManual(i === 0 ? [n, manual[1]] : [manual[0], n])} suffix={CUR[cur]} />
        ))}
      </View>
    </View>
  );

  return (
    <Screen title={t('timeQ')} panel={panel}>
      {rows.length > 0 && (
        <Card>
          <Text style={{ color: C.ink, fontSize: T.body, lineHeight: 24, fontWeight: '700' }}>{sentence}</Text>
          {showChart && <>
            <P>{t('totalByLength')}</P>
            <Chart fit yearWord={t('years')} marker={lastSwitch ? lastSwitch.month : null} markerLabel={lastSwitch ? formatDuration(lastSwitch.month - 1) : undefined} label={sentence}
              series={[{ values: lineA, color: COLORS[0] }, { values: lineB, color: COLORS[1] }]} />
          </>}
        </Card>
      )}
      {result && (
        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <P>{t('forLength')}</P>
            <Text style={{ color: C.ink, fontSize: T.body, fontWeight: '700' }}>{formatDuration(months)}</Text>
          </View>
          {maxMonths > 12 && <Slider {...sliderStyle()} accessibilityLabel={t('forLength')} minimumValue={12} maximumValue={horizon ? Math.min(maxMonths, horizon) : maxMonths} step={12}
            value={months} onValueChange={(m) => setSelectedMonths(Math.min(maxMonths, m))} />}
          <Head />
          <Two label={t('monthly')} A={money(result.A.monthly, cur)} B={money(result.B.monthly, cur)} />
          <Two label={t('interest')} A={money(result.A.interest, cur)} B={money(result.B.interest, cur)} win={unknownBank ? undefined : result.winner} />
          <Two label={t('totalPaid')} A={money(result.A.total, cur)} B={money(result.B.total, cur)} win={unknownBank ? undefined : result.winner} />
          <Two label={t('svtShort')} A={pct(a.totalCostRate)} B={pct(b.totalCostRate)} />
        </Card>
      )}
      {unknownBank && <Note warn>{t('unclear')}</Note>}
      <Disclosure title={t('details')}>
        {table.length > 0 && <View>
          <H style={{ fontWeight: '700', marginBottom: 6 }}>{t('timeComparison')}</H>
          <Head />
          {table.map(r => <Two key={r.months} label={formatDuration(r.months)} A={money(r.totalA, cur)} B={money(r.totalB, cur)} win={r.winner} />)}
        </View>}
        {riskComparison && <View style={{ gap: 4 }}>
          <H style={{ fontWeight: '700', marginTop: 8 }}>{t('riskComparison')}</H>
          {[riskComparison.A, riskComparison.B].map((x, i) => (
            <View key={x.loanId}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS[i] }} />
                <Text style={{ color: C.navy, fontSize: T.small, fontWeight: '700' }}>{shortBank(x.bank)}</Text>
              </View>
              {riskRows(x).map(([label, value], k) => <Row key={label} last={k === 2} label={label} value={value} />)}
            </View>
          ))}
        </View>}
        <P>{t('feeNotice')} {t('estimate')}</P>
      </Disclosure>

      <Modal visible={slot !== null} animationType="slide" onRequestClose={() => setSlot(null)}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <Text style={{ flex: 1, fontSize: T.title, fontWeight: '700', color: C.ink }}>{t('choose')}</Text>
            <Pressable onPress={() => setSlot(null)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close"><Icon name="close" color={C.ink} /></Pressable>
          </View>
          <FlatList data={pickList} keyExtractor={l => String(l.loanId)} contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 10 }}
            ListHeaderComponent={slot === 1 ? <P>{t('onlySimilar')}</P> : undefined}
            renderItem={({ item }) => <LoanCard loan={item} onPress={() => choose(item)} />} />
        </View>
      </Modal>
    </Screen>
  );
}
