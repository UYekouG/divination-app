import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/errors';
import { fetchHistory, summarizeDay, type DayHistory } from '../../lib/history';

export default function HistoryScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [days, setDays] = useState<DayHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      setDays(await fetchHistory(userId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={days}
      keyExtractor={(item) => item.date}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>历史总览</Text>
          {isLoading ? <ActivityIndicator /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {!isLoading && days.length === 0 ? <Text style={styles.placeholder}>还没有任何记录</Text> : null}
        </View>
      }
      renderItem={({ item }) => {
        const { emoji, preview } = summarizeDay(item);

        return (
          <Pressable style={styles.row} onPress={() => router.push(`/day/${item.date}`)}>
            <Text style={styles.emoji}>{emoji}</Text>
            <View style={styles.rowText}>
              <Text style={styles.date}>{item.date}</Text>
              <Text style={styles.preview} numberOfLines={1}>
                {preview}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 24,
  },
  header: {
    gap: 8,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  placeholder: {
    color: '#999',
  },
  error: {
    color: '#e0245e',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  emoji: {
    fontSize: 26,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  date: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  preview: {
    fontSize: 13,
    color: '#888',
  },
});
