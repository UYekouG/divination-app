import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';

import { CelestialCorner } from '../../components/decor/CelestialCorner';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { MoodIcon } from '../../components/MoodIcon';
import { useAuth } from '../../contexts/AuthContext';
import { getMonthGrid } from '../../lib/date';
import { getErrorMessage } from '../../lib/errors';
import { fetchMoodByDate } from '../../lib/journal';
import { getMood, type MoodId } from '../../lib/moods';
import { colors, fonts, shadows } from '../../lib/theme';

export default function HistoryScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { t } = useTranslation();
  const weekdays = t('history.weekdays', { returnObjects: true }) as string[];
  const months = t('history.months', { returnObjects: true }) as string[];

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [moodByDate, setMoodByDate] = useState<Record<string, MoodId>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      setMoodByDate(await fetchMoodByDate(userId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const grid = useMemo(() => getMonthGrid(year, month), [year, month]);

  const goPrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <SkyBackground>
      <CelestialCorner style={styles.decor} />
      <Animated.ScrollView
        entering={FadeIn.duration(380)}
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.title}>{t('history.title')}</Text>
        <Text style={styles.subtitle}>{t('history.subtitle')}</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.calendarCard}>
          <View style={styles.monthNav}>
            <Pressable style={styles.navButton} onPress={goPrevMonth} hitSlop={8}>
              <Text style={styles.navButtonText}>‹</Text>
            </Pressable>
            <Text style={styles.monthLabel}>
              {t('history.monthLabel', { year, month: months[month] })}
            </Text>
            <Pressable style={styles.navButton} onPress={goNextMonth} hitSlop={8}>
              <Text style={styles.navButtonText}>›</Text>
            </Pressable>
          </View>

          {isLoading ? <ActivityIndicator color={colors.primary} /> : null}

          <View style={styles.weekdayRow}>
            {weekdays.map((w) => (
              <Text key={w} style={styles.weekdayText}>
                {w}
              </Text>
            ))}
          </View>

          <Animated.View key={`${year}-${month}`} entering={FadeIn.duration(260)} style={styles.grid}>
            {grid.map((cell) => {
              const mood = moodByDate[cell.date] ? getMood(moodByDate[cell.date]) : undefined;
              return (
                <Pressable
                  key={cell.date}
                  style={[
                    styles.cell,
                    cell.isToday && styles.cellToday,
                    !cell.inCurrentMonth && styles.cellFaded,
                  ]}
                  onPress={() => router.push(`/day/${cell.date}`)}
                >
                  <Text style={[styles.cellDay, !cell.inCurrentMonth && styles.cellDayFaded]}>{cell.day}</Text>
                  <View style={styles.cellMoodSlot}>{mood ? <MoodIcon id={mood.id} size={18} /> : null}</View>
                </Pressable>
              );
            })}
          </Animated.View>
        </View>
      </Animated.ScrollView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  decor: {
    position: 'absolute',
    top: 4,
    right: 18,
  },
  content: {
    padding: 24,
    gap: 4,
  },
  calendarCard: {
    marginTop: 12,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  title: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 12,
  },
  navButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  navButtonText: {
    fontSize: 22,
    color: colors.primaryDark,
  },
  monthLabel: {
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    minWidth: 110,
    textAlign: 'center',
  },
  error: {
    color: colors.error,
    textAlign: 'center',
    marginBottom: 8,
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    paddingBottom: 6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.28%',
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 12,
  },
  cellToday: {
    backgroundColor: colors.primaryLight,
  },
  cellFaded: {
    opacity: 0.35,
  },
  cellDay: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  cellDayFaded: {
    color: colors.textMuted,
  },
  cellMoodSlot: {
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
