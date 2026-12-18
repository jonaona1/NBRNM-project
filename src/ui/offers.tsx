import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { CUR, day, Deposit, Loan, money, pct, shortBank, useData } from '../lib/data';
import { Key, useI18n } from '../lib/i18n';
import { byTotalCost, readTerms } from '../lib/terms';
import { Accordion, Badge, Body, Button, C, Card, EmptyState, H2, Icon, Label, LinkText, Option, R, ScreenHeader, Segment, Select, shadow, SP, ts } from './kit';
import { Text } from './text';

type Kind = 'loan' | 'deposit';
type Item = Loan | Deposit;

/** One compact row: logo, bank and one line, the main number on the right. */
const OfferRow = ({ bank, line, value, valueLabel, warn, onPress, first, last }: { bank: string; line: string; value: string; valueLabel: string; warn?: string; onPress: () => void; first: boolean; last: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button"
    style={({ pressed }) => [{ backgroundColor: C.surface, marginHorizontal: SP.side, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76 },
      !last && { borderBottomWidth: 1, borderBottomColor: C.line },
      first && { borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg }, last && { borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg },
      pressed && { backgroundColor: C.muted }]}>
    <Badge bank={bank} size={40} />
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={{ color: C.ink, fontSize: 15, lineHeight: 20, fontWeight: '600' }} numberOfLines={1}>{shortBank(bank)}</Text>
      <Label numberOfLines={2}>{line}</Label>
      {warn ? <View style={{ alignSelf: 'flex-start', backgroundColor: C.warnBg, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, marginTop: 2 }}><Text style={{ color: C.warn, fontSize: 12, fontWeight: '600' }}>{warn}</Text></View> : null}
    </View>
    <View style={{ alignItems: 'flex-end' }}>
      <Text style={{ color: C.navy700, fontSize: 18, fontWeight: '700' }}>{value}</Text>
      <Text style={{ color: C.navy700, fontSize: 11, fontWeight: '500' }}>{valueLabel}</Text>
    </View>
    <Icon name="next" size={18} />
  </Pressable>
);

/** The "Важни информации" box from under sporedi's tables, same wording, closed by default. */
export const Important = ({ kind }: { kind: Kind }) => {
  const { t } = useI18n();
  return (
    <Accordion card title={t('important')}>
      {(['imp1', 'imp2', 'imp3', kind === 'loan' ? 'impLoan' : 'impDeposit'] as const).map((k) => <Body key={k}>{t(k)}</Body>)}
    </Accordion>
  );
};

/** Small heading above a group of filters. */
const GroupTitle = ({ children }: { children: string }) => <Text style={{ color: C.navy700, fontSize: 13, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' }}>{children}</Text>;

type Filter = { key: string; label: Key; options: Option[]; test: (x: any, v: string) => boolean; learn?: string };
const ALL = '';
const uniq = (a: string[]) => [...new Set(a)];

/** Search: Loans/Deposits switch, a card of dropdown filters, then results only after "Search". */
export function SearchScreen({ kind, setKind, preset, onPreset }: { kind: Kind; setKind: (k: Kind) => void; preset?: Record<string, string>; onPreset?: () => void }) {
  const { t, f: fill, v } = useI18n();
  const { loans, deposits, loanDeadlines, depositDeadlines, incomeTypes } = useData();
  const items: Item[] = kind === 'loan' ? loans : deposits;
  const [f, setF] = useState<Record<string, string>>({});
  const [searched, setSearched] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sort, setSort] = useState(kind === 'loan' ? 'cost' : 'rate');
  const [dir, setDir] = useState<'low' | 'high'>(kind === 'loan' ? 'low' : 'high');
  const list = useRef<FlatList<Item>>(null);
  // Switching between loans and deposits starts a new search
  useEffect(() => { setF({}); setSearched(false); setSort(kind === 'loan' ? 'cost' : 'rate'); setDir(kind === 'loan' ? 'low' : 'high'); }, [kind]);
  // Opened from Home with a filter (housing loans, 12-month deposits): show those results at once
  const presetKey = JSON.stringify(preset ?? {});
  useEffect(() => { if (preset && Object.keys(preset).length) { setF(preset); setSearched(true); onPreset?.(); } }, [kind, presetKey]);

  const filters = useMemo<Filter[]>(() => {
    const all = (opts: Option[]): Option[] => [{ value: ALL, label: t('all') }, ...opts];
    const fromData = (get: (x: any) => string, hint?: (x: string) => string | undefined) =>
      all(uniq(items.map(get)).sort((a, b) => a.localeCompare(b, 'mk')).map((x) => ({ value: x, label: CUR[x] ?? v(shortBank(x)), hint: hint?.(x) })));
    const known = [...new Set(items.map((x) => x.deadlineMonths))].sort((a, b) => a - b);
    const months = (kind === 'loan' ? loanDeadlines : depositDeadlines).length ? (kind === 'loan' ? loanDeadlines : depositDeadlines) : known;
    const rateHint = (x: string) => t(x === 'Фиксна' ? 'hFixedOne' : x === 'Варијабилна' ? 'hVariableOne' : 'hCombinedOne');
    const monthOpts = all(months.map((m) => ({ value: String(m), label: m === 0 && kind === 'deposit' ? t('sight') : `${m} ${t('mo')}` })));
    const rate: Filter = { key: 'rate', label: 'rateType', options: fromData((x) => x.interesetRateTypeDescription, rateHint), test: (x, y) => x.interesetRateTypeDescription === y, learn: 'help-rate-type' };
    const cur: Filter = { key: 'cur', label: 'currency', options: fromData((x) => x.currencyDescription), test: (x, y) => x.currencyDescription === y };
    const bank: Filter = { key: 'bank', label: 'bank', options: fromData((x) => x.bankDescription), test: (x, y) => x.bankDescription === y };
    if (kind === 'deposit') return [cur, { key: 'months', label: 'period', options: monthOpts, test: (x, y) => x.deadlineMonths === +y }, rate, bank];
    const incomes = incomeTypes.length ? incomeTypes.map((i) => i.description) : ['Банката', 'Друга банка'];
    return [
      { key: 'type', label: 'type', options: fromData((x) => x.loanTypeDescription), test: (x, y) => x.loanTypeDescription === y },
      rate, cur,
      { key: 'months', label: 'minTerm', options: monthOpts, test: (x, y) => x.deadlineMonths >= +y },
      { key: 'sal', label: 'salary', learn: 'help-salary', test: (x, y) => x.incomeTypeDescription === y,
        options: all(incomes.map((d) => ({ value: d, label: d === 'Банката' ? t('thisBank') : d === 'Друга банка' ? t('otherBank') : v(d), hint: d === 'Банката' ? t('hSalThis') : d === 'Друга банка' ? t('hSalOther') : undefined }))) },
      { key: 'sec', label: 'secured', learn: 'help-secured', test: (x, y) => x.isLoanSecured === (y === '1'),
        options: all([{ value: '1', label: t('yes'), hint: t('hSecYes') }, { value: '0', label: t('no'), hint: t('hSecNo') }]) },
      bank,
    ];
  }, [items, kind, t, v, loanDeadlines, depositDeadlines, incomeTypes]);

  // Every column sporedi sorts by: [key, label, compare from lowest to highest]
  const sorts = useMemo(() => {
    const str = (g: (x: any) => string) => (a: any, b: any) => g(a).localeCompare(g(b), 'mk');
    const num = (g: (x: any) => number) => (a: any, b: any) => g(a) - g(b);
    const l: [string, Key, (a: any, b: any) => number][] = kind === 'loan' ? [
      ['cost', 'sortCost', (a, b) => (dir === 'low' ? byTotalCost(a, b) : a.totalCostRate - b.totalCostRate)], ['rate', 'sortRate', num((x) => x.nominalInterestRate)],
      ['amount', 'maxAmount', num((x) => x.maxAmount)], ['months', 'maxTerm', num((x) => x.deadlineMonths)],
      ['bank', 'institution', str((x) => x.bankDescription)], ['cur', 'currency', str((x) => x.currencyDescription)],
      ['fx', 'fx', num((x) => Number(x.foreignExchangeClause))], ['time', 'sortUpdated', str((x) => x.timestamp)],
    ] : [
      ['rate', 'sortRate', num((x) => x.nominalInterestRate)], ['amount', 'minAmount', num((x) => x.maxAmount)],
      ['months', 'period', num((x) => x.deadlineMonths)], ['bank', 'institution', str((x) => x.bankDescription)],
      ['cur', 'currency', str((x) => x.currencyDescription)], ['rtype', 'rateType', str((x) => x.interesetRateTypeDescription)],
      ['time', 'sortUpdated', str((x) => x.timestamp)],
    ];
    return l;
  }, [kind, dir]);
  const cmp = (sorts.find((x) => x[0] === sort) ?? sorts[0])[2];
  const shown = useMemo(() => items.filter((x) => filters.every((g) => !f[g.key] || g.test(x, f[g.key]))).sort((a, b) => cmp(a, b) * (dir === 'low' ? 1 : -1)),
    [items, filters, f, cmp, dir]);
  const chips = filters.filter((g) => f[g.key]).map((g) => ({ key: g.key, label: g.options.find((o) => o.value === f[g.key])?.label ?? f[g.key] }));

  const lineFor = (x: Item) => {
    if (kind === 'loan') { const l = x as Loan; return `${v(l.loanTypeDescription)} · ${t('upTo')} ${money(l.maxAmount, l.currencyDescription)} · ${l.deadlineMonths} ${t('mo')}`; }
    const d = x as Deposit;
    return `${d.isSightDeposit ? t('sight') : `${d.deadlineMonths} ${t('mo')}`} · ${t('from')} ${d.maxAmount > 0 ? money(d.maxAmount, d.currencyDescription) : CUR[d.currencyDescription]} · ${v(d.interesetRateTypeDescription)}`;
  };
  const warnFor = (x: Item) => {
    if (kind !== 'loan') return undefined;
    const r = readTerms(x as Loan);
    return r.fixedMonths && r.laterRate != null && r.laterRate > r.rate ? fill('risesT', { rate: pct(r.rate), later: pct(r.laterRate), n: r.fixedMonths / 12 }) : undefined;
  };
  const open = (x: Item) => kind === 'loan'
    ? router.push({ pathname: '/loan/[id]', params: { id: (x as Loan).loanId } })
    : router.push({ pathname: '/deposit/[id]', params: { id: (x as Deposit).depozitId } });

  // Loans: the main fields first, the conditions behind "More filters". Deposits: one group.
  const MORE = ['rate', 'sal', 'sec', 'bank'];
  const main = kind === 'loan' ? filters.filter((g) => !MORE.includes(g.key)) : filters;
  const more = kind === 'loan' ? filters.filter((g) => MORE.includes(g.key)) : [];
  const moreCount = more.filter((g) => f[g.key]).length;
  const field = (g: Filter) => <Select key={g.key} label={t(g.label)} value={f[g.key] ?? ALL} options={g.options} learn={g.learn} onChange={(val) => setF((o) => ({ ...o, [g.key]: val }))} />;
  const filterCard = (
    <Card style={{ gap: 24 }}>
      <H2>{t('searchOptions')}</H2>
      <View style={{ gap: 16 }}>
        <GroupTitle>{t(kind === 'loan' ? 'groupLoan' : 'groupDeposit')}</GroupTitle>
        {main.map(field)}
      </View>
      {more.length > 0 && <View style={{ gap: 16 }}>
        <Pressable onPress={() => setMoreOpen(!moreOpen)} accessibilityRole="button" accessibilityState={{ expanded: moreOpen }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, backgroundColor: C.muted, borderRadius: R.md, paddingHorizontal: 16 }}>
          <Text style={{ color: C.navy700, fontSize: 15, fontWeight: '700' }}>{t('moreFilters')}{moreCount ? ` (${moreCount})` : ''}</Text>
          <Text style={{ color: C.navy700, fontSize: 15, fontWeight: '700' }}>{moreOpen ? '▴' : '▾'}</Text>
        </Pressable>
        {moreOpen && <><GroupTitle>{t('groupTerms')}</GroupTitle>{more.map(field)}</>}
      </View>}
      <View style={{ gap: 4 }}>
        <Button label={t('tabSearch')} onPress={() => { setSearched(true); list.current?.scrollToOffset({ offset: 0, animated: false }); }} />
        <Pressable onPress={() => setF({})} accessibilityRole="button" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.navy700, fontSize: 15, fontWeight: '600' }}>{t('clear')}</Text>
        </Pressable>
      </View>
    </Card>
  );
  const resultsHead = (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <H2>{shown.length} {t('offers')}</H2>
          <LinkText label={t('editFilters')} onPress={() => setSearched(false)} />
        </View>
        {chips.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {chips.map((c) => (
            <Pressable key={c.key} onPress={() => setF((o) => ({ ...o, [c.key]: ALL }))} accessibilityRole="button" accessibilityLabel={`× ${c.label}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.muted, borderRadius: R.pill, paddingHorizontal: 12, minHeight: 36 }}>
              <Text style={{ color: C.navy700, fontSize: 13, fontWeight: '600' }}>{c.label}</Text>
              <Icon name="close" size={14} />
            </Pressable>
          ))}
        </View>}
        <Select label={t('sortBy')} value={sort} options={sorts.map(([k, l]) => ({ value: k, label: t(l) }))} onChange={(k) => { setSort(k); setDir(kind === 'deposit' && k === 'rate' ? 'high' : 'low'); }} learn="help-sort" />
        <Segment options={[['low', t('lowFirst')], ['high', t('highFirst')]]} value={dir} onChange={setDir} />
      </Card>
      {shown.length > 0 && <Label style={{ marginHorizontal: 4 }}>{t('updated')} {day(shown.reduce((m, x) => (x.timestamp > m ? x.timestamp : m), ''))}</Label>}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList ref={list} data={searched ? shown : []} keyExtractor={(x) => String(kind === 'loan' ? (x as Loan).loanId : (x as Deposit).depozitId)}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }} initialNumToRender={12} windowSize={7}
        ListHeaderComponent={
          <View>
            <ScreenHeader title={t('tabSearch')} sub={t('searchSub')} />
            <View style={{ padding: SP.side, gap: SP.gap, paddingBottom: searched && shown.length ? 12 : SP.side }}>
              <View style={[{ backgroundColor: C.surface, borderRadius: R.pill, padding: 0 }, shadow]}>
                <Segment options={[['loan', t('loans')], ['deposit', t('deposits')]]} value={kind} onChange={setKind} />
              </View>
              {searched ? resultsHead : filterCard}
              {searched && shown.length === 0 && <EmptyState title={t('none')} text={t('noneText')} action={t('editFilters')} onPress={() => setSearched(false)} />}
            </View>
          </View>
        }
        renderItem={({ item, index }) => (
          <OfferRow bank={item.bankDescription} line={lineFor(item)} first={index === 0} last={index === shown.length - 1} onPress={() => open(item)} warn={warnFor(item)}
            value={pct(kind === 'loan' ? (item as Loan).totalCostRate : item.nominalInterestRate)} valueLabel={kind === 'loan' ? t('svtShort') : t('rate')} />
        )}
        ListFooterComponent={<View style={{ paddingHorizontal: SP.side, paddingTop: SP.gap }}><Important kind={kind} /></View>}
      />
    </View>
  );
}
