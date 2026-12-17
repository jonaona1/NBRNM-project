import { ReactNode, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CUR, day, Deposit, Loan, money, pct, shortBank, useData } from '../lib/data';
import { Key, useI18n } from '../lib/i18n';
import { byTotalCost } from '../lib/terms';
import { Badge, Button, C, Card, Chip, Disclosure, H, Icon, P, R, Screen, T } from './kit';

/** One compact offer row: logo, bank and type on the left, the main rate on the right, one grey line under. */
const OfferRow = ({ bank, sub, rate, rateSub, line, onPress }: { bank: string; sub: string; rate: string; rateSub?: string; line: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ backgroundColor: '#fff', borderRadius: R.md, padding: 16, gap: 8, boxShadow: '0 4px 14px rgba(1,36,82,0.06)', opacity: pressed ? 0.85 : 1 })}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Badge bank={bank} size={40} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ color: C.ink, fontSize: T.body, fontWeight: '600' }} numberOfLines={1}>{shortBank(bank)}</Text>
        <Text style={{ color: C.soft, fontSize: T.small }} numberOfLines={1}>{sub}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: C.navy, fontSize: T.title, fontWeight: '700' }}>{rate}</Text>
        {rateSub ? <Text style={{ color: C.soft, fontSize: T.small }}>{rateSub}</Text> : null}
      </View>
    </View>
    <Text style={{ color: C.soft, fontSize: T.small }} numberOfLines={1}>{line}</Text>
  </Pressable>
);

export const LoanCard = ({ loan, onPress }: { loan: Loan; onPress: () => void }) => {
  const { t, v } = useI18n();
  return <OfferRow bank={loan.bankDescription} sub={v(loan.loanTypeDescription)} rate={pct(loan.totalCostRate)} rateSub={`${t('byRate')} ${pct(loan.nominalInterestRate)}`}
    line={`${t('upTo')} ${money(loan.maxAmount, loan.currencyDescription)} · ${t('upTo')} ${loan.deadlineMonths} ${t('mo')}`} onPress={onPress} />;
};
export const DepositCard = ({ d, onPress }: { d: Deposit; onPress: () => void }) => {
  const { t, v } = useI18n();
  return <OfferRow bank={d.bankDescription} sub={d.isSightDeposit ? t('sight') : `${d.deadlineMonths} ${t('mo')}`} rate={pct(d.nominalInterestRate)}
    line={`${t('from')} ${d.maxAmount > 0 ? money(d.maxAmount, d.currencyDescription) : CUR[d.currencyDescription]} · ${v(d.interesetRateTypeDescription)}`} onPress={onPress} />;
};

/** The "Важни информации" box from under sporedi's tables, same wording, closed to one line. */
export const Important = ({ kind }: { kind: 'loan' | 'deposit' }) => {
  const { t } = useI18n();
  return (
    <Disclosure title={t('important')}>
      {(['imp1', 'imp2', 'imp3'] as const).map((k) => <View key={k} style={{ flexDirection: 'row', gap: 8 }}><Text style={{ color: C.gold, fontSize: T.small }}>{'•'}</Text><P style={{ flex: 1 }}>{t(k)}</P></View>)}
      <P style={{ color: C.amber }}>{t(kind === 'loan' ? 'impLoan' : 'impDeposit')}</P>
    </Disclosure>
  );
};

