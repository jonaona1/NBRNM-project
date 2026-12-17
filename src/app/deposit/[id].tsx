import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import bankUrls from '../../data/bankUrls.json';
import { Linking } from 'react-native';
import { Text } from '../../ui/text';
import { CUR, day, money, pct, shortBank, useData } from '../../lib/data';
import { depositInterest } from '../../lib/finance';
import { isExpired } from '../../lib/match';
import { useI18n } from '../../lib/i18n';
import { Body, Button, C, Card, H, Note, NumberField, P, Row, Screen } from '../../ui/kit';

export default function DepositScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const x = useData().deposits.find((d) => d.depozitId === Number(id));
  const [amount, setAmount] = useState(() => Math.max(x?.maxAmount ?? 0, x?.currencyDescription === 'МКД' ? 100000 : 2000));
  if (!x) return <Screen title={t('deposits')} onBack={() => router.back()}><Body><P>{t('none')}</P></Body></Screen>;
  return (
    <Screen title={shortBank(x.bankDescription)} onBack={() => router.back()}>
      <Body>
        <Card>
          <NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[x.currencyDescription]} />
          {!x.isSightDeposit && <><P>{t('earn')} ({t('beforeTax')})</P>
            <Text style={{ fontSize: 30, fontWeight: '700', color: C.green }}>{money(depositInterest(amount, x.nominalInterestRate, x.deadlineMonths), x.currencyDescription)}</Text></>}
          {amount < x.maxAmount && <Note warn>{t('tooBig')}</Note>}
          <P style={{ fontSize: 13 }}>{t('estimate')}</P>
        </Card>
        {isExpired(x.additionalData) && <Note warn>{t('expired')}</Note>}
        <Card>
          <Row label={t('rate')} value={pct(x.nominalInterestRate)} strong help={t('hRate')} /><Row label={t('period')} value={x.isSightDeposit ? t('sight') : `${x.deadlineMonths} ${t('months')}`} />
          {x.maxAmount > 0 && <Row label={t('minAmount')} value={money(x.maxAmount, x.currencyDescription)} />}
          <Row label={t('rateType')} value={v(x.interesetRateTypeDescription)} /><Row label={t('updated')} value={day(x.timestamp)} />
        </Card>
        {!!x.additionalData && <Card><H>{t('moreInfo')}</H><P>{x.additionalData}</P></Card>}
        {/^https?:/.test(x.urlDeposit ?? '') && <Button label={t('visit')} onPress={() => Linking.openURL(x.urlDeposit)} />}
        {!!(bankUrls as Record<string, string>)[x.bankDescription] && <Button ghost label={t('bankSite')} onPress={() => Linking.openURL((bankUrls as Record<string, string>)[x.bankDescription])} />}
      </Body>
    </Screen>
  );
}
