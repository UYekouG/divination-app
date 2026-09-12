import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { CardDrawAnimation } from '../../components/CardDrawAnimation';
import { TarotCardImage } from '../../components/TarotCardImage';
import { CelestialCorner } from '../../components/decor/CelestialCorner';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import {
  deleteOldFortunes,
  drawDailyFortune,
  fetchTodayFortune,
  regenerateFortuneDetail,
} from '../../lib/dailyFortune';
import { getErrorMessage } from '../../lib/errors';
import type { LanguageCode } from '../../lib/i18n';
import { hexForLuckyColor, localizedLuckyColorName } from '../../lib/luckyColors';
import { colors, fonts, shadows } from '../../lib/theme';
import type { DailyFortuneWithCard } from '../../lib/types';

const DETAIL_CATEGORIES: { key: 'love' | 'wealth' | 'career' | 'health' | 'study'; accent: string }[] = [
  { key: 'love', accent: colors.accentRose },
  { key: 'wealth', accent: colors.accentGold },
  { key: 'career', accent: colors.accentBlue },
  { key: 'health', accent: colors.accentGreen },
  { key: 'study', accent: colors.primary },
];

export default function HomeScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;

  const [fortune, setFortune] = useState<DailyFortuneWithCard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isRelocalizing, setIsRelocalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTodayFortune = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      await deleteOldFortunes(userId);
      const existing = await fetchTodayFortune(userId);
      setFortune(existing);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadTodayFortune();
    }, [loadTodayFortune])
  );

  // 牌不变，但如果这段文字解读是用另一种语言生成的，切换语言后自动重新生成一份
  useEffect(() => {
    if (!fortune || isAnimating || fortune.detail?.language === language) return;
    let cancelled = false;
    setIsRelocalizing(true);
    regenerateFortuneDetail(fortune, language)
      .then((updated) => {
        if (!cancelled) setFortune(updated);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setIsRelocalizing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fortune, language, isAnimating]);

  const onDraw = async () => {
    if (!userId) return;
    setIsDrawing(true);
    setIsAnimating(true);
    setError(null);
    try {
      const drawn = await drawDailyFortune(userId, language);
      setFortune(drawn);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsAnimating(false);
    } finally {
      setIsDrawing(false);
    }
  };

  return (
    <SkyBackground>
      <CelestialCorner style={styles.decor} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Pressable style={styles.settingsButton} onPress={() => router.push('/settings')} hitSlop={8}>
            <Text style={styles.settingsIcon}>⚙️</Text>
          </Pressable>
          <Text style={styles.title}>{t('tabs.home')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {isLoading ? (
          <Animated.View entering={FadeIn.duration(300)}>
            <ActivityIndicator color={colors.primary} />
          </Animated.View>
        ) : isAnimating ? (
          <Animated.View entering={FadeIn.duration(380)} style={styles.card}>
            <CardDrawAnimation
              cardId={fortune?.card.id ?? null}
              cardName={fortune ? localizedCardName(fortune.card, language) : undefined}
              isReversed={fortune?.is_reversed}
              onRevealEnd={() => setIsAnimating(false)}
            />
          </Animated.View>
        ) : fortune ? (
          <Animated.View entering={FadeInUp.duration(450)} style={styles.card}>
            <TarotCardImage
              cardId={fortune.card.id}
              cardName={localizedCardName(fortune.card, language)}
              isReversed={fortune.is_reversed}
            />
            <Text style={styles.cardName}>
              {localizedCardName(fortune.card, language)}
              {fortune.is_reversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}
            </Text>
            {isRelocalizing ? (
              <View style={styles.relocalizingRow}>
                <ActivityIndicator size="small" color={colors.primaryDark} />
                <Text style={styles.relocalizingText}>{t('common.updating')}</Text>
              </View>
            ) : null}
            <Text style={styles.interpretation}>{fortune.detail?.overall ?? fortune.interpretation}</Text>

            {fortune.detail ? (
              <>
                <View style={styles.detailGrid}>
                  {DETAIL_CATEGORIES.map((cat, i) => (
                    <Animated.View
                      key={cat.key}
                      entering={FadeInUp.duration(400).delay(150 + i * 70)}
                      style={styles.detailRow}
                    >
                      <View style={[styles.detailLabelChip, { backgroundColor: cat.accent }]}>
                        <Text style={styles.detailLabelText}>{t(`home.categories.${cat.key}`)}</Text>
                      </View>
                      <Text style={styles.detailText}>{fortune.detail![cat.key]}</Text>
                    </Animated.View>
                  ))}
                </View>

                <Animated.View
                  entering={FadeInUp.duration(400).delay(150 + DETAIL_CATEGORIES.length * 70)}
                  style={styles.luckyRow}
                >
                  <View style={styles.luckyChip}>
                    <View
                      style={[styles.colorDot, { backgroundColor: hexForLuckyColor(fortune.detail.luckyColor) }]}
                    />
                    <Text style={styles.luckyLabel}>{t('home.luckyColor')}</Text>
                    <Text style={styles.luckyValue}>
                      {localizedLuckyColorName(fortune.detail.luckyColor, language)}
                    </Text>
                  </View>
                  <View style={styles.luckyChip}>
                    <Text style={styles.luckyLabel}>{t('home.luckyNumber')}</Text>
                    <Text style={styles.luckyNumber}>{fortune.detail.luckyNumber}</Text>
                  </View>
                </Animated.View>
              </>
            ) : null}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.drawZone}>
            <Text style={styles.placeholder}>{t('home.drawPrompt')}</Text>
            <Pressable style={styles.button} onPress={onDraw} disabled={isDrawing}>
              {isDrawing ? (
                <ActivityIndicator color={colors.textOnPrimary} />
              ) : (
                <Text style={styles.buttonText}>{t('home.drawButton')}</Text>
              )}
            </Pressable>
          </Animated.View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 24,
    gap: 22,
  },
  decor: {
    position: 'absolute',
    top: 44,
    right: 18,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsButton: {
    width: 32,
  },
  settingsIcon: {
    fontSize: 20,
  },
  headerSpacer: {
    width: 32,
  },
  title: {
    flex: 1,
    fontSize: 26,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    gap: 16,
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    ...shadows.card,
  },
  cardName: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    marginTop: 4,
  },
  interpretation: {
    fontSize: 15,
    lineHeight: 25,
    textAlign: 'center',
    color: colors.textPrimary,
    marginTop: 4,
  },
  relocalizingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  relocalizingText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  detailGrid: {
    width: '100%',
    gap: 14,
    marginTop: 6,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  detailLabelChip: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  detailLabelText: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.textOnPrimary,
  },
  detailText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 4,
  },
  luckyChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    ...shadows.soft,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  luckyLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  luckyValue: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginLeft: 'auto',
  },
  luckyNumber: {
    fontSize: 16,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    marginLeft: 'auto',
  },
  drawZone: {
    alignItems: 'center',
    gap: 16,
  },
  placeholder: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
});
