import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardDrawAnimation } from '../../components/CardDrawAnimation';
import { TarotCardImage } from '../../components/TarotCardImage';
import { useAuth } from '../../contexts/AuthContext';
import { deleteOldFortunes, drawDailyFortune, fetchTodayFortune } from '../../lib/dailyFortune';
import { getErrorMessage } from '../../lib/errors';
import { hexForLuckyColor } from '../../lib/luckyColors';
import { colors, fonts } from '../../lib/theme';
import type { DailyFortuneWithCard } from '../../lib/types';

const DETAIL_CATEGORIES: { key: 'love' | 'wealth' | 'career' | 'health' | 'study'; label: string; accent: string }[] = [
  { key: 'love', label: '感情', accent: colors.accentRose },
  { key: 'wealth', label: '财富', accent: colors.accentGold },
  { key: 'career', label: '事业', accent: colors.accentBlue },
  { key: 'health', label: '身心', accent: colors.accentGreen },
  { key: 'study', label: '学业', accent: colors.primary },
];

export default function HomeScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [fortune, setFortune] = useState<DailyFortuneWithCard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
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

  const onDraw = async () => {
    if (!userId) return;
    setIsDrawing(true);
    setIsAnimating(true);
    setError(null);
    try {
      const drawn = await drawDailyFortune(userId);
      setFortune(drawn);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsAnimating(false);
    } finally {
      setIsDrawing(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.settingsButton} onPress={() => router.push('/settings')} hitSlop={8}>
          <Text style={styles.settingsIcon}>⚙️</Text>
        </Pressable>
        <Text style={styles.title}>今日运势</Text>
        <View style={styles.headerSpacer} />
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : isAnimating ? (
        <View style={styles.card}>
          <CardDrawAnimation
            cardId={fortune?.card.id ?? null}
            cardName={fortune?.card.name_zh}
            isReversed={fortune?.is_reversed}
            onRevealEnd={() => setIsAnimating(false)}
          />
        </View>
      ) : fortune ? (
        <View style={styles.card}>
          <TarotCardImage cardId={fortune.card.id} cardName={fortune.card.name_zh} isReversed={fortune.is_reversed} />
          <Text style={styles.cardName}>
            {fortune.card.name_zh}
            {fortune.is_reversed ? '（逆位）' : '（正位）'}
          </Text>
          <Text style={styles.interpretation}>{fortune.detail?.overall ?? fortune.interpretation}</Text>

          {fortune.detail ? (
            <>
              <View style={styles.detailGrid}>
                {DETAIL_CATEGORIES.map((cat) => (
                  <View key={cat.key} style={styles.detailRow}>
                    <View style={[styles.detailLabelChip, { backgroundColor: cat.accent }]}>
                      <Text style={styles.detailLabelText}>{cat.label}</Text>
                    </View>
                    <Text style={styles.detailText}>{fortune.detail![cat.key]}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.luckyRow}>
                <View style={styles.luckyChip}>
                  <View
                    style={[styles.colorDot, { backgroundColor: hexForLuckyColor(fortune.detail.luckyColor) }]}
                  />
                  <Text style={styles.luckyLabel}>幸运色</Text>
                  <Text style={styles.luckyValue}>{fortune.detail.luckyColor}</Text>
                </View>
                <View style={styles.luckyChip}>
                  <Text style={styles.luckyLabel}>幸运数字</Text>
                  <Text style={styles.luckyNumber}>{fortune.detail.luckyNumber}</Text>
                </View>
              </View>
            </>
          ) : null}
        </View>
      ) : (
        <View style={styles.drawZone}>
          <Text style={styles.placeholder}>今天还没有抽牌，抽一张看看运势吧</Text>
          <Pressable style={styles.button} onPress={onDraw} disabled={isDrawing}>
            {isDrawing ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.buttonText}>抽一张牌</Text>
            )}
          </Pressable>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 24,
    gap: 22,
    backgroundColor: colors.background,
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
