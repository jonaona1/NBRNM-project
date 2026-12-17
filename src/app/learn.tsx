import { router } from 'expo-router';
import { useI18n } from '../lib/i18n';
import { Body, Card, H, P, Screen } from '../ui/kit';

export default function Learn() {
  const { t, v } = useI18n();
  const terms = [[t('rate'), t('hRate')], [t('svt'), t('svtHelp')], [v('Фиксна'), t('hFixed')], [v('Варијабилна'), t('hVariable')], [v('Комбинирана'), t('hCombined')], [t('secured'), t('hSecured')], [t('fx'), t('hFx')], [t('period'), t('hTerm')], [t('deposits'), t('hDeposit')]];
  return <Screen title={t('learn')} onBack={() => router.back()}><Body>{terms.map(([a, b]) => <Card key={a}><H>{a}</H><P>{b}</P></Card>)}</Body></Screen>;
}
