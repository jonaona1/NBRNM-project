import { Href, router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { day, useData } from '../../lib/data';
import { Key, Lang, useI18n } from '../../lib/i18n';
import { Accordion, Body, Button, C, Card, G, Gradient, GradientCard, H2, IconBox, IconName, OptionRow, R, SectionTitle, Sheet, SP, ts } from '../../ui/kit';
import { Text } from '../../ui/text';

const LANGS: [Lang, string, string][] = [['mk', 'MK', 'Македонски'], ['sq', 'AL', 'Shqip'], ['en', 'EN', 'English']];

export default function Home() {
  const { t, lang, setLang } = useI18n(); const { loans, deposits, source } = useData(); const top = useSafeAreaInsets().top;
  const [langOpen, setLangOpen] = useState(false);
  const newest = [...loans, ...deposits].reduce((m, x) => (x.timestamp > m ? x.timestamp : m), '');

  // One card per tool: icon, title, what it does and when to use it, one button
  const tool = (icon: IconName, title: string, body: Key, action: Key, path: Href) => (
    <Card key={title}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><IconBox name={icon} /><H2 style={{ flex: 1 }}>{title}</H2></View>
      <Body>{t(body)}</Body>
      <Button secondary label={t(action)} onPress={() => router.navigate(path)} />
    </Card>
  );

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Hero. A licensed photo can go behind the navy overlay later; until then the gradient and the faded emblem. */}
      <Gradient colors={G.hero} style={{ paddingTop: top + 14, paddingHorizontal: SP.side, paddingBottom: 56, borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg, overflow: 'hidden' }}>
        <Image source={require('../../../assets/brand/nbrm-emblem.png')} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no"
          style={{ position: 'absolute', right: -40, top: top + 40, width: 230, height: 256, opacity: 0.12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={[ts.label, { color: C.white85, flex: 1 }]}>{t('dataFrom')} {day(newest)}{source === 'saved' ? ` · ${t('saved')}` : ''}</Text>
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
        <Text accessibilityRole="header" style={[ts.display, { marginTop: 32 }]}>{t('heroTitle')}</Text>
        <Text style={[ts.body, { color: C.white85, marginTop: 10 }]}>{t('heroText')}</Text>
      </Gradient>

      <View style={{ paddingHorizontal: SP.side, gap: SP.gap, marginTop: -28 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <GradientCard colors={G.blue} first={t('loans')} second={`${loans.length} ${t('offers')}`} onPress={() => router.navigate({ pathname: '/search', params: { kind: 'loan' } })} />
          <GradientCard dark colors={G.gold} first={t('deposits')} second={`${deposits.length} ${t('offers')}`} onPress={() => router.navigate({ pathname: '/search', params: { kind: 'deposit' } })} />
        </View>

        <SectionTitle>{t('whatDo')}</SectionTitle>
        {tool('search', t('tabSearch'), 'searchBody', 'goSearch', '/search')}
        {tool('bars', t('tabCompare'), 'compareBody', 'goCompare', '/compare')}

        <SectionTitle>{t('aboutPlatform')}</SectionTitle>
        <Card style={{ paddingVertical: 4, gap: 0 }}>
          {([['whatQ', 'whatA'], ['purposeQ', 'purposeA'], ['howQ', 'howA'], ['whoQ', 'whoA']] as const).map(([q, a]) => (
            <Accordion key={q} title={t(q)}><Body>{t(a)}</Body></Accordion>
          ))}
          <Accordion last title={t('important')}>
            {(['imp1', 'imp2', 'imp3', 'impLoan'] as const).map((k) => <Body key={k}>{t(k)}</Body>)}
          </Accordion>
        </Card>

        <Card>
          <H2>{t('needHelp')}</H2>
          <Body>{t('needHelpText')}</Body>
          <Button label={t('openHelp')} onPress={() => router.navigate('/help')} />
        </Card>

        <View style={{ backgroundColor: C.navy800, borderRadius: R.lg, padding: 20, gap: 10 }}>
          <Image source={require('../../../assets/brand/nbrm-logo.png')} style={{ width: 130, height: 28 }} resizeMode="contain" accessibilityLabel="НБРСМ" />
          <Text style={[ts.body, { color: C.white }]}>{t('footerSource')}</Text>
          <Text style={[ts.label, { color: C.white85 }]}>{t('dataFrom')} {day(newest)}</Text>
          <Text style={[ts.label, { color: C.white85 }]}>{t('footerEstimate')}</Text>
        </View>
      </View>

      <Sheet visible={langOpen} onClose={() => setLangOpen(false)} title={t('language')}>
        {LANGS.map(([l, , name], i) => <OptionRow key={l} label={name} on={l === lang} last={i === LANGS.length - 1} onPress={() => { setLang(l); setLangOpen(false); }} />)}
      </Sheet>
    </ScrollView>
  );
}
