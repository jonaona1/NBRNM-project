import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../lib/i18n';
import { C, Icon, IconName } from '../../ui/kit';

export default function TabLayout() {
  const { t } = useI18n(); const bottom = useSafeAreaInsets().bottom;
  const tab = (name: string, title: string, icon: IconName) => (
    <Tabs.Screen name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={color as string} size={22} /> }} />
  );
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.blue, tabBarInactiveTintColor: C.soft, tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontFamily: 'Montserrat-SemiBold' }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: C.line, height: 62 + bottom, paddingTop: 6, paddingBottom: bottom + 6 } }}>
      {tab('index', t('home'), 'home')}{tab('offers', t('navOffers'), 'offers')}{tab('calculator', t('calc'), 'calc')}{tab('banks', t('compare'), 'bars')}
    </Tabs>
  );
}
