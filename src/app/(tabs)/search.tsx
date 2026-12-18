import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { SearchScreen } from '../../ui/offers';

/** Search: the sporedi lists of loans and deposits. Home opens it with ?kind=loan or ?kind=deposit, and can add ?type=, ?cur= or ?per= as a filter. */
export default function Search() {
  const p = useLocalSearchParams<{ kind?: string; type?: string; cur?: string; per?: string }>();
  const kind = p.kind === 'deposit' ? 'deposit' : 'loan';
  const preset = useMemo(() => {
    const o: Record<string, string> = {};
    if (p.type) o.type = p.type;
    if (p.cur) o.cur = p.cur;
    if (p.per) o.per = p.per;
    return Object.keys(o).length ? o : undefined;
  }, [p.type, p.cur, p.per]);
  return <SearchScreen kind={kind} setKind={(k) => router.setParams({ kind: k })} preset={preset} onPreset={() => router.setParams({ type: '', cur: '', per: '' })} />;
}
