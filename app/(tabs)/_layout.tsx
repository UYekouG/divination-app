import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { RitualTray } from '../../components/decor/RitualTray';
import { CardsIcon, SunIcon } from '../../components/decor/TabIcons';

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      tabBar={(props) => <RitualTray {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, focused, size }) => <SunIcon color={color as string} focused={focused} size={size} />,
        }}
      />
      <Tabs.Screen
        name="ask"
        options={{
          title: t('tabs.ask'),
          tabBarIcon: ({ color, focused, size }) => <CardsIcon color={color as string} focused={focused} size={size} />,
        }}
      />
    </Tabs>
  );
}
