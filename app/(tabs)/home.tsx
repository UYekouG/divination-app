import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardDrawAnimation } from '../../components/CardDrawAnimation';
import { TarotCardImage } from '../../components/TarotCardImage';
import { useAuth } from '../../contexts/AuthContext';
import { drawDailyFortune, fetchTodayFortune } from '../../lib/dailyFortune';
import { getErrorMessage } from '../../lib/errors';
import { colors, fonts } from '../../lib/theme';
import type { DailyFortuneWithCard } from '../../lib/types';

export default function HomeScreen() {
  const { session, signOut } = useAuth();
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
      const existing = await fetchTodayFortune(userId);
      setFortune(existing);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadTodayFortune();
  }, [loadTodayFortune]);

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
      <Text style={styles.title}>今日运势</Text>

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
          <Text style={styles.interpretation}>{fortune.interpretation}</Text>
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

      <Pressable style={styles.signOutButton} onPress={signOut}>
        <Text style={styles.signOutText}>退出登录</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 24,
    gap: 16,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 26,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 12,
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
  },
  cardName: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  interpretation: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    color: colors.textPrimary,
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
  signOutButton: {
    marginTop: 8,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: colors.surfaceTint,
  },
  signOutText: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
  },
});
