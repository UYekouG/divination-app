import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CelestialCorner } from '../../components/decor/CelestialCorner';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { MoodIcon } from '../../components/MoodIcon';
import { SpreadCardsDisplay } from '../../components/shuffle/SpreadCardsDisplay';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import { deleteSession, deleteTurn, fetchSessionById, fetchSessionTurns } from '../../lib/divination';
import { getErrorMessage } from '../../lib/errors';
import type { LanguageCode } from '../../lib/i18n';
import { getMood } from '../../lib/moods';
import { colors, fonts, shadows } from '../../lib/theme';
import type {
  DivinationSession,
  PositionInterpretation,
  ResolvedDivinationCard,
  ResolvedDivinationTurn,
} from '../../lib/types';

export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session: authSession, isLoading: authLoading } = useAuth();
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;

  const [detailSession, setDetailSession] = useState<DivinationSession | null>(null);
  const [turns, setTurns] = useState<ResolvedDivinationTurn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteTurnId, setPendingDeleteTurnId] = useState<string | null>(null);
  const [confirmingDeleteSession, setConfirmingDeleteSession] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    Promise.all([fetchSessionById(id), fetchSessionTurns(id, language)])
      .then(([s, resolvedTurns]) => {
        setDetailSession(s);
        setTurns(resolvedTurns);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }, [id, language]);

  if (authLoading) return null;
  if (!authSession) return <Redirect href="/(auth)/sign-in" />;

  const mood = detailSession?.mood ? getMood(detailSession.mood) : undefined;
  const hasEndSummary = Boolean(mood || detailSession?.reflection || detailSession?.decision);

  const renderBreakdown = (
    resolvedCards: ResolvedDivinationCard[],
    positionInterpretations: PositionInterpretation[] | null
  ) => {
    if (!positionInterpretations || positionInterpretations.length === 0) return null;
    return (
      <View style={styles.breakdown}>
        <Text style={styles.breakdownTitle}>{t('spreads.positionBreakdown')}</Text>
        {resolvedCards.map((c) => {
          const text = positionInterpretations.find((p) => p.position === c.position)?.text;
          if (!text) return null;
          return (
            <View key={c.position} style={styles.breakdownItem}>
              <Text style={styles.breakdownItemLabel}>
                {c.label} · {localizedCardName(c.card, language)}
                {c.isReversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}
              </Text>
              <Text style={styles.breakdownItemText}>{text}</Text>
            </View>
          );
        })}
        <Text style={styles.breakdownOverallTitle}>{t('spreads.overallReading')}</Text>
      </View>
    );
  };

  const onConfirmDeleteTurn = async () => {
    if (!pendingDeleteTurnId) return;
    const turnId = pendingDeleteTurnId;
    setPendingDeleteTurnId(null);
    try {
      await deleteTurn(turnId);
      setTurns((prev) => prev.filter((t) => t.id !== turnId));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const onConfirmDeleteSession = async () => {
    if (!id) return;
    try {
      await deleteSession(id);
      setConfirmingDeleteSession(false);
      router.back();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <SkyBackground>
      <CelestialCorner style={styles.decor} />
      <ScrollView contentContainerStyle={styles.container}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>

        {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {turns.map((turn, i) => (
          <Animated.View key={turn.id} entering={FadeInUp.duration(400).delay(Math.min(i, 6) * 60)} style={styles.turnCard}>
            <View style={styles.turnHeader}>
              <Text style={styles.question}>Q：{turn.question}</Text>
              <Pressable onPress={() => setPendingDeleteTurnId(turn.id)} hitSlop={8}>
                <Text style={styles.deleteText}>{t('common.delete')}</Text>
              </Pressable>
            </View>
            {turn.resolvedCards.length > 1 ? <Text style={styles.spreadName}>{turn.spreadName}</Text> : null}
            <SpreadCardsDisplay cards={turn.resolvedCards} cardName={(c) => localizedCardName(c.card, language)} />
            {renderBreakdown(turn.resolvedCards, turn.position_interpretations)}
            <Text style={styles.interpretation}>{turn.interpretation}</Text>
          </Animated.View>
        ))}

        {hasEndSummary ? (
          <View style={styles.endCard}>
            <Text style={styles.sectionTitle}>{t('ask.sessionDetail.endSummaryTitle')}</Text>
            {mood ? (
              <View style={styles.moodRow}>
                <MoodIcon id={mood.id} size={48} />
              </View>
            ) : null}
            {detailSession?.reflection ? (
              <View style={styles.endField}>
                <Text style={styles.label}>{t('ask.sessionDetail.reflectionLabel')}</Text>
                <Text style={styles.bodyText}>{detailSession.reflection}</Text>
              </View>
            ) : null}
            {detailSession?.decision ? (
              <View style={styles.endField}>
                <Text style={styles.label}>{t('ask.sessionDetail.decisionLabel')}</Text>
                <Text style={styles.bodyText}>{detailSession.decision}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {!isLoading && detailSession ? (
          <Pressable style={styles.deleteSessionButton} onPress={() => setConfirmingDeleteSession(true)}>
            <Text style={styles.deleteSessionText}>{t('ask.sessionDetail.deleteSession')}</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <ConfirmDialog
        visible={pendingDeleteTurnId !== null}
        title={t('common.deleteConfirmTitle')}
        message={t('common.deleteConfirmMessage')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        onCancel={() => setPendingDeleteTurnId(null)}
        onConfirm={onConfirmDeleteTurn}
      />
      <ConfirmDialog
        visible={confirmingDeleteSession}
        title={t('common.deleteConfirmTitle')}
        message={t('common.deleteConfirmMessage')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        onCancel={() => setConfirmingDeleteSession(false)}
        onConfirm={onConfirmDeleteSession}
      />
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  decor: {
    position: 'absolute',
    top: 6,
    right: 18,
  },
  container: {
    padding: 24,
    gap: 20,
  },
  back: {
    fontSize: 15,
    color: colors.primaryDark,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  turnCard: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    backgroundColor: colors.surfaceTint,
    ...shadows.card,
  },
  turnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  question: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
  },
  deleteText: {
    fontSize: 12,
    color: colors.error,
  },
  spreadName: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    marginTop: -8,
  },
  interpretation: {
    fontSize: 15,
    lineHeight: 25,
    color: colors.textPrimary,
    marginTop: 6,
  },
  breakdown: {
    gap: 10,
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  breakdownTitle: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
  },
  breakdownItem: {
    gap: 2,
  },
  breakdownItemLabel: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  breakdownItemText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  breakdownOverallTitle: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    marginTop: 4,
  },
  endCard: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  moodRow: {
    flexDirection: 'row',
  },
  endField: {
    gap: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  deleteSessionButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  deleteSessionText: {
    fontSize: 14,
    color: colors.error,
  },
});
