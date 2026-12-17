import { router, useLocalSearchParams } from 'expo-router';
import bankUrls from '../../data/bankUrls.json';
import { Linking, View } from 'react-native';
import { Text } from '../../ui/text';
import { day, money, pct, shortBank, useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { isBullet, needsDeposit, readTerms } from '../../lib/terms';
import { Badge, Button, C, Card, H, Note, P, Row, Screen, T } from '../../ui/kit';

const URLS = bankUrls as Record<string, string>;

/** One loan: all of sporedi's fields, the bank's full text, links, and the two simulations. */
export default function LoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const { loans } = useData(); const x = loans.find((l) => l.loanId === Number(id));
  if (!x) return <Screen title={t('loans')} onBack={() => router.back()}><P>{t('none')}</P></Screen>;
  const terms = readTerms(x);
  const panel = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Badge bank={x.bankDescription} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#C9D5EA', fontSize: T.small }}>{t('svt')}</Text>
        <Text style={{ color: '#fff', fontSize: T.title, fontWeight: '700' }}>{pct(x.totalCostRate)}</Text>
        <Text style={{ color: '#C9D5EA', fontSize: T.small }}>{t('rate')} {pct(x.nominalInterestRate)}{terms.fixedMonths ? `, ${pct(terms.laterRate!)} ${t('after')} ${terms.fixedMonths / 12} ${t('years')}` : ''}</Text>
      </View>
    </View>
  );
  return (
    <Screen title={shortBank(x.bankDescription)} sub={v(x.loanTypeDescription)} onBack={() => router.back()} panel={panel}>
      {needsDeposit(x) && <Note warn>{t('needsDeposit')}</Note>}
      {terms.incomplete && <Note warn>{t('unclear')}</Note>}
      {isBullet(x) && <Note warn>{t('bullet')}</Note>}
      <Card style={{ gap: 0, paddingVertical: 8 }}>
        <Row label={t('rate')} value={pct(x.nominalInterestRate)} help={t('hRate')} />
        <Row label={t('svtShort')} value={pct(x.totalCostRate)} help={t('svtHelp')} />
        <Row label={t('maxAmount')} value={money(x.maxAmount, x.currencyDescription)} />
        <Row label={t('period')} value={`${t('upTo')} ${x.deadlineMonths} ${t('months')}`} help={t('hTerm')} />
        <Row label={t('rateType')} value={v(x.interesetRateTypeDescription)} help={t(x.interesetRateTypeDescription === 'Фиксна' ? 'hFixed' : x.interesetRateTypeDescription === 'Варијабилна' ? 'hVariable' : 'hCombined')} />
        <Row label={t('secured')} value={t(x.isLoanSecured ? 'yes' : 'no')} help={t('hSecured')} />
        <Row label={t('salary')} value={t(x.incomeTypeDescription === 'Банката' ? 'thisBank' : 'otherBank')} />
        <Row label={t('fx')} value={t(x.foreignExchangeClause ? 'yes' : 'no')} help={t('hFx')} />
        <Row last label={t('updated')} value={day(x.timestamp)} />
      </Card>
      {!!x.additionalData && <Card><H style={{ fontWeight: '700' }}>{t('moreInfo')}</H><P>{x.additionalData}</P></Card>}
      {!isBullet(x) && <>
        <Button label={t('simulateEarly')} onPress={() => router.navigate({ pathname: '/early', params: { loan: String(x.loanId) } })} />
        <Button label={t('compareTime')} onPress={() => router.navigate({ pathname: '/time', params: { loan: String(x.loanId) } })} />
      </>}
      <View style={{ gap: 10 }}>
        {/^https?:/.test(x.urlLoan ?? '') && <View><Button ghost label={t('visit')} onPress={() => Linking.openURL(x.urlLoan)} /></View>}
        {!!URLS[x.bankDescription] && <View><Button ghost label={t('bankSite')} onPress={() => Linking.openURL(URLS[x.bankDescription])} /></View>}
      </View>
    </Screen>
  );
}
