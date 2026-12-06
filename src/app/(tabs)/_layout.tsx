import { Tabs } from 'expo-router';

import { Icon, type IconName } from '@/components/Icon';
import { C, F } from '@/theme';

const icon = (name: IconName) =>
  function TabIcon({ color }: { color: unknown }) {
    return <Icon name={name} size={22} color={String(color)} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.violetHi,
        tabBarInactiveTintColor: C.sub,
        tabBarStyle: { backgroundColor: 'rgba(10,11,22,0.96)', borderTopColor: 'rgba(255,255,255,0.08)', height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 12 },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: icon('news') }} />
      <Tabs.Screen name="investments" options={{ title: 'Investments', tabBarIcon: icon('invest') }} />
      <Tabs.Screen name="cards" options={{ title: 'Cards', tabBarIcon: icon('cards') }} />
    </Tabs>
  );
}
