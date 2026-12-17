import { router } from 'expo-router';
import { useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { Screen } from '../../ui/kit';
import { LoanCard, OfferList } from '../../ui/offers';

export default function Loans() {
  const { loans } = useData(); const { t } = useI18n();
  return <Screen title={t('loans')}><OfferList items={loans} kind="loan" id={(x) => x.loanId} render={(x) => <LoanCard loan={x} onPress={() => router.push({ pathname: '/loan/[id]', params: { id: x.loanId } })} />} /></Screen>;
}
