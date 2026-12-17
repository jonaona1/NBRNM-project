import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { Text } from '../ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CUR, Loan, money, pct, shortBank, useData } from '../lib/data';
import { crossover, lead, summary } from '../lib/finance';
import { useI18n } from '../lib/i18n';
import { byTotalCost, isBullet, readTerms } from '../lib/terms';
import { Chart } from '../ui/Chart';
import { Badge, Body, C, Card, H, Icon, Note, NumberField, P, Screen } from '../ui/kit';
import { LoanCard } from '../ui/offers';

const similar = (a: Loan, b: Loan) => a.currencyDescription === b.currencyDescription && a.loanTypeDescription === b.loanTypeDescription;
/** Opening example: the first real pair where the bank with the lower starting rate ends up dearer. */
const example = (all: Loan[]): [Loan, Loan] | null => {
  for (const a of all) {
    if (!readTerms(a).fixedMonths || a.currencyDescription !== 'МКД' || a.isLoanSecured) continue;
    const b = all.find((x) => similar(a, x) && !x.isLoanSecured && x.deadlineMonths === a.deadlineMonths && x.bankDescription !== a.bankDescription && x.interesetRateTypeDescription === 'Фиксна' && x.nominalInterestRate > a.nominalInterestRate && x.nominalInterestRate < a.nominalInterestRate + 0.6 && x.totalCostRate < a.totalCostRate && x.incomeTypeDescription === a.incomeTypeDescription);
    if (b) return [a, b];
  }
  return null;
};

