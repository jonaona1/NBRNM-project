import Slider from '@react-native-community/slider';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { CUR, Loan, money, pct, shortBank, useData } from '../../lib/data';
import { EarlyFee, payoff, summary, Terms } from '../../lib/finance';
import { useI18n } from '../../lib/i18n';
import { byTotalCost, isBullet, readTerms } from '../../lib/terms';
import { Accordion, Badge, BankPicker, Body, C, Card, DataTable, F, H2, InfoBanner, KeyStat, Label, LearnMore, NumberField, R, Screen, Segment, Select, Sheet, sliderStyle, ts } from '../../ui/kit';
import { Text } from '../../ui/text';

const TYPES = ['Станбени', 'Потрошувачки-ненаменски', 'Потрошувачки-наменски', 'Потрошувачки-пензионери'];

/** One bar per payoff year; the chosen year is gold. Tap a bar to choose that year. */
function SavingBars({ nets, chosen, onPick, cur, yearWord }: { nets: number[]; chosen: number; onPick: (year: number) => void; cur: string; yearWord: string }) {
  const [w, setW] = useState(0);
  const H = 130;
  const pos = Math.max(0, ...nets), neg = Math.max(0, ...nets.map((n) => -n)); const span = pos + neg || 1;
  const up = (H * pos) / span, down = (H * neg) / span;
  const i = chosen - 1; const value = nets[i] ?? 0;
  const labelW = 130; const center = w ? ((i + 0.5) / nets.length) * w : 0;
  const left = Math.min(Math.max(center - labelW / 2, 0), Math.max(0, w - labelW));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel={`${chosen} ${yearWord}: ${money(value, cur)}`}>
      <View style={{ height: 24 }}>
        {w > 0 && <Text style={{ position: 'absolute', left, width: labelW, textAlign: 'center', color: value >= 0 ? C.navy700 : C.warn, fontSize: 13, fontWeight: '700' }}>{money(value, cur)}</Text>}
      </View>
      <View style={{ flexDirection: 'row', gap: nets.length > 20 ? 2 : 4 }}>
        {nets.map((n, k) => {
          const on = k === i; const color = on ? C.gold : C.navy700;
          return (
            <Pressable key={k} onPress={() => onPick(k + 1)} accessibilityRole="button" accessibilityLabel={`${k + 1} ${yearWord}`} accessibilityState={{ selected: on }} style={{ flex: 1 }}>
              <View style={{ height: up, justifyContent: 'flex-end' }}>{n > 0 && <View style={{ height: Math.max(3, (H * n) / span), backgroundColor: color, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />}</View>
              <View style={{ height: 2, backgroundColor: C.line }} />
              {down > 0 && <View style={{ height: down }}>{n < 0 && <View style={{ height: Math.max(3, (H * -n) / span), backgroundColor: color, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }} />}</View>}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Label>1 {yearWord}</Label><Label>{nets.length} {yearWord}</Label></View>
    </View>
  );
}

export default function EarlyRepayment() {
  const { t, f, v } = useI18n(); const { loans } = useData(); const { loan: id } = useLocalSearchParams<{ loan?: string }>();
  const loan = loans.find((l) => l.loanId === Number(id));
  const [amount, setAmount] = useState(600000); const [years, setYears] = useState(10); const [fast, setFast] = useState(5); const [rate, setRate] = useState(6);
  const [fee, setFee] = useState<EarlyFee>({ kind: 'pct', value: 1 });
  const [picking, setPicking] = useState(false);
  const [pickType, setPickType] = useState(''); const [pickCur, setPickCur] = useState(''); const [query, setQuery] = useState('');
  const [openBank, setOpenBank] = useState<string | null>(null);
  useEffect(() => {
    if (!loan) return;
    const y = Math.max(1, Math.floor(loan.deadlineMonths / 12));
    setAmount(Math.min(loan.maxAmount, loan.currencyDescription === 'МКД' ? 600000 : 10000)); setYears(y); setFast(Math.max(1, Math.round(y / 2))); setRate(loan.nominalInterestRate);
    // Usual fee: 1% for fixed and combined rates, none for variable
    setFee({ kind: 'pct', value: loan.interesetRateTypeDescription === 'Варијабилна' ? 0 : 1 });
  }, [loan?.loanId]);

  // Loans for the picker: filtered by type, currency and bank name, grouped by bank
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const m = new Map<string, Loan[]>();
    loans.filter((l) => !isBullet(l) && l.currencyDescription !== 'УСД' && (!pickType || l.loanTypeDescription === pickType) && (!pickCur || l.currencyDescription === pickCur)
      && (!q || l.bankDescription.toLowerCase().includes(q)))
      .sort(byTotalCost).forEach((l) => m.set(l.bankDescription, [...(m.get(l.bankDescription) ?? []), l]));
    return [...m.entries()].sort((a, b) => shortBank(a[0]).localeCompare(shortBank(b[0]), 'mk'));
  }, [loans, pickType, pickCur, query]);

  const cur = loan?.currencyDescription ?? 'МКД'; const maxYears = loan ? Math.max(1, Math.floor(loan.deadlineMonths / 12)) : 30;
  const own = loan ? readTerms(loan) : null;
  const terms: Terms = own && own.rate === rate ? own : { rate };
  const validAmount = Number.isFinite(amount) && amount > 0;
  const validRate = Number.isFinite(rate) && rate >= 0;
  const validInput = validAmount && validRate;
  const safe = validInput ? amount : 0;
  const safeTerms: Terms = validInput ? terms : { rate: 0 };
  const a = summary(safe, years * 12, safeTerms);
  // Pay the same loan normally for `fast` years, then pay off what is left.
  const early = payoff(safe, years * 12, safeTerms, fast * 12, fee);
  // Net saving for every possible payoff year, for the bar chart
  const nets = useMemo(() => (years > 1 ? Array.from({ length: years - 1 }, (_, k) => payoff(safe, years * 12, safeTerms, (k + 1) * 12, fee).net) : []),
    [safe, years, safeTerms.rate, safeTerms.fixedMonths, safeTerms.laterRate, fee.kind, fee.value]);
  const ok = validInput && years > 1; const gain = early.net >= 0;
  const setLength = (y: number) => { setYears(y); if (fast >= y) setFast(Math.max(1, y - 1)); };
  const yearsText = (n: number) => `${n} ${t(n === 1 ? 'year' : 'years')}`;

  // The result in plain words
  const monthlyThen = a.laterMonthly && terms.fixedMonths && fast * 12 > terms.fixedMonths ? a.laterMonthly : a.monthly;
  const saveRounded = Math.round(Math.abs(early.net) / 100) * 100;
  const monthsWorth = monthlyThen > 0 ? Math.round(early.net / monthlyThen) : 0;
  const sentence = f('sumMainT', { n: yearsText(fast), early: money(early.total, cur), full: money(early.full.total, cur) }) + ' ' + (gain
    ? (early.feeAmount > 0 ? f('sumFeeT', { fee: money(early.feeAmount, cur), save: money(saveRounded, cur) }) : f('sumNoFeeT', { save: money(saveRounded, cur) }))
      + (monthsWorth > 1 ? f('sumMonthsT', { m: monthsWorth }) : monthsWorth === 1 ? t('sumOneMonth') : '') + '.'
    : f('sumLossT', { fee: money(early.feeAmount, cur), loss: money(saveRounded, cur) }));

  return (
    <Screen title={t('tabEarly')} sub={t('earlySub')}>
      <Card>
        <H2>{t('yourLoan')}</H2>
        {loan
          ? <BankPicker bank={loan.bankDescription} line={`${v(loan.loanTypeDescription)} · ${pct(loan.nominalInterestRate)}`} onChange={() => setPicking(true)} />
          : <Segment options={[['list', t('fromList')], ['own', t('ownData')]]} value="own" onChange={(k) => k === 'list' && setPicking(true)} />}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 3 }}><NumberField label={t('amount')} value={amount} onChange={setAmount} suffix={CUR[cur]} /></View>
          <View style={{ flex: 2 }}><NumberField label={t('ratePct')} value={rate} onChange={setRate} suffix="%" decimals /></View>
        </View>
        <View>
          <Label>{t('periodYears')}</Label>
          <Text style={[ts.number, { marginTop: 4 }]}>{yearsText(years)}</Text>
          {maxYears > 1 && <>
            <Slider {...sliderStyle} accessibilityLabel={t('periodYears')} minimumValue={1} maximumValue={maxYears} value={years} onValueChange={setLength} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label>1</Label><Label>{maxYears}</Label></View>
          </>}
        </View>
        {own?.fixedMonths && own.laterRate != null && own.rate === rate ? <Body>{f('rateNote', { rate: pct(own.rate), n: own.fixedMonths / 12, later: pct(own.laterRate) })}</Body> : null}
        {loan && <View style={{ alignItems: 'flex-start' }}><Pressable onPress={() => router.setParams({ loan: '' })} hitSlop={8} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
          <Text style={{ color: C.blue500, fontSize: F.label, fontWeight: '600', textDecorationLine: 'underline' }}>{t('ownData')}</Text></Pressable></View>}
      </Card>
      {!validAmount && <InfoBanner>{t('badAmount')}</InfoBanner>}
      {!validRate && <InfoBanner>{t('badRate')}</InfoBanner>}
      {own?.incomplete && <InfoBanner>{t('unclear')}</InfoBanner>}
      {years <= 1 && <InfoBanner>{t('oneYear')}</InfoBanner>}

      <Card>
        <H2>{t('feeTitle')}</H2>
        <Body>{t('feeText')}</Body>
        <LearnMore id="help-early-fee" />
        <Segment options={[['pct', t('feePct')], ['fixed', t('feeFixed')]]} value={fee.kind} onChange={(k) => setFee({ kind: k, value: k === fee.kind ? fee.value : k === 'pct' ? 1 : 0 })} />
        <NumberField label={t('feeValue')} value={fee.value} onChange={(n) => setFee({ ...fee, value: Number.isFinite(n) && n >= 0 ? n : 0 })} suffix={fee.kind === 'pct' ? '%' : CUR[cur]} decimals={fee.kind === 'pct'} />
      </Card>

      {ok && <Card>
        <Text style={ts.h1}>{f('ifAfterT', { n: yearsText(fast) })}</Text>
        <Slider {...sliderStyle} minimumTrackTintColor={C.gold} accessibilityLabel={t('whenRepay')} minimumValue={1} maximumValue={years - 1} value={Math.min(fast, years - 1)} onValueChange={setFast} />
        <View style={{ backgroundColor: gain ? C.successBg : C.warnBg, borderRadius: R.md, padding: 16, gap: 4 }}>
          <Label style={{ color: gain ? C.success : C.warn, fontWeight: '700' }}>{t(gain ? 'youSave' : 'netLoss')}</Label>
          <Text style={[ts.number, { color: gain ? C.success : C.warn }]}>{money(Math.abs(early.net), cur)}</Text>
        </View>
        <Body>{sentence}</Body>
        <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 }}>
          <KeyStat label={t('interestSaved')} value={money(early.interestSaved, cur)} />
          <KeyStat label={t('feeShort')} value={money(early.feeAmount, cur)} />
          <KeyStat label={t('totalPaid')} value={money(early.total, cur)} />
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14, gap: 8 }}>
          <H2>{t('barChartTitle')}</H2>
          <SavingBars nets={nets} chosen={Math.min(fast, years - 1)} onPick={setFast} cur={cur} yearWord={t('yr')} />
        </View>
      </Card>}

      {ok && <Accordion card title={t('details')}>
        <DataTable rows={[
          { label: t('monthly'), value: money(a.monthly, cur) },
          ...(a.laterMonthly ? [{ label: `${t('monthly')}, ${f('afterYears', { n: terms.fixedMonths! / 12 }).toLowerCase()}`, value: money(a.laterMonthly, cur) }] : []),
          { label: t('paidUntil'), value: money(early.paidSoFar, cur) },
          { label: t('leftToPay'), value: money(early.left, cur) },
          { label: t('monthsLeft'), value: String(years * 12 - early.at) },
          { label: t('totalPlanned'), value: money(early.full.total, cur) },
          { label: t('interest'), value: money(a.cost, cur) },
        ]} />
        <Label>{t('estimate')}</Label>
      </Accordion>}

      <Sheet visible={picking} onClose={() => setPicking(false)} title={t('chooseLoan')}>
        <View style={{ gap: 12, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 3 }}><Select label={t('type')} value={pickType} onChange={setPickType} options={[{ value: '', label: t('all') }, ...TYPES.map((ty) => ({ value: ty, label: v(ty) }))]} /></View>
            <View style={{ flex: 2 }}><Select label={t('currency')} value={pickCur} onChange={setPickCur} options={[{ value: '', label: t('all') }, { value: 'МКД', label: 'MKD' }, { value: 'ЕУР', label: 'EUR' }]} /></View>
          </View>
          <TextInput value={query} onChangeText={setQuery} placeholder={t('searchBank')} placeholderTextColor="rgba(0,47,106,0.5)" accessibilityLabel={t('searchBank')}
            style={{ backgroundColor: C.muted, borderRadius: R.sm, height: 52, paddingHorizontal: 14, fontSize: 15, fontFamily: 'Montserrat-Medium', color: C.ink, outlineStyle: 'none' } as any} />
        </View>
        {groups.map(([bank, list]) => {
          const open = openBank === bank || !!query.trim();
          return (
            <View key={bank} style={{ borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Pressable onPress={() => setOpenBank(openBank === bank ? null : bank)} accessibilityRole="button" accessibilityState={{ expanded: open }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 }}>
                <Badge bank={bank} size={40} />
                <View style={{ flex: 1 }}><Text style={[ts.h2, { fontSize: 15, lineHeight: 20 }]}>{shortBank(bank)}</Text><Label>{list.length} {t('offers')}</Label></View>
                <Text style={{ color: C.navy700, fontSize: 15, fontWeight: '700' }}>{open ? '▴' : '▾'}</Text>
              </Pressable>
              {open && <View style={{ gap: 8, paddingBottom: 12 }}>
                {list.map((l) => {
                  const on = l.loanId === loan?.loanId;
                  return (
                    <Pressable key={l.loanId} onPress={() => { router.setParams({ loan: String(l.loanId) }); setPicking(false); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                      style={({ pressed }) => [{ backgroundColor: C.muted, borderRadius: R.md, padding: 12, gap: 6, borderWidth: 1.5, borderColor: on ? C.navy700 : 'transparent' }, pressed && { opacity: 0.85 }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ color: C.navy700, fontSize: 18, fontWeight: '700' }}>{pct(l.nominalInterestRate)}</Text>
                        <View style={{ backgroundColor: C.surface, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: C.navy700, fontSize: 12, fontWeight: '600' }}>{v(l.interesetRateTypeDescription)}</Text></View>
                        <View style={{ flex: 1 }} />
                        <Text style={{ color: C.ink, fontSize: 13, fontWeight: '600' }}>{t('svtShort')} {pct(l.totalCostRate)}</Text>
                      </View>
                      <Label>{v(l.loanTypeDescription)} · {CUR[l.currencyDescription]} · {t('upTo')} {Math.floor(l.deadlineMonths / 12)} {t('yr')}</Label>
                    </Pressable>
                  );
                })}
              </View>}
            </View>
          );
        })}
        {groups.length === 0 && <Body style={{ paddingVertical: 16 }}>{t('none')}</Body>}
      </Sheet>
    </Screen>
  );
}
