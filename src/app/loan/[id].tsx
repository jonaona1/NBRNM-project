import { router, useLocalSearchParams } from 'expo-router';
import bankUrls from '../../data/bankUrls.json';
import { Linking, View } from 'react-native';
import { Text } from '../../ui/text';
import { day, money, pct, shortBank, useData } from '../../lib/data';
import { extraCost, loanLevel, typicalSvt } from '../../lib/level';
import { useI18n } from '../../lib/i18n';
import { isBullet, needsDeposit, readTerms } from '../../lib/terms';
import { LEVEL, LevelTag, Scale } from '../../ui/Level';
import { Body, Button, C, Card, H, Note, P, Row, Screen } from '../../ui/kit';

export default function LoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const { loans } = useData(); const x = loans.find((l) => l.loanId === Number(id));
  if (!x) return <Screen title={t('loans')} onBack={() => router.back()}><Body><P>{t('none')}</P></Body></Screen>;
  const terms = readTerms(x); const params = { loan: String(x.loanId) };
  const typical = needsDeposit(x) || isBullet(x) ? null : typicalSvt(loans, x); const home = x.loanTypeDescription === 'Станбени'; const mkd = x.currencyDescription === 'МКД';
  const amount = Math.min(x.maxAmount, home ? (mkd ? 3600000 : 60000) : mkd ? 300000 : 5000); const months = Math.min(x.deadlineMonths, home ? 240 : 60);
  const cost = extraCost(amount, months, x.totalCostRate); const diff = typical ? cost - extraCost(amount, months, typical) : 0; const level = typical ? loanLevel(x.totalCostRate, typical) : null;
  return (
    <Screen title={shortBank(x.bankDescription)} onBack={() => router.back()}>
      <Body>
        <Card>
          <P>{t('svt')}</P><Text style={{ fontSize: 34, fontWeight: '700', color: C.deep }}>{pct(x.totalCostRate)}</Text>
          <Row label={t('rate')} value={pct(x.nominalInterestRate)} help={t('hRate')} />
          {terms.fixedMonths ? <Row label={`${t('after')} ${terms.fixedMonths / 12} ${t('years')}`} value={pct(terms.laterRate!)} /> : null}
          <Note>{t('svtHelp')}</Note>
        </Card>
        {typical && level && <Card>
          <P>{t('extra')} ({money(amount, x.currencyDescription)}, {months} {t('months')})</P>
          <Text style={{ fontSize: 30, fontWeight: '700', color: C.ink }}>{money(cost, x.currencyDescription)}</Text>
          <LevelTag kind="loan" level={level} />
          <Text style={{ color: LEVEL[level].ink, fontSize: 15, fontWeight: '600' }}>{money(Math.abs(diff), x.currencyDescription)} {t(diff <= 0 ? 'lessThan' : 'moreThan')}</Text>
          <Scale ratio={x.totalCostRate / typical} />
          <P style={{ fontSize: 13 }}>{t('estimate')}</P>
        </Card>}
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
          <Row label={t('secured')} value={t(x.isLoanSecured ? 'yes' : 'no')} help={t('hSecured')} /><Row label={t('salary')} value={t(x.incomeTypeDescription === 'Банката' ? 'thisBank' : 'otherBank')} />
          <Row label={t('fx')} value={t(x.foreignExchangeClause ? 'yes' : 'no')} help={t('hFx')} /><Row label={t('updated')} value={day(x.timestamp)} />
        </Card>
        {!!x.additionalData && <Card><H>{t('moreInfo')}</H><P>{x.additionalData}</P></Card>}
        {/^https?:/.test(x.urlLoan ?? '') && <Button label={t('visit')} onPress={() => Linking.openURL(x.urlLoan)} />}
        {!!(bankUrls as Record<string, string>)[x.bankDescription] && <Button ghost label={t('bankSite')} onPress={() => Linking.openURL((bankUrls as Record<string, string>)[x.bankDescription])} />}
      </Body>
    </Screen>
  );
}
