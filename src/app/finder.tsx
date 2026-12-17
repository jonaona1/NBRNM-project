import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../ui/text';
import { CUR, money, pct, shortBank, useData } from '../lib/data';
import { depositInterest } from '../lib/finance';
import { loanLevel, median } from '../lib/level';
import { Key, useI18n } from '../lib/i18n';
import { Goal, matchDeposits, matchLoans, salaryOnly, SAVE_TERMS } from '../lib/match';
import { readTerms } from '../lib/terms';
import { LevelTag } from '../ui/Level';
import { Badge, Body, Button, C, Card, Chip, H, Icon, IconName, Note, NumberField, P, Row, Screen } from '../ui/kit';

const GOALS: [Goal | 'save', Key, IconName][] = [['personal', 'gPersonal', 'person'], ['home', 'gHome', 'home'], ['car', 'gCar', 'car'], ['green', 'gGreen', 'leaf'], ['pension', 'gPension', 'clock'], ['save', 'gSave', 'deposit']];
const LOAN_TERMS = [12, 24, 36, 60, 84, 120, 180, 240, 300, 360];
/** Sensible starting answers for each goal. */
const START: Record<string, [string, number, number]> = { personal: ['МКД', 300000, 60], home: ['ЕУР', 60000, 240], car: ['МКД', 600000, 60], green: ['МКД', 300000, 60], pension: ['МКД', 150000, 36], save: ['МКД', 100000, 12] };

