import { router, useLocalSearchParams } from 'expo-router';
import bankUrls from '../../data/bankUrls.json';
import { Linking, View } from 'react-native';
import { Text } from '../../ui/text';
import { day, money, pct, shortBank, useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { isBullet, needsDeposit, readTerms } from '../../lib/terms';
import { Body, Button, C, Card, H, Note, P, Row, Screen } from '../../ui/kit';

export default function LoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const { loans } = useData(); const x = loans.find((l) => l.loanId === Number(id));
  if (!x) return <Screen title={t('loans')} onBack={() => router.back()}><Body><P>{t('none')}</P></Body></Screen>;
  const terms = readTerms(x);
  return (
    <Screen title={shortBank(x.bankDescription)} onBack={() => router.back()}>
      <Body>
        <Card>
          <P>{t('svt')}</P><Text style={{ fontSize: 34, fontWeight: '700', color: C.deep }}>{pct(x.totalCostRate)}</Text>
          <Row label={t('rate')} value={pct(x.nominalInterestRate)} help={t('hRate')} />
          {terms.fixedMonths ? <Row label={`${t('after')} ${terms.fixedMonths / 12} ${t('years')}`} value={pct(terms.laterRate!)} /> : null}
          <Note>{t('svtHelp')}</Note>
        </Card>
        {needsDeposit(x) && <Note warn>{t('needsDeposit')}</Note>}
        {terms.incomplete && <Note warn>{t('unclear')}</Note>}
        {isBullet(x) && <Note warn>{t('bullet')}</Note>}
        <Card>
          <Row label={t('type')} value={v(x.loanTypeDescription)} /><Row label={t('maxAmount')} value={money(x.maxAmount, x.currencyDescription)} />
          <Row label={t('period')} value={`${t('upTo')} ${x.deadlineMonths} ${t('months')}`} help={t('hTerm')} /><Row label={t('rateType')} value={v(x.interesetRateTypeDescription)} help={t(x.interesetRateTypeDescription === 'Фиксна' ? 'hFixed' : x.interesetRateTypeDescription === 'Варијабилна' ? 'hVariable' : 'hCombined')} />
          <Row label={t('secured')} value={t(x.isLoanSecured ? 'yes' : 'no')} help={t('hSecured')} /><Row label={t('salary')} value={t(x.incomeTypeDescription === 'Банката' ? 'thisBank' : 'otherBank')} />
          <Row label={t('fx')} value={t(x.foreignExchangeClause ? 'yes' : 'no')} help={t('hFx')} /><Row label={t('updated')} value={day(x.timestamp)} />
        </Card>
        {!!x.additionalData && <Card><H>{t('moreInfo')}</H><P>{x.additionalData}</P></Card>}
        {/^https?:/.test(x.urlLoan ?? '') && <Button ghost label={t('visit')} onPress={() => Linking.openURL(x.urlLoan)} />}
        {!!(bankUrls as Record<string, string>)[x.bankDescription] && <Button ghost label={t('bankSite')} onPress={() => Linking.openURL((bankUrls as Record<string, string>)[x.bankDescription])} />}
        {!isBullet(x) && <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 }}>
          <Button label={t('simulateEarly')} onPress={() => router.navigate({ pathname: '/early', params: { loan: String(x.loanId) } })} />
          <Button label={t('compareTime')} onPress={() => router.navigate({ pathname: '/time', params: { loan: String(x.loanId) } })} />
        </View>}
      </Body>
    </Screen>
  );
}
