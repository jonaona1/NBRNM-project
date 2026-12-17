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
  const main = (icon: IconName, title: string, sub: string, count: number, kind: 'loan' | 'deposit') => (
    <Pressable onPress={() => router.navigate({ pathname: '/offers', params: { kind } })} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, backgroundColor: pressed ? C.pale : '#fff', borderRadius: R.md, borderWidth: 1, borderColor: C.line, borderTopWidth: 3, borderTopColor: C.blue, padding: 14, gap: 4 })}>
      <Icon name={icon} size={32} />
      <Text style={{ color: C.ink, fontSize: 17, fontWeight: '600', marginTop: 8 }}>{title}</Text>
      <Text style={{ color: C.soft, fontSize: 12, lineHeight: 17 }}>{sub}</Text>
      <Text style={{ color: C.blue, fontSize: 12, fontWeight: '600', marginTop: 4 }}>{count} {t('offers')}</Text>
    </Pressable>
  );
  const steps: [string, string, Href][] = [
    [t('finder'), t('finderSub'), '/finder'], [t('allBanks'), t('allBanksSub'), '/banks'],
    [t('versus'), t('versusSub'), '/compare'], [t('early'), t('earlySub'), '/calculator'],
  ];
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
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {main('loan', t('loans'), t('borrow'), loans.length, 'loan')}{main('deposit', t('deposits'), t('save'), deposits.length, 'deposit')}
        </View>

        <Section>{t('guide')}</Section>
        <Card style={{ padding: 0, gap: 0 }}>
          {steps.map(([title, sub, path], i) => (
            <Pressable key={title} onPress={() => router.navigate(path)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line, backgroundColor: pressed ? C.pale : 'transparent' })}>
              <Text style={{ color: '#9A7B3A', fontSize: 15, fontWeight: '700', width: 22 }}>{i + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}><H>{title}</H><P>{sub}</P></View>
              <Icon name="next" size={16} color={C.blue} />
            </Pressable>
          ))}
        </Card>

        <Section>{t('aboutPlatform')}</Section>
        <Card>
          {([['whatQ', 'whatA'], ['howQ', 'howA'], ['whoQ', 'whoA']] as const).map(([q, a]) => (
            <View key={q} style={{ gap: 3 }}><H>{t(q)}</H><P>{t(a)}</P></View>
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
            {([['learn', '/learn'], ['important', '/about']] as const).map(([k, path]) => (
              <Pressable key={k} onPress={() => router.push(path)} hitSlop={8} accessibilityRole="link"><Text style={{ color: C.blue, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' }}>{t(k)}</Text></Pressable>
            ))}
          </View>
        </Card>
        <DataBar />
      </View>
    </ScrollView>
  );
}