type Group = { key: string; label: string; options: { value: string; label: string }[]; test: (item: any, value: string) => boolean };
const uniq = (a: string[]) => [...new Set(a)];
/** The Search screen body: navy panel with the switch, filters and sort, then the list. */
export function OfferList<T extends Loan | Deposit>({ items, kind, render, id, title, head }: { items: T[]; kind: 'loan' | 'deposit'; render: (x: T) => any; id: (x: T) => number; title: string; head: ReactNode }) {
  const { t, v } = useI18n(); const inset = useSafeAreaInsets();
  const {
  loanDeadlines,
  depositDeadlines,
  incomeTypes
} = useData();
  const [f, setF] = useState<Record<string, string>>({ cur: 'МКД' });
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>(() => (kind === 'loan' ? { key: 'cost', dir: 1 } : { key: 'rate', dir: -1 })); const [open, setOpen] = useState(false);
  const groups = useMemo<Group[]>(() => {
    const opt = (get: (x: any) => string) => uniq(items.map(get)).map((x) => ({ value: x, label: CUR[x] ?? v(shortBank(x)) }));
    const availableMonths = [
  ...new Set(items.map(x => x.deadlineMonths))
].sort((a, b) => a - b);

const months = kind === 'loan'
  ? (loanDeadlines.length > 0
      ? loanDeadlines
      : availableMonths)
  : (depositDeadlines.length > 0
      ? depositDeadlines
      : availableMonths);
    return [
      { key: 'cur', label: t('currency'), options: opt((x) => x.currencyDescription), test: (x, y) => x.currencyDescription === y },
      ...(kind === 'loan' ? [{ key: 'type', label: t('type'), options: opt((x) => x.loanTypeDescription), test: (x: any, y: string) => x.loanTypeDescription === y }] : []),
      { key: 'months', label: t(kind === 'loan' ? 'minTerm' : 'period'), options: months.map((m) => ({ value: String(m), label: m === 0 && kind === 'deposit' ? t('sight') : `${m} ${t('mo')}` })), test: (x, y) => (kind === 'loan' ? x.deadlineMonths >= +y : x.deadlineMonths === +y) },
      { key: 'rate', label: t('rateType'), options: opt((x) => x.interesetRateTypeDescription), test: (x, y) => x.interesetRateTypeDescription === y },
      ...(kind === 'loan' ? [
        { key: 'sec', label: t('secured'), options: [{ value: '1', label: t('yes') }, { value: '0', label: t('no') }], test: (x: any, y: string) => x.isLoanSecured === (y === '1') },
        { key: 'sal', label: t('salary'), test: (x: any, y: string) => x.incomeTypeDescription === y,
          options: (incomeTypes.length ? incomeTypes.map((i) => i.description) : ['Банката', 'Друга банка']).map((d) => ({ value: d, label: d === 'Банката' ? t('thisBank') : d === 'Друга банка' ? t('otherBank') : v(d) })) }] : []),
      { key: 'bank', label: t('bank'), options: opt((x) => x.bankDescription), test: (x, y) => x.bankDescription === y },
    ];
  }, [items, kind, t, v, loanDeadlines, depositDeadlines, incomeTypes]);
  // Sporedi lets you sort by every column. [key, label, compare ascending, first direction]
  const sorts = useMemo(() => {
    const str = (g: (x: any) => string) => (a: any, b: any) => g(a).localeCompare(g(b), 'mk');
    const num = (g: (x: any) => number) => (a: any, b: any) => g(a) - g(b);
    const list: [string, Key, (a: any, b: any) => number, 1 | -1][] = kind === 'loan' ? [
      ['cost', 'sortCost', (a, b) => byTotalCost(a, b), 1], ['rate', 'sortRate', num((x) => x.nominalInterestRate), 1],
      ['amount', 'maxAmount', num((x) => x.maxAmount), -1], ['months', 'maxTerm', num((x) => x.deadlineMonths), -1],
      ['bank', 'institution', str((x) => x.bankDescription), 1], ['cur', 'currency', str((x) => x.currencyDescription), 1],
      ['fx', 'fx', num((x) => Number(x.foreignExchangeClause)), 1], ['time', 'sortUpdated', str((x) => x.timestamp), -1],
    ] : [
      ['rate', 'sortRate', num((x) => x.nominalInterestRate), -1], ['amount', 'minAmount', num((x) => x.maxAmount), 1],
      ['months', 'period', num((x) => x.deadlineMonths), 1], ['bank', 'institution', str((x) => x.bankDescription), 1],
      ['cur', 'currency', str((x) => x.currencyDescription), 1], ['rtype', 'rateType', str((x) => x.interesetRateTypeDescription), 1],
      ['time', 'sortUpdated', str((x) => x.timestamp), -1],
    ];
    return list;
  }, [kind]);
  const current = sorts.find((x) => x[0] === sort.key) ?? sorts[0];
  const shown = useMemo(() => {
    const cmp = current[2];
    return items.filter((x) => groups.every((g) => !f[g.key] || g.test(x, f[g.key]))).sort((a, b) => cmp(a, b) * sort.dir);
  }, [items, groups, f, sort.dir, current]);
  const pickSort = (k: string, first: 1 | -1) => setSort((o) => (o.key === k ? { key: k, dir: o.dir === 1 ? -1 : 1 } : { key: k, dir: first }));
  const arrow = sort.dir === 1 ? '\u2191' : '\u2193';
  const active = Object.values(f).filter(Boolean).length;
  const pick = (k: string, val: string) => setF((o) => ({ ...o, [k]: o[k] === val ? '' : val }));
  // Short name of the current sort for the button ("Подреди: СВТ ↑")
  const sortName = current[0] === 'cost' ? t('svtShort') : current[0] === 'rate' ? t('byRate') : t(current[1]);
  // The newest update among these offers
  const newest = items.reduce((m, x) => (x.timestamp > m ? x.timestamp : m), '');
  const chips = groups.filter((g) => f[g.key]).map((g) => ({ key: g.key, label: g.options.find((o) => o.value === f[g.key])?.label ?? f[g.key] }));
  const pill = { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: R.pill, paddingHorizontal: 16, height: 40 } as const;
  return (
    <Screen title={title} scroll={false} panel={<>
      {head}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={pill}>
          <Icon name="filter" size={18} color={C.navy} /><Text style={{ color: C.navy, fontWeight: '700', fontSize: T.small }}>{t('filter')}{active ? ` (${active})` : ''}</Text>
        </Pressable>
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={[pill, { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)' }]}>
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: T.small, flexShrink: 1 }} numberOfLines={1}>{t('sort')}: {sortName} <Text style={{ color: C.gold, fontWeight: '700' }}>{arrow}</Text></Text>
        </Pressable>
      </View>
      {chips.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chips.map((c) => <Chip key={c.key} dark label={c.label} onRemove={() => setF((o) => ({ ...o, [c.key]: '' }))} />)}
      </View>}
    </>}>
      <FlatList data={shown} keyExtractor={(x) => String(id(x))} renderItem={({ item }) => render(item)} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
        ListHeaderComponent={<P>{shown.length} {t('offers')}{newest ? ` · ${t('updated')} ${day(newest)}` : ''}</P>}
        ListFooterComponent={<View style={{ marginTop: 6 }}><Important kind={kind} /></View>}
        ListEmptyComponent={<Card><P>{t('none')}</P><Button ghost label={t('clear')} onPress={() => setF({})} /></Card>} />
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top, paddingBottom: inset.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <Text style={{ flex: 1, fontSize: T.title, fontWeight: '700', color: C.ink }}>{t('filter')}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close"><Icon name="close" color={C.ink} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 20 }}>
            <View style={{ gap: 8 }}><H>{t('sort')}</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{sorts.map(([k, l, , first]) => <Chip key={k} label={sort.key === k ? `${t(l)} ${arrow}` : t(l)} on={sort.key === k} onPress={() => pickSort(k, first)} />)}</View></View>
            {groups.map((g) => <View key={g.key} style={{ gap: 8 }}><H>{g.label}</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.options.map((o) => <Chip key={o.value} label={o.label} on={f[g.key] === o.value} onPress={() => pick(g.key, o.value)} />)}</View></View>)}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10, padding: 16 }}><View style={{ flex: 1 }}><Button ghost arrow={false} label={t('clear')} onPress={() => setF({})} /></View><View style={{ flex: 2 }}><Button label={`${t('show')} ${shown.length}`} onPress={() => setOpen(false)} /></View></View>
        </View>
      </Modal>
    </Screen>
  );
}
