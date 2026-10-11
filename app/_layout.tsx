import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { useFonts, ZCOOLXiaoWei_400Regular } from '@expo-google-fonts/zcool-xiaowei';
import { ZhiMangXing_400Regular } from '@expo-google-fonts/zhi-mang-xing';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider } from '../contexts/AuthContext';
import { initI18n } from '../lib/i18n';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ ZCOOLXiaoWei_400Regular, ZhiMangXing_400Regular, BebasNeue_400Regular });
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    initI18n().then(() => setI18nReady(true));
  }, []);

  useEffect(() => {
    if (fontsLoaded && i18nReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, i18nReady]);

  if (!fontsLoaded || !i18nReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false, animation: 'fade', animationDuration: 260 }}>
          <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="session/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="collection/index" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="collection/create" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="collection/[id]" options={{ animation: 'slide_from_right' }} />
        </Stack>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
