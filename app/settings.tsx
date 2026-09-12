import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';

import { SkyBackground } from '../components/decor/SkyBackground';
import { useAuth } from '../contexts/AuthContext';
import { setLanguage, type LanguageCode } from '../lib/i18n';
import { colors, fonts, shadows } from '../lib/theme';

export default function SettingsScreen() {
  const { signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;

  return (
    <SkyBackground>
    <Animated.ScrollView entering={FadeIn.duration(380)} contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>{t('common.back')}</Text>
      </Pressable>
      <Text style={styles.title}>{t('settings.title')}</Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{t('settings.language')}</Text>
        <View style={styles.languageRow}>
          <Pressable
            style={[styles.languageOption, language === 'zh' && styles.languageOptionSelected]}
            onPress={() => setLanguage('zh')}
          >
            <Text style={[styles.languageText, language === 'zh' && styles.languageTextSelected]}>
              {t('settings.languageZh')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.languageOption, language === 'en' && styles.languageOptionSelected]}
            onPress={() => setLanguage('en')}
          >
            <Text style={[styles.languageText, language === 'en' && styles.languageTextSelected]}>
              {t('settings.languageEn')}
            </Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.row} onPress={signOut}>
        <Text style={styles.rowText}>{t('settings.signOut')}</Text>
      </Pressable>
    </Animated.ScrollView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 20,
    flexGrow: 1,
  },
  back: {
    fontSize: 15,
    color: colors.primaryDark,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  languageRow: {
    flexDirection: 'row',
    gap: 10,
  },
  languageOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  languageOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  languageText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  languageTextSelected: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  rowText: {
    fontSize: 16,
    color: colors.error,
  },
});
