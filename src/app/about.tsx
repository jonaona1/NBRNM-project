import { router } from 'expo-router';
import { useI18n } from '../lib/i18n';
import { Body, Card, H, P, Screen } from '../ui/kit';

export default function About() {
  const { t } = useI18n();
  return <Screen title={t('about')} onBack={() => router.back()}><Body>
    <Card><H>Sporedi Smart</H><P>{t('aboutText')}</P></Card>
    <Card><H>{t('important')}</H>{(['info1', 'info2', 'info3', 'info4'] as const).map((k) => <P key={k}>{t(k)}</P>)}</Card>
    <Card><H>{t('howColours')}</H><P>{t('coloursText')}</P></Card>
  </Body></Screen>;
}
