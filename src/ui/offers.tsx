import { useMemo, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CUR, day, Deposit, Loan, money, pct, shortBank, useData } from '../lib/data';
import { isExpired } from '../lib/match';
import { loanLevel, typicalSvt } from '../lib/level';
import { Key, useI18n } from '../lib/i18n';
import { byTotalCost, needsDeposit, readTerms } from '../lib/terms';
import { LevelTag } from './Level';
import { Badge, Button, C, Card, Chip, H, Icon, P, R } from './kit';

export const DataBar = () => {
  const { source, loans, reload } = useData(); const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <Icon name="clock" size={18} color={C.soft} />
      <Text style={{ color: C.soft, fontSize: 14, flexShrink: 1 }}>{source === 'loading' ? t('loading') : `${t(source)} ${loans[0] ? day(loans[0].timestamp) : ''}`}</Text>
      {source === 'saved' && <Pressable onPress={reload} hitSlop={10} accessibilityRole="button"><Text style={{ color: C.blue, fontSize: 14, fontWeight: '600' }}>{t('retry')}</Text></Pressable>}
    </View>
  );
};

const Cell = ({ label, value, wide }: { label: string; value: string; wide?: boolean }) => (
  <View style={{ flex: wide ? 1.5 : 1, gap: 1 }}>
    <Text style={{ color: C.soft, fontSize: 11 }} numberOfLines={1}>{label}</Text>
    <Text style={{ color: C.ink, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{value}</Text>
  </View>
);
const Head = ({ bank, sub, rate, rateLabel }: { bank: string; sub: string; rate: string; rateLabel: string }) => (
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
    <Badge bank={bank} />
    <View style={{ flex: 1, gap: 1 }}><H>{shortBank(bank)}</H><P>{sub}</P></View>
    <View style={{ alignItems: 'flex-end' }}><Text style={{ fontSize: 20, fontWeight: '600', color: C.blue }}>{rate}</Text><Text style={{ color: C.soft, fontSize: 11 }}>{rateLabel}</Text></View>
  </View>
);
const cells = { flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: C.pale, paddingTop: 10 } as const;
const warn = { color: C.amber, fontSize: 12, fontWeight: '600' } as const;
const web = (u?: string) => (u && /^https?:/.test(u) ? u : '');
/** Same as sporedi's last two columns: the bank's short extra info, when it was updated, and a link to the product page. */
const Foot = ({ info, time, url }: { info: string; time: string; url: string }) => {
  const { t } = useI18n();
  return (
    <>
      {!!info && <Text style={{ color: C.soft, fontSize: 12, lineHeight: 17 }} numberOfLines={2}>{info}</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: C.pale, paddingTop: 8 }}>
        <Text style={{ flex: 1, color: C.soft, fontSize: 11 }}>{t('updated')} {day(time)}</Text>
        {!!web(url) && <Pressable onPress={() => Linking.openURL(url)} hitSlop={10} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ color: C.blue, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' }}>{t('visit')}</Text><Icon name="next" size={14} color={C.gold} />
        </Pressable>}
      </View>
    </>
  );
};
/** The "Важни информации" box from under sporedi's tables, same wording. */
export const Important = ({ kind }: { kind: 'loan' | 'deposit' }) => {
  const { t } = useI18n();
  return (
    <View style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 16, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="info" size={18} /><H>{t('important')}</H></View>
      {(['imp1', 'imp2', 'imp3'] as const).map((k) => <View key={k} style={{ flexDirection: 'row', gap: 8 }}><Text style={{ color: C.gold, fontSize: 13 }}>{'\u2022'}</Text><P style={{ flex: 1, fontSize: 12, lineHeight: 17 }}>{t(k)}</P></View>)}
      <Text style={{ color: C.amber, backgroundColor: C.amberBg, padding: 8, fontSize: 12, lineHeight: 17 }}>{t(kind === 'loan' ? 'impLoan' : 'impDeposit')}</Text>
    </View>
  );
};

export const LoanCard = ({ loan, onPress }: { loan: Loan; onPress: () => void }) => {
  const { t, v } = useI18n(); const { loans } = useData(); const terms = readTerms(loan); const typical = useMemo(() => typicalSvt(loans, loan), [loans, loan]);
  return (
    <Card onPress={onPress}>
      <Head bank={loan.bankDescription} sub={v(loan.loanTypeDescription)} rate={pct(loan.totalCostRate)} rateLabel={t('byCost')} />
      <View style={cells}>
        <Cell label={t('byRate')} value={pct(loan.nominalInterestRate)} />
        <Cell wide label={t('maxAmount')} value={money(loan.maxAmount, loan.currencyDescription)} />
        <Cell label={t('maxTerm')} value={`${loan.deadlineMonths} ${t('mo')}`} />
      </View>
      {typical && !needsDeposit(loan) ? <LevelTag kind="loan" level={loanLevel(loan.totalCostRate, typical)} /> : null}
      {needsDeposit(loan) && <Text style={warn}>{t('needsDeposit')}</Text>}
      {(terms.fixedMonths && terms.laterRate! > terms.rate) ? <Text style={warn}>{pct(terms.laterRate!)} {t('after')} {terms.fixedMonths / 12} {t('years')}</Text> : null}
      <Foot info={loan.additionalData} time={loan.timestamp} url={loan.urlLoan} />
    </Card>
  );
};
export const DepositCard = ({ d, onPress }: { d: Deposit; onPress: () => void }) => {
  const { t, v } = useI18n();
  return (
    <Card onPress={onPress}>
      <Head bank={d.bankDescription} sub={t('deposits')} rate={pct(d.nominalInterestRate)} rateLabel={t('byRate')} />
      <View style={cells}>
        <Cell label={t('period')} value={d.isSightDeposit ? t('sight') : `${d.deadlineMonths} ${t('mo')}`} />
        <Cell wide label={t('minAmount')} value={d.maxAmount > 0 ? money(d.maxAmount, d.currencyDescription) : CUR[d.currencyDescription]} />
        <Cell label={t('rateShort')} value={v(d.interesetRateTypeDescription)} />
      </View>
      {isExpired(d.additionalData) && <Text style={warn}>{t('expired')}</Text>}
      <Foot info={d.additionalData} time={d.timestamp} url={d.urlDeposit} />
    </Card>
  );
};

type Group = { key: string; label: string; options: { value: string; label: string }[]; test: (item: any, value: string) => boolean };
const uniq = (a: string[]) => [...new Set(a)];
/** Shared list screen body: quick currency chips, filter sheet, sorting. */
export function OfferList<T extends Loan | Deposit>({ items, kind, render, id }: { items: T[]; kind: 'loan' | 'deposit'; render: (x: T) => any; id: (x: T) => number }) {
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
  return (
    <>
      <View style={{ backgroundColor: '#fff', borderBottomWidth: 1, borderColor: C.line }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}>
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.blue, borderRadius: R.sm, paddingHorizontal: 14, height: 36 }}>
            <Icon name="filter" color="#fff" size={18} /><Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>{t('filter')}{active ? ` (${active})` : ''}</Text>
          </Pressable>
          {groups[0].options.map((o) => <Chip key={o.value} label={o.label} on={f.cur === o.value} onPress={() => pick('cur', o.value)} />)}
        </ScrollView>
      </View>
      <FlatList data={shown} keyExtractor={(x) => String(id(x))} renderItem={({ item }) => render(item)} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        ListHeaderComponent={<View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <P style={{ flex: 1, fontWeight: '600', color: C.ink }}>{shown.length} {t('offers')}</P>
            <Pressable onPress={() => setOpen(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('sort')} style={{ flexShrink: 1 }}>
              <Text style={{ color: C.blue, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>{t('sort')}: {t(current[1])} {arrow}</Text>
            </Pressable>
          </View>
          <DataBar /></View>}
        ListFooterComponent={<Important kind={kind} />}
        ListEmptyComponent={<Card><P>{t('none')}</P><Button ghost label={t('clear')} onPress={() => setF({})} /></Card>} />
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top, paddingBottom: inset.bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <Text style={{ flex: 1, fontSize: 22, fontWeight: '600', color: C.ink }}>{t('filter')}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close"><Icon name="close" color={C.ink} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 20 }}>
            <View style={{ gap: 8 }}><H>{t('sort')}</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{sorts.map(([k, l, , first]) => <Chip key={k} label={sort.key === k ? `${t(l)} ${arrow}` : t(l)} on={sort.key === k} onPress={() => pickSort(k, first)} />)}</View></View>
            {groups.map((g) => <View key={g.key} style={{ gap: 8 }}><H>{g.label}</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.options.map((o) => <Chip key={o.value} label={o.label} on={f[g.key] === o.value} onPress={() => pick(g.key, o.value)} />)}</View></View>)}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10, padding: 16 }}><View style={{ flex: 1 }}><Button ghost label={t('clear')} onPress={() => setF({})} /></View><View style={{ flex: 2 }}><Button label={`${t('show')} ${shown.length}`} onPress={() => setOpen(false)} /></View></View>
        </View>
      </Modal>
    </>
  );
}
