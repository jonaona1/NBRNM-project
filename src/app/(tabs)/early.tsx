import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../ui/text';
import { CUR, money, pct, shortBank, useData } from '../../lib/data';
import { EarlyFee, payoff, summary, Terms } from '../../lib/finance';
import { useI18n } from '../../lib/i18n';
import { readTerms } from '../../lib/terms';
import { Chart } from '../../ui/Chart';
import { Badge, Big, C, Card, Disclosure, H, Note, NumberField, P, R, Row, Screen, Segment, sliderStyle, T } from '../../ui/kit';

const Legend = ({ color, text, dashed }: { color: string; text: string; dashed?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 20, height: 3, borderRadius: 2, backgroundColor: dashed ? 'transparent' : color, borderTopWidth: dashed ? 3 : 0, borderStyle: 'dashed', borderColor: color }} /><P>{text}</P></View>;

export default function Calculator() {
  const { t, lang } = useI18n(); const { loans } = useData(); const { loan: id } = useLocalSearchParams<{ loan?: string }>();
  const loan = loans.find((l) => l.loanId === Number(id));
  const [amount, setAmount] = useState(600000); const [years, setYears] = useState(10); const [fast, setFast] = useState(5); const [rate, setRate] = useState(6);
  const [fee, setFee] = useState<EarlyFee>({ kind: 'pct', value: 1 });
  useEffect(() => {
    if (!loan) return;
    const y = Math.max(1, Math.floor(loan.deadlineMonths / 12));
    setAmount(Math.min(loan.maxAmount, loan.currencyDescription === 'МКД' ? 600000 : 10000)); setYears(y); setFast(Math.max(1, Math.round(y / 2))); setRate(loan.nominalInterestRate);
    setFee({ kind: 'pct', value: loan.interesetRateTypeDescription === 'Варијабилна' ? 0 : 1 });
  }, [loan?.loanId]);
  const cur = loan?.currencyDescription ?? 'МКД'; const maxYears = loan ? Math.max(1, Math.floor(loan.deadlineMonths / 12)) : 30;
  const own = loan ? readTerms(loan) : null;
  const terms: Terms = own && own.rate === rate ? own : { rate };
  const validAmount = Number.isFinite(amount) && amount > 0;
const validRate = Number.isFinite(rate) && rate >= 0;

const validInput = validAmount && validRate;

const safe = validInput ? amount : 0;

const safeTerms: Terms = validInput
  ? terms
  : { rate: 0 };

const a = summary(safe, years * 12, safeTerms);
// Pay the same loan normally for `fast` years, then pay off what is left.
const early = payoff(safe, years * 12, safeTerms, fast * 12, fee);
  const light = { color: '#C9D5EA', fontSize: T.small, fontWeight: '600' } as const;
  const white = { color: '#fff', fontSize: T.body, fontWeight: '700' } as const;
  const paid = (b: number[]) => b.map((x) => (safe > 0 ? Math.min(100, Math.max(0, (1 - x / safe) * 100)) : 0));
  const ok = validInput && years > 1; const gain = early.net >= 0;
  const Stat = ({ label, value }: { label: string; value: string }) => (
    <View style={{ flex: 1, gap: 4 }}><P>{label}</P><Text style={{ color: C.ink, fontSize: T.small, fontWeight: '700' }}>{value}</Text></View>
  );
  const panel = (
    <View style={{ gap: 14 }}>
      {loan ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: R.sm, padding: 10 }}>
          <Badge bank={loan.bankDescription} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={white} numberOfLines={1}>{shortBank(loan.bankDescription)}</Text>
            <Text style={light}>{pct(loan.nominalInterestRate)}{own?.fixedMonths ? `, ${pct(own.laterRate!)} ${t('after')} ${own.fixedMonths / 12} ${t('years')}` : ''}</Text>
          </View>
          <Pressable onPress={() => router.setParams({ loan: '' })} hitSlop={8} accessibilityRole="button"><Text style={{ color: C.gold, fontSize: T.small, fontWeight: '700' }}>{t('ownValues')} {'×'}</Text></Pressable>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 3 }}><NumberField dark label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur]} /></View>
        <View style={{ flex: 2 }}><NumberField dark label={t('byRate')} value={rate} onChange={setRate} suffix="%" decimals /></View>
      </View>
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={light}>{t('period')}</Text><Text style={white}>{years} {t('years')}</Text></View>
        {maxYears > 1 && <Slider {...sliderStyle(true)} accessibilityLabel={t('period')} minimumValue={1} maximumValue={maxYears} value={years} onValueChange={(y) => { setYears(y); if (fast >= y) setFast(Math.max(1, y - 1)); }} />}
      </View>
      {years > 1 && <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={light}>{t('payOffIn')}</Text><Text style={[white, { color: C.gold }]}>{fast} {t('years')}</Text></View>
        <Slider {...sliderStyle(true)} accessibilityLabel={t('payOffIn')} minimumValue={1} maximumValue={years - 1} value={Math.min(fast, years - 1)} onValueChange={setFast} />
      </View>}
      <View style={{ gap: 8 }}>
        <Text style={light}>{t('earlyFeeLabel')}</Text>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Segment dark options={[['pct', '%'], ['fixed', CUR[cur]]]} value={fee.kind} onChange={(k) => setFee({ kind: k, value: k === fee.kind ? fee.value : k === 'pct' ? 1 : 0 })} /></View>
          <View style={{ flex: 1 }}><NumberField dark label="" value={fee.value} onChange={(n) => setFee({ ...fee, value: Number.isFinite(n) && n >= 0 ? n : 0 })} suffix={fee.kind === 'pct' ? '%' : CUR[cur]} decimals={fee.kind === 'pct'} /></View>
        </View>
      </View>
    </View>
  );
  return (
    <Screen title={t('tabEarly')} panel={panel}>
      {!validAmount && <Note warn>{{ en: 'Please enter an amount greater than 0.', sq: 'Ju lutemi vendosni një shumë më të madhe se 0.', mk: 'Внесете износ поголем од 0.' }[lang]}</Note>}
      {!validRate && <Note warn>{{ en: 'Please enter a valid non-negative interest rate.', sq: 'Ju lutemi vendosni një normë interesi të vlefshme.', mk: 'Внесете валидна ненегативна каматна стапка.' }[lang]}</Note>}
      {own?.incomplete && <Note warn>{t('unclear')}</Note>}
      {ok && <>
        <Card style={{ backgroundColor: gain ? '#fff' : C.amberBg }}>
          <P style={{ color: gain ? C.soft : C.amber, fontWeight: '600' }}>{t(gain ? 'youSave' : 'netLoss')}</P>
          <Big color={gain ? C.green : C.amber}>{money(gain ? early.net : -early.net, cur)}</Big>
          <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: C.pale, paddingTop: 14 }}>
            <Stat label={t('interestSaved')} value={money(early.interestSaved, cur)} />
            <Stat label={t('feeShort')} value={money(early.feeAmount, cur)} />
            <Stat label={t('totalPaid')} value={money(early.total, cur)} />
          </View>
        </Card>
        <Card>
          <H style={{ fontWeight: '700' }}>{t('loanPaid')}</H>
          <Chart yearWord={t('years')} format={(n) => `${Math.round(n)}%`} marker={early.at} label={`${t('loanPaid')}: ${fast} ${t('years')}`}
            series={[{ values: paid(early.balances), color: C.green, fill: C.greenBg }, { values: paid(a.plan.map((p) => p.balance)), color: C.navy, dashed: true }]} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            <Legend color={C.green} text={`${t('paidOff')}: ${fast} ${t('years')}`} />
            <Legend color={C.navy} dashed text={`${t('plan')}: ${years} ${t('years')}`} />
          </View>
        </Card>
        <Disclosure title={t('details')}>
          <View>
            <Row label={t('monthly')} value={money(a.monthly, cur)} />
            {a.laterMonthly ? <Row label={`${t('later')} (${t('after')} ${terms.fixedMonths! / 12} ${t('years')})`} value={money(a.laterMonthly, cur)} /> : null}
            <Row label={t('paidUntil')} value={money(early.paidSoFar, cur)} />
            <Row label={t('leftToPay')} value={money(early.left, cur)} />
            <Row label={t('totalPlanned')} value={money(early.full.total, cur)} />
            <Row last label={t('interest')} value={money(a.cost, cur)} />
          </View>
          <P>{t('feeCheck')}</P>
          <P>{t('estimate')}</P>
        </Disclosure>
      </>}
    </Screen>
  );
}
