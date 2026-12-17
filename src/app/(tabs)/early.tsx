import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text } from '../../ui/text';
import { CUR, money, pct, shortBank, useData } from '../../lib/data';
import { EarlyFee, payoff, summary, Terms } from '../../lib/finance';
import { useI18n } from '../../lib/i18n';
import { readTerms } from '../../lib/terms';
import { Chart } from '../../ui/Chart';
import { Body, C, Card, Chip, H, Note, NumberField, P, R, Row, Screen } from '../../ui/kit';

const Legend = ({ color, text }: { color: string; text: string }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 18, height: 4, borderRadius: 2, backgroundColor: color }} /><P style={{ fontSize: 14 }}>{text}</P></View>;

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
  const track = { minimumTrackTintColor: C.blue, maximumTrackTintColor: C.sky, thumbTintColor: C.deep, step: 1, style: { height: 44 } };
  return (
    <Screen title={t('tabEarly')}>
      <Body>
        {loan && <Card onPress={() => router.push({ pathname: '/loan/[id]', params: { id: loan.loanId } })}><H>{shortBank(loan.bankDescription)}</H><P>{t('byRate')} {pct(loan.nominalInterestRate)}{own?.fixedMonths ? `, ${pct(own.laterRate!)} ${t('after')} ${own.fixedMonths / 12} ${t('years')}` : ''}</P></Card>}
        <Card>
          
          <View style={{ flexDirection: 'row', gap: 12 }}><View style={{ flex: 3 }}><NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur]} /></View><View style={{ flex: 2 }}><NumberField label={t('byRate')} value={rate} onChange={setRate} suffix="%" decimals /></View></View>

          {!validAmount && (
  <Note warn>
    {{
      en: 'Please enter an amount greater than 0.',
      sq: 'Ju lutemi vendosni një shumë më të madhe se 0.',
      mk: 'Внесете износ поголем од 0.'
    }[lang]}
  </Note>
)}

{!validRate && (
  <Note warn>
    {{
      en: 'Please enter a valid non-negative interest rate.',
      sq: 'Ju lutemi vendosni një normë interesi të vlefshme.',
      mk: 'Внесете валидна ненегативна каматна стапка.'
    }[lang]}
  </Note>
)}

          <Row label={t('period')} value={`${years} ${t('years')}`} />
          {maxYears > 1 && <Slider {...track} accessibilityLabel={t('period')} minimumValue={1} maximumValue={maxYears} value={years} onValueChange={(y) => { setYears(y); if (fast >= y) setFast(Math.max(1, y - 1)); }} />}
          <Row label={t('monthly')} value={money(a.monthly, cur)} strong />
          {a.laterMonthly ? <Row label={`${t('later')} (${t('after')} ${terms.fixedMonths! / 12} ${t('years')})`} value={money(a.laterMonthly, cur)} /> : null}
          <Row label={t('interest')} value={money(a.cost, cur)} /><Row label={t('total')} value={money(a.total, cur)} />
        </Card>
        {own?.incomplete && <Note warn>{t('unclear')}</Note>}

        {validInput && years > 1 && <Card>
          <H>{t('early')}</H>
          <Row label={t('payOffAfter')} value={`${fast} ${t('years')}`} strong />
          <Slider {...track} accessibilityLabel={t('payOffAfter')} minimumValue={1} maximumValue={years - 1} value={Math.min(fast, years - 1)} onValueChange={setFast} />
          <P style={{ color: C.ink, fontWeight: '600' }}>{t('earlyFeeLabel')}</P>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <Chip label={t('feeOfDebt')} on={fee.kind === 'pct'} onPress={() => setFee({ kind: 'pct', value: fee.kind === 'pct' ? fee.value : 1 })} />
            <Chip label={t('feeFixed')} on={fee.kind === 'fixed'} onPress={() => setFee({ kind: 'fixed', value: fee.kind === 'fixed' ? fee.value : 0 })} />
          </View>
          <NumberField label={t('earlyFeeLabel')} value={fee.value} onChange={(n) => setFee({ ...fee, value: Number.isFinite(n) && n >= 0 ? n : 0 })} suffix={fee.kind === 'pct' ? '%' : CUR[cur]} decimals={fee.kind === 'pct'} />
          <P style={{ fontSize: 12 }}>{t('feeCheck')}</P>
          <View style={{ backgroundColor: early.net >= 0 ? C.greenBg : C.amberBg, borderRadius: R.sm, padding: 14, gap: 2 }}>
            <Text style={{ color: early.net >= 0 ? C.green : C.amber, fontSize: 14, fontWeight: '600' }}>{t(early.net >= 0 ? 'netSaving' : 'netLoss')}</Text>
            <Text style={{ color: early.net >= 0 ? C.green : C.amber, fontSize: 26, fontWeight: '700' }}>{money(early.net, cur)}</Text>
          </View>
          <Row label={t('paidUntil')} value={money(early.paidSoFar, cur)} />
          <Row label={t('leftToPay')} value={money(early.left, cur)} />
          <Row label={t('interestSaved')} value={money(early.interestSaved, cur)} />
          <Row label={t('earlyFeeLabel')} value={`- ${money(early.feeAmount, cur)}`} />
          <Row label={t('totalEarly')} value={money(early.total, cur)} strong />
          <Row label={t('totalPlanned')} value={money(early.full.total, cur)} />
          <P style={{ fontWeight: '600', color: C.ink }}>{t('debtLeft')}</P>
          <Chart yearWord={t('years')} marker={early.at} label={`${t('paidOff')}: ${fast} ${t('years')}`} series={[{ values: early.balances, color: C.green, fill: C.greenBg }, { values: a.plan.map((p) => p.balance), color: C.blue, dashed: true }]} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}><Legend color={C.blue} text={`${t('plan')}: ${years} ${t('years')}`} /><Legend color={C.green} text={`${t('paidOff')}: ${fast} ${t('years')}`} /></View>
          <P style={{ fontSize: 13 }}>{t('estimate')}</P>
        </Card>}
      </Body>
    </Screen>
  );
}
