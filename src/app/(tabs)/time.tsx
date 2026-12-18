import { useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { compareFinancial } from '../../lib/comparison';
import { CUR, Loan, money, pct, shortBank, useData } from '../../lib/data';
import { Key, useI18n } from '../../lib/i18n';
import { compareRisk } from '../../lib/riskComparison';
import { byTotalCost, isBullet, needsDeposit, readTerms } from '../../lib/terms';
import { compareOverTime } from '../../lib/timeComparison';
import { estimateFee } from '../../lib/finance';
import { bankReason, eligible, isHousing, minTermMonths, tableMonths } from '../../lib/eligibility';
import { Accordion, Badge, BankPicker, Body, Button, C, Card, DataTable, H2, InfoBanner, Label, LearnMore, LinkText, NumberField, OptionRow, R, Screen, Segment, Select, Sheet, ts } from '../../ui/kit';
import { LineChart } from '../../ui/LineChart';
import { Text } from '../../ui/text';

// Bank A is always navy and bank B always gold.
const COLORS = [C.navy700, C.gold] as const;
const PLURAL: Record<string, Key> = { Станбени: 'pHousing', 'Потрошувачки-ненаменски': 'pPersonal', 'Потрошувачки-наменски': 'pPurpose', 'Потрошувачки-пензионери': 'pPension' };
const TYPES: [string, Key][] = [['Станбени', 'hHousing'], ['Потрошувачки-ненаменски', 'hPersonal'], ['Потрошувачки-наменски', 'hPurpose'], ['Потрошувачки-пензионери', 'hPension']];
const CURS: [string, string][] = [['МКД', 'MKD'], ['ЕУР', 'EUR']];
const housing = isHousing;
const startAmount = (type: string, cur: string) => (housing(type) ? (cur === 'МКД' ? 3000000 : 50000) : cur === 'МКД' ? 600000 : 10000);
/** An offer that can be compared (rules and tests in lib/eligibility). */
const fits = (l: Loan, type: string, cur: string, amount: number) => eligible(l, { type, cur, amount });

/** Fills {A}, {B}... in a sentence with styled pieces. */
const rich = (template: string, parts: Record<string, ReactNode>) =>
  template.split(/(\{\w+\})/).map((p, i) => { const m = p.match(/^\{(\w+)\}$/); return m ? <Text key={i}>{parts[m[1]]}</Text> : p; });

export default function OverTime() {
  const { t, f, v } = useI18n(); const { loans: all } = useData();
  const { loan: id } = useLocalSearchParams<{ loan?: string }>();
  const [type, setType] = useState('Станбени');
  const [cur, setCur] = useState('ЕУР');
  const [amount, setAmount] = useState(50000);
  const [ids, setIds] = useState<[number, number] | null>(null);
  const [slot, setSlot] = useState<0 | 1 | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const loans = useMemo(() => all.filter((l) => Number.isInteger(l.deadlineMonths) && l.deadlineMonths > 0 && l.maxAmount > 0), [all]);
  const institutions = useMemo(() => [...new Set(all.map((l) => l.bankDescription))], [all]);
  const cursFor = (ty: string) => CURS.filter(([c]) => loans.some((l) => l.loanTypeDescription === ty && l.currencyDescription === c));
  const bestOf = (bank: string, ty: string, c: string, amt: number) => loans.filter((l) => l.bankDescription === bank && fits(l, ty, c, amt)).sort(byTotalCost)[0];
  /** Each bank's best fitting offer, cheapest first. */
  const activeFor = (ty: string, c: string, amt: number) => institutions.map((bk) => bestOf(bk, ty, c, amt)).filter(Boolean).sort(byTotalCost);

  /** A real pair where the cheaper bank changes, so the screen makes sense at once. */
  const defaultPair = (ty: string, c: string, amt: number): [number, number] | null => {
    const best = activeFor(ty, c, amt);
    const complete = best.filter((l) => !readTerms(l).incomplete);
    for (let i = 0; i < complete.length; i++) for (let j = i + 1; j < complete.length; j++) {
      const A = complete[i], B = complete[j]; const max = Math.min(A.deadlineMonths, B.deadlineMonths);
      try {
        // Winner at several lengths, fees estimated from SVT included
        const winners = new Set([12, 24, 36, 60, 84, 120, 180, 240, max].filter((m) => m <= max).map((m) =>
          compareFinancial(amt, m, { ...readTerms(A), fee: estimateFee(A, amt, m) }, { ...readTerms(B), fee: estimateFee(B, amt, m) }).winner).filter((w) => w !== 'equal'));
        if (winners.size > 1) return [A.loanId, B.loanId];
      } catch { /* try the next pair */ }
    }
    const pool = complete.length >= 2 ? complete : best;
    return pool.length >= 2 ? [pool[0].loanId, pool[1].loanId] : null;
  };
  const reset = (ty: string, c?: string) => {
    const curs = cursFor(ty).map(([k]) => k);
    const nc = c && curs.includes(c) ? c : curs.includes(cur) ? cur : curs.includes('ЕУР') && housing(ty) ? 'ЕУР' : curs[0] ?? 'МКД';
    const amt = startAmount(ty, nc);
    setType(ty); setCur(nc); setAmount(amt); setIds(defaultPair(ty, nc, amt));
  };

  // Opened from a loan: that loan against the best similar offer of another bank
  useEffect(() => {
    const from = loans.find((l) => l.loanId === Number(id));
    if (!from) {
      // Live data can arrive with new ids: if the chosen offers are gone, choose again
      const gone = ids && !ids.every((x) => loans.some((l) => l.loanId === x));
      if (!ids && loans.length) reset(type, cur);
      else if (gone) setIds(defaultPair(type, cur, amount));
      return;
    }
    const ty = from.loanTypeDescription, c = from.currencyDescription;
    const amt = Math.min(from.maxAmount, startAmount(ty, c));
    const others = activeFor(ty, c, amt).filter((l) => l.bankDescription !== from.bankDescription);
    const partner = others.find((l) => !readTerms(l).incomplete) ?? others[0];
    setType(ty); setCur(c); setAmount(amt);
    setIds(partner ? [from.loanId, partner.loanId] : null);
  }, [id, loans]);

  const a = loans.find((l) => l.loanId === ids?.[0]);
  const b = loans.find((l) => l.loanId === ids?.[1]);
  const active = activeFor(type, cur, amount);
  // A new amount can push a chosen offer out: then choose again. Not on the first run: the effect above already chose.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (!loans.length) return;
    if ((a && a.maxAmount < amount) || (b && b.maxAmount < amount) || (!ids && active.length >= 2)) setIds(defaultPair(type, cur, amount));
  }, [amount]);

  const formatDuration = (m: number) => {
    const y = Math.floor(m / 12), r = m % 12;
    return [y > 0 ? `${y} ${t(y === 1 ? 'year' : 'years')}` : '', r > 0 ? `${r} ${t(r === 1 ? 'month' : 'months')}` : ''].filter(Boolean).join(' ');
  };
  const lineFor = (l: Loan) => {
    const r = readTerms(l);
    const kindText = r.fixedMonths ? `${t('fixedWord')} ${r.fixedMonths / 12} ${t('yr')}` : v(l.interesetRateTypeDescription).toLowerCase();
    return `${kindText} · ${t('svtShort')} ${pct(l.totalCostRate)} · ${t('upTo')} ${Math.floor(l.deadlineMonths / 12)} ${t('yr')}`;
  };
  /** Why a bank can't be picked for this search. */
  const reason = (bank: string) => {
    const r = bankReason(loans.filter((l) => l.bankDescription === bank), { type, cur, amount });
    return r.kind === 'type' ? f('reasonType', { type: t(PLURAL[type] ?? 'pPersonal'), cur: CUR[cur] ?? cur }) : r.kind === 'deposit' ? t('reasonDeposit')
      : r.kind === 'max' ? f('reasonMax', { max: money(r.max, cur) }) : r.kind === 'term' ? f('reasonTerm', { n: r.years }) : t('reasonRate');
  };

  const calc = useMemo(() => {
    if (!a || !b) return null;
    const maxMonths = Math.min(a.deadlineMonths, b.deadlineMonths);
    const termsA = readTerms(a), termsB = readTerms(b);
    if (!(amount > 0) || amount > Math.min(a.maxAmount, b.maxAmount)) return { maxMonths, tooBig: true as const };
    let time: ReturnType<typeof compareOverTime> | null = null; let risk: ReturnType<typeof compareRisk> | null = null;
    // Fees estimated from SVT for each loan length: the fee depends on how long you borrow
    try { time = compareOverTime(amount, maxMonths, termsA, termsB, (m) => ({ A: estimateFee(a, amount, m), B: estimateFee(b, amount, m) })); } catch { time = null; }
    try { risk = compareRisk(a, b, amount, maxMonths); } catch { risk = null; }
    return { maxMonths, tooBig: false as const, termsA, termsB, time, risk };
  }, [a?.loanId, b?.loanId, amount]);

  const bankName = (l: Loan, i: number) => <Text style={{ color: i === 0 ? C.navy700 : C.goldDark, fontWeight: '700' }}>{shortBank(l.bankDescription)}</Text>;

  let answer: ReactNode = null, diff = '', banner: string | null = null;
  let rows: { months: number; A: number; B: number; win: 'A' | 'B' | 'equal'; switch: boolean }[] = [];
  let chart: { xs: number[]; A: number[]; B: number[]; ticks: number[]; cross: { month: number; text: string } | null } | null = null;
  if (a && b && calc && !calc.tooBig && calc.time) {
    // A switching point is only shown while both banks publish every rate they will charge.
    const unknownBank = calc.termsA.incomplete ? a : calc.termsB.incomplete ? b : null;
    const unknownRisk = unknownBank === a ? calc.risk?.A : unknownBank === b ? calc.risk?.B : undefined;
    const horizon = unknownRisk?.protectedMonths && unknownRisk.protectedMonths > 0 ? unknownRisk.protectedMonths : null;
    if (unknownBank) banner = horizon ? f('unknownT', { time: formatDuration(horizon), bank: shortBank(unknownBank.bankDescription) }) : f('cantT', { bank: shortBank(unknownBank.bankDescription) });
    const limit = unknownBank ? horizon ?? 0 : calc.maxMonths;
    const res = calc.time.results.filter((r) => r.months <= limit);
    if (res.length) {
      let prev: 'A' | 'B' | null = null; let last: { month: number; from: 'A' | 'B'; to: 'A' | 'B' } | null = null;
      for (const r of res) { if (r.winner === 'equal') continue; if (prev && prev !== r.winner) last = { month: r.months, from: prev, to: r.winner }; prev = r.winner; }
      const end = res[res.length - 1];
      const nameOf = (w: 'A' | 'B') => (w === 'A' ? bankName(a, 0) : bankName(b, 1));
      answer = last ? rich(t('switchT'), { time: formatDuration(last.month - 1), A: nameOf(last.from), B: nameOf(last.to) })
        : end.winner === 'equal' ? t('same') : rich(t('alwaysT'), { A: nameOf(end.winner) });
      diff = f('diffT', { time: formatDuration(end.months), money: money(Math.abs(end.totalA - end.totalB), cur) });
      // Rows: housing 5, 10, 15, 20 years; the others 1, 3, 5, 7 years. Only lengths both offers allow.
      const lengths = tableMonths(type).filter((m) => m <= limit);
      let before: 'A' | 'B' | 'equal' | null = null;
      const at = (m: number) => calc.time!.results[m - 1];
      rows = lengths.map((m) => {
        const r = at(m);
        const row = { months: m, A: r.totalA, B: r.totalB, win: r.winner, switch: before !== null && before !== 'equal' && r.winner !== 'equal' && before !== r.winner };
        before = r.winner; return row;
      });
      // Chart: the same lengths, plus the exact month where the cheaper bank changes
      if (lengths.length >= 2) {
        const xs = [...new Set([...(last && last.month < lengths[0] ? [Math.min(12, last.month)] : []), ...lengths, ...(last ? [last.month] : [])])].sort((x, y) => x - y);
        chart = { xs, A: xs.map((m) => at(m).totalA), B: xs.map((m) => at(m).totalB), ticks: lengths, cross: last ? { month: last.month, text: formatDuration(last.month - 1) } : null };
      }
    }
  }

  // Bank sheet: every institution; the ones with a fitting offer first, cheapest first
  const otherBank = slot === null ? null : slot === 0 ? b?.bankDescription : a?.bankDescription;
  const sheetBanks = [...active.map((l) => l.bankDescription), ...institutions.filter((bk) => !active.some((l) => l.bankDescription === bk)).sort((x, y) => shortBank(x).localeCompare(shortBank(y), 'mk'))]
    .filter((bk) => bk !== otherBank);
  const choose = (l: Loan) => {
    if (slot === null) return;
    setIds((o) => { const next: [number, number] = o ? [...o] as [number, number] : [l.loanId, l.loanId]; next[slot] = l.loanId; return next; });
    setSlot(null); setExpanded(null);
  };
  const cell = (win: boolean) => ({ flex: 1.1, textAlign: 'right' as const, color: C.ink, fontSize: 13, fontWeight: (win ? '700' : '500') as '700' | '500' });
  const curName = CUR[cur] ?? cur;
  // Fewer than 3 banks: say so, and suggest the other currency if it has more
  const otherCur = cursFor(type).map(([c]) => c).filter((c) => c !== cur).find((c) => activeFor(type, c, startAmount(type, c)).length > active.length);
  const fewNote = active.length > 0 && active.length < 3
    ? `${active.length === 1 ? f('fewOneT', { cur: curName }) : f('fewT', { n: active.length, cur: curName })}${otherCur ? ` ${f('tryT', { cur: CUR[otherCur] })}` : ''}` : null;
  const highest = Math.max(0, ...loans.filter((l) => l.loanTypeDescription === type && l.currencyDescription === cur && !needsDeposit(l) && !isBullet(l) && l.deadlineMonths >= minTermMonths(type)).map((l) => l.maxAmount));

  return (
    <Screen title={t('tabTime')} sub={t('timeSub')}>
      <Card>
        <H2>{t('whatYouWant')}</H2>
        <Select label={t('type')} value={type} onChange={(ty) => reset(ty)} options={TYPES.map(([ty, h]) => ({ value: ty, label: v(ty), hint: t(h) }))} />
        {cursFor(type).length > 1 && <View style={{ gap: 6 }}><Label>{t('currency')}</Label><Segment options={cursFor(type)} value={cur} onChange={(c) => reset(type, c)} /></View>}
        <NumberField label={`${t('amount')} (${curName})`} value={amount} onChange={setAmount} suffix={curName} />
      </Card>

      {active.length === 0 && all.length > 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
          <H2 style={{ textAlign: 'center' }}>{t('noBank')}</H2>
          {highest > 0 && <Body style={{ textAlign: 'center' }}>{f('highestT', { max: money(highest, cur) })}</Body>}
          {highest > 0 && <Button label={f('useMax', { max: money(highest, cur) })} onPress={() => setAmount(highest)} />}
        </Card>
      ) : a && b ? (
        <Card>
          <H2>{t('twoBanks')}</H2>
          {fewNote && <Body>{fewNote}</Body>}
          {[a, b].map((l, i) => (
            <View key={i} style={{ gap: 6 }}>
              <BankPicker bank={l.bankDescription} line={lineFor(l)} color={COLORS[i]} onChange={() => setSlot(i as 0 | 1)} />
              {amount > 0 && <Label style={{ paddingLeft: 4 }}>{f('feeEstT', { fee: money(Math.round(estimateFee(l, amount, Math.min(a.deadlineMonths, b.deadlineMonths)) / 100) * 100, cur) })}</Label>}
            </View>
          ))}
          <Label>{t('bestNote')}</Label>
        </Card>
      ) : <InfoBanner>{all.length ? fewNote ?? t('noMatch') : t('loading')}</InfoBanner>}

      {calc?.tooBig && active.length > 0 && <InfoBanner>{t('tooBig')}</InfoBanner>}
      {banner && <InfoBanner>{banner}</InfoBanner>}

      {answer && a && b && <View style={{ backgroundColor: C.muted, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 10, gap: 2 }}>
        <Body style={{ fontSize: 14, lineHeight: 20 }}>{t('feesIncluded')}</Body>
        <LearnMore id="help-svt" />
      </View>}
      {answer && a && b && <Card>
        <Text style={ts.h1}>{answer}</Text>
        <Body>{diff}</Body>
        {chart && <>
          <LineChart xs={chart.xs} a={chart.A} b={chart.B} colors={COLORS} ticks={chart.ticks} cross={chart.cross} label={`${t('totalByTerm')}. ${diff}`}
            tickLabel={(m) => (m % 12 ? `${m} ${t('mo')}` : `${m / 12} ${t('yr')}`)} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            {[a, b].map((l, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 18, height: 4, borderRadius: 2, backgroundColor: COLORS[i] }} /><Label style={{ fontWeight: '600' }}>{shortBank(l.bankDescription)}</Label></View>)}
          </View>
        </>}
      </Card>}

      {a && b && rows.length > 0 && <Card style={{ gap: 0 }}>
        <H2>{t('totalByTerm')} ({curName})</H2>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 14, paddingBottom: 8 }}>
          <Label style={{ flex: 0.9 }}>{t('term')}</Label>
          {[a, b].map((l, i) => <View key={i} style={{ flex: 1.1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS[i] }} /><Label numberOfLines={1} style={{ fontWeight: '700', flexShrink: 1 }}>{shortBank(l.bankDescription)}</Label></View>)}
          <Label style={{ flex: 0.8, textAlign: 'right' }}>{t('cheaper')}</Label>
        </View>
        {rows.map((r) => (
          <View key={r.months} style={{ borderTopWidth: 1, borderTopColor: C.line }}>
            {r.switch && <View style={{ position: 'absolute', left: -20, top: 6, bottom: 6, width: 4, borderRadius: 2, backgroundColor: C.gold }} />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 }}>
              <Text style={{ flex: 0.9, color: C.ink, fontSize: 13, fontWeight: '600' }}>{r.months % 12 ? `${r.months} ${t('mo')}` : `${r.months / 12} ${t('yr')}`}</Text>
              <View style={{ flex: 1.1, alignItems: 'flex-end' }}><Text style={[cell(r.win === 'A'), r.win === 'A' && { backgroundColor: C.successBg, color: C.success, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 }]}>{money(r.A)}</Text></View>
              <View style={{ flex: 1.1, alignItems: 'flex-end' }}><Text style={[cell(r.win === 'B'), r.win === 'B' && { backgroundColor: C.successBg, color: C.success, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 }]}>{money(r.B)}</Text></View>
              <View style={{ flex: 0.8, alignItems: 'flex-end' }}>{r.win === 'equal' ? <Label>=</Label> : <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: COLORS[r.win === 'A' ? 0 : 1] }} />}</View>
            </View>
            {r.switch && <Text style={{ color: C.goldDark, fontSize: 12, fontWeight: '700', marginTop: -6, marginBottom: 8 }}>{t('switchesHere')}</Text>}
          </View>
        ))}
        <View style={{ marginTop: 8 }}><LearnMore id="help-over-time" /></View>
      </Card>}

      {calc && !calc.tooBig && calc.risk && a && b && <Accordion card title={t('riskDetails')}>
        {[calc.risk.A, calc.risk.B].map((x, i) => (
          <View key={i} style={{ gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS[i] }} /><H2 style={{ fontSize: 15 }}>{shortBank(x.bank)}</H2></View>
            <DataTable rows={[
              { label: t('fixedFor'), value: x.protectedMonths == null ? t('notSpecified') : formatDuration(x.protectedMonths) || '0' },
              { label: t('rateAfter'), value: x.laterRate == null ? t('notSpecified') : pct(x.laterRate) },
              { label: t('payChange'), value: x.paymentChange == null ? t('notSpecified') : `${money(x.initialMonthly!)} → ${money(x.futureMonthly!, cur)}` },
            ]} />
          </View>
        ))}
        <Accordion title={t('moreRisk')} last>
          {[calc.risk.A, calc.risk.B].map((x, i) => (
            <View key={i} style={{ gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS[i] }} /><H2 style={{ fontSize: 15 }}>{shortBank(x.bank)}</H2></View>
              <DataTable rows={[
                { label: t('rateType'), value: v(x.rateType) },
                { label: t('exposed'), value: x.exposedMonths == null ? t('notSpecified') : String(x.exposedMonths) },
                { label: t('monthly'), value: x.initialMonthly == null ? t('notSpecified') : money(x.initialMonthly, cur) },
                { label: t('estTotal'), value: x.estimatedTotal == null ? t('notSpecified') : money(x.estimatedTotal, cur) },
              ]} />
            </View>
          ))}
        </Accordion>
        <Label>{t('estimate')}</Label>
      </Accordion>}

      <Sheet visible={slot !== null} onClose={() => { setSlot(null); setExpanded(null); }} title={t('pickBank')}>
        {sheetBanks.map((bk) => {
          const best = active.find((l) => l.bankDescription === bk);
          const own = loans.filter((l) => l.bankDescription === bk && fits(l, type, cur, amount));
          const current = slot !== null && (slot === 0 ? a : b)?.bankDescription === bk;
          if (!best) return (
            // Greyed out: no fitting offer, and why
            <View key={bk} style={{ opacity: 0.45, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}
              accessibilityState={{ disabled: true }} accessibilityLabel={`${shortBank(bk)}: ${reason(bk)}`}>
              <Badge bank={bk} size={40} />
              <View style={{ flex: 1, gap: 2 }}><Text style={[ts.body, { fontWeight: '600' }]}>{shortBank(bk)}</Text><Label>{reason(bk)}</Label></View>
            </View>
          );
          return (
            <View key={bk} style={{ borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: own.length > 1 ? 4 : 0 }}>
              <OptionRow last label={shortBank(bk)} hint={lineFor(best)} on={current} onPress={() => choose(best)} left={<Badge bank={bk} size={40} />} />
              {own.length > 1 && <View style={{ paddingLeft: 52 }}>
                <LinkText label={t('otherOffers')} arrow={expanded === bk ? '▴' : '▾'} onPress={() => setExpanded(expanded === bk ? null : bk)} />
                {expanded === bk && <View style={{ backgroundColor: C.muted, borderRadius: R.md, paddingHorizontal: 12, marginBottom: 8 }}>
                  {[...own].sort(byTotalCost).map((l, i, arr) => <OptionRow key={l.loanId} last={i === arr.length - 1} label={`${pct(l.nominalInterestRate)} · ${t('svtShort')} ${pct(l.totalCostRate)}`}
                    hint={`${lineFor(l)} · ${t('upTo')} ${money(l.maxAmount, l.currencyDescription)}`} on={ids?.includes(l.loanId)} onPress={() => choose(l)} />)}
                </View>}
              </View>}
            </View>
          );
        })}
      </Sheet>
    </Screen>
  );
}
