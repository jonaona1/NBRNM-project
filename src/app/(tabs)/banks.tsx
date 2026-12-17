import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { CUR, money, pct, shortBank, useData } from '../../lib/data';
import { depositInterest } from '../../lib/finance';
import { Key, useI18n } from '../../lib/i18n';
import { depositLevel, extraCost, Level, loanLevel, median } from '../../lib/level';
import { Goal, matchDeposits, matchLoans } from '../../lib/match';
import { Body, Button, C, Card, Chip, H, NumberField, P, Screen } from '../../ui/kit';
import { LEVEL, LevelTag } from '../../ui/Level';
import { Text } from '../../ui/text';

const GOALS: [Goal, Key][] = [['personal', 'gPersonal'], ['home', 'gHome'], ['car', 'gCar'], ['pension', 'gPension']];
type Bar = { id: number; bank: string; value: number; rate: number; level: Level | null };

export default function Banks() {
  const { t } = useI18n(); const { loans, deposits } = useData();
  const [kind, setKind] = useState<'loan' | 'deposit'>('loan'); const [goal, setGoal] = useState<Goal>('personal');
  const [cur, setCur] = useState('МКД'); const [amount, setAmount] = useState(300000); const [months, setMonths] = useState(60);
  const loan = kind === 'loan';
  const set = (k: 'loan' | 'deposit', g: Goal, c: string) => {
    const eur = c === 'ЕУР'; setKind(k); setGoal(g); setCur(c);
    if (k === 'deposit') { setAmount(eur ? 2000 : 100000); setMonths(24); } else if (g === 'home') { setAmount(eur ? 60000 : 3600000); setMonths(240); } else { setAmount(eur ? 5000 : g === 'pension' ? 150000 : 300000); setMonths(g === 'pension' ? 36 : 60); }
  };
  let bars: Bar[]; let typicalRate = 0; const sum = Math.max(amount, 1);
  if (loan) {
    const r = matchLoans(loans, { goal, cur, amount: sum, months, salary: true, budget: 0 }, 99).offers.map((o) => o.loan);
    typicalRate = r.length ? median(r.map((l) => l.totalCostRate)) : 0;
    bars = r.map((l) => ({ id: l.loanId, bank: l.bankDescription, rate: l.totalCostRate, value: extraCost(sum, months, l.totalCostRate), level: r.length >= 4 ? loanLevel(l.totalCostRate, typicalRate) : null }));
  } else {
    const r = matchDeposits(deposits, { cur, amount: sum, months, salary: true }, 99);
    typicalRate = r.length ? median(r.map((d) => d.nominalInterestRate)) : 0;
    // Same length for every bank, so 24 and 25 month offers are compared fairly.
    bars = r.map((d) => ({ id: d.depozitId, bank: d.bankDescription, rate: d.nominalInterestRate, value: depositInterest(sum, d.nominalInterestRate, months), level: r.length >= 4 ? depositLevel(d.nominalInterestRate, typicalRate) : null }));
  }
  const max = Math.max(...bars.map((b) => b.value), 1); const typical = loan ? extraCost(sum, months, typicalRate) : depositInterest(sum, typicalRate, months);
  const period = (m: number) => (m < 12 ? `${m} ${t('mo')}` : `${m / 12} ${t(m === 12 ? 'year' : 'years')}`);
  const groups: (Level | null)[] = bars.length >= 4 ? ['good', 'mid', 'high'] : [null];
  return (
    <Screen title={t('allBanks')}>
      <Body>
        <View style={{ flexDirection: 'row', backgroundColor: C.pale, borderRadius: 14, padding: 4 }}>{(['loan', 'deposit'] as const).map((k) => (
          <Pressable key={k} onPress={() => k !== kind && set(k, 'personal', 'МКД')} accessibilityRole="button" accessibilityState={{ selected: kind === k }} style={{ flex: 1, height: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: kind === k ? C.blue : 'transparent' }}><Text style={{ color: kind === k ? '#fff' : C.deep, fontSize: 16, fontWeight: '700' }}>{t(k === 'loan' ? 'loans' : 'deposits')}</Text></Pressable>))}</View>
        {loan && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{GOALS.map(([g, k]) => <Chip key={g} label={t(k)} on={goal === g} onPress={() => set('loan', g, g === 'home' ? 'ЕУР' : 'МКД')} />)}</View>}
        <Card>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}><NumberField label={t('amount')} value={amount} onChange={setAmount} /><View style={{ flexDirection: 'row', gap: 6, paddingBottom: 4 }}>{['МКД', 'ЕУР'].map((c) => <Chip key={c} label={CUR[c]} on={cur === c} onPress={() => c !== cur && set(kind, goal, c)} />)}</View></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(loan ? (goal === 'home' ? [120, 180, 240, 300, 360] : [12, 24, 36, 60, 84]) : [6, 12, 24, 36, 60]).map((m) => <Chip key={m} label={period(m)} on={months === m} onPress={() => setMonths(m)} />)}</View>
        </Card>
        {bars.length === 0 ? <Card><P>{t('noMatch')}</P></Card> : (
          <Card>
            <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 19, lineHeight: 25, fontWeight: '700' }}>{t(loan ? 'mktLoan' : 'mktDeposit')}</Text>
            <P>{money(sum, cur)}, {period(months)}. {t('typicalBank')}: {money(typical, cur)}</P>
            {groups.map((g) => { const list = bars.filter((b) => b.level === g); return list.length ? (
              <View key={g ?? 'all'} style={{ gap: 2, marginTop: 6 }}>
                {g && <LevelTag level={g} kind={kind} plain />}
                {list.map((b) => (
                  <Pressable key={b.id} onPress={() => router.push(loan ? { pathname: '/loan/[id]', params: { id: b.id } } : { pathname: '/deposit/[id]', params: { id: b.id } })} accessibilityRole="button" accessibilityLabel={`${shortBank(b.bank)}, ${money(b.value, cur)}`} style={({ pressed }) => ({ paddingVertical: 7, gap: 5, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ flexDirection: 'row', gap: 8 }}><Text style={{ flex: 1, color: C.ink, fontSize: 15, fontWeight: '500' }}>{shortBank(b.bank)}</Text><Text style={{ color: C.ink, fontSize: 15, fontWeight: '700' }}>{money(b.value, cur)}</Text></View>
                    <View style={{ height: 13, width: `${Math.max((b.value / max) * 100, 1.5)}%`, backgroundColor: g ? LEVEL[g].bar : C.blue, borderTopRightRadius: 5, borderBottomRightRadius: 5 }} />
                  </Pressable>))}
              </View>) : null; })}
            <P style={{ fontSize: 13 }}>{t(loan ? 'mktNoteLoan' : 'mktNoteDeposit')} {t('shortInfo')}</P>
          </Card>)}
        <Card onPress={() => router.push('/compare')}><H>{t('versus')}</H><P>{t('versusSub')}</P></Card>
      </Body>
    </Screen>
  );
}
