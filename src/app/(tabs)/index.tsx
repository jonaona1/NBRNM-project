import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CUR, day, pct, shortBank, useData } from '../../lib/data';
import { Lang, useI18n } from '../../lib/i18n';
import { isExpired } from '../../lib/match';
import { periodOf } from '../../lib/select';
import { isBullet, needsDeposit } from '../../lib/terms';
import { Accordion, Body, C, Card, G, Gradient, H2, Icon, IconBox, IconName, OptionRow, R, SectionTitle, Sheet, SP, ts } from '../../ui/kit';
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

  // One line of the "Today on the market" panel: the text with the rate in gold, bank and currency under it
  const marketRow = (text: string, rate: string, who: string, onPress: () => void) => {
    const [before, after] = text.split(rate);
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 56 }, pressed && { opacity: 0.8 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: C.white, fontSize: 15, lineHeight: 21, fontWeight: '600' }}>
            {before}<Text style={{ color: C.gold, fontWeight: '700' }}>{rate}</Text>{after}
          </Text>
          <Text style={{ color: C.white, fontSize: 13, lineHeight: 18 }}>{who}</Text>
        </View>
        <Icon name="next" color={C.gold} size={20} />
      </Pressable>
    );
  };

  // A big choice card: icon, title and subtitle, the live number on the right, arrow
  const choice = (icon: IconName, title: string, sub: string, word: string, rate: string, unit: string, onPress: () => void) => (
    <Card onPress={onPress} style={{ gap: 10, paddingVertical: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBox name={icon} />
        <H2 style={{ flex: 1, fontSize: 18 }}>{title}</H2>
        <Icon name="next" size={20} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Text style={{ flex: 1, color: C.ink, fontSize: 14, lineHeight: 20 }}>{sub}</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: C.navy700, fontSize: 12, fontWeight: '600' }}>{word}</Text>
          <Text style={{ color: C.navy700, fontSize: 26, lineHeight: 30, fontWeight: '700' }}>{rate}</Text>
          <Text style={{ color: C.goldDark, fontSize: 11, fontWeight: '700' }}>{unit}</Text>
        </View>
      </View>
    </Card>
  );

  // Search opens on housing loans in EUR and 1-year deposits in MKD by itself (Jona's start filters)
  const searchLoans = () => router.navigate({ pathname: '/search', params: { kind: 'loan' } });
  const searchDeposits = () => router.navigate({ pathname: '/search', params: { kind: 'deposit' } });
  const { housing, dep12, loanLow, depHigh } = live;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* 1 Banner: logo, language, title, one line */}
      <Gradient colors={G.hero} style={{ paddingTop: top + 16, paddingHorizontal: SP.side, paddingBottom: 26, borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg, overflow: 'hidden' }}>
        <Image source={require('../../../assets/brand/nbrm-emblem.png')} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no"
          style={{ position: 'absolute', right: -40, top: top + 10, width: 200, height: 222, opacity: 0.12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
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
        <View style={{ backgroundColor: C.navy800, borderRadius: R.lg, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <View style={{ width: 4, height: 16, borderRadius: 2, backgroundColor: C.gold }} />
            <Text style={{ color: C.gold, fontSize: 13, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' }}>{t('todayTitle')}</Text>
          </View>
          {housing && marketRow(f('cheapHousingT', { rate: pct(housing.totalCostRate) }), pct(housing.totalCostRate),
            `${shortBank(housing.bankDescription)} · ${CUR[housing.currencyDescription] ?? housing.currencyDescription}`, () => searchLoans())}
          {housing && dep12 && <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.15)' }} />}
          {dep12 && marketRow(f('bestDep12T', { rate: pct(dep12.nominalInterestRate) }), pct(dep12.nominalInterestRate),
            `${shortBank(dep12.bankDescription)} · ${CUR[dep12.currencyDescription] ?? dep12.currencyDescription} · ${dep12.deadlineMonths} ${t('mo')}`, () => searchDeposits())}
          <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', paddingTop: 12, marginTop: 2, gap: 4 }}>
            <Text style={{ color: C.white, fontSize: 13, fontWeight: '600' }}>{f('countsT', { inst: live.institutions, loans: loans.length, deps: deposits.length })}</Text>
            <Text style={{ color: C.white, fontSize: 13 }}>{f('updatedT', { date })}{source === 'saved' ? ` · ${t('saved')}` : ''}</Text>
          </View>
        </View>

        {/* 3 What do you want to do: two full-width cards */}
        <SectionTitle>{t('wantDo')}</SectionTitle>
        {choice('loan', t('wantLoan'), f('wantLoanSub', { loans: loans.length, banks: live.banks, sav: live.savings }),
          t('fromWord'), loanLow ? pct(loanLow.totalCostRate) : '', t('svtShort'), () => searchLoans())}
        {choice('deposit', t('wantSave'), f('wantSaveSub', { deps: deposits.length }),
          t('upToWord'), depHigh ? pct(depHigh.nominalInterestRate) : '', t('rateWord'), () => searchDeposits())}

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

        {/* 6 Help */}
        <Card onPress={() => router.navigate('/help')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBox name="help" />
          <View style={{ flex: 1, gap: 4 }}>
            <H2>{t('needHelp')}</H2>
            <Text style={{ color: C.ink, fontSize: 14, lineHeight: 20 }}>{t('needHelpText')}</Text>
          </View>
          <Icon name="next" size={20} />
        </Card>

        {/* 7 Footer */}
        <View style={{ backgroundColor: C.navy800, borderRadius: R.lg, padding: 20, gap: 10 }}>
          <Image source={require('../../../assets/brand/nbrm-logo.png')} style={{ width: 130, height: 28 }} resizeMode="contain" accessibilityLabel="НБРСМ" />
          <Text style={[ts.body, { color: C.white }]}>{t('footerSource')}</Text>
          <Text style={[ts.label, { color: C.white }]}>{f('updatedT', { date })}</Text>
          <Text style={[ts.label, { color: C.white }]}>{t('footerEstimate')}</Text>
        </View>
      </View>

      <Sheet visible={langOpen} onClose={() => setLangOpen(false)} title={t('language')}>
        {LANGS.map(([l, , name], i) => <OptionRow key={l} label={name} on={l === lang} last={i === LANGS.length - 1} onPress={() => { setLang(l); setLangOpen(false); }} />)}
      </Sheet>
    </ScrollView>
  );
}
