import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../locales/en';
import zh from '../locales/zh';

export type LanguageCode = 'zh' | 'en';

const LANGUAGE_STORAGE_KEY = 'app-language';

async function detectInitialLanguage(): Promise<LanguageCode> {
  try {
    const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'zh' || stored === 'en') return stored;
  } catch {
    // 读取失败就走设备语言检测
  }
  const deviceCode = Localization.getLocales()[0]?.languageCode;
  return deviceCode === 'zh' ? 'zh' : 'en';
}

export async function initI18n(): Promise<void> {
  const lng = await detectInitialLanguage();
  await i18n.use(initReactI18next).init({
    resources: {
      zh: { translation: zh },
      en: { translation: en },
    },
    lng,
    fallbackLng: 'zh',
    interpolation: { escapeValue: false },
  });
}

export async function setLanguage(language: LanguageCode): Promise<void> {
  await i18n.changeLanguage(language);
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // 存不下就算了，至少这次会话里语言是对的
  }
}

export default i18n;
