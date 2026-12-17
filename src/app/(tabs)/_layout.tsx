import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../lib/i18n';
import { C, Icon, IconName } from '../../ui/kit';

export default function TabLayout() {
  const { t } = useI18n(); const bottom = useSafeAreaInsets().bottom;
  const tab = (name: string, title: string, icon: IconName) => (
    <Tabs.Screen name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={color as string} size={25} /> }} />
  );
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.blue, tabBarInactiveTintColor: C.soft, tabBarLabelStyle: { fontSize: 10.5, lineHeight: 16, fontFamily: 'Montserrat-SemiBold' }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: C.line, height: 68 + bottom, paddingTop: 6, paddingBottom: bottom + 6 } }}>
      {tab('index', t('home'), 'home')}{tab('loans', t('loans'), 'loan')}{tab('deposits', t('deposits'), 'deposit')}{tab('calculator', t('calc'), 'calc')}{tab('banks', t('compare'), 'bars')}
    </Tabs>
  );
}
