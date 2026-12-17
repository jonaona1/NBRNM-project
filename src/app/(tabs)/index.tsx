import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useData } from '../../lib/data';
import { Lang, useI18n } from '../../lib/i18n';
import { C, Card, H, Icon, IconName, P } from '../../ui/kit';
import { DataBar } from '../../ui/offers';

export default function Home() {
  const { t, lang, setLang } = useI18n(); const { loans, deposits } = useData(); const top = useSafeAreaInsets().top;
  const big = (icon: IconName, title: string, sub: string, count: number, path: any, bg: string) => (
    <Pressable onPress={() => router.navigate(path)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, backgroundColor: bg, borderRadius: 20, padding: 18, gap: 8, minHeight: 176, opacity: pressed ? 0.88 : 1 })}>
      <Icon name={icon} color={C.goldSoft} size={40} /><View style={{ flex: 1 }} />
      <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{title}</Text>
      <Text style={{ color: '#fff', fontSize: 14, lineHeight: 19 }}>{sub}</Text>
      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>{count} {t('offers')}</Text>
    </Pressable>
  );
  const tool = (icon: IconName, title: string, sub: string, path: any) => (
    <Card onPress={() => router.navigate(path)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ backgroundColor: C.pale, borderRadius: 14, padding: 11 }}><Icon name={icon} size={28} /></View>
      <View style={{ flex: 1, gap: 2 }}><H>{title}</H><P>{sub}</P></View><Icon name="next" size={20} color={C.gold} />
    </Card>
  );
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={{ backgroundColor: C.hero, paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 92, overflow: 'hidden' }}>
        <Svg width={320} height={240} viewBox="0 0 320 240" style={{ position: 'absolute', right: -150, top: -10 }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <Path key={i} d={`M0 ${70 + i * 18}C80 ${-20 + i * 18} 170 ${190 + i * 8} 320 ${40 + i * 20}`} stroke={C.goldSoft} strokeOpacity={0.3} strokeWidth={1.5} fill="none" />)}
        </Svg>
        <View style={{ flexDirection: 'row', gap: 6, alignSelf: 'flex-end' }}>
          {(['mk', 'sq', 'en'] as Lang[]).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} hitSlop={6} accessibilityRole="button" accessibilityState={{ selected: l === lang }} style={{ paddingHorizontal: 12, height: 36, justifyContent: 'center', borderRadius: 18, backgroundColor: l === lang ? '#fff' : 'transparent' }}>
              <Text style={{ fontWeight: '700', fontSize: 14, color: l === lang ? C.deep : '#fff' }}>{{ mk: 'МК', sq: 'AL', en: 'EN' }[l]}</Text>
            </Pressable>
          ))}
        </View>
        <Text accessibilityRole="header" style={{ color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 14 }}>Sporedi Smart</Text>
        <Text style={{ color: '#fff', fontSize: 17, lineHeight: 24, marginTop: 6, maxWidth: 320 }}>{t('lead')}</Text>
      </View>
      <View style={{ paddingHorizontal: 16, marginTop: -68, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {big('loan', t('loans'), t('borrow'), loans.length, '/loans', C.blue)}{big('deposit', t('deposits'), t('save'), deposits.length, '/deposits', C.mid)}
        </View>
        <Pressable onPress={() => router.push('/finder')} accessibilityRole="button" style={({ pressed }) => ({ backgroundColor: C.gold, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.88 : 1 })}>
          <Icon name="search" color={C.deep} size={34} />
          <View style={{ flex: 1, gap: 2 }}><Text style={{ color: C.deep, fontSize: 18, fontWeight: '800' }}>{t('finder')}</Text><Text style={{ color: C.deep, fontSize: 14, lineHeight: 20 }}>{t('finderSub')}</Text></View><Icon name="next" size={22} color={C.deep} />
        </Pressable>
        {tool('bars', t('allBanks'), t('allBanksSub'), '/banks')}
        {tool('calc', t('early'), t('earlySub'), '/calculator')}
        {tool('compare', t('versus'), t('versusSub'), '/compare')}
        {tool('book', t('learn'), t('learnSub'), '/learn')}
        {tool('info', t('about'), t('important'), '/about')}
        <View style={{ paddingHorizontal: 4 }}><DataBar /></View>
      </View>
    </ScrollView>
  );
}
