import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../lib/i18n';
import { C, Icon, IconName } from '../../ui/kit';
import { Text } from '../../ui/text';

export default function TabLayout() {
  const { t } = useI18n(); const bottom = useSafeAreaInsets().bottom;
  const tab = (name: string, title: string, icon: IconName) => (
    <Tabs.Screen name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={color as string} size={22} />,
      // Long names ("Предвремено враќање") wrap to two lines instead of being cut
      tabBarLabel: ({ color }) => <Text numberOfLines={2} style={{ color, fontSize: 10.5, lineHeight: 13, textAlign: 'center', fontWeight: '600', paddingHorizontal: 2 }}>{title}</Text> }} />
  );
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.blue, tabBarInactiveTintColor: C.soft, tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontFamily: 'Montserrat-SemiBold' }, tabBarStyle: { backgroundColor: '#fff', borderTopColor: C.line, height: 68 + bottom, paddingTop: 6, paddingBottom: bottom + 6 } }}>
      {tab('index', t('home'), 'home')}{tab('search', t('tabSearch'), 'search')}{tab('early', t('tabEarly'), 'calc')}{tab('time', t('tabTime'), 'trend')}
    </Tabs>
  );
}
