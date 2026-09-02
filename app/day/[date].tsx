import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../contexts/AuthContext';
import { fetchDayHistory, type DayHistory } from '../../lib/history';
import { getMood } from '../../lib/moods';

export default function DayDetailScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;

  const [day, setDay] = useState<DayHistory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !date) return;
    setIsLoading(true);
    setError(null);
    fetchDayHistory(userId, date)
      .then(setDay)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setIsLoading(false));
  }, [userId, date]);

  if (authLoading) return null;
  if (!session) return <Redirect href="/(auth)/sign-in" />;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← 返回</Text>
      </Pressable>
      <Text style={styles.title}>{date}</Text>

      {isLoading ? <ActivityIndicator /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {day?.fortune ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>今日运势</Text>
          <Text style={styles.cardName}>
            {day.fortune.card.name_zh}
            {day.fortune.is_reversed ? '（逆位）' : '（正位）'}
          </Text>
          <Text style={styles.body}>{day.fortune.interpretation}</Text>
        </View>
      ) : null}

      {day && day.journalEntries.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>记录</Text>
          {day.journalEntries.map((entry) => {
            const mood = getMood(entry.mood);
            const time = new Date(entry.created_at).toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <View key={entry.id} style={styles.entryCard}>
                <Text style={styles.entryHeader}>
                  {mood?.emoji ?? '❓'} {time}
                </Text>
                <Text style={styles.body}>{entry.content}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {day && !isLoading && !day.fortune && day.journalEntries.length === 0 ? (
        <Text style={styles.placeholder}>这一天没有记录</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 16,
    backgroundColor: '#fff',
  },
  back: {
    fontSize: 15,
    color: '#7c5cff',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  card: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 16,
    padding: 16,
    gap: 8,
    backgroundColor: '#faf9ff',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5b3fd9',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: '#444',
  },
  entryCard: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  entryHeader: {
    fontSize: 13,
    color: '#999',
  },
  error: {
    color: '#e0245e',
  },
  placeholder: {
    color: '#999',
  },
});
