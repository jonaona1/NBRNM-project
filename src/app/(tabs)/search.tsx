import { router, useLocalSearchParams } from 'expo-router';
import { SearchScreen } from '../../ui/offers';

/** Search: the sporedi lists of loans and deposits. Home's cards open it with ?kind=loan or ?kind=deposit. */
export default function Search() {
  const kind = useLocalSearchParams<{ kind?: string }>().kind === 'deposit' ? 'deposit' : 'loan';
  return <SearchScreen kind={kind} setKind={(k) => router.setParams({ kind: k })} />;
}
