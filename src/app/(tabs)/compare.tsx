import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { bestPerBank, comparable, depositGain, FAR, loanCost, NEAR, payments, rank, whyNotRanked } from '../../lib/advice';
import { Deposit, Loan, money, pct, shortBank, useData } from '../../lib/data';
import { useI18n } from '../../lib/i18n';
import { amountsFor, convert, fitsAmount, fitsYears, groupOf, idOf, Item, Kind, MIN_SELECTED, periodOf, usualCurrency, usualYears, yearsOf } from '../../lib/select';
import { useSelection } from '../../lib/selection';
import { readTerms } from '../../lib/terms';
import { Bar, Bars, LineBar } from '../../ui/Bars';
import { Badge, Body, Button, C, Card, H2, Icon, Label, LearnMore, LinkText, R, ScreenHeader, Segment, sliderStyle, SP, ts } from '../../ui/kit';
import { Text } from '../../ui/text';

const PERSONAL = 'Потрошувачки-ненаменски';
const BEST = C.success, LITTLE = '#4C8BE0', MUCH = C.navy800;
/** Two names are too long for a bar or a title. */
const brief = (bank: string) => shortBank(bank).replace('Универзална инвестициона банка', 'Универзална банка').replace('Централна кооперативна банка', 'Централна кооп. банка');
const colorOf = (gap: number, first: boolean) => (first ? BEST : gap <= FAR ? LITTLE : MUCH);

/**
 * Comparison: which of the chosen offers is best, and, for loans, what changes when the loan is paid off early.
 * Uses the offers from "My list"; with fewer than two it takes the best offer of every bank, so it is never empty.
 */
