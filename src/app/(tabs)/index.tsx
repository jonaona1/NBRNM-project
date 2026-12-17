import { Href, router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { day, useData } from '../../lib/data';
import { Lang, useI18n } from '../../lib/i18n';
import { Arrow, C, Card, Disclosure, G, Gradient, H, Icon, IconName, P, R, Section, T } from '../../ui/kit';
import { Text } from '../../ui/text';

const LANGS: [Lang, string][] = [['mk', 'MK'], ['sq', 'AL'], ['en', 'EN']];

export default function Home() {
  const { t, lang, setLang } = useI18n(); const { loans, deposits, source } = useData(); const top = useSafeAreaInsets().top;
  const [menu, setMenu] = useState(false);

  // Big gradient entry card: Loans (dark blue) or Deposits (gold)
  const entry = (kind: 'loan' | 'deposit', count: number) => {
    const gold = kind === 'deposit'; const ink = gold ? C.navy : '#fff';
    return (
      <Pressable key={kind} style={{ flex: 1 }} onPress={() => router.navigate({ pathname: '/search', params: { kind } })} accessibilityRole="button">
        <Gradient colors={gold ? G.gold : G.light} radius={R.md} style={{ padding: 18, gap: 10, minHeight: 150, justifyContent: 'space-between' }}>
          <View><Icon name={kind} size={30} color={ink} /></View>
          <View style={{ gap: 2 }}>
            <Text style={{ color: ink, fontSize: T.title, fontWeight: '700' }}>{t(kind === 'loan' ? 'loans' : 'deposits')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: ink, fontSize: T.small, fontWeight: '600', opacity: 0.9 }}>{count} {t('offers')}</Text>
              <Text style={{ color: ink, fontSize: T.body, fontWeight: '700' }}>{'→'}</Text>
            </View>
          </View>
        </Gradient>
      </Pressable>
    );
  };
  // One card per tab, one sentence and an arrow
  const go = (icon: IconName, title: string, sub: string, path: Href) => (
    <Card key={title} onPress={() => router.navigate(path)} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: 48, height: 48, borderRadius: R.sm, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={26} /></View>
      <View style={{ flex: 1, gap: 2 }}><H style={{ fontWeight: '700' }}>{title}</H><P>{sub}</P></View>
      <Arrow />
    </Card>
  );

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      {/* Banner. A licensed photo goes behind the navy overlay later; until then the navy gradient. */}
      <Gradient colors={G.navy} style={{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 30, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, zIndex: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', zIndex: 3 }}>
          <View style={{ flex: 1 }}>
            <Image source={require('../../../assets/brand/nbrm-logo.png')} style={{ width: 170, height: 36 }} resizeMode="contain" accessibilityLabel="Народна банка на Република Северна Македонија" />
          </View>
          <View>
            <Pressable onPress={() => setMenu(!menu)} accessibilityRole="button" accessibilityLabel={t('language')} hitSlop={8}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: R.pill, paddingHorizontal: 14, height: 36 }}>
              <Text style={{ color: '#fff', fontSize: T.small, fontWeight: '700' }}>{LANGS.find(([l]) => l === lang)?.[1]}</Text>
              <Text style={{ color: C.gold, fontSize: T.small, fontWeight: '700' }}>{'▾'}</Text>
            </Pressable>
            {menu && (
              <View style={{ position: 'absolute', top: 42, right: 0, backgroundColor: '#fff', borderRadius: R.sm, paddingVertical: 6, minWidth: 96, boxShadow: '0 8px 24px rgba(1,36,82,0.18)' }}>
                {LANGS.map(([l, label]) => (
                  <Pressable key={l} onPress={() => { setLang(l); setMenu(false); }} accessibilityRole="button" accessibilityState={{ selected: l === lang }} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
                    <Text style={{ color: l === lang ? C.navy : C.soft, fontSize: T.small, fontWeight: l === lang ? '700' : '600' }}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
        <Text accessibilityRole="header" style={{ color: '#fff', fontSize: T.title, lineHeight: 31, fontWeight: '700', marginTop: 28 }}>{t('heroTitle')}</Text>
        <Text style={{ color: '#C9D5EA', fontSize: T.small, lineHeight: 19, marginTop: 8 }}>{t('heroText')}</Text>
      </Gradient>

      <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>{entry('loan', loans.length)}{entry('deposit', deposits.length)}</View>

        <Section>{t('whatDo')}</Section>
        {go('search', t('tabSearch'), t('searchLine'), '/search')}
        {go('calc', t('tabEarly'), t('earlyQ'), '/early')}
        {go('trend', t('tabTime'), t('timeQ'), '/time')}

        <Section>{t('aboutPlatform')}</Section>
        <Card style={{ gap: 4, paddingVertical: 8 }}>
          {([['whatQ', 'whatA'], ['purposeQ', 'purposeA'], ['howQ', 'howA'], ['whoQ', 'whoA']] as const).map(([q, a], i) => (
            <View key={q} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.pale }}>
              <Disclosure plain title={t(q)}><P style={{ fontSize: T.small }}>{t(a)}</P></Disclosure>
            </View>
          ))}
        </Card>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <Icon name="clock" size={16} color={C.soft} />
          <P style={{ flex: 1 }}>{t('dataFrom')}{loans[0] ? `, ${day(loans[0].timestamp)}` : ''}{source === 'saved' ? ` (${t('saved').split('.')[0]})` : ''}</P>
          <Pressable onPress={() => router.push('/about')} hitSlop={8} accessibilityRole="link">
            <Text style={{ color: C.blue, fontSize: T.small, fontWeight: '700', textDecorationLine: 'underline' }}>{t('about')}</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
