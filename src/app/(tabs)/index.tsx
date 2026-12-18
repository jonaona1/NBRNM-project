import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CUR, day, pct, shortBank, useData } from '../../lib/data';
import { Lang, useI18n } from '../../lib/i18n';
import { isExpired } from '../../lib/match';
import { periodOf } from '../../lib/select';
import { isBullet, needsDeposit } from '../../lib/terms';
import { Accordion, Body, C, Card, G, Gradient, H2, IconBox, IconName, KeyPill, OptionRow, R, SectionTitle, Sheet, SP, ts } from '../../ui/kit';
import { Text } from '../../ui/text';

const LANGS: [Lang, string, string][] = [['mk', 'MK', 'Македонски'], ['sq', 'SQ', 'Shqip'], ['en', 'EN', 'English']];
const isSavingsHouse = (name: string) => /штедилниц/i.test(name);
const ABOUT = [1, 2, 3, 4, 5, 6, 7] as const;

export default function Home() {
  const { t, f, lang, setLang } = useI18n(); const { loans, deposits, source } = useData(); const top = useSafeAreaInsets().top;
  const [langOpen, setLangOpen] = useState(false);

  // Every number on this screen comes from the loaded data, never typed in
  const live = useMemo(() => {
    const newest = [...loans, ...deposits].reduce((m, x) => (x.timestamp > m ? x.timestamp : m), '');
    const loanOk = loans.filter((l) => !needsDeposit(l) && !isBullet(l) && !isExpired(l.additionalData));
    const depOk = deposits.filter((d) => !isExpired(d.additionalData));
    const minBy = <T,>(a: T[], g: (x: T) => number) => a.reduce<T | undefined>((m, x) => (!m || g(x) < g(m) ? x : m), undefined);
    const maxBy = <T,>(a: T[], g: (x: T) => number) => a.reduce<T | undefined>((m, x) => (!m || g(x) > g(m) ? x : m), undefined);
    const loanBanks = [...new Set(loans.map((l) => l.bankDescription))];
    return {
      newest,
      housing: minBy(loanOk.filter((l) => l.loanTypeDescription === 'Станбени'), (l) => l.totalCostRate),
      // Same rule as Search: banks call a 1-year deposit 12 or 13 months
      dep12: maxBy(depOk.filter((d) => periodOf(d.deadlineMonths) === 12), (d) => d.nominalInterestRate),
      loanLow: minBy(loanOk, (l) => l.totalCostRate),
      depHigh: maxBy(depOk, (d) => d.nominalInterestRate),
      institutions: new Set([...loans, ...deposits].map((x) => x.bankDescription)).size,
      banks: loanBanks.filter((b) => !isSavingsHouse(b)).length,
      savings: loanBanks.filter(isSavingsHouse).length,
    };
  }, [loans, deposits]);
  const date = day(live.newest);

  // One line of the "Today on the market" panel: the text, the number in a translucent pill like the nbrm.mk currency chips, gold arrow
  const marketRow = (text: string, rate: string, unit: string, who: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 }, pressed && { opacity: 0.8 }]}>
      <View style={{ flex: 1, gap: 8 }}>
        <Text style={{ color: C.white, fontSize: 15, lineHeight: 21, fontWeight: '600' }}>{text.split(rate)[0].trim()}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <KeyPill value={rate} unit={unit} />
          <Text style={{ color: C.white, fontSize: 13, lineHeight: 18 }}>{who}</Text>
        </View>
      </View>
      <Text style={{ color: C.goldArrow, fontSize: 20, fontWeight: '700' }}>→</Text>
    </Pressable>
  );

  // An entry card in the nbrm.mk topic card style: loan = navy with a thin gold rim (main card), save = gold, compare = light gold
  const choice = (icon: IconName, title: string, sub: string, word: string, rate: string, unit: string, onPress: () => void, look: 'main' | 'gold' | 'light' = 'gold') => {
    const main = look === 'main';
    const ink = main ? C.white : C.ink;
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ borderRadius: R.lg }, pressed && { opacity: 0.9 }]}>
        <Gradient colors={main ? G.cardNavy : look === 'light' ? G.cardGoldLight : G.gold} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }}
          style={{ borderRadius: R.lg, padding: 20, gap: 12, borderWidth: main ? 1.5 : 0, borderColor: C.gold }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name={icon} />
            <Text style={{ flex: 1, color: ink, fontSize: 18, lineHeight: 22, fontWeight: '600' }}>{title}</Text>
            <Text style={{ color: main ? C.goldArrow : C.navy900, fontSize: 20, fontWeight: '700' }}>→</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <Text style={{ flex: 1, color: ink, fontSize: 14, lineHeight: 20 }}>{sub}</Text>
            {rate ? <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: ink, fontSize: 12, fontWeight: '600' }}>{word}</Text>
              <Text style={{ color: ink, fontSize: 28, lineHeight: 32, fontWeight: '700' }}>{rate}</Text>
              <Text style={{ color: ink, fontSize: 11, fontWeight: '700' }}>{unit}</Text>
            </View> : null}
          </View>
        </Gradient>
      </Pressable>
    );
  };

  // Search opens on housing loans in EUR and 1-year deposits in MKD by itself (Jona's start filters)
  const searchLoans = () => router.navigate({ pathname: '/search', params: { kind: 'loan' } });
  const searchDeposits = () => router.navigate({ pathname: '/search', params: { kind: 'deposit' } });
  const { housing, dep12, loanLow, depHigh } = live;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* 1 Banner: logo, language, title, one line */}
      <Gradient colors={G.hero} style={{ paddingTop: top + 16, paddingHorizontal: SP.side, paddingBottom: 26, borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg, overflow: 'hidden' }}>
        <Image source={require('../../../assets/brand/nbrm-emblem.png')} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no"
          style={{ position: 'absolute', right: -40, top: top + 40, width: 230, height: 256, opacity: 0.12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={[ts.label, { color: C.white85, flex: 1 }]}>{t('dataFrom')} {date}{source === 'saved' ? ` · ${t('saved')}` : ''}</Text>
          <View style={{ backgroundColor: C.white, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 4 }}><Text style={{ color: C.navy700, fontSize: 13, fontWeight: '700' }}>{t('team')}</Text></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
          <View style={{ flex: 1 }}>
            <Image source={require('../../../assets/brand/nbrm-logo.png')} style={{ width: 170, height: 36 }} resizeMode="contain" accessibilityLabel="Народна банка на Република Северна Македонија" />
          </View>
          <Pressable onPress={() => setLangOpen(true)} accessibilityRole="button" accessibilityLabel={t('language')} hitSlop={6}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: R.pill, paddingHorizontal: 16, height: 44 }}>
            <Text style={{ color: C.white, fontSize: 13, fontWeight: '700' }}>{LANGS.find(([l]) => l === lang)?.[1]}</Text>
            <Text style={{ color: C.gold, fontSize: 13, fontWeight: '700' }}>{'▾'}</Text>
          </Pressable>
        </View>
        <Text accessibilityRole="header" style={[ts.display, { marginTop: 22 }]}>{t('heroTitle')}</Text>
        <Text style={[ts.body, { color: C.white, marginTop: 8 }]}>{t('heroText')}</Text>
      </Gradient>

      <View style={{ paddingHorizontal: SP.side, gap: SP.gap, marginTop: SP.gap }}>
        {/* 2 Today on the market, like the exchange rate panel on nbrm.mk */}
        <Gradient colors={G.panel} start={{ x: 0.4, y: 0 }} end={{ x: 0.6, y: 1 }} style={{ borderRadius: R.lg, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <View style={{ width: 4, height: 16, borderRadius: 2, backgroundColor: C.gold }} />
            <Text style={{ color: C.gold, fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' }}>{t('todayTitle')}</Text>
          </View>
          {housing && marketRow(f('cheapHousingT', { rate: pct(housing.totalCostRate) }), pct(housing.totalCostRate), t('svtShort'),
            `${shortBank(housing.bankDescription)} · ${CUR[housing.currencyDescription] ?? housing.currencyDescription}`, () => searchLoans())}
          {housing && dep12 && <View style={{ height: 1, backgroundColor: C.divider }} />}
          {dep12 && marketRow(f('bestDep12T', { rate: pct(dep12.nominalInterestRate) }), pct(dep12.nominalInterestRate), '',
            `${shortBank(dep12.bankDescription)} · ${CUR[dep12.currencyDescription] ?? dep12.currencyDescription} · ${dep12.deadlineMonths} ${t('mo')}`, () => searchDeposits())}
          <View style={{ borderTopWidth: 1, borderTopColor: C.divider, paddingTop: 12, marginTop: 2, gap: 4 }}>
            <Text style={{ color: C.white, fontSize: 13, fontWeight: '600' }}>{f('countsT', { inst: live.institutions, loans: loans.length, deps: deposits.length })}</Text>
            <Text style={{ color: C.white, fontSize: 13 }}>{f('updatedT', { date })}{source === 'saved' ? ` · ${t('saved')}` : ''}</Text>
          </View>
        </Gradient>

        {/* 3 What do you want to do: two full-width cards */}
        <SectionTitle>{t('wantDo')}</SectionTitle>
        {choice('loan', t('wantLoan'), f('wantLoanSub', { loans: loans.length, banks: live.banks, sav: live.savings }),
          t('fromWord'), loanLow ? pct(loanLow.totalCostRate) : '', t('svtShort'), () => searchLoans(), 'main')}
        {choice('deposit', t('wantSave'), f('wantSaveSub', { deps: deposits.length }),
          t('upToWord'), depHigh ? pct(depHigh.nominalInterestRate) : '', t('rateWord'), () => searchDeposits())}
        {choice('bars', t('tabCompare'), t('compareBody'), '', '', '', () => router.navigate('/compare'), 'light')}

        {/* 4 How it works: three numbered steps joined by a thin gold line */}
        <SectionTitle>{t('howTitle')}</SectionTitle>
        <Card style={{ gap: 0, paddingVertical: 8 }}>
          <View style={{ position: 'absolute', left: 16 + 17, top: 34, bottom: 34, width: 2, backgroundColor: C.gold }} />
          {(['step1', 'step2', 'step3'] as const).map((k, i) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.navy700, borderWidth: 2, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: C.white, fontSize: 15, fontWeight: '700' }}>{i + 1}</Text>
              </View>
              <Body style={{ flex: 1 }}>{t(k)}</Body>
            </View>
          ))}
        </Card>

        {/* 5 About the app */}
        <SectionTitle>{t('aboutPlatform')}</SectionTitle>
        <Card style={{ paddingVertical: 4, gap: 0 }}>
          {ABOUT.map((n) => (
            <Accordion key={n} last={n === 7} title={t(`aq${n}`)}><Body>{t(`aa${n}`)}</Body></Accordion>
          ))}
        </Card>

        {/* 6 Help: the beige box with a gold arrow, like "Changes in the key interest rate" */}
        <Pressable onPress={() => router.navigate('/help')} accessibilityRole="button" style={({ pressed }) => [{ borderRadius: R.lg, backgroundColor: C.surface }, pressed && { opacity: 0.9 }]}>
          <View style={{ padding: 16, gap: 8 }}>
            <H2>{t('needHelp')}</H2>
            <Gradient colors={G.beige} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ borderRadius: R.sm, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={{ flex: 1, color: C.ink, fontSize: 15, lineHeight: 20, fontWeight: '600' }}>{t('needHelpText')}</Text>
              <Text style={{ color: C.goldArrow, fontSize: 20, fontWeight: '700' }}>→</Text>
            </Gradient>
          </View>
        </Pressable>

        {/* 7 Footer */}
        <Gradient colors={G.panel} start={{ x: 0.4, y: 0 }} end={{ x: 0.6, y: 1 }} style={{ borderRadius: R.lg, padding: 20, gap: 10 }}>
          <Image source={require('../../../assets/brand/nbrm-logo.png')} style={{ width: 130, height: 28 }} resizeMode="contain" accessibilityLabel="НБРСМ" />
          <Text style={[ts.body, { color: C.white }]}>{t('footerSource')}</Text>
          <Text style={[ts.label, { color: C.white }]}>{f('updatedT', { date })}</Text>
          <Text style={[ts.label, { color: C.white }]}>{t('footerEstimate')}</Text>
        </Gradient>
      </View>

      <Sheet visible={langOpen} onClose={() => setLangOpen(false)} title={t('language')}>
        {LANGS.map(([l, , name], i) => <OptionRow key={l} label={name} on={l === lang} last={i === LANGS.length - 1} onPress={() => { setLang(l); setLangOpen(false); }} />)}
      </Sheet>
    </ScrollView>
  );
}