export default function Comparison() {
  const { t, f, v } = useI18n(); const { loans, deposits } = useData();
  const params = useLocalSearchParams<{ kind?: string; loan?: string }>();
  const kind: Kind = params.kind === 'deposit' ? 'deposit' : 'loan'; const isLoan = kind === 'loan';
  const { chosen, change } = useSelection(); const { ids, amount, years, filters } = chosen[kind];
  const items: Item[] = isLoan ? loans : deposits;
  const [until, setUntil] = useState<number | null>(null); // pay off after this many years; null = the whole loan
  const [fee, setFee] = useState(1); const [feeOpen, setFeeOpen] = useState(false); const [all, setAll] = useState(false);

  // Opened from a loan's page: that loan against the best offers of the other banks
  useEffect(() => {
    const from = loans.find((l) => l.loanId === Number(params.loan));
    if (!from) return;
    const ty = from.loanTypeDescription, c = from.currencyDescription;
    change('loan', { ids: [from.loanId], amount: Math.min(from.maxAmount, amountsFor('loan', c, ty).start), years: Math.max(1, Math.min(usualYears(ty), yearsOf(from.deadlineMonths))), filters: { type: ty, cur: c } });
    setUntil(null); router.setParams({ loan: '' });
  }, [params.loan, loans]);

  // What is compared: the group of the chosen offers, or the answers from Search
  const picked = useMemo(() => ids.map((id) => items.find((x) => idOf(kind, x) === id)).filter((x): x is Item => !!x), [ids, items, kind]);
  const askedCur = filters.cur ?? ''; const first = picked[0];
  const type = isLoan ? (first as Loan | undefined)?.loanTypeDescription ?? (filters.type || PERSONAL) : '';
  const cur = first?.currencyDescription ?? (askedCur || usualCurrency(kind, type));
  const months = isLoan ? 0 : first ? periodOf(first.deadlineMonths) || 12 : filters.exact ? periodOf(+filters.exact) || 12 : +(filters.per || 12);
  const sum = convert(amount ?? amountsFor(kind, askedCur, filters.type).start, askedCur || 'МКД', cur);
  const length = years ?? usualYears(filters.type ?? '');
  const fits = (x: Item) => fitsAmount(kind, x, sum, cur) && (!isLoan || fitsYears(x, length));
  const own = picked.length >= MIN_SELECTED;
  const { list, unfit } = useMemo(() => {
    if (own) return { list: picked.filter(fits), unfit: picked.filter((x) => !fits(x)) };
    const group = items.filter((x) => (first ? groupOf(kind, x) === groupOf(kind, first) : isLoan ? (x as Loan).loanTypeDescription === type && x.currencyDescription === cur : x.currencyDescription === cur && periodOf(x.deadlineMonths) === months) && fits(x));
    const rest = bestPerBank(kind, first ? group.filter((x) => x.bankDescription !== first.bankDescription) : group);
    return { list: first && fits(first) ? [first, ...rest] : rest, unfit: first && !fits(first) ? [first] : [] };
  }, [picked, items, kind, type, cur, months, sum, length, own]);

  // Loans are ranked by money when at least two publish their whole rate; otherwise by the official SVT
  const ranked = isLoan ? (list as Loan[]).filter(comparable) : []; const byMoney = !isLoan || ranked.length >= 2;
  const term = isLoan ? Math.min(length * 12, ...list.map((x) => x.deadlineMonths)) : months;
  const lastYear = Math.max(1, Math.ceil(term / 12)); const at = until !== null && until < lastYear ? until : null;
  const rows = useMemo(() => !isLoan ? rank(list as Deposit[], (d) => depositGain(d, sum, months), true) as { item: Item; value: number; gap: number }[]
    : byMoney ? rank(ranked as Item[], (l) => loanCost(l as Loan, sum, term, at === null ? term : at * 12, fee))
      : rank(list, (l) => (l as Loan).totalCostRate), [list, isLoan, byMoney, sum, term, at, fee, months]);
  const unranked = isLoan && byMoney ? (list as Loan[]).filter((l) => !comparable(l)).sort((a, b) => a.totalCostRate - b.totalCostRate) : [];

  const yearsText = (n: number) => `${n} ${t(n === 1 ? 'year' : 'years')}`;
  const perText = months < 12 ? `${months} ${t(months === 1 ? 'month' : 'months')}` : yearsText(months / 12);
  const show = (n: number) => (byMoney ? money(n, cur) : pct(n));
  const open = (x: Item) => router.push(isLoan ? { pathname: '/loan/[id]', params: { id: idOf(kind, x) } } : { pathname: '/deposit/[id]', params: { id: idOf(kind, x) } });
  const toSearch = () => router.navigate({ pathname: '/search', params: { kind } });
  const scale = Math.max(0.01, ...rows.slice(0, 3).map((r) => r.value));
  const widest = Math.max(0.01, ...rows.map((r) => r.value));
  const bar = (r: (typeof rows)[number], i: number, max: number): Bar => ({
    key: String(idOf(kind, r.item)), name: brief(r.item.bankDescription), sub: isLoan ? `${t('svtShort')} ${pct((r.item as Loan).totalCostRate)}` : pct(r.item.nominalInterestRate),
    value: show(r.value), diff: i === 0 ? t(isLoan ? 'cCheapest' : 'cMost') : `${isLoan ? '+' : '−'}${byMoney ? money(Math.abs(r.value - rows[0].value), cur) : pct(r.value - rows[0].value)}`,
    size: r.value / max, color: colorOf(r.gap, i === 0 || r.gap === 0), onPress: () => open(r.item),
  });

  const [win, next] = rows; const name = (r: typeof win) => brief(r.item.bankDescription);
  const near = !!next && next.gap < NEAR; const gapText = next ? (byMoney ? money(Math.abs(next.value - win.value), cur) : pct(Math.abs(next.value - win.value))) : '';
  const when = at === null ? f('cWhole', { n: yearsText(lastYear) }) : f('cAfter', { n: yearsText(at) });
  const reason = !next ? '' : near ? f('cNearT', { gap: gapText }) : !isLoan ? f('cEarnsT', { gap: gapText, bank: name(next), n: perText }) : !byMoney ? f('cSvtT', { gap: gapText, bank: name(next) }) : f('cCostsT', { when, gap: gapText, bank: name(next) });
  const feeText = `${String(fee).replace('.', ',')}%`;
  const summary = isLoan ? `${v(type)} · ${money(sum, cur)} · ${yearsText(length)}` : `${t('groupDeposit')} · ${money(sum, cur)} · ${perText}`;
  const more = rows.length + (own ? 0 : unranked.length);

  const fact = (icon: 'lock' | 'up' | 'info', x: Item, side: string, lines: ReactNode[], last: boolean) => (
    <Pressable key={idOf(kind, x)} onPress={() => open(x)} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }, pressed && { opacity: 0.7 }]}>
      <Badge bank={x.bankDescription} size={40} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}><Text style={{ flex: 1, color: C.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' }}>{shortBank(x.bankDescription)}</Text><Label>{side}</Label></View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Icon name={icon} size={18} color={icon === 'lock' ? BEST : icon === 'up' ? '#C2412D' : C.navy700} />
          <View style={{ flex: 1, gap: 2 }}>{lines.map((l, i) => (l ? <Text key={i} style={{ color: C.ink, fontSize: 13, lineHeight: 18 }}>{l}</Text> : null))}</View>
        </View>
      </View>
    </Pressable>
  );
  const loanFact = (l: Loan, last: boolean) => {
    const p = payments(l, sum, term); const why = comparable(l) ? null : whyNotRanked(l); const rises = p.later != null && p.later > p.first + 0.5;
    const own = readTerms(l); const later = own.fixedMonths && own.laterRate != null ? { years: own.fixedMonths / 12, rate: own.laterRate } : null;
    const loose = !why && !rises && !!own.fixedMonths && own.fixedMonths < term; // fixed at first, then variable at today's same rate
    return fact(why || loose ? 'info' : rises ? 'up' : 'lock', l, `${t('svtShort')} ${pct(l.totalCostRate)}`, [
      rises ? f('cMonthlyThen', { a: money(p.first, cur), b: money(p.later!, cur) }) : f('cMonthly', { a: money(p.first, cur) }),
      why ? t(why === 'own' ? 'cWhyOwn' : why === 'variable' ? 'cWhyVariable' : 'cWhyUnknown') : rises ? f('cRises', { n: yearsText(later!.years), a: pct(l.nominalInterestRate), b: pct(later!.rate) }) : loose ? f('cLoose', { n: yearsText(own.fixedMonths! / 12) }) : t('cSame'),
      l.incomeTypeDescription === 'Банката' ? t('cSalary') : null,
    ], last);
  };
  const depositFact = (d: Deposit, last: boolean) => fact(d.interesetRateTypeDescription === 'Фиксна' ? 'lock' : 'info', d, pct(d.nominalInterestRate), [
    `${v(d.interesetRateTypeDescription)} · ${d.deadlineMonths ? `${d.deadlineMonths} ${t('mo')}` : t('sight')}`, f('cMin', { a: money(d.maxAmount, cur) })], last);
  const top = rows.slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScreenHeader title={t('tabCompare')} onBack={toSearch}>
        <Pressable onPress={toSearch} accessibilityRole="button" accessibilityLabel={`${t('editFilters')}: ${summary}`}
          style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 38, borderRadius: R.pill, paddingHorizontal: 14, marginTop: 4, backgroundColor: 'rgba(255,255,255,0.16)' }}>
          <Text style={{ color: C.white, fontSize: 13, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>{summary}</Text>
          <Text style={{ color: C.white, fontSize: 13, fontWeight: '700' }}>{'▾'}</Text>
        </Pressable>
      </ScreenHeader>
      <ScrollView contentContainerStyle={{ padding: SP.side, gap: SP.gap, paddingBottom: 40 }}>
        <Segment options={[['loan', t('loans')], ['deposit', t('deposits')]]} value={kind} onChange={(k) => { router.setParams({ kind: k }); setUntil(null); setAll(false); }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 }}>
          <Label style={{ flex: 1 }}>{own ? f('cYours', { n: picked.length }) : t(first ? 'cWithOthers' : 'cEveryBank')}</Label>
          <LinkText label={t(own ? 'cChange' : 'cChoose')} onPress={toSearch} />
        </View>

        {items.length === 0 ? <Card><Body>{t('loading')}</Body></Card> : !win ? (
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}><H2 style={{ textAlign: 'center' }}>{t('cNone')}</H2><Button label={t('editFilters')} onPress={toSearch} /></Card>
        ) : <>
          <View accessibilityLiveRegion="polite" style={{ backgroundColor: near ? C.blue500 : BEST, borderRadius: R.lg, padding: 20, gap: 4 }}>
            <Text style={{ color: C.white, fontSize: 14, fontWeight: '600' }}>{t(near ? 'cNear' : !byMoney ? 'cLowestSvt' : 'cBest')}</Text>
            <Text style={{ color: C.white, fontSize: 23, lineHeight: 30, fontWeight: '700' }}>{near ? `${name(win)} ${t('and')} ${name(next)}` : name(win)}</Text>
            {reason ? <Text style={{ color: C.white, fontSize: 14, lineHeight: 20 }}>{reason}</Text> : null}
          </View>

          {isLoan && byMoney && lastYear > 1 && <Card>
            <H2>{t('cWhen')}</H2>
            <Text style={[ts.h1, { color: C.blue500 }]}>{at === null ? f('cAll', { n: yearsText(lastYear) }) : f('cAfterShort', { n: yearsText(at) })}</Text>
            <View>
              <Slider {...sliderStyle} accessibilityLabel={t('cWhen')} minimumValue={1} maximumValue={lastYear} value={at ?? lastYear} onValueChange={(y) => setUntil(y >= lastYear ? null : y)} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label>{yearsText(1)}</Label><Label>{yearsText(lastYear)}</Label></View>
            </View>
            {at !== null && <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Label style={{ flex: 1 }}>{fee ? f('cFeeIn', { p: feeText }) : t('cNoFee')}</Label>
                <LinkText arrow={null} label={t(feeOpen ? 'cClose' : 'change')} onPress={() => setFeeOpen(!feeOpen)} />
              </View>
              {feeOpen && <View style={{ backgroundColor: C.bg, borderRadius: R.md, padding: 14, gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label>{t('feeTitle')}</Label><Text style={{ color: C.blue500, fontSize: 16, fontWeight: '700' }}>{feeText}</Text></View>
                <Slider {...sliderStyle} step={0.5} accessibilityLabel={t('feeTitle')} minimumValue={0} maximumValue={5} value={fee} onValueChange={setFee} />
                <Label>{t('cFeeHelp')}</Label>
                <LearnMore id="help-early-fee" />
              </View>}
            </View>}
          </Card>}

          <Card>
            <View style={{ gap: 4 }}><H2>{t(!isLoan ? 'cEarnTitle' : byMoney ? 'cCostTitle' : 'cSvtTitle')}</H2>
              <Label>{!isLoan ? f('cEarnText', { a: money(sum, cur), n: perText }) : byMoney ? f('cCostText', { a: money(sum, cur) }) : t('cSvtText')}</Label></View>
            <Bars bars={top.map((r, i) => bar(r, i, scale))} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {([[BEST, isLoan ? 'cCheapest' : 'cMost'], [LITTLE, isLoan ? 'cLittle' : 'cLittleLess'], [MUCH, isLoan ? 'cMuch' : 'cMuchLess']] as const).map(([c, k]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: c }} /><Label>{t(k)}</Label></View>)}
            </View>
            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, gap: 2 }}><Label>{t(isLoan ? 'cCheck' : 'estimate')}</Label>{isLoan && <LearnMore id="help-compare" />}</View>
          </Card>

          {/* An offer the person chose is never hidden, also when it can't be ranked */}
          {(all || own || unfit.length > 0) && <>
            {all && rows.length > 3 && <Card style={{ gap: 4 }}><H2>{t('cFullList')}</H2>{rows.map((r, i) => <LineBar key={idOf(kind, r.item)} bar={bar(r, i, widest)} place={i + 1} />)}</Card>}
            {(all || own) && unranked.length > 0 && <Card style={{ gap: 2 }}><H2>{t('cNotRanked')}</H2><Label>{t('cNotRankedText')}</Label>{unranked.map((l, i) => loanFact(l, i === unranked.length - 1))}</Card>}
            {unfit.length > 0 && <Card style={{ gap: 2 }}><H2>{t('cUnfit')}</H2>{unfit.map((x) => <Body key={idOf(kind, x)}>{shortBank(x.bankDescription)}</Body>)}</Card>}
          </>}
          {(rows.length > 3 || (!own && unranked.length > 0)) && <Button secondary={all} arrow={null} label={all ? t('cLess') : f('cSeeAll', { n: more })} onPress={() => setAll(!all)} />}

          <Card style={{ gap: 2 }}><H2>{t('cKnow')}</H2>{top.map((r, i) => (isLoan ? loanFact(r.item as Loan, i === top.length - 1) : depositFact(r.item as Deposit, i === top.length - 1)))}</Card>
        </>}
      </ScrollView>
    </View>
  );
}
