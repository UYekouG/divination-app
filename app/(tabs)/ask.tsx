import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { CardShuffleAndPick } from '../../components/shuffle/CardShuffleAndPick';
import { SpreadCardsDisplay } from '../../components/shuffle/SpreadCardsDisplay';
import { CustomSpreadBuilder } from '../../components/spreads/CustomSpreadBuilder';
import { SpreadPicker } from '../../components/spreads/SpreadPicker';
import { CelestialCorner } from '../../components/decor/CelestialCorner';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MoodIcon } from '../../components/MoodIcon';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import { fetchCustomSpreads } from '../../lib/customSpreads';
import {
  commitTurn,
  deleteTurn,
  endSession,
  fetchActiveSession,
  fetchSessionTurns,
  prepareTurn,
  regenerateTurnInterpretation,
  startSession,
  type PreparedTurn,
} from '../../lib/divination';
import { getErrorMessage } from '../../lib/errors';
import { fetchPastQuestions, type PastQuestion } from '../../lib/history';
import type { LanguageCode } from '../../lib/i18n';
import { MOODS, type MoodId } from '../../lib/moods';
import { resolveSpread, type CustomSpread, type SelectedSpread } from '../../lib/spreads';
import { colors, fonts, shadows } from '../../lib/theme';
import type {
  DivinationSession,
  PositionInterpretation,
  ResolvedDivinationCard,
  ResolvedDivinationTurn,
} from '../../lib/types';

const SINGLE_SPREAD: SelectedSpread = { kind: 'builtin', id: 'single' };