export default function Finder() {
  const { t } = useI18n(); const { loans, deposits } = useData();
  const [step, setStep] = useState(0); const [goal, setGoal] = useState<Goal | 'save'>('personal');
  const [cur, setCur] = useState('МКД'); const [amount, setAmount] = useState(300000); const [months, setMonths] = useState(60); const [salary, setSalary] = useState(true); const [budget, setBudget] = useState(0);
  const saving = goal === 'save'; const last = saving ? 3 : 4;
  const back = () => (step === 0 ? router.back() : setStep(step - 1));
  const choose = (g: Goal | 'save') => { const [c, a, m] = START[g]; setGoal(g); setCur(c); setAmount(a); setMonths(m); setBudget(0); setStep(1); };
  const changeCur = (c: string) => { if (c === cur) return; setCur(c); setAmount(Math.round(c === 'ЕУР' ? amount / 61.5 / 100 : (amount * 61.5) / 1000) * (c === 'ЕУР' ? 100 : 1000)); };
  const period = (m: number) => (m < 12 ? `${m} ${t('mo')}` : `${m / 12} ${t(m === 12 ? 'year' : 'years')}`);
  const Q = ({ children }: { children: string }) => <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 26, lineHeight: 33, fontWeight: '800', marginBottom: 4 }}>{children}</Text>;
  const option = (key: string, label: string, onPress: () => void, icon?: IconName) => (
    <Card key={key} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68 }}>{icon && <View style={{ backgroundColor: C.pale, borderRadius: 14, padding: 10 }}><Icon name={icon} size={27} /></View>}<View style={{ flex: 1 }}><H>{label}</H></View><Icon name="next" size={20} color={C.sky} /></Card>
  );
  const found = matchLoans(loans, { goal: saving ? 'personal' : (goal as Goal), cur, amount, months, salary, budget });
  const saved = saving ? matchDeposits(deposits, { cur, amount, months, salary }) : [];
  const market = saving ? [] : matchLoans(loans, { goal: goal as Goal, cur, amount, months, salary, budget: 0 }, 99).offers.map((o) => o.loan.totalCostRate);
  const lowest = Math.min(...found.offers.map((o) => o.loan.totalCostRate));
  const reason = (o: (typeof found.offers)[number]) => {
    const x = readTerms(o.loan); const type = o.loan.interesetRateTypeDescription;
    if (x.fixedMonths && x.fixedMonths < months && x.laterRate! > x.rate) return { text: `${t('rRises')} ${pct(x.laterRate!)} ${t('after')} ${x.fixedMonths / 12} ${t(x.fixedMonths === 12 ? 'year' : 'years')}`, warn: true };
    if (type === 'Варијабилна' || (x.fixedMonths && x.fixedMonths < months)) return { text: t('rVariable'), warn: true };
    return x.incomplete ? { text: t('rUnclear'), warn: true } : { text: t('rFixed'), warn: false };
  };
  const head = (bank: string, i: number, big: string, small: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Badge bank={bank} /><View style={{ flex: 1 }}><P style={{ fontSize: 13 }}>{i + 1}.</P><Text style={{ color: C.ink, fontSize: 16, fontWeight: '700' }}>{shortBank(bank)}</Text></View><View style={{ alignItems: 'flex-end' }}><Text style={{ fontSize: 20, fontWeight: '800', color: saving ? C.green : C.deep }}>{big}</Text><P style={{ fontSize: 13 }}>{small}</P></View></View>
  );
  return (
    <Screen title={step === last ? t('top') : t('finder')} onBack={back}>
      <View style={{ height: 5, backgroundColor: C.pale }}><View style={{ height: 5, width: `${((step + 1) / (last + 1)) * 100}%`, backgroundColor: C.blue }} /></View>
      <Body>
        {step === 0 && <><Q>{t('qGoal')}</Q>{GOALS.map(([g, k, i]) => option(g, t(k), () => choose(g), i))}</>}
        {step === 1 && <>
          <Q>{t(saving ? 'qSave' : 'qLoan')}</Q>
          <View style={{ flexDirection: 'row', gap: 8 }}>{['МКД', 'ЕУР'].map((c) => <Chip key={c} label={CUR[c]} on={cur === c} onPress={() => changeCur(c)} />)}</View>
          <Card><NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur]} /></Card>
          <H>{t('period')}</H>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(saving ? Object.keys(SAVE_TERMS).map(Number) : LOAN_TERMS).map((m) => <Chip key={m} label={period(m)} on={months === m} onPress={() => setMonths(m)} />)}</View>
          <Button label={t('next')} onPress={() => amount > 0 && setStep(2)} />
        </>}
        {step === 2 && <><Q>{t('qSalary')}</Q><P>{t('salaryHelp')}</P>{option('y', t('canMove'), () => { setSalary(true); setStep(3); })}{option('n', t('cannotMove'), () => { setSalary(false); setStep(3); })}</>}
        {step === 3 && !saving && <>
          <Q>{t('qBudget')}</Q><Card><NumberField label={t('monthly')} value={budget} onChange={setBudget} suffix={CUR[cur]} /></Card>
          <Button label={t('next')} onPress={() => setStep(4)} /><Button ghost label={t('skip')} onPress={() => { setBudget(0); setStep(4); }} />
        </>}
        {step === last && <>
          <P style={{ fontWeight: '700', color: C.ink }}>{money(amount, cur)}, {period(months)}{!saving && budget > 0 ? `, ${t('upTo')} ${money(budget, cur)} / ${t('mo')}` : ''}</P>
          {(saving ? saved.length : found.offers.length) === 0 && <Note warn>{t('noMatch')}</Note>}
          {!saving && found.over && <Note warn>{t('overBudget')}</Note>}
          {!saving && found.offers.map((o, i) => { const r = reason(o); return (
            <Card key={o.loan.loanId} onPress={() => router.push({ pathname: '/loan/[id]', params: { id: o.loan.loanId } })} style={i === 0 && !found.over ? { borderColor: C.blue, borderWidth: 2 } : undefined}>
              {head(o.bankDescription, i, money(o.monthly, cur), t('monthly'))}
              {o.laterMonthly && Math.round(o.laterMonthly) !== Math.round(o.monthly) ? <Row label={`${t('monthly')}, ${t('later')}`} value={money(o.laterMonthly, cur)} /> : null}
              <Row label={t('total')} value={money(o.total, cur)} /><Row label={t('svt')} value={pct(o.loan.totalCostRate)} />
              {market.length >= 4 && <LevelTag kind="loan" level={loanLevel(o.loan.totalCostRate, median(market))} />}
              {o.loan.totalCostRate === lowest && <Text style={{ color: C.green, fontSize: 15, fontWeight: '700' }}>{t('rCost')}</Text>}
              <Text style={{ color: r.warn ? C.amber : C.green, fontSize: 15, fontWeight: '600' }}>{r.text}</Text>
              {goal === 'car' && /хибрид/i.test(o.loan.additionalData ?? '') && <Text style={{ color: C.amber, fontSize: 15, fontWeight: '600' }}>{t('ecoCar')}</Text>}
            </Card>); })}
          {saved.map((d, i) => (
            <Card key={d.depozitId} onPress={() => router.push({ pathname: '/deposit/[id]', params: { id: d.depozitId } })} style={i === 0 ? { borderColor: C.green, borderWidth: 2 } : undefined}>
              {head(d.bankDescription, i, `+${money(depositInterest(amount, d.nominalInterestRate, d.deadlineMonths), cur)}`, t('beforeTax'))}
              <Row label={t('rate')} value={pct(d.nominalInterestRate)} /><Row label={t('period')} value={`${d.deadlineMonths} ${t('months')}`} />
              {d.nominalInterestRate === saved[0].nominalInterestRate && <Text style={{ color: C.green, fontSize: 15, fontWeight: '700' }}>{t('rSave')}</Text>}
              {salaryOnly(d) && <Text style={{ color: C.amber, fontSize: 15, fontWeight: '600' }}>{t('rSalary')}</Text>}
            </Card>))}
          {!saving && found.offers.length > 1 && <Button label={t('compare')} onPress={() => router.navigate({ pathname: '/compare', params: { loan: String(found.offers[0].loan.loanId), with: String(found.offers[1].loan.loanId), amount: String(amount), months: String(months) } })} />}
          <Button ghost label={t('again')} onPress={() => setStep(0)} /><P style={{ fontSize: 13 }}>{t('estimate')} {t('checkTerms')}</P>
        </>}
      </Body>
    </Screen>
  );
}
