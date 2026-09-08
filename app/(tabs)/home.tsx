import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CardDrawAnimation } from '../../components/CardDrawAnimation';
import { TarotCardImage } from '../../components/TarotCardImage';
import { useAuth } from '../../contexts/AuthContext';
import { drawDailyFortune, fetchTodayFortune } from '../../lib/dailyFortune';
import { getErrorMessage } from '../../lib/errors';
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
        <ActivityIndicator />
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
            {isDrawing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>抽一张牌</Text>}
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
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 20,
    gap: 12,
    alignItems: 'center',
    backgroundColor: '#faf9ff',
  },
  cardName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#5b3fd9',
  },
  interpretation: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: '#444',
  },
  drawZone: {
    alignItems: 'center',
    gap: 16,
  },
  placeholder: {
    color: '#999',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#7c5cff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    color: '#e0245e',
    textAlign: 'center',
  },
  signOutButton: {
    marginTop: 8,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#f2f2f2',
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
});
