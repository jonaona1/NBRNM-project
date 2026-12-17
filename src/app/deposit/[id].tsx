import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import bankUrls from '../../data/bankUrls.json';
import { CUR, day, money, pct, shortBank, useData } from '../../lib/data';
import { depositInterest } from '../../lib/finance';
import { useI18n } from '../../lib/i18n';
import { isExpired } from '../../lib/match';
import { BankHead, BankText } from '../../ui/detail';
import { Body, Button, C, Card, DataTable, H2, InfoBanner, KeyStat, Label, LinkText, NumberField, Screen, ts } from '../../ui/kit';
import { Text } from '../../ui/text';

const URLS = bankUrls as Record<string, string>;

/** One deposit, same layout as a loan. */
export default function DepositScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const x = useData().deposits.find((d) => d.depozitId === Number(id));
  const [amount, setAmount] = useState(() => Math.max(x?.maxAmount ?? 0, x?.currencyDescription === 'МКД' ? 100000 : 2000));
  if (!x) return <Screen title={t('deposits')} onBack={() => router.back()}><Body>{t('none')}</Body></Screen>;
  const term = x.isSightDeposit ? t('sight') : `${x.deadlineMonths} ${t('mo')}`;
  return (
    <Screen title={shortBank(x.bankDescription)} sub={t('deposits')} onBack={() => router.back()}>
      <BankHead bank={x.bankDescription} pill={v(x.interesetRateTypeDescription)} />
      <Card>
        <View style={{ flexDirection: 'row', gap: 16 }}><KeyStat label={t('rate')} value={pct(x.nominalInterestRate)} /><KeyStat label={t('period')} value={term} /></View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <KeyStat label={t('minAmount')} value={x.maxAmount > 0 ? money(x.maxAmount, x.currencyDescription) : '0'} />
          <KeyStat label={t('rateType')} value={v(x.interesetRateTypeDescription)} />
        </View>
      </Card>
      {isExpired(x.additionalData) && <InfoBanner>{t('expired')}</InfoBanner>}
      {!x.isSightDeposit && (
        <Card>
          <NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[x.currencyDescription]} />
          {amount < x.maxAmount ? <InfoBanner>{t('belowMin')}</InfoBanner> : <View style={{ gap: 2 }}>
            <Label>{t('earn')} ({t('beforeTax')})</Label>
            <Text style={[ts.number, { color: C.success }]}>{money(depositInterest(amount, x.nominalInterestRate, x.deadlineMonths), x.currencyDescription)}</Text>
          </View>}
          <Label>{t('estimate')}</Label>
        </Card>
      )}
      <Card style={{ gap: 4 }}>
        <H2>{t('conditions')}</H2>
        <DataTable rows={[
          { label: t('rate'), value: pct(x.nominalInterestRate), help: { text: t('hRate'), learn: 'help-nominal' } },
          { label: t('currency'), value: CUR[x.currencyDescription] ?? x.currencyDescription },
          { label: t('minAmount'), value: x.maxAmount > 0 ? money(x.maxAmount, x.currencyDescription) : '0', help: { text: t('hMin'), learn: 'help-min-amount' } },
          { label: t('rateType'), value: v(x.interesetRateTypeDescription), help: { text: t('hRateType'), learn: 'help-rate-type' } },
          { label: t('sortUpdated'), value: day(x.timestamp) },
        ]} />
      </Card>
      <BankText text={x.additionalData} />
      {/^https?:/.test(x.urlDeposit ?? '') && <Button secondary arrow="↗" label={t('visit')} onPress={() => Linking.openURL(x.urlDeposit)} />}
      {!!URLS[x.bankDescription] && <View style={{ alignItems: 'center' }}><LinkText arrow="↗" label={t('bankSite')} onPress={() => Linking.openURL(URLS[x.bankDescription])} /></View>}
    </Screen>
  );
}
