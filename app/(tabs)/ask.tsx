import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CardShuffleAndPick } from '../../components/shuffle/CardShuffleAndPick';
import { SpreadCardsDisplay } from '../../components/shuffle/SpreadCardsDisplay';
import { CustomSpreadBuilder } from '../../components/spreads/CustomSpreadBuilder';
import { SpreadPicker } from '../../components/spreads/SpreadPicker';
import { RitualSteps } from '../../components/decor/RitualSteps';
import { TRAY_BOTTOM_MARGIN, TRAY_HEIGHT } from '../../components/decor/RitualTray';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { MoodIcon } from '../../components/MoodIcon';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import { fetchCustomSpreads } from '../../lib/customSpreads';
import {
  commitTurn,
  endSession,
  fetchActiveSession,
  fetchSessionTurns,
  prepareContextTurn,
  prepareTurn,
  regenerateTurnInterpretation,
  startSession,
  type PreparedTurn,
} from '../../lib/divination';
import { pickRandomExampleQuestions } from '../../lib/exampleQuestions';
import { getErrorMessage } from '../../lib/errors';
import { fetchPastSessions, type PastSessionSummary } from '../../lib/history';
import type { LanguageCode } from '../../lib/i18n';
import { MOODS, moodLabel, type MoodId } from '../../lib/moods';
import { resolveSpread, type CustomSpread, type SelectedSpread } from '../../lib/spreads';
import { firstSentence } from '../../lib/text';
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
  const insets = useSafeAreaInsets();
  const trayClearance = insets.bottom + TRAY_BOTTOM_MARGIN + TRAY_HEIGHT + 16;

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
  const [contextText, setContextText] = useState('');
  const [isAddingContext, setIsAddingContext] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isEnding, setIsEnding] = useState(false);
  const [endMood, setEndMood] = useState<MoodId | null>(null);
  const [reflection, setReflection] = useState('');
  const [decision, setDecision] = useState('');
  const [isSavingEnd, setIsSavingEnd] = useState(false);
  const [pastSessions, setPastSessions] = useState<PastSessionSummary[]>([]);

  // 只有第一问需要选牌阵；null 表示还没选定，这时候显示选牌阵的界面而不是问题输入框
  const [confirmedSpread, setConfirmedSpread] = useState<SelectedSpread | null>(null);
  const [customSpreads, setCustomSpreads] = useState<CustomSpread[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);

  // 灵感问题：本地随机抽取，不调用网络；点一条就填进输入框，输入框里已有内容时先确认再替换
  const [exampleQuestions, setExampleQuestions] = useState<string[]>(() => pickRandomExampleQuestions(language));
  const [pendingExample, setPendingExample] = useState<string | null>(null);
  const refreshExamples = () => setExampleQuestions(pickRandomExampleQuestions(language));
  const onPickExample = (q: string) => {
    if (question.trim().length > 0) {
      setPendingExample(q);
    } else {
      setQuestion(q);
    }
  };

  // 小占卜师在用户开始输入时轻微浮起、缩放一点点，作为一个很轻的存在感反馈
  const oracleScale = useSharedValue(1);
  const onQuestionFocus = () => {
    oracleScale.value = withSpring(1.04, { damping: 12, stiffness: 160 });
  };
  const onQuestionBlur = () => {
    oracleScale.value = withSpring(1, { damping: 12, stiffness: 160 });
  };
  const oracleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: oracleScale.value }, { translateY: (oracleScale.value - 1) * -30 }],
  }));

  const load = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const active = await fetchActiveSession(userId);
      setSession(active);
      setTurns(active ? await fetchSessionTurns(active.id, language) : []);
      setPastSessions(await fetchPastSessions(userId, language));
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

  // "补充情况"：不重新抽牌，用本轮第一次的同一组牌，结合用户补充的真实处境重新细读
  const onAddContext = async () => {
    const text = contextText.trim();
    const baseTurn = turns[0];
    if (!text || !baseTurn || isAddingContext) return;
    setIsAddingContext(true);
    setError(null);
    try {
      const result = await prepareContextTurn(baseTurn, text, turns, language);
      setPendingQuestion(baseTurn.question);
      setPrepared(result);
      setContextText('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsAddingContext(false);
    }
  };

  const onAsk = async () => {
    const spreadForThisTurn = confirmedSpread;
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
      if (userId) setPastSessions(await fetchPastSessions(userId, language));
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
                {c.label} · <Text style={styles.breakdownItemName}>{localizedCardName(c.card, language)}</Text>
                <Text style={styles.breakdownItemSuffix}>
                  {c.isReversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}
                </Text>
              </Text>
              <Text style={styles.breakdownItemText}>{text}</Text>
            </View>
          );
        })}
        <Text style={styles.breakdownOverallTitle}>{t('spreads.overallReading')}</Text>
      </View>
    );
  };

  const renderContextHeader = (context: string) => (
    <View style={styles.contextHeader}>
      <Text style={styles.contextLabel}>{t('ask.context.label')}</Text>
      <Text style={styles.contextQuote}>{context}</Text>
    </View>
  );

  // 牌阵展示和详细解读之间加一句"总结区"——先给一个情绪落点，
  // 再展开逐位置解读，读起来像"收到一句话"而不是直接扎进一整篇说明书
  const renderSummary = (interpretation: string) => {
    const summary = firstSentence(interpretation);
    if (!summary) return null;
    return (
      <View style={styles.summaryBlock}>
        <Text style={styles.summaryLead}>{t('spreads.summaryLead')}</Text>
        <Text style={styles.summaryText}>{summary}</Text>
      </View>
    );
  };

  return (
    <SkyBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      {isAnimating ? (
        <Animated.View key="animating" entering={FadeIn.duration(380)} style={styles.animatingScreen}>
          <Text style={[styles.title, styles.animatingTitle]}>{t('ask.title')}</Text>
          <Text style={styles.pendingQuestion}>Q：{pendingQuestion}</Text>
          <CardShuffleAndPick positions={pendingPositions} prepared={prepared} onRevealEnd={onRevealEnd} />
        </Animated.View>
      ) : (
      <Animated.ScrollView
        key="normal"
        entering={FadeIn.duration(380)}
        contentContainerStyle={[styles.container, { paddingBottom: trayClearance }]}
      >
        <Text style={styles.title}>{t('ask.title')}</Text>

        {turns.map((turn) => (
          <Animated.View key={turn.id} entering={FadeInUp.duration(450)} style={styles.turnCard}>
            {/* 补充情况后的细读：牌就是上面第一次那几张，不再重复摆一遍牌面，开头换成用户补充的原话 */}
            {turn.user_context ? (
              renderContextHeader(turn.user_context)
            ) : (
              <>
                <Text style={styles.question}>Q：{turn.question}</Text>
                {turn.resolvedCards.length > 1 ? <Text style={styles.spreadName}>{turn.spreadName}</Text> : null}
                <SpreadCardsDisplay
                  cards={turn.resolvedCards}
                  cardName={(c) => localizedCardName(c.card, language)}
                />
              </>
            )}
            {renderSummary(turn.interpretation)}
            <Animated.View entering={FadeInUp.duration(500)}>
              {renderBreakdown(turn.resolvedCards, turn.position_interpretations)}
              <Text style={styles.interpretation}>{turn.interpretation}</Text>
            </Animated.View>
            <Pressable
              style={styles.sealRow}
              onPress={() =>
                router.push({
                  pathname: '/collection/create',
                  params: { contentType: 'tarot', turnId: turn.id },
                })
              }
            >
              <Text style={styles.sealPrompt}>{t('ask.sealPrompt')}</Text>
              <Text style={styles.sealCta}>{t('ask.sealCta')}</Text>
            </Pressable>
          </Animated.View>
        ))}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {prepared ? (
          <Animated.View key="reviewTurn" entering={FadeInUp.duration(420)} style={[styles.turnCard, styles.reviewCard]}>
            {isFirstQuestion ? (
              <View style={styles.reviewStepsRow}>
                <RitualSteps current={3} />
              </View>
            ) : null}
            {prepared.userContext ? (
              renderContextHeader(prepared.userContext)
            ) : (
              <>
                <Text style={styles.question}>Q：{pendingQuestion}</Text>
                {previewCards.length > 1 ? <Text style={styles.spreadName}>{prepared.spreadName}</Text> : null}
                <SpreadCardsDisplay cards={previewCards} cardName={(c) => localizedCardName(c.card, language)} />
              </>
            )}
            {renderSummary(prepared.interpretation)}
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
              {MOODS.map((mood) => {
                const isSelected = endMood === mood.id;
                return (
                  <Pressable
                    key={mood.id}
                    style={[styles.moodButton, isSelected && styles.moodButtonSelected]}
                    onPress={() => setEndMood(isSelected ? null : mood.id)}
                  >
                    <MoodIcon id={mood.id} size={64} />
                    {isSelected ? (
                      <Animated.Text entering={FadeIn.duration(160)} style={styles.moodButtonLabel}>
                        {moodLabel(mood, language)}
                      </Animated.Text>
                    ) : null}
                  </Pressable>
                );
              })}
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
            <SpreadPicker
              customSpreads={customSpreads}
              onSelect={setConfirmedSpread}
              onCreateCustom={() => setShowBuilder(true)}
            />

            {pastSessions.length > 0 ? (
              <View style={styles.pastSection}>
                <Text style={styles.pastSectionTitle}>{t('ask.pastQuestions.title')}</Text>
                {pastSessions.map((s, i) => (
                  <Pressable
                    key={s.id}
                    style={[styles.pastRow, i === pastSessions.length - 1 && styles.pastRowLast]}
                    onPress={() => router.push(`/session/${s.id}`)}
                  >
                    <View style={styles.pastRowMain}>
                      <Text style={styles.pastQuestion} numberOfLines={1}>
                        {s.firstQuestion}
                      </Text>
                      <Text style={styles.pastMeta}>
                        {s.date} · {s.spreadName}
                        {s.turnCount > 1 ? ` · ${t('ask.pastQuestions.turnCount', { count: s.turnCount - 1 })}` : ''}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </Animated.View>
        ) : isFirstQuestion ? (
          <Animated.View key="askForm" entering={FadeIn.duration(380)} style={styles.askForm}>
            <RitualSteps current={0} />
            {confirmedResolved ? (
              <View style={styles.selectedSpreadRow}>
                <Text style={styles.selectedSpreadText}>
                  {t('spreads.selected')}：{confirmedResolved.name}
                </Text>
                <Pressable onPress={() => setConfirmedSpread(null)}>
                  <Text style={styles.changeSpreadText}>{t('spreads.change')}</Text>
                </Pressable>
              </View>
            ) : null}

            {/* 占卜师站在输入框后面，像从纸后面探出身子。要造出"从后面出来"的感觉，
                靠的是负 margin 让它叠进输入框上沿，输入框在 DOM 里排在后面、
                底色不透明，自然会盖住占卜师身形的下半截 */}
            <Text style={styles.oracleTagline}>{t('ask.oracleTagline')}</Text>
            <Animated.View style={[styles.oracleImageWrap, oracleAnimatedStyle]}>
              <Image
                source={require('../../assets/illustrations/fortune-teller.png')}
                style={styles.oracleImage}
                resizeMode="contain"
              />
            </Animated.View>

            <TextInput
              style={styles.textArea}
              placeholder={t('ask.questionPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              value={question}
              onChangeText={setQuestion}
              onFocus={onQuestionFocus}
              onBlur={onQuestionBlur}
            />

            <View style={styles.examplesBlock}>
              <View style={styles.examplesHeaderRow}>
                <Text style={styles.examplesTitle}>{t('ask.examples.title')}</Text>
                <Pressable onPress={refreshExamples} hitSlop={8}>
                  <Text style={styles.examplesShuffle}>{t('ask.examples.shuffle')}</Text>
                </Pressable>
              </View>
              {exampleQuestions.map((q, i) => (
                <Pressable
                  key={i}
                  style={({ pressed }) => [styles.exampleChip, pressed && styles.exampleChipPressed]}
                  onPress={() => onPickExample(q)}
                >
                  <Text style={styles.exampleChipText} numberOfLines={2}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={[styles.primaryButton, (!question.trim() || isAsking) && styles.buttonDisabled]}
              onPress={onAsk}
              disabled={!question.trim() || isAsking}
            >
              {isAsking ? (
                <ActivityIndicator color={colors.textOnPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>{t('ask.submitFirst')}</Text>
              )}
            </Pressable>
            <Text style={styles.questionHint}>{t('ask.questionHint')}</Text>
          </Animated.View>
        ) : (
          // 看完第一次解读之后：不再"再抽一张追问"，而是请用户补充真实处境，用同一组牌重新细读
          <Animated.View key="contextForm" entering={FadeIn.duration(380)} style={[styles.askForm, styles.askFormFollowUp]}>
            <View style={styles.contextIntro}>
              <Text style={styles.followUpTitle}>{t('ask.context.title')}</Text>
              <Text style={styles.contextHint}>{t('ask.context.hint')}</Text>
            </View>
            <TextInput
              style={[styles.textArea, styles.contextTextArea]}
              placeholder={t('ask.context.placeholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              value={contextText}
              onChangeText={setContextText}
              editable={!isAddingContext}
            />
            <Pressable
              style={[styles.primaryButton, (!contextText.trim() || isAddingContext) && styles.buttonDisabled]}
              onPress={onAddContext}
              disabled={!contextText.trim() || isAddingContext}
            >
              {isAddingContext ? (
                <ActivityIndicator color={colors.textOnPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>{t('ask.context.submit')}</Text>
              )}
            </Pressable>
            {isAddingContext ? <Text style={styles.questionHint}>{t('ask.context.loading')}</Text> : null}

            <Pressable style={styles.endButton} onPress={() => setIsEnding(true)}>
              <Text style={styles.endButtonText}>{t('ask.endSession')}</Text>
            </Pressable>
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
        visible={pendingExample !== null}
        title={t('ask.examples.overwriteTitle')}
        message={t('ask.examples.overwriteMessage')}
        cancelLabel={t('ask.examples.overwriteCancel')}
        confirmLabel={t('ask.examples.overwriteConfirm')}
        onCancel={() => setPendingExample(null)}
        onConfirm={() => {
          if (pendingExample) setQuestion(pendingExample);
          setPendingExample(null);
        }}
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
    gap: 2,
    marginTop: 32,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 18,
  },
  // "档案" 感的标题：字号跟正文标题拉开一档，字距略松，像一份记录的抬头，
  // 而不是又一个跟别处一样的 section 标题
  pastSectionTitle: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  pastRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  pastRowLast: {
    borderBottomWidth: 0,
  },
  pastRowMain: {
    gap: 4,
  },
  // 问题本身是这一行的主角，用装饰字体+更大字号；日期/牌阵/追问次数退到更小更淡的辅助信息
  pastQuestion: {
    fontSize: 16,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  pastMeta: {
    fontSize: 11.5,
    color: colors.textMuted,
  },
  title: {
    fontSize: 26,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  // 暖白色柔和面片代替之前那块浅紫色描边容器——用阴影而不是描边做区隔，
  // 减少"内容被装进一个紫色框"的感觉
  turnCard: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    backgroundColor: colors.surface,
    ...shadows.soft,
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
  // "封存这次占卜"：不抢正文，安静地留在结果最后一行
  sealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  sealPrompt: {
    fontSize: 12.5,
    color: colors.textMuted,
    flex: 1,
  },
  sealCta: {
    fontSize: 13,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
  },
  // "一句话总结"：先给一个情绪落点，字号比正文大、比牌名更有分量，
  // 留白也更松，读起来像"一封信的开头"，跟下面逐条展开的正文拉开层级
  summaryBlock: {
    gap: 4,
    paddingVertical: 4,
  },
  summaryLead: {
    fontSize: 12,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  summaryText: {
    fontSize: 19,
    lineHeight: 28,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  breakdown: {
    gap: 10,
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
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
    color: colors.textSecondary,
  },
  breakdownItemName: {
    color: colors.textPrimary,
  },
  breakdownItemSuffix: {
    color: colors.primary,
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
  // 待确认保存的结果不再用一圈紫色描边框起来强调"这是个特殊容器"——
  // 换成比常规 turnCard 稍重一档的悬浮阴影，靠"浮得更高"而不是"边框更粗"来表达它还未落定
  reviewCard: {
    ...shadows.card,
  },
  // 从抽牌进入解读、一直到底部出现保存操作，这段进度条应该是同一条、不消失——
  // 只是现在挪到了结果卡片顶部，跟着卡片一起滚动，不强求悬浮在屏幕顶部
  reviewStepsRow: {
    marginBottom: 2,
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
  // 追问是延续，不是重新开始——用一条很轻的分隔线跟上面的解读拉开，
  // 而不是完整进度条那种"新的一轮开始了"的感觉
  askFormFollowUp: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 20,
  },
  // 负 margin 把占卜师的下半截叠进输入框里——输入框排在后面、底色不透明，
  // 视觉上就成了"从输入框后面探出身子"，而不是简单地摆在上方。
  // scale/translateY 的浮动动画套在这层 wrap 上，Image 本身只负责尺寸
  oracleImageWrap: {
    alignSelf: 'center',
    marginBottom: -42,
  },
  oracleImage: {
    width: 104,
    height: 139,
  },
  oracleTagline: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    textAlign: 'center',
  },
  followUpTitle: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
  },
  contextIntro: {
    gap: 4,
  },
  contextHint: {
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.textMuted,
  },
  contextTextArea: {
    minHeight: 120,
  },
  // 细读结果卡片的开头：用户补充的原话，像一段引用，左边一道很淡的薰衣草竖线
  contextHeader: {
    gap: 4,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: colors.primaryLight,
  },
  contextLabel: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  contextQuote: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  // 灵感问题：极轻的奶油色小卡片，不做成主按钮的样子——左对齐文字、低对比度底色、
  // 只在按下时给一点点反馈
  examplesBlock: {
    gap: 8,
    marginTop: -6,
  },
  examplesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  examplesTitle: {
    fontSize: 12.5,
    color: colors.textMuted,
  },
  examplesShuffle: {
    fontSize: 12.5,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
  },
  exampleChip: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  exampleChipPressed: {
    backgroundColor: colors.surfaceTint,
  },
  exampleChipText: {
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'left',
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
  // 不再用一圈硬描边框住输入区——换成偏暖的浅色底 + 极轻投影，
  // 更像一张摊开可以写字的纸，而不是标准表单输入框
  textArea: {
    minHeight: 90,
    borderRadius: 18,
    padding: 14,
    fontSize: 15,
    color: colors.textPrimary,
    textAlignVertical: 'top',
    backgroundColor: colors.surfaceWarm,
    ...shadows.soft,
  },
  questionHint: {
    fontSize: 12.5,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: -4,
  },
  primaryButton: {
    backgroundColor: colors.primaryDark,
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
    borderTopColor: colors.borderSubtle,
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
  moodButtonLabel: {
    fontSize: 11.5,
    color: colors.primaryDark,
    marginTop: 2,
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
    backgroundColor: 'rgba(75,68,92,0.35)',
    justifyContent: 'flex-end',
  },
  modalScroll: {
    padding: 20,
    paddingBottom: 40,
  },
});
