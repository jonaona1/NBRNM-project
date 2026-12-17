import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../../lib/i18n';
import { C, Icon, IconName } from '../../ui/kit';
import { Text } from '../../ui/text';

export default function TabLayout() {
  const { t } = useI18n(); const bottom = useSafeAreaInsets().bottom;
  // Active tab: navy icon and label with a small gold bar above. Inactive: the same navy at 55%.
  const tab = (name: string, title: string, icon: IconName) => (
    <Tabs.Screen name={name} options={{ title,
      tabBarIcon: ({ focused }) => (
        <View style={{ alignItems: 'center', opacity: focused ? 1 : 0.55 }}>
          <View style={{ width: 20, height: 3, borderRadius: 2, marginBottom: 5, backgroundColor: focused ? C.gold : 'transparent' }} />
          <Icon name={icon} size={23} />
        </View>
      ),
      tabBarLabel: ({ focused }) => <Text numberOfLines={2} style={{ color: C.navy700, opacity: focused ? 1 : 0.55, fontSize: 11, lineHeight: 13, textAlign: 'center', fontWeight: focused ? '600' : '500', paddingHorizontal: 1 }}>{title}</Text> }} />
  );
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: C.surface, borderTopWidth: 0, shadowColor: C.navy900, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: -4 }, elevation: 8, height: 74 + bottom, paddingTop: 2, paddingBottom: bottom + 6 } }}>
      {tab('index', t('home'), 'home')}{tab('search', t('tabSearch'), 'search')}{tab('early', t('tabEarly'), 'calc')}{tab('time', t('tabTime'), 'trend')}{tab('help', t('tabHelp'), 'help')}
    </Tabs>
  );
}
