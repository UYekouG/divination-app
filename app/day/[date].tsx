import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TarotCardImage } from '../../components/TarotCardImage';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/errors';
import { fetchDayHistory, type DayHistory } from '../../lib/history';
import { hexForLuckyColor } from '../../lib/luckyColors';
import { getMood } from '../../lib/moods';
import { colors, fonts } from '../../lib/theme';

const DETAIL_CATEGORIES: { key: 'love' | 'wealth' | 'career' | 'health' | 'study'; label: string; accent: string }[] = [
  { key: 'love', label: '感情', accent: colors.accentRose },
  { key: 'wealth', label: '财富', accent: colors.accentGold },
  { key: 'career', label: '事业', accent: colors.accentBlue },
  { key: 'health', label: '身心', accent: colors.accentGreen },
  { key: 'study', label: '学业', accent: colors.primary },
];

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
      .catch((err) => setError(getErrorMessage(err)))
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

      {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {day?.fortune ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>今日运势</Text>
          <View style={styles.detailImageWrap}>
            <TarotCardImage
              cardId={day.fortune.card.id}
              cardName={day.fortune.card.name_zh}
              isReversed={day.fortune.is_reversed}
            />
          </View>
          <Text style={styles.cardName}>
            {day.fortune.card.name_zh}
            {day.fortune.is_reversed ? '（逆位）' : '（正位）'}
          </Text>
          <Text style={styles.body}>{day.fortune.detail?.overall ?? day.fortune.interpretation}</Text>

          {day.fortune.detail ? (
            <>
              <View style={styles.detailGrid}>
                {DETAIL_CATEGORIES.map((cat) => (
                  <View key={cat.key} style={styles.detailRow}>
                    <View style={[styles.detailLabelChip, { backgroundColor: cat.accent }]}>
                      <Text style={styles.detailLabelText}>{cat.label}</Text>
                    </View>
                    <Text style={styles.detailText}>{day.fortune!.detail![cat.key]}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.luckyRow}>
                <View style={styles.luckyChip}>
                  <View
                    style={[styles.colorDot, { backgroundColor: hexForLuckyColor(day.fortune.detail.luckyColor) }]}
                  />
                  <Text style={styles.luckyLabel}>幸运色</Text>
                  <Text style={styles.luckyValue}>{day.fortune.detail.luckyColor}</Text>
                </View>
                <View style={styles.luckyChip}>
                  <Text style={styles.luckyLabel}>幸运数字</Text>
                  <Text style={styles.luckyNumber}>{day.fortune.detail.luckyNumber}</Text>
                </View>
              </View>
            </>
          ) : null}
        </View>
      ) : null}

      {day && day.divinationSessions.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>占卜</Text>
          {day.divinationSessions.map((s) => {
            const mood = getMood(s.mood ?? '');
            return (
              <View key={s.id} style={styles.entryCard}>
                {s.turns.map((turn) => (
                  <View key={turn.id} style={styles.turnBlock}>
                    <Text style={styles.entryHeader}>Q：{turn.question}</Text>
                    <View style={styles.detailImageWrap}>
                      <TarotCardImage
                        cardId={turn.card.id}
                        cardName={turn.card.name_zh}
                        isReversed={turn.is_reversed}
                      />
                    </View>
                    <Text style={styles.cardName}>
                      {turn.card.name_zh}
                      {turn.is_reversed ? '（逆位）' : '（正位）'}
                    </Text>
                    <Text style={styles.body}>{turn.interpretation}</Text>
                  </View>
                ))}
                <View style={styles.sessionEnd}>
                  <Text style={styles.entryHeader}>
                    {mood?.emoji ?? '❓'} 感想：{s.reflection}
                  </Text>
                  <Text style={styles.entryHeader}>决定：{s.decision}</Text>
                </View>
              </View>
            );
          })}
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

      {day &&
      !isLoading &&
      !day.fortune &&
      day.journalEntries.length === 0 &&
      day.divinationSessions.length === 0 ? (
        <Text style={styles.placeholder}>这一天没有记录</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 16,
    backgroundColor: colors.background,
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
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 16,
    gap: 8,
    backgroundColor: colors.surfaceTint,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  cardName: {
    fontSize: 19,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  detailGrid: {
    gap: 10,
    marginTop: 4,
    paddingTop: 12,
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
    lineHeight: 19,
    color: colors.textPrimary,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: 12,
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
  entryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
    gap: 6,
    backgroundColor: colors.surface,
  },
  entryHeader: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  turnBlock: {
    gap: 4,
    marginBottom: 10,
  },
  detailImageWrap: {
    width: '55%',
    maxWidth: 200,
    alignSelf: 'center',
  },
  sessionEnd: {
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    marginTop: 4,
  },
  error: {
    color: colors.error,
  },
  placeholder: {
    color: colors.textMuted,
  },
});
