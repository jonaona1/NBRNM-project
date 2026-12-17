import { router } from 'expo-router';
import { useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { Screen } from '../../ui/kit';
import { DepositCard, OfferList } from '../../ui/offers';

export default function Deposits() {
  const { deposits } = useData(); const { t } = useI18n();
  return <Screen title={t('deposits')}><OfferList items={deposits} kind="deposit" id={(x) => x.depozitId} render={(x) => <DepositCard d={x} onPress={() => router.push({ pathname: '/deposit/[id]', params: { id: x.depozitId } })} />} /></Screen>;
}
