import { router, useLocalSearchParams } from 'expo-router';
import { useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { Screen, Segment } from '../../ui/kit';
import { DepositCard, LoanCard, OfferList } from '../../ui/offers';

export default function Offers() {
  const { loans, deposits } = useData(); const { t } = useI18n();
  const kind = useLocalSearchParams<{ kind?: string }>().kind === 'deposit' ? 'deposit' : 'loan';
  return (
    <Screen title={t('tabSearch')}>
      <Segment options={[['loan', t('loans')], ['deposit', t('deposits')]]} value={kind} onChange={(k) => router.setParams({ kind: k })} />
      {kind === 'loan'
        ? <OfferList key="loan" items={loans} kind="loan" id={(x) => x.loanId} render={(x) => <LoanCard loan={x} onPress={() => router.push({ pathname: '/loan/[id]', params: { id: x.loanId } })} />} />
        : <OfferList key="deposit" items={deposits} kind="deposit" id={(x) => x.depozitId} render={(x) => <DepositCard d={x} onPress={() => router.push({ pathname: '/deposit/[id]', params: { id: x.depozitId } })} />} />}
    </Screen>
  );
}
