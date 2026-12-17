import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../lib/i18n';
import { C, Icon, IconName } from '../../ui/kit';
import { Text } from '../../ui/text';

export default function TabLayout() {
  const { t } = useI18n(); const bottom = useSafeAreaInsets().bottom;
  const tab = (name: string, title: string, icon: IconName) => (
    <Tabs.Screen name={name} options={{ title, tabBarIcon: ({ focused }) => <Icon name={icon} color={focused ? C.gold : C.soft} size={23} />,
      // Long names ("Предвремено враќање") wrap to two lines instead of being cut
      tabBarLabel: ({ focused }) => <Text numberOfLines={2} style={{ color: focused ? C.navy : C.soft, fontSize: 10.5, lineHeight: 13, textAlign: 'center', fontWeight: '600', paddingHorizontal: 2 }}>{title}</Text> }} />
  );
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.blue, tabBarInactiveTintColor: C.soft, tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontFamily: 'Montserrat-SemiBold' }, tabBarStyle: { backgroundColor: '#fff', borderTopWidth: 0, boxShadow: '0 -4px 16px rgba(1,36,82,0.06)', height: 70 + bottom, paddingTop: 6, paddingBottom: bottom + 6 } }}>
      {tab('index', t('home'), 'home')}{tab('search', t('tabSearch'), 'search')}{tab('early', t('tabEarly'), 'calc')}{tab('time', t('tabTime'), 'trend')}
    </Tabs>
  );
}
