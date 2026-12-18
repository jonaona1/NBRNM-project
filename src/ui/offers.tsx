import Slider from '@react-native-community/slider';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, FlatList, Pressable, View } from 'react-native';
import { CUR, day, Deposit, Loan, money, pct, shortBank, useData } from '../lib/data';
import { Key, useI18n } from '../lib/i18n';
import { amountsFor, fitsAmount, fitsYears, idOf, Item, Kind, MAX_SELECTED, MIN_SELECTED, periodOf, refusal, startFilters, usualCurrency, usualYears, yearsOf } from '../lib/select';
import { useSelection } from '../lib/selection';
import { byTotalCost, readTerms } from '../lib/terms';
import { Accordion, Badge, Body, Button, C, Card, EmptyState, H2, Icon, IconName, InfoBanner, Label, LinkText, NumberField, Option, R, ScreenHeader, Segment, Select, Sheet, shadow, sliderStyle, SP, ts } from './kit';
import { Text } from './text';

/** Select / Selected. Navy with a check mark when the offer is in "My list". */
const SelectPill = ({ on, onPress, bank }: { on: boolean; onPress: () => void; bank: string }) => {
  const { t } = useI18n();
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${t('select')}: ${bank}`}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, minWidth: 112, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.gold, backgroundColor: on ? C.navy700 : C.surface }, pressed && { opacity: 0.85 }]}>
      {on && <Icon name="check" size={16} color={C.white} />}
      <Text style={{ color: on ? C.white : C.navy700, fontSize: 13, fontWeight: '700' }}>{t(on ? 'selected' : 'select')}</Text>
    </Pressable>
  );
};

/** One offer: logo, bank and one line, the main number on the right. Tap it for the details; the pill adds it to "My list". */
const OfferRow = ({ bank, line, value, valueLabel, warn, onPress, on, onSelect, first, last }: { bank: string; line: string; value: string; valueLabel: string; warn?: string; onPress: () => void; on: boolean; onSelect: () => void; first: boolean; last: boolean }) => (
  <View style={[{ backgroundColor: on ? C.muted : C.surface, marginHorizontal: SP.side, paddingHorizontal: 16, paddingVertical: 14, gap: 10 },
    !last && { borderBottomWidth: 1, borderBottomColor: C.line },
    first && { borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg }, last && { borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg }]}>
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }, pressed && { opacity: 0.7 }]}>
      <Badge bank={bank} size={40} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: C.ink, fontSize: 15, lineHeight: 20, fontWeight: '600' }} numberOfLines={2}>{shortBank(bank)}</Text>
        <Label numberOfLines={2}>{line}</Label>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ color: C.navy700, fontSize: 18, fontWeight: '700' }}>{value}</Text>
        <Text style={{ color: C.navy700, fontSize: 11, fontWeight: '500' }}>{valueLabel}</Text>
      </View>
      <Icon name="next" size={18} />
    </Pressable>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        {warn ? <View style={{ backgroundColor: C.warnBg, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: C.warn, fontSize: 12, fontWeight: '600' }}>{warn}</Text></View> : null}
      </View>
      <SelectPill on={on} onPress={onSelect} bank={shortBank(bank)} />
    </View>
  </View>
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

/** What a loan is for: value in the data, label, one line of explanation, icon. */
const PURPOSES: [string, Key, Key, IconName][] = [['Станбени', 'fHome', 'hHousing', 'home'], ['Потрошувачки-ненаменски', 'fPersonal', 'hPersonal', 'wallet'], ['Потрошувачки-наменски', 'fPurpose', 'hPurpose', 'car'], ['Потрошувачки-пензионери', 'fPension', 'hPension', 'person']];
const PERIODS = [1, 3, 6, 12, 24, 36, 60];
const dots = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** A rounded choice; navy when chosen. */
const Choice = ({ label, on, onPress, icon, style }: { label: string; on: boolean; onPress: () => void; icon?: IconName; style?: any }) => (
  <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }}
    style={({ pressed }) => [{ minHeight: icon ? 54 : 42, flexDirection: 'row', alignItems: 'center', justifyContent: icon ? 'flex-start' : 'center', gap: 8, borderRadius: icon ? R.md : R.pill, paddingHorizontal: 12, borderWidth: 1.5, borderColor: on ? C.gold : C.line, backgroundColor: on ? C.navy700 : icon ? C.muted : C.surface }, style, pressed && { opacity: 0.85 }]}>
    {icon && <View style={{ flexShrink: 0 }}><Icon name={icon} size={22} color={on ? C.white : C.navy700} /></View>}
    <Text style={{ color: on ? C.white : C.navy700, fontSize: 13, lineHeight: 17, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
  </Pressable>
);

type Filter = { key: string; label: Key; options: Option[]; test: (x: any, v: string) => boolean; learn?: string };
const ALL = ''; // no choice made: everything fits
const uniq = (a: string[]) => [...new Set(a)];

/** Search: Loans/Deposits switch, filters with the amount, then the offers after "Search". Offers can be chosen for "My list". */
export function SearchScreen({ kind, setKind }: { kind: Kind; setKind: (k: Kind) => void }) {
  const { t, f: fill, v } = useI18n();
  const { loans, deposits, depositDeadlines, incomeTypes } = useData();
  const items: Item[] = kind === 'loan' ? loans : deposits;
  const [searched, setSearched] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sort, setSort] = useState(kind === 'loan' ? 'cost' : 'rate');
  const [dir, setDir] = useState<'low' | 'high'>(kind === 'loan' ? 'low' : 'high');
  const list = useRef<FlatList<Item>>(null);
  const { chosen: allChosen, change } = useSelection();
  const { ids, filters: f } = allChosen[kind];
  const setF = (next: Record<string, string> | ((o: Record<string, string>) => Record<string, string>)) => change(kind, (o) => ({ filters: typeof next === 'function' ? next(o.filters) : next }));
  const setIds = (k: Kind, v: number[]) => change(k, { ids: v }); const setAmount = (k: Kind, v: number | null) => change(k, { amount: v }); const setYears = (v: number | null) => change('loan', { years: v });
  const chosen = useMemo(() => ids.map((id) => items.find((x) => idOf(kind, x) === id)).filter((x): x is Item => !!x), [ids, items, kind]);
  const [listOpen, setListOpen] = useState(false); const [askNew, setAskNew] = useState(false);
  const [message, setMessage] = useState(''); const [removed, setRemoved] = useState(0);
  // 'Start over' feedback: a short confirmation at the top that hides itself
  const [resetDone, setResetDone] = useState(0);
  useEffect(() => { if (!resetDone) return; const id = setTimeout(() => setResetDone(0), 3000); return () => clearTimeout(id); }, [resetDone]);
  const cur = f.cur ?? ''; const type = f.type ?? '';
  // The longest loan in the data for this type and currency: the length slider stops there (30 years for housing, 10 for pensioners...)
  const pool = loans.filter((l) => (!type || l.loanTypeDescription === type) && (!cur || l.currencyDescription === cur));
  const maxYears = Math.max(1, Math.floor(Math.max(0, ...(pool.length ? pool : loans).map((l) => l.deadlineMonths)) / 12));
  const years = Math.min(maxYears, allChosen.loan.years ?? usualYears(type)); const usual = amountsFor(kind, cur, type); const amount = allChosen[kind].amount ?? usual.start; const curName = CUR[cur] ?? 'MKD';
  // The phone's own back button goes from the offers to the filters, which stay filled in
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (!searched) return false; setSearched(false); setMessage(''); return true; });
    return () => sub.remove();
  }, [searched]));
  // Loans and deposits each keep their own answers and list
  useEffect(() => { setSearched(false); setMessage(''); setRemoved(0); setListOpen(false); setSort(kind === 'loan' ? 'cost' : 'rate'); setDir(kind === 'loan' ? 'low' : 'high'); }, [kind]);

  const filters = useMemo<Filter[]>(() => {
    const all = (opts: Option[]): Option[] => [{ value: ALL, label: t('all') }, ...opts];
    const fromData = (get: (x: any) => string, hint?: (x: string) => string | undefined) =>
      all(uniq(items.map(get)).sort((a, b) => a.localeCompare(b, 'mk')).map((x) => ({ value: x, label: CUR[x] ?? v(shortBank(x)), hint: hint?.(x) })));
    const rateHint = (x: string) => t(x === 'Фиксна' ? 'hFixedOne' : x === 'Варијабилна' ? 'hVariableOne' : 'hCombinedOne');
    const rate: Filter = { key: 'rate', label: 'rateType', options: fromData((x) => x.interesetRateTypeDescription, rateHint), test: (x, y) => x.interesetRateTypeDescription === y, learn: 'help-rate-type' };
    const cur: Filter = { key: 'cur', label: 'currency', options: fromData((x) => x.currencyDescription), test: (x, y) => x.currencyDescription === y };
    const bank: Filter = { key: 'bank', label: 'bank', options: fromData((x) => x.bankDescription), test: (x, y) => x.bankDescription === y };
    if (kind === 'deposit') {
      const months = depositDeadlines.length ? depositDeadlines : [...new Set(items.map((x) => x.deadlineMonths))].sort((a, b) => a - b);
      return [bank, rate, { key: 'exact', label: 'exactPeriod', options: all(months.map((m) => ({ value: String(m), label: m === 0 ? t('sight') : `${m} ${t('mo')}` }))), test: (x, y) => x.deadlineMonths === +y }, cur];
    }
    const incomes = incomeTypes.length ? incomeTypes.map((i) => i.description) : ['Банката', 'Друга банка'];
    return [
      bank, rate,
      { key: 'sal', label: 'salary', learn: 'help-salary', test: (x, y) => x.incomeTypeDescription === y,
        options: all(incomes.map((d) => ({ value: d, label: d === 'Банката' ? t('thisBank') : d === 'Друга банка' ? t('otherBank') : v(d), hint: d === 'Банката' ? t('hSalThis') : d === 'Друга банка' ? t('hSalOther') : undefined }))) },
      { key: 'sec', label: 'secured', learn: 'help-secured', test: (x, y) => x.isLoanSecured === (y === '1'),
        options: all([{ value: '1', label: t('yes'), hint: t('hSecYes') }, { value: '0', label: t('no'), hint: t('hSecNo') }]) },
      cur,
    ];
  }, [items, kind, t, v, depositDeadlines, incomeTypes]);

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
  /** Does an offer fit the questions and the filters? `q` tries out another answer, to suggest one when nothing fits. */
  const fits = (x: Item, q: { type?: string; years?: number; amount?: number; more?: boolean; anyCur?: boolean } = {}) => {
    const ty = q.type ?? type;
    if (kind === 'loan' ? (ty && (x as Loan).loanTypeDescription !== ty) || !fitsYears(x, q.years ?? years) : f.per && periodOf(x.deadlineMonths) !== +f.per) return false;
    if (!filters.every((g) => !f[g.key] || (q.more === false && g.key !== 'cur') || (q.anyCur && g.key === 'cur') || g.test(x, f[g.key]))) return false;
    return fitsAmount(kind, x, q.amount ?? amount, cur);
  };
  const any = kind === 'loan' ? 0 : Infinity; // an amount that every offer accepts
  const shown = useMemo(() => items.filter((x) => fits(x)).sort((a, b) => cmp(a, b) * (dir === 'low' ? 1 : -1)), [items, filters, f, years, kind, amount, cur, cmp, dir]);
  const matching = useMemo(() => items.filter((x) => fits(x, { amount: any })), [items, filters, f, years, kind, cur]);
  const hidden = matching.length - shown.length;
  const active = filters.filter((g) => g.key !== 'cur' && f[g.key]);
  const chips = active.map((g) => ({ key: g.key, label: g.options.find((o) => o.value === f[g.key])?.label ?? f[g.key] }));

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
  const toggle = (x: Item) => {
    const id = idOf(kind, x); setRemoved(0);
    if (ids.includes(id)) { setMessage(''); setIds(kind, ids.filter((i) => i !== id)); return; }
    const no = refusal(kind, chosen, x);
    // For deposits, name the currency and length already in My list, so it is clear which offers can be added
    const per = chosen[0] ? periodOf(chosen[0].deadlineMonths) : 0;
    const len = per % 12 === 0 ? `${per / 12} ${t(per === 12 ? 'year' : 'years')}` : `${per} ${t(per === 1 ? 'month' : 'months')}`;
    const same = kind === 'loan' || !chosen[0] ? t(kind === 'loan' ? 'sameLoan' : 'sameDeposit') : fill('sameDepositT', { cur: CUR[chosen[0].currencyDescription] ?? chosen[0].currencyDescription, len });
    setMessage(no === 'group' ? same : no === 'max' ? fill('max6T', { n: MAX_SELECTED }) : '');
    if (!no) setIds(kind, [...chosen.map((c) => idOf(kind, c)), id]);
  };
  const showResults = () => { setMessage(''); setSearched(true); list.current?.scrollToOffset({ offset: 0, animated: false }); };
  const search = () => {
    // Filters for another kind of offer: what is already chosen can't be compared with it, so ask first
    const c = chosen[0]; const per = f.exact || f.per;
    const other = !!c && ((!!cur && c.currencyDescription !== cur) || (kind === 'loan' ? !!type && (c as Loan).loanTypeDescription !== type : !!per && periodOf(c.deadlineMonths) !== periodOf(+per)));
    if (other) { setAskNew(true); return; }
    const keep = chosen.filter((x) => fitsAmount(kind, x, amount, cur) && (kind === 'deposit' || fitsYears(x, years)));
    setRemoved(chosen.length - keep.length);
    if (keep.length !== chosen.length) setIds(kind, keep.map((x) => idOf(kind, x)));
    showResults();
  };
  const startNew = () => { setIds(kind, []); setRemoved(0); setAskNew(false); showResults(); };
  const compare = () => {
    if (chosen.length < MIN_SELECTED) { setMessage(t('atLeast2')); return; }
    setMessage(''); setListOpen(false); router.navigate({ pathname: '/compare', params: { kind } });
  };
  const open = (x: Item) => kind === 'loan'
    ? router.push({ pathname: '/loan/[id]', params: { id: (x as Loan).loanId } })
    : router.push({ pathname: '/deposit/[id]', params: { id: (x as Deposit).depozitId } });

  const pick = (change: Record<string, string>) => setF((o) => ({ ...o, ...change }));
  const pickCur = (c: string) => { pick({ cur: c }); setAmount(kind, null); };
  const pickType = (ty: string) => { pick({ type: ty, cur: ty ? usualCurrency(kind, ty) : ALL }); setAmount(kind, null); setYears(null); };
  const startOver = () => { setF(startFilters(kind)); setAmount(kind, null); if (kind === 'loan') setYears(null); list.current?.scrollToOffset({ offset: 0, animated: true }); setResetDone(Date.now()); };
  const yearsText = (n: number) => `${n} ${t(n === 1 ? 'year' : 'years')}`;
  const perText = (m: number) => (m < 12 ? `${m} ${t(m === 1 ? 'month' : 'months')}` : yearsText(m / 12));
  const moneyText = money(amount, cur || 'МКД');
  const summary = kind === 'loan' ? `${type ? v(type) : t('allLoans')} · ${moneyText} · ${yearsText(years)}`
    : `${t('groupDeposit')} · ${moneyText} · ${f.exact ? (f.exact === '0' ? t('sight') : `${f.exact} ${t('mo')}`) : f.per ? perText(+f.per) : t('anyTime')}`;

  // Nothing fits: offer the closest answers that do
  const tips: [string, () => void][] = [];
  const answered = amount > 0 && (kind === 'deposit' || years > 0);
  if (answered && shown.length === 0 && items.length > 0) {
    if (active.length && items.some((x) => fits(x, { more: false }))) tips.push([t('noFilters'), () => pick(Object.fromEntries(active.map((g) => [g.key, ALL])))]);
    if (kind === 'loan') {
      const longest = Math.max(0, ...items.filter((x) => fits(x, { years: 1 })).map((x) => yearsOf(x.deadlineMonths)));
      if (longest > 0) tips.push([yearsText(longest), () => setYears(longest)]);
    }
    if (cur && matching.length) { const a = kind === 'loan' ? Math.max(...matching.map((x) => x.maxAmount)) : Math.min(...matching.map((x) => x.maxAmount)); tips.push([money(a, cur), () => setAmount(kind, a)]); }
    const other = cur === 'МКД' ? 'ЕУР' : 'МКД';
    if (!tips.length && cur && items.some((x) => x.currencyDescription === other && fits(x, { amount: any, anyCur: true }))) tips.push([CUR[other], () => pickCur(other)]);
    if (!tips.length && kind === 'loan' && type) tips.push([t('fAny'), () => pickType(ALL)]);
    if (!tips.length) tips.push([t('startOver'), startOver]);
  }
  const problem = !(amount > 0) ? t('badAmount') : !answered ? t('badYears') : '';

  const moreCount = active.length + (cur === 'МКД' || cur === 'ЕУР' ? 0 : 1);
  const field = (g: Filter) => <Select key={g.key} label={t(g.label)} value={f[g.key] ?? ALL} options={g.options} learn={g.learn}
    onChange={(val) => (g.key === 'cur' ? pickCur(val) : pick(g.key === 'exact' && val ? { exact: val, per: ALL } : { [g.key]: val }))} />;
  const purpose = PURPOSES.find(([ty]) => ty === type);
  const filterCard = (
    <>
      {kind === 'loan' && <Card>
        <H2>{t('whatFor')}</H2>
        <View style={{ gap: 8 }} accessibilityRole="radiogroup">
          {[PURPOSES.slice(0, 2), PURPOSES.slice(2)].map((row, i) => <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
            {row.map(([ty, label, , icon]) => <Choice key={ty} icon={icon} label={t(label)} on={type === ty} onPress={() => pickType(ty)} style={{ flex: 1 }} />)}
          </View>)}
          <Choice icon="help" label={t('fAny')} on={!type} onPress={() => pickType(ALL)} />
        </View>
        {purpose && <Label>{t(purpose[2])}</Label>}
      </Card>}
      <Card>
        <H2>{t(kind === 'loan' ? 'needLoan' : 'needSave')}</H2>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <NumberField label="" name={t('amount')} value={amount} onChange={(n) => setAmount(kind, n)} suffix={cur === 'МКД' || cur === 'ЕУР' ? undefined : curName} />
          <View style={{ width: 136 }}><Segment options={[['МКД', 'MKD'], ['ЕУР', 'EUR']]} value={cur} onChange={pickCur} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>{usual.quick.map((q) => <Choice key={q} label={dots(q)} on={q === amount} onPress={() => setAmount(kind, q)} style={{ flex: 1, paddingHorizontal: 4 }} />)}</View>
      </Card>
      <Card>
        <H2>{t(kind === 'loan' ? 'howLong' : 'howLongSave')}</H2>
        {kind === 'loan' ? <>
          <View style={{ flexDirection: 'row' }}><View style={{ width: 150 }}><NumberField label="" name={t('howLong')} value={years} onChange={(n) => setYears(Math.min(maxYears, n))} suffix={t(years === 1 ? 'year' : 'years')} /></View></View>
          <View>
            <Slider {...sliderStyle} accessibilityLabel={t('howLong')} minimumValue={1} maximumValue={maxYears} value={Math.max(1, years)} onValueChange={setYears} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label>{yearsText(1)}</Label><Label>{yearsText(maxYears)}</Label></View>
          </View>
        </> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
          {PERIODS.map((m) => <Choice key={m} label={perText(m)} on={f.per === String(m)} onPress={() => pick({ per: String(m), exact: ALL })} />)}
          <Choice label={t('anyTime')} on={!f.per && !f.exact} onPress={() => pick({ per: ALL, exact: ALL })} />
        </View>}
      </Card>
      <Card style={{ gap: 16, paddingVertical: 8 }}>
        <Pressable onPress={() => setMoreOpen(!moreOpen)} accessibilityRole="button" accessibilityState={{ expanded: moreOpen }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
          <H2>{t('moreFilters')}{moreCount ? ` (${moreCount})` : ''}</H2>
          <Text style={{ color: C.navy700, fontSize: 15, fontWeight: '700' }}>{moreOpen ? '▴' : '▾'}</Text>
        </Pressable>
        {moreOpen && <View style={{ gap: 16, paddingBottom: 12 }}>{filters.map(field)}</View>}
      </Card>
      <Pressable onPress={startOver} accessibilityRole="button"
        style={({ pressed }) => [{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 20, borderRadius: R.pill, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.gold }, pressed && { opacity: 0.7 }]}>
        <Icon name="reset" size={18} color={C.navy700} />
        <Text style={{ color: C.navy700, fontSize: 15, fontWeight: '600' }}>{t('startOver')}</Text>
      </Pressable>
    </>
  );
  const toFilters = () => { setSearched(false); setMessage(''); setRemoved(0); };
  const resultsHead = (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <H2>{shown.length} {t('offers')}</H2>
          <LinkText label={t('editFilters')} onPress={toFilters} />
        </View>
        {hidden > 0 && <Label>{fill('hiddenT', { n: hidden })}</Label>}
        {chips.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {chips.map((c) => (
            <Pressable key={c.key} onPress={() => { pick({ [c.key]: ALL }); }} accessibilityRole="button" accessibilityLabel={`× ${c.label}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.muted, borderRadius: R.pill, paddingHorizontal: 12, minHeight: 36 }}>
              <Text style={{ color: C.navy700, fontSize: 13, fontWeight: '600' }}>{c.label}</Text>
              <Icon name="close" size={14} />
            </Pressable>
          ))}
        </View>}
        <Select label={t('sortBy')} value={sort} options={sorts.map(([k, l]) => ({ value: k, label: t(l) }))} onChange={(k) => { setSort(k); setDir(kind === 'deposit' && k === 'rate' ? 'high' : 'low'); }} learn="help-sort" />
        <Segment options={[['low', t('lowFirst')], ['high', t('highFirst')]]} value={dir} onChange={setDir} />
      </Card>
      {removed > 0 && <InfoBanner>{fill('removedT', { n: removed })}</InfoBanner>}
      {shown.length > 0 && <Label style={{ marginHorizontal: 4 }}>{t('updated')} {day(shown.reduce((m, x) => (x.timestamp > m ? x.timestamp : m), ''))}</Label>}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScreenHeader title={searched ? t(kind === 'loan' ? 'loans' : 'deposits') : t('tabSearch')} onBack={searched ? toFilters : () => router.navigate('/')}>
        {/* What was chosen, always in view. On the offers page a tap goes back to change it. */}
        <Pressable disabled={!searched} onPress={toFilters} accessibilityRole={searched ? 'button' : 'text'} accessibilityLabel={searched ? `${t('editFilters')}: ${summary}` : summary}
          style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 38, borderRadius: R.pill, paddingHorizontal: 14, marginTop: 4, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <Text style={{ color: C.white, fontSize: 13, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{summary}</Text>
          {searched && <Text style={{ color: C.gold, fontSize: 13, fontWeight: '700' }}>{'▾'}</Text>}
        </Pressable>
      </ScreenHeader>
      <FlatList style={{ flex: 1 }} extraData={ids} ref={list} data={searched ? shown : []} keyExtractor={(x) => String(kind === 'loan' ? (x as Loan).loanId : (x as Deposit).depozitId)}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }} initialNumToRender={12} windowSize={7}
        ListHeaderComponent={
          <View>
            <View style={{ padding: SP.side, gap: SP.gap, paddingBottom: searched && shown.length ? 12 : SP.side }}>
              <View style={[{ backgroundColor: C.surface, borderRadius: R.pill, padding: 0 }, shadow]}>
                <Segment options={[['loan', t('loans')], ['deposit', t('deposits')]]} value={kind} onChange={setKind} />
              </View>
              {!searched && resetDone ? (
                <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.successBg, borderRadius: R.md, padding: 14 }}>
                  <Icon name="check" size={20} color={C.success} />
                  <Text style={{ flex: 1, color: C.success, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{t('resetDone')}</Text>
                </View>
              ) : null}
              {searched ? resultsHead : filterCard}
              {searched && shown.length === 0 && <EmptyState title={t('none')} text={t('noneText')} action={t('editFilters')} onPress={toFilters} />}
            </View>
          </View>
        }
        renderItem={({ item, index }) => (
          <OfferRow bank={item.bankDescription} line={lineFor(item)} first={index === 0} last={index === shown.length - 1} onPress={() => open(item)} warn={warnFor(item)}
            on={ids.includes(idOf(kind, item))} onSelect={() => toggle(item)}
            value={pct(kind === 'loan' ? (item as Loan).totalCostRate : item.nominalInterestRate)} valueLabel={kind === 'loan' ? t('svtShort') : t('rate')} />
        )}
        ListFooterComponent={<View style={{ paddingHorizontal: SP.side, paddingTop: SP.gap }}><Important kind={kind} /></View>}
      />
      {!searched && <View style={{ backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: SP.side, paddingVertical: 10, gap: 8 }}>
        {problem ? <InfoBanner>{problem}</InfoBanner> : shown.length ? <Button small label={shown.length === 1 ? t('showOne') : fill('showT', { n: shown.length })} onPress={search} />
          : items.length === 0 ? <Label>{t('loading')}</Label> : <>
            <Text style={{ color: C.warn, fontSize: 14, lineHeight: 20, fontWeight: '600' }} accessibilityRole="alert">{t('noFit')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{tips.map(([label, go]) => <Choice key={label} label={label} on={false} onPress={go} style={{ borderColor: C.gold }} />)}</View>
          </>}
      </View>}
      {searched && <View style={{ backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: SP.side, paddingVertical: 10, gap: 8 }}>
        {message && !listOpen ? <InfoBanner>{message}</InfoBanner> : null}
        <Button small label={`${t('myList')} (${chosen.length})`} onPress={() => { setMessage(''); setListOpen(true); }} />
      </View>}

      <Sheet visible={listOpen} onClose={() => { setListOpen(false); setMessage(''); }} title={`${t('myList')} (${chosen.length})`}
        footer={<View style={{ gap: 10 }}>
          {message ? <InfoBanner>{message}</InfoBanner> : null}
          <Button label={chosen.length < MIN_SELECTED ? t('compare') : fill('compareN', { n: chosen.length })} onPress={compare} />
          <Button secondary arrow={null} label={t('addMore')} onPress={() => { setListOpen(false); setMessage(''); }} />
        </View>}>
        <Body>{chosen.length ? t('listText') : `${t('listEmpty')} ${t('listHint')}`}</Body>
        {chosen.map((x, i) => (
          <View key={idOf(kind, x)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i === chosen.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
            <Badge bank={x.bankDescription} size={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.ink, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{shortBank(x.bankDescription)}</Text>
              <Label numberOfLines={2}>{lineFor(x)}</Label>
              <Text style={{ color: C.navy700, fontSize: 13, fontWeight: '700' }}>{kind === 'loan' ? `${t('svtShort')} ${pct((x as Loan).totalCostRate)}` : `${t('rate')} ${pct(x.nominalInterestRate)}`}</Text>
            </View>
            <Pressable onPress={() => toggle(x)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${t('remove')} ${shortBank(x.bankDescription)}`}
              style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.gold }}>
              <Text style={{ color: C.navy700, fontSize: 13, fontWeight: '700' }}>{t('remove')}</Text>
            </Pressable>
          </View>
        ))}
      </Sheet>

      <Sheet visible={askNew} onClose={() => setAskNew(false)} title={t('newListQ')}
        footer={<View style={{ gap: 10 }}><Button arrow={null} label={t('startNew')} onPress={startNew} /><Button secondary arrow={null} label={t('keepList')} onPress={() => setAskNew(false)} /></View>}>
        <Body>{t('newListText')}</Body>
      </Sheet>
    </View>
  );
}
