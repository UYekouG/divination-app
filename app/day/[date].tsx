import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { SkyBackground } from '../../components/decor/SkyBackground';
import { MoodIcon } from '../../components/MoodIcon';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/errors';
import { fetchDayHistory, type DayHistory } from '../../lib/history';
import { getMood } from '../../lib/moods';
import { colors, shadows } from '../../lib/theme';

export default function DayDetailScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;
  const { t } = useTranslation();

  const [day, setDay] = useState<DayHistory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !date) return;
    setIsLoading(true);
    setError(null);
    fetchDayHistory(userId, date)
      .then(setDay)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }, [userId, date]);

  if (authLoading) return null;
  if (!session) return <Redirect href="/(auth)/sign-in" />;

  return (
    <SkyBackground>
    <Animated.ScrollView entering={FadeIn.duration(380)} contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>{t('common.back')}</Text>
      </Pressable>
      <Text style={styles.title}>{date}</Text>

      {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {day && day.journalEntries.length > 0 ? (
        <View style={styles.section}>
          {day.journalEntries.map((entry, i) => {
            const mood = getMood(entry.mood);
            const time = new Date(entry.created_at).toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <Animated.View
                key={entry.id}
                entering={FadeInUp.duration(400).delay(i * 60)}
                style={styles.entryCard}
              >
                <View style={styles.entryHeader}>
                  {mood ? <MoodIcon id={mood.id} size={18} /> : null}
                  <Text style={styles.entryHeaderText}>{time}</Text>
                </View>
                <Text style={styles.body}>{entry.content}</Text>
              </Animated.View>
            );
          })}
        </View>
      ) : null}

      {day && !isLoading && day.journalEntries.length === 0 ? (
        <Text style={styles.placeholder}>{t('day.noRecord')}</Text>
      ) : null}
    </Animated.ScrollView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 20,
  },
  back: {
    fontSize: 15,
    color: colors.primaryDark,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  section: {
    gap: 14,
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.textPrimary,
    marginTop: 6,
  },
  entryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 6,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entryHeaderText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  error: {
    color: colors.error,
  },
  placeholder: {
    color: colors.textMuted,
  },
});