export default function AskScreen() {
  const { session: authSession } = useAuth();
  const userId = authSession?.user.id;
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;

  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<DivinationSession | null>(null);
  const [turns, setTurns] = useState<ResolvedDivinationTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [pendingSpread, setPendingSpread] = useState<SelectedSpread>(SINGLE_SPREAD);
  const [prepared, setPrepared] = useState<PreparedTurn | null>(null);
  const [isSavingTurn, setIsSavingTurn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isEnding, setIsEnding] = useState(false);
  const [endMood, setEndMood] = useState<MoodId | null>(null);
  const [reflection, setReflection] = useState('');
  const [decision, setDecision] = useState('');
  const [isSavingEnd, setIsSavingEnd] = useState(false);
  const [pastQuestions, setPastQuestions] = useState<PastQuestion[]>([]);
  const [expandedPastId, setExpandedPastId] = useState<string | null>(null);
  const [regeneratingPastId, setRegeneratingPastId] = useState<string | null>(null);
  const [pendingDeleteTurnId, setPendingDeleteTurnId] = useState<string | null>(null);

  // 只有第一问需要选牌阵；null 表示还没选定，这时候显示选牌阵的界面而不是问题输入框
  const [confirmedSpread, setConfirmedSpread] = useState<SelectedSpread | null>(null);
  const [customSpreads, setCustomSpreads] = useState<CustomSpread[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const active = await fetchActiveSession(userId);
      setSession(active);
      setTurns(active ? await fetchSessionTurns(active.id, language) : []);
      setPastQuestions(await fetchPastQuestions(userId, language));
      setCustomSpreads(await fetchCustomSpreads(userId));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // 当前这一轮追问都还在屏幕上，语言一变就自动把已有的解读换成新语言重新生成一份
  useEffect(() => {
    const stale = turns.filter((turn) => turn.language !== language);
    if (stale.length === 0 || isAnimating) return;
    let cancelled = false;
    Promise.all(stale.map((turn) => regenerateTurnInterpretation(turn, language).catch(() => turn))).then(
      (updated) => {
        if (cancelled) return;
        setTurns((prev) => prev.map((t) => updated.find((u) => u.id === t.id) ?? t));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [turns, language, isAnimating]);

  const toggleExpandPast = async (turn: ResolvedDivinationTurn) => {
    if (expandedPastId === turn.id) {
      setExpandedPastId(null);
      return;
    }
    setExpandedPastId(turn.id);
    // 历史提问是折叠的，只有真正点开看时才按需重新生成，避免语言一切就把一整页历史都重新问一遍
    if (turn.language !== language) {
      setRegeneratingPastId(turn.id);
      try {
        const updated = await regenerateTurnInterpretation(turn, language);
        setPastQuestions((prev) =>
          prev.map((pq) => (pq.turn.id === updated.id ? { ...pq, turn: updated } : pq))
        );
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setRegeneratingPastId(null);
      }
    }
  };

  const onConfirmDeletePast = async () => {
    if (!pendingDeleteTurnId) return;
    const id = pendingDeleteTurnId;
    setPendingDeleteTurnId(null);
    try {
      await deleteTurn(id);
      setPastQuestions((prev) => prev.filter((pq) => pq.turn.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const onAsk = async () => {
    // 只有第一问才用用户选的牌阵，追问一律单张牌
    const spreadForThisTurn = turns.length === 0 ? confirmedSpread : SINGLE_SPREAD;
    if (!userId || !question.trim() || !spreadForThisTurn) return;
    const submittedQuestion = question.trim();
    setIsAsking(true);
    setIsAnimating(true);
    setPendingQuestion(submittedQuestion);
    setPendingSpread(spreadForThisTurn);
    setPrepared(null);
    setQuestion('');
    setError(null);
    try {
      let current = session;
      if (!current) {
        current = await startSession(userId);
        setSession(current);
      }
      const result = await prepareTurn(submittedQuestion, turns, spreadForThisTurn, language);
      setPrepared(result);
    } catch (err) {
      setError(getErrorMessage(err));
      setIsAnimating(false);
    } finally {
      setIsAsking(false);
    }
  };

  // 揭示动画播完后先不落库——让用户看到结果，自己决定保存还是删除
  const onRevealEnd = () => {
    setIsAnimating(false);
  };

  const onSaveTurn = async () => {
    if (!session || !prepared) return;
    setIsSavingTurn(true);
    setError(null);
    try {
      const turn = await commitTurn(session, pendingQuestion, prepared);
      setTurns((prev) => [...prev, turn]);
      setPrepared(null);
      setPendingQuestion('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSavingTurn(false);
    }
  };

  const onDiscardTurn = () => {
    setPrepared(null);
    setPendingQuestion('');
  };

  const onConfirmEnd = async () => {
    if (!session) return;
    setIsSavingEnd(true);
    setError(null);
    try {
      await endSession(session.id, endMood, reflection.trim() || null, decision.trim() || null);
      setSession(null);
      setTurns([]);
      setIsEnding(false);
      setEndMood(null);
      setReflection('');
      setDecision('');
      setConfirmedSpread(null);
      if (userId) setPastQuestions(await fetchPastQuestions(userId, language));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSavingEnd(false);
    }
  };

  if (isLoading) {
    return (
      <SkyBackground style={styles.centered}>
        <ActivityIndicator color={colors.primary} />
      </SkyBackground>
    );
  }

  const canEnd = !isSavingEnd;
  const pendingPositions = resolveSpread(pendingSpread, language).positions;
  const isFirstQuestion = turns.length === 0;
  const confirmedResolved = confirmedSpread ? resolveSpread(confirmedSpread, language) : null;

  // 还没落库的这次结果，用抽到的牌 + 位置信息拼出跟已保存记录一样的展示结构
  const previewCards: ResolvedDivinationCard[] = prepared
    ? prepared.cards.map((c, i) => ({
        position: i,
        cardId: c.card.id,
        isReversed: c.isReversed,
        card: c.card,
        label: prepared.positions[i]?.label ?? '',
        x: prepared.positions[i]?.x ?? 0.5,
        y: prepared.positions[i]?.y ?? 0.5,
      }))
    : [];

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

  return (
    <SkyBackground>
      <CelestialCorner style={styles.decor} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      {isAnimating ? (
        <Animated.View key="animating" entering={FadeIn.duration(380)} style={styles.animatingScreen}>
          <Text style={[styles.title, styles.animatingTitle]}>{t('ask.title')}</Text>
          <Text style={styles.pendingQuestion}>Q：{pendingQuestion}</Text>
          <CardShuffleAndPick
            positions={pendingPositions}
            prepared={prepared}
            language={language}
            onRevealEnd={onRevealEnd}
          />
        </Animated.View>
      ) : (
      <Animated.ScrollView key="normal" entering={FadeIn.duration(380)} contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t('ask.title')}</Text>

        {turns.map((turn) => (
          <Animated.View key={turn.id} entering={FadeInUp.duration(450)} style={styles.turnCard}>
            <Text style={styles.question}>Q：{turn.question}</Text>
            {turn.resolvedCards.length > 1 ? <Text style={styles.spreadName}>{turn.spreadName}</Text> : null}
            <SpreadCardsDisplay
              cards={turn.resolvedCards}
              cardName={(c) => localizedCardName(c.card, language)}
            />
            <Animated.View entering={FadeInUp.duration(500)}>
              {renderBreakdown(turn.resolvedCards, turn.position_interpretations)}
              <Text style={styles.interpretation}>{turn.interpretation}</Text>
            </Animated.View>
          </Animated.View>
        ))}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {prepared ? (
          <Animated.View key="reviewTurn" entering={FadeInUp.duration(420)} style={[styles.turnCard, styles.reviewCard]}>
            <Text style={styles.question}>Q：{pendingQuestion}</Text>
            {previewCards.length > 1 ? <Text style={styles.spreadName}>{prepared.spreadName}</Text> : null}
            <SpreadCardsDisplay cards={previewCards} cardName={(c) => localizedCardName(c.card, language)} />
            {renderBreakdown(previewCards, prepared.positionInterpretations)}
            <Text style={styles.interpretation}>{prepared.interpretation}</Text>

            <Text style={styles.reviewPrompt}>{t('ask.reviewResult.prompt')}</Text>
            <View style={styles.reviewActions}>
              <Pressable
                style={[styles.primaryButton, styles.reviewSaveButton, isSavingTurn && styles.buttonDisabled]}
                onPress={onSaveTurn}
                disabled={isSavingTurn}
              >
                {isSavingTurn ? (
                  <ActivityIndicator color={colors.textOnPrimary} />
                ) : (
                  <Text style={styles.primaryButtonText}>{t('ask.reviewResult.save')}</Text>
                )}
              </Pressable>
              <Pressable style={styles.reviewDiscardButton} onPress={onDiscardTurn} disabled={isSavingTurn}>
                <Text style={styles.reviewDiscardText}>{t('ask.reviewResult.discard')}</Text>
              </Pressable>
            </View>
          </Animated.View>
        ) : isEnding ? (
          <Animated.View key="endForm" entering={FadeInUp.duration(380)} style={styles.endForm}>
            <Text style={styles.sectionTitle}>{t('ask.endForm.title')}</Text>

            <Text style={styles.label}>{t('ask.endForm.moodLabel')}</Text>
            <View style={styles.moodRow}>
              {MOODS.map((mood) => (
                <Pressable
                  key={mood.id}
                  style={[styles.moodButton, endMood === mood.id && styles.moodButtonSelected]}
                  onPress={() => setEndMood(endMood === mood.id ? null : mood.id)}
                >
                  <MoodIcon id={mood.id} size={64} />
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>{t('ask.endForm.reflectionLabel')}</Text>
            <TextInput
              style={styles.textArea}
              placeholder={t('ask.endForm.reflectionPlaceholder')}
              multiline
              value={reflection}
              onChangeText={setReflection}
            />

            <Text style={styles.label}>{t('ask.endForm.decisionLabel')}</Text>
            <TextInput
              style={styles.textArea}
              placeholder={t('ask.endForm.decisionPlaceholder')}
              multiline
              value={decision}
              onChangeText={setDecision}
            />

            <Pressable style={[styles.primaryButton, !canEnd && styles.buttonDisabled]} onPress={onConfirmEnd} disabled={!canEnd}>
              {isSavingEnd ? (
                <ActivityIndicator color={colors.textOnPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>{t('ask.endForm.save')}</Text>
              )}
            </Pressable>
            <Pressable style={styles.cancelButton} onPress={() => setIsEnding(false)}>
              <Text style={styles.cancelButtonText}>{t('ask.endForm.cancel')}</Text>
            </Pressable>
          </Animated.View>
        ) : isFirstQuestion && !confirmedSpread ? (
          <Animated.View key="picker" entering={FadeIn.duration(380)} style={styles.askForm}>
            <Text style={styles.label}>{t('spreads.pickTitle')}</Text>
            <SpreadPicker
              customSpreads={customSpreads}
              onSelect={setConfirmedSpread}
              onCreateCustom={() => setShowBuilder(true)}
            />

            {pastQuestions.length > 0 ? (
              <View style={styles.pastSection}>
                <Text style={styles.sectionTitle}>{t('ask.pastQuestions.title')}</Text>
                {pastQuestions.map(({ date, turn }) => {
                  const isExpanded = expandedPastId === turn.id;
                  const isRegenerating = regeneratingPastId === turn.id;
                  return (
                    <View key={turn.id}>
                      <View style={styles.pastRow}>
                        <Pressable style={styles.pastRowMain} onPress={() => toggleExpandPast(turn)}>
                          <Text style={styles.pastQuestion} numberOfLines={1}>
                            {turn.question}
                          </Text>
                          <Text style={styles.pastMeta}>
                            {date} · {turn.spreadName}
                          </Text>
                        </Pressable>
                        <Pressable onPress={() => setPendingDeleteTurnId(turn.id)} hitSlop={8}>
                          <Text style={styles.pastDeleteText}>{t('common.delete')}</Text>
                        </Pressable>
                      </View>
                      {isExpanded ? (
                        <View style={styles.pastExpanded}>
                          <SpreadCardsDisplay
                            cards={turn.resolvedCards}
                            cardName={(c) => localizedCardName(c.card, language)}
                          />
                          {isRegenerating ? (
                            <View style={styles.relocalizingRow}>
                              <ActivityIndicator size="small" color={colors.primaryDark} />
                              <Text style={styles.relocalizingText}>{t('common.updating')}</Text>
                            </View>
                          ) : null}
                          {renderBreakdown(turn.resolvedCards, turn.position_interpretations)}
                          <Text style={styles.interpretation}>{turn.interpretation}</Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}
          </Animated.View>
        ) : (
          <Animated.View key="askForm" entering={FadeIn.duration(380)} style={styles.askForm}>
            {isFirstQuestion && confirmedResolved ? (
              <View style={styles.selectedSpreadRow}>
                <Text style={styles.selectedSpreadText}>
                  {t('spreads.selected')}：{confirmedResolved.name}
                </Text>
                <Pressable onPress={() => setConfirmedSpread(null)}>
                  <Text style={styles.changeSpreadText}>{t('spreads.change')}</Text>
                </Pressable>
              </View>
            ) : null}

            <TextInput
              style={styles.textArea}
              placeholder={isFirstQuestion ? t('ask.questionPlaceholder') : t('ask.followUpPlaceholder')}
              multiline
              value={question}
              onChangeText={setQuestion}
            />
            <Pressable
              style={[styles.primaryButton, (!question.trim() || isAsking) && styles.buttonDisabled]}
              onPress={onAsk}
              disabled={!question.trim() || isAsking}
            >
              {isAsking ? (
                <ActivityIndicator color={colors.textOnPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {isFirstQuestion ? t('ask.submitFirst') : t('ask.submitFollowUp')}
                </Text>
              )}
            </Pressable>

            {turns.length > 0 ? (
              <Pressable style={styles.endButton} onPress={() => setIsEnding(true)}>
                <Text style={styles.endButtonText}>{t('ask.endSession')}</Text>
              </Pressable>
            ) : null}
          </Animated.View>
        )}
      </Animated.ScrollView>
      )}

      <Modal visible={showBuilder} animationType="slide" transparent onRequestClose={() => setShowBuilder(false)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            {userId ? (
              <CustomSpreadBuilder
                userId={userId}
                onCancel={() => setShowBuilder(false)}
                onSaved={(spread) => {
                  setCustomSpreads((prev) => [spread, ...prev]);
                  setConfirmedSpread({ kind: 'custom', name: spread.name, positions: spread.positions });
                  setShowBuilder(false);
                }}
              />
            ) : null}
          </ScrollView>
        </View>
      </Modal>

      <ConfirmDialog
        visible={pendingDeleteTurnId !== null}
        title={t('common.deleteConfirmTitle')}
        message={t('common.deleteConfirmMessage')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        onCancel={() => setPendingDeleteTurnId(null)}
        onConfirm={onConfirmDeletePast}
      />
      </KeyboardAvoidingView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: 24,
    gap: 22,
  },
  decor: {
    position: 'absolute',
    top: 6,
    right: 18,
  },
  animatingScreen: {
    flex: 1,
    paddingTop: 20,
  },
  animatingTitle: {
    paddingHorizontal: 24,
  },
  pendingQuestion: {
    fontSize: 14,
    color: colors.textSecondary,
    paddingHorizontal: 24,
    marginTop: 4,
    marginBottom: 4,
  },
  pastSection: {
    gap: 10,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 18,
  },
  pastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  pastRowMain: {
    flex: 1,
    gap: 4,
  },
  pastQuestion: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  pastMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  pastDeleteText: {
    fontSize: 12,
    color: colors.error,
  },
  pastExpanded: {
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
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
  title: {
    fontSize: 26,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  turnCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: 18,
    gap: 14,
    backgroundColor: colors.surfaceTint,
    ...shadows.card,
  },
  question: {
    fontSize: 14,
    color: colors.textSecondary,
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
  reviewCard: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  reviewPrompt: {
    fontSize: 14,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  reviewActions: {
    gap: 10,
  },
  reviewSaveButton: {
    marginTop: 0,
  },
  reviewDiscardButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  reviewDiscardText: {
    color: colors.error,
    fontSize: 14,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  askForm: {
    gap: 14,
  },
  selectedSpreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedSpreadText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  changeSpreadText: {
    fontSize: 13,
    color: colors.primaryDark,
  },
  textArea: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    fontSize: 15,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  endButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  endButtonText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  endForm: {
    gap: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 19,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 6,
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  moodButton: {
    width: '30%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  moodButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  cancelButtonText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalScroll: {
    padding: 20,
    paddingBottom: 40,
  },
});
