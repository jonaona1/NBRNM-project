import { router, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';
import bankUrls from '../../data/bankUrls.json';
import { CUR, day, money, pct, shortBank, useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { isExpired } from '../../lib/match';
import { isBullet, needsDeposit, readTerms } from '../../lib/terms';
import { BankHead, BankText } from '../../ui/detail';
import { Body, Button, Card, DataTable, H2, InfoBanner, KeyStat, LinkText, Screen } from '../../ui/kit';

const URLS = bankUrls as Record<string, string>;

/** One loan, same layout as every offer: bank, four key numbers, terms, the bank's own text, actions. */
export default function LoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, f, v } = useI18n();
  const x = useData().loans.find((l) => l.loanId === Number(id));
  if (!x) return <Screen title={t('loans')} onBack={() => router.back()}><Body>{t('none')}</Body></Screen>;
  const terms = readTerms(x);
  const bullet = isBullet(x);
  return (
    <Screen title={shortBank(x.bankDescription)} sub={v(x.loanTypeDescription)} onBack={() => router.back()}>
      <BankHead bank={x.bankDescription} pill={v(x.interesetRateTypeDescription)} />
      <Card>
        <View style={{ flexDirection: 'row', gap: 16 }}><KeyStat label={t('svtShort')} value={pct(x.totalCostRate)} /><KeyStat label={t('nominal')} value={pct(x.nominalInterestRate)} /></View>
        <View style={{ flexDirection: 'row', gap: 16 }}><KeyStat label={t('maxAmount')} value={money(x.maxAmount, x.currencyDescription)} /><KeyStat label={t('maxTerm')} value={`${x.deadlineMonths} ${t('mo')}`} /></View>
        {terms.fixedMonths && terms.laterRate != null ? <KeyStat label={f('afterYears', { n: terms.fixedMonths / 12 })} value={pct(terms.laterRate)} /> : null}
      </Card>
      {needsDeposit(x) && <InfoBanner>{t('needsDeposit')}</InfoBanner>}
      {terms.incomplete && <InfoBanner>{t('unclear')}</InfoBanner>}
      {bullet && <InfoBanner>{t('bullet')}</InfoBanner>}
      {isExpired(x.additionalData) && <InfoBanner>{t('expired')}</InfoBanner>}
      <Card style={{ gap: 4 }}>
        <H2>{t('conditions')}</H2>
        <DataTable rows={[
          { label: t('rateType'), value: v(x.interesetRateTypeDescription), help: { text: t('hRateType'), learn: 'help-rate-type' } },
          { label: t('currency'), value: CUR[x.currencyDescription] ?? x.currencyDescription, help: { text: t('hCur') } },
          { label: t('secured'), value: t(x.isLoanSecured ? 'yes' : 'no'), help: { text: t('hSecured'), learn: 'help-secured' } },
          { label: t('salary'), value: t(x.incomeTypeDescription === 'Банката' ? 'thisBank' : 'otherBank'), help: { text: t('hSalary'), learn: 'help-salary' } },
          { label: t('fx'), value: t(x.foreignExchangeClause ? 'yes' : 'no'), help: { text: t('hFx'), learn: 'help-fx-clause' } },
          { label: t('sortUpdated'), value: day(x.timestamp) },
        ]} />
      </Card>
      <BankText text={x.additionalData} />
      {!bullet && <>
        <Button label={t('simulateEarly')} onPress={() => router.navigate({ pathname: '/early', params: { loan: String(x.loanId) } })} />
        <Button label={t('compareTime')} onPress={() => router.navigate({ pathname: '/time', params: { loan: String(x.loanId) } })} />
      </>}
      {/^https?:/.test(x.urlLoan ?? '') && <Button secondary arrow="↗" label={t('visit')} onPress={() => Linking.openURL(x.urlLoan)} />}
      {!!URLS[x.bankDescription] && <View style={{ alignItems: 'center' }}><LinkText arrow="↗" label={t('bankSite')} onPress={() => Linking.openURL(URLS[x.bankDescription])} /></View>}
    </Screen>
  );
}
