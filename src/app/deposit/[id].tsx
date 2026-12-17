import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import bankUrls from '../../data/bankUrls.json';
import { Linking, View } from 'react-native';
import { Text } from '../../ui/text';
import { CUR, day, money, pct, shortBank, useData } from '../../lib/data';
import { depositInterest } from '../../lib/finance';
import { isExpired } from '../../lib/match';
import { useI18n } from '../../lib/i18n';
import { Badge, Body, Button, C, Card, H, Note, NumberField, P, Row, Screen, T } from '../../ui/kit';

export default function DepositScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { t, v } = useI18n();
  const x = useData().deposits.find((d) => d.depozitId === Number(id));
  const [amount, setAmount] = useState(() => Math.max(x?.maxAmount ?? 0, x?.currencyDescription === 'МКД' ? 100000 : 2000));
  if (!x) return <Screen title={t('deposits')} onBack={() => router.back()}><Body><P>{t('none')}</P></Body></Screen>;
  return (
    <Screen title={shortBank(x.bankDescription)} sub={t('deposits')} onBack={() => router.back()} panel={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Badge bank={x.bankDescription} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#C9D5EA', fontSize: T.small }}>{t('rate')}</Text>
          <Text style={{ color: '#fff', fontSize: T.title, fontWeight: '700' }}>{pct(x.nominalInterestRate)}</Text>
          <Text style={{ color: '#C9D5EA', fontSize: T.small }}>{x.isSightDeposit ? t('sight') : `${x.deadlineMonths} ${t('months')}`} · {v(x.interesetRateTypeDescription)}</Text>
        </View>
      </View>}>
      <Body>
        <Card>
          <NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[x.currencyDescription]} />
          {!x.isSightDeposit && <><P>{t('earn')} ({t('beforeTax')})</P>
            <Text style={{ fontSize: T.title, fontWeight: '700', color: C.green }}>{money(depositInterest(amount, x.nominalInterestRate, x.deadlineMonths), x.currencyDescription)}</Text></>}
          {amount < x.maxAmount && <Note warn>{t('tooBig')}</Note>}
          <P>{t('estimate')}</P>
        </Card>
        {isExpired(x.additionalData) && <Note warn>{t('expired')}</Note>}
        <Card style={{ gap: 0, paddingVertical: 8 }}>
          <Row label={t('rate')} value={pct(x.nominalInterestRate)} strong help={t('hRate')} /><Row label={t('period')} value={x.isSightDeposit ? t('sight') : `${x.deadlineMonths} ${t('months')}`} />
          {x.maxAmount > 0 && <Row label={t('minAmount')} value={money(x.maxAmount, x.currencyDescription)} />}
          <Row label={t('rateType')} value={v(x.interesetRateTypeDescription)} /><Row last label={t('updated')} value={day(x.timestamp)} />
        </Card>
        {!!x.additionalData && <Card><H style={{ fontWeight: '700' }}>{t('moreInfo')}</H><P>{x.additionalData}</P></Card>}
        <View style={{ gap: 10 }}>
          {/^https?:/.test(x.urlDeposit ?? '') && <View><Button ghost label={t('visit')} onPress={() => Linking.openURL(x.urlDeposit)} /></View>}
          {!!(bankUrls as Record<string, string>)[x.bankDescription] && <View><Button ghost label={t('bankSite')} onPress={() => Linking.openURL((bankUrls as Record<string, string>)[x.bankDescription])} /></View>}
        </View>
      </Body>
    </Screen>
  );
}