export default function Compare() {
  const { t } = useI18n(); const { loans: all } = useData(); const inset = useSafeAreaInsets(); const { loan: id, with: withId, amount: askAmount, months: askMonths } = useLocalSearchParams<{ loan?: string; with?: string; amount?: string; months?: string }>();
  const loans = useMemo(() => all.filter((l) => !isBullet(l)).sort(byTotalCost), [all]);
  const [ids, setIds] = useState<[number, number] | null>(null); const [slot, setSlot] = useState<0 | 1 | null>(null);
  const [amount, setAmount] = useState(600000); const [fees, setFees] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const from = loans.find((l) => l.loanId === Number(id));
    const other = from && (loans.find((l) => l.loanId === Number(withId)) ?? loans.find((l) => similar(from, l) && l.bankDescription !== from.bankDescription && l.deadlineMonths === from.deadlineMonths && l.isLoanSecured === from.isLoanSecured) ?? loans.find((l) => similar(from, l) && l.bankDescription !== from.bankDescription));
    const pair = from && other ? [from, other] : example(loans);
    if (pair) { setIds([pair[0].loanId, pair[1].loanId]); setFees([0, 0]); setAmount(from && askAmount ? Number(askAmount) : Math.min(pair[0].maxAmount, pair[1].maxAmount, pair[0].currencyDescription === 'МКД' ? 600000 : 50000)); }
  }, [id, withId, askAmount, loans]);
  const pair = ids?.map((i) => loans.find((l) => l.loanId === i)) as (Loan | undefined)[] | undefined;
  const [a, b] = pair ?? [];
  if (!a || !b) return <Screen title={t('versus')} onBack={() => router.back()}><Body><P>{t('loading')}</P></Body></Screen>;
  const months = Math.min(a.deadlineMonths, b.deadlineMonths, Number(askMonths) || Infinity); const cur = a.currencyDescription; const sum = Math.max(amount, 1);
  const A = summary(sum, months, { ...readTerms(a), fee: fees[0] }); const B = summary(sum, months, { ...readTerms(b), fee: fees[1] });
  const aWins = A.total <= B.total; const win = aWins ? a : b; const diff = Math.abs(A.total - B.total);
  const line = aWins ? lead(B.plan, A.plan) : lead(A.plan, B.plan); const turn = crossover(line); const dearerSvt = (win === a ? a.totalCostRate > b.totalCostRate : b.totalCostRate > a.totalCostRate);
  const pickList = loans.filter((l) => (slot === 1 ? similar(a, l) && l.loanId !== a.loanId : l.loanId !== b.loanId));
  const choose = (l: Loan) => {
    if (slot === 1) setIds([a.loanId, l.loanId]);
    else { const second = similar(l, b) ? b : loans.find((x) => similar(l, x) && x.bankDescription !== l.bankDescription); if (second) setIds([l.loanId, second.loanId]); }
    setFees([0, 0]); setSlot(null);
  };
  const side = (l: Loan, i: 0 | 1, r: typeof A) => {
    const terms = readTerms(l); const best = (i === 0) === aWins && diff >= 1;
    return (
      <View style={{ flex: 1, backgroundColor: best ? C.greenBg : '#fff', borderWidth: best ? 2 : 1, borderColor: best ? C.green : C.line, borderRadius: 4, padding: 13, gap: 7 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Badge bank={l.bankDescription} />
          <Pressable onPress={() => setSlot(i)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`${t('change')} ${shortBank(l.bankDescription)}`}><Text style={{ color: C.blue, fontWeight: '700', fontSize: 15 }}>{t('change')}</Text></Pressable></View>
        <Text style={{ color: C.ink, fontSize: 16, fontWeight: '700', minHeight: 42 }} numberOfLines={2}>{shortBank(l.bankDescription)}</Text>
        <Text style={{ color: C.deep, fontSize: 25, fontWeight: '700' }}>{pct(l.nominalInterestRate)}</Text>
        <P style={{ fontSize: 13, minHeight: 40 }}>{terms.fixedMonths ? `${pct(terms.laterRate!)} ${t('after')} ${terms.fixedMonths / 12} ${t('years')}` : t('byRate')}</P>
        <P style={{ fontSize: 13 }}>{t('monthly')}</P><Text style={{ color: C.ink, fontSize: 16, fontWeight: '700' }}>{money(r.monthly, cur)}</Text>
        <P style={{ fontSize: 13 }}>{t('total')}</P><Text style={{ color: C.ink, fontSize: 16, fontWeight: '700' }}>{money(r.total, cur)}</Text>
        <P style={{ fontSize: 13 }}>{t('svtShort')} {pct(l.totalCostRate)}</P>
      </View>
    );
  };
  return (
    <Screen title={t('versus')} onBack={() => router.back()}>
      <Body>
        <View style={{ flexDirection: 'row', gap: 10 }}>{side(a, 0, A)}{side(b, 1, B)}</View>
        <Card>
          {diff < 1 ? <H>{t('same')}</H> : <>
            <Text style={{ color: C.ink, fontSize: 21, lineHeight: 28, fontWeight: '700' }}>{turn ? `${t('turn')} ${turn}, ` : ''}{shortBank(win.bankDescription)} {turn ? t('cheaper') : t('noTurn')}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {turn ? <View style={{ flex: 1 }}><P style={{ fontSize: 13 }}>{t('atStart')}</P><Text style={{ fontSize: 18, fontWeight: '700', color: C.coral }}>{money(Math.min(...line), cur)}</Text></View> : null}
              <View style={{ flex: 1 }}><P style={{ fontSize: 13 }}>{t('atEnd')}</P><Text style={{ fontSize: 18, fontWeight: '700', color: C.green }}>+{money(diff, cur)}</Text></View>
            </View>
            <P>{t('ahead')} {shortBank(win.bankDescription)}</P>
            <Chart yearWord={t('years')} marker={turn} label={`${shortBank(win.bankDescription)}: ${money(diff, cur)}`} series={[{ values: line, color: C.green, fill: C.greenBg }]} />
          </>}
          <P style={{ fontSize: 13 }}>{months} {t('months')}. {t('estimate')}</P>
        </Card>
        {[a, b].map((l) => readTerms(l).incomplete ? <Note key={l.loanId} warn>{shortBank(l.bankDescription)}: {t('unclear')}</Note> : null)}
        {dearerSvt && <Note>{t('svtDiffers')} {t('svtShort')}: {shortBank(a.bankDescription)} {pct(a.totalCostRate)}, {shortBank(b.bankDescription)} {pct(b.totalCostRate)}.</Note>}
        <Card>
          <NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur]} />
          {amount > Math.min(a.maxAmount, b.maxAmount) && <Note warn>{t('tooBig')}</Note>}
          <H>{t('fee')}</H>
          {([a, b] as Loan[]).map((l, i) => <NumberField key={i} label={shortBank(l.bankDescription)} value={fees[i]} onChange={(n) => setFees(i === 0 ? [n, fees[1]] : [fees[0], n])} suffix={CUR[cur]} />)}
        </Card>
      </Body>
      <Modal visible={slot !== null} animationType="slide" onRequestClose={() => setSlot(null)}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}><Text style={{ flex: 1, fontSize: 22, fontWeight: '700', color: C.ink }}>{t('choose')}</Text><Pressable onPress={() => setSlot(null)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close"><Icon name="close" color={C.ink} /></Pressable></View>
          <FlatList data={pickList} keyExtractor={(l) => String(l.loanId)} contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 12 }} ListHeaderComponent={slot === 1 ? <P>{t('onlySimilar')}</P> : undefined} renderItem={({ item }) => <LoanCard loan={item} onPress={() => choose(item)} />} />
        </View>
      </Modal>
    </Screen>
  );
}
