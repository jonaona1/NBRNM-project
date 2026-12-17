import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import { day, money, pct, shortBank, useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { isBullet, needsDeposit, readTerms } from '../../lib/terms';
import { Body, Button, C, Card, H, Note, P, Row, Screen } from '../../ui/kit';

export default function LoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const x = useData().loans.find((l) => l.loanId === Number(id));
  if (!x) return <Screen title={t('loans')} onBack={() => router.back()}><Body><P>{t('none')}</P></Body></Screen>;
  const terms = readTerms(x); const params = { loan: String(x.loanId) };
  return (
    <Screen title={shortBank(x.bankDescription)} onBack={() => router.back()}>
      <Body>
        <Card>
          <P>{t('svt')}</P><Text style={{ fontSize: 44, fontWeight: '800', color: C.deep }}>{pct(x.totalCostRate)}</Text>
          <Row label={t('rate')} value={pct(x.nominalInterestRate)} help={t('hRate')} />
          {terms.fixedMonths ? <Row label={`${t('after')} ${terms.fixedMonths / 12} ${t('years')}`} value={pct(terms.laterRate!)} /> : null}
          <Note>{t('svtHelp')}</Note>
        </Card>
        {needsDeposit(x) && <Note warn>{t('needsDeposit')}</Note>}
        {terms.incomplete && <Note warn>{t('unclear')}</Note>}
        {isBullet(x) ? <Note warn>{t('bullet')}</Note> : (
          <View style={{ gap: 10 }}>
            <Button label={t('useCalc')} onPress={() => router.navigate({ pathname: '/calculator', params })} />
            <Button ghost label={t('addCompare')} onPress={() => router.navigate({ pathname: '/compare', params })} />
          </View>
        )}
        <Card>
          <Row label={t('type')} value={v(x.loanTypeDescription)} /><Row label={t('maxAmount')} value={money(x.maxAmount, x.currencyDescription)} />
          <Row label={t('period')} value={`${t('upTo')} ${x.deadlineMonths} ${t('months')}`} help={t('hTerm')} /><Row label={t('rateType')} value={v(x.interesetRateTypeDescription)} help={t(x.interesetRateTypeDescription === 'Фиксна' ? 'hFixed' : x.interesetRateTypeDescription === 'Варијабилна' ? 'hVariable' : 'hCombined')} />
          <Row label={t('secured')} value={t(x.isLoanSecured ? 'yes' : 'no')} help={t('hSecured')} /><Row label={t('salary')} value={t(x.incomeTypeDescription === 'Банката' ? 'yes' : 'no')} />
          <Row label={t('fx')} value={t(x.foreignExchangeClause ? 'yes' : 'no')} help={t('hFx')} /><Row label={t('updated')} value={day(x.timestamp)} />
        </Card>
        {!!x.additionalData && <Card><H>{t('conditions')}</H><P>{x.additionalData}</P></Card>}
        {/^https?:/.test(x.urlLoan ?? '') && <Button ghost label={t('open')} onPress={() => Linking.openURL(x.urlLoan)} />}
      </Body>
    </Screen>
  );
}
