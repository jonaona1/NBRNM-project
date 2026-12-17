import { router, Href } from 'expo-router';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData } from '../../lib/data';
import { Lang, useI18n } from '../../lib/i18n';
import { C, Card, H, Icon, IconName, P, R, Section } from '../../ui/kit';
import { DataBar } from '../../ui/offers';
import { Text } from '../../ui/text';

export default function Home() {
  const { t, lang, setLang } = useI18n(); const { loans, deposits } = useData(); const top = useSafeAreaInsets().top;
  // One big button per tab
  const go = (icon: IconName, title: string, sub: string, path: Href) => (
    <Pressable key={title} onPress={() => router.navigate(path)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? C.pale : '#fff', borderRadius: R.md, borderWidth: 1, borderColor: C.line, borderLeftWidth: 3, borderLeftColor: C.blue, padding: 16 })}>
      <Icon name={icon} size={30} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: C.ink, fontSize: 16, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: C.soft, fontSize: 12, lineHeight: 17 }}>{sub}</Text>
      </View>
      <Icon name="next" size={16} color={C.gold} />
    </Pressable>
  );
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 28 }}>
      <View style={{ backgroundColor: C.deep, paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 22, borderBottomWidth: 2, borderBottomColor: C.gold }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Image source={require('../../../assets/brand/nbrm-logo.png')} style={{ width: 189, height: 40 }} resizeMode="contain" accessibilityLabel="Народна банка на Република Северна Македонија" />
          </View>
          {(['mk', 'sq', 'en'] as Lang[]).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: l === lang }} style={{ paddingHorizontal: 9, paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: l === lang ? C.gold : 'transparent' }}>
              <Text style={{ fontWeight: '600', fontSize: 12, color: l === lang ? '#fff' : '#AAB9D3' }}>{{ mk: 'MK', sq: 'AL', en: 'EN' }[l]}</Text>
            </Pressable>
          ))}
        </View>
        <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 21, lineHeight: 28, fontWeight: '600', textTransform: 'uppercase', marginTop: 18 }}>{t('heroTitle')}</Text>
        <Text style={{ color: '#CBD6EA', fontSize: 13, lineHeight: 20, marginTop: 8 }}>{t('heroText')}</Text>
      </View>

      <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 10 }}>
        {go('search', t('tabSearch'), `${t('searchSub')} ${loans.length} ${t('loans').toLowerCase()}, ${deposits.length} ${t('deposits').toLowerCase()}.`, '/search')}
        {go('calc', t('tabEarly'), t('earlyQ'), '/early')}
        {go('trend', t('tabTime'), t('timeQ'), '/time')}

        <Section>{t('aboutPlatform')}</Section>
        <Card>
          {([['whatQ', 'whatA'], ['howQ', 'howA'], ['whoQ', 'whoA']] as const).map(([q, a]) => (
            <View key={q} style={{ gap: 3 }}><H>{t(q)}</H><P>{t(a)}</P></View>
          ))}
        </Card>
        <Pressable onPress={() => router.push('/about')} hitSlop={8} accessibilityRole="link" style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
          <Text style={{ color: C.blue, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' }}>{t('about')}</Text>
        </Pressable>
        <DataBar />
      </View>
    </ScrollView>
  );
}
