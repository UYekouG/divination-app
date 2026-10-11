import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RitualTray } from '../../components/decor/RitualTray';
import { CardsIcon, JarIcon, SunIcon } from '../../components/decor/TabIcons';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../lib/theme';

export default function TabsLayout() {
  const { session, isLoading } = useAuth();
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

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
      <Tabs.Screen
        name="journal"
        options={{
          title: t('tabs.journal'),
          tabBarIcon: ({ color, focused, size }) => <JarIcon color={color as string} focused={focused} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
