import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { SpreadCardsDisplay } from '../../components/shuffle/SpreadCardsDisplay';
import { CanVisual, type CanVisualKind } from '../../components/cans/CanVisual';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import { localDateStringFromISO } from '../../lib/date';
import { fetchTurnById } from '../../lib/divination';
import { getErrorMessage } from '../../lib/errors';
import type { LanguageCode } from '../../lib/i18n';
import { firstSentence } from '../../lib/text';
import { fetchTimeCan, markTimeCanOpened, timeCanStatus } from '../../lib/timeCans';
import { colors, fonts, shadows } from '../../lib/theme';
import type { ResolvedDivinationTurn, TimeCan } from '../../lib/types';

const POP_MS = 220;

export default function TimeCanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading: authLoading } = useAuth();
  const { t } = useTranslation();

  const [can, setCan] = useState<TimeCan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justOpened, setJustOpened] = useState(false);

  const popScale = useSharedValue(1);
  const popRotate = useSharedValue(0);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    fetchTimeCan(id)
      .then(setCan)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }, [id]);

  if (authLoading) return null;
  if (!session) return <Redirect href="/(auth)/sign-in" />;

  const status = can ? timeCanStatus(can) : null;

  const onOpen = async () => {
    if (!can) return;
    setIsOpening(true);
    setError(null);
    try {
      // 打开的一瞬间只用一次很轻的"跳一下"当反馈——不做拉环/开盖的完整分镜，
      // 那一套完整仪式感留给 Today 页专属的"今日开罐"
      popScale.value = withSequence(
        withTiming(1.1, { duration: POP_MS * 0.45, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: POP_MS * 0.55, easing: Easing.out(Easing.quad) })
      );
      popRotate.value = withSequence(
        withTiming(-5, { duration: POP_MS * 0.45, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: POP_MS * 0.55, easing: Easing.out(Easing.quad) })
      );
      const updated = await markTimeCanOpened(can.id);
      setCan(updated);
      setJustOpened(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsOpening(false);
    }
  };

  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.value }, { rotate: `${popRotate.value}deg` }],
  }));

  return (
    <SkyBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>

        {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {can && status ? (
          <View style={styles.body}>
            <Animated.View style={popStyle}>
              <CanVisual kind={can.can_style as CanVisualKind} size={120} />
            </Animated.View>
            <Text style={styles.label}>{can.label}</Text>

            {status === 'sealed' ? (
              <>
                <Text style={styles.hint}>{t('timeCapsule.detail.sealedTitle')}</Text>
                <Text style={styles.subHint}>
                  {t('timeCapsule.detail.sealedHint', { date: localDateStringFromISO(can.open_at) })}
                </Text>
              </>
            ) : status === 'ready' ? (
              <>
                <Text style={styles.hint}>
                  {t('timeCapsule.detail.readyTitle', {
                    days: Math.max(0, Math.floor((Date.now() - new Date(can.sealed_at).getTime()) / 86400000)),
                  })}
                </Text>
                <Pressable style={styles.primaryButton} onPress={onOpen} disabled={isOpening}>
                  {isOpening ? (
                    <ActivityIndicator color={colors.textOnPrimary} />
                  ) : (
                    <Text style={styles.primaryButtonText}>{t('timeCapsule.detail.openButton')}</Text>
                  )}
                </Pressable>
              </>
            ) : (
              <Animated.View entering={justOpened ? FadeIn.duration(360) : undefined} style={styles.contentWrap}>
                <ContentCard can={can} />
              </Animated.View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SkyBackground>
  );
}

function ContentCard({ can }: { can: TimeCan }) {
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;

  if (can.content.type === 'text') {
    return (
      <View style={styles.contentCard}>
        <Text style={styles.contentText}>{can.content.text}</Text>
      </View>
    );
  }

  if (can.content.type === 'tarot') {
    return <TarotContentCard turnId={can.content.turnId} language={language} />;
  }

  return (
    <View style={styles.contentCard}>
      <Text style={styles.comingSoon}>{t('timeCapsule.detail.contentComingSoon')}</Text>
    </View>
  );
}

function TarotContentCard({ turnId, language }: { turnId: string; language: LanguageCode }) {
  const [turn, setTurn] = useState<ResolvedDivinationTurn | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    fetchTurnById(turnId, language)
      .then(setTurn)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }, [turnId, language]);

  if (isLoading) return <ActivityIndicator color={colors.primary} />;
  if (error) return <Text style={styles.error}>{error}</Text>;
  if (!turn) return null;

  return (
    <View style={styles.contentCard}>
      <Text style={styles.tarotQuestion}>Q：{turn.question}</Text>
      <SpreadCardsDisplay cards={turn.resolvedCards} cardName={(c) => localizedCardName(c.card, language)} />
      <Text style={styles.tarotSummary}>{firstSentence(turn.interpretation)}</Text>
      <Text style={styles.contentText}>{turn.interpretation}</Text>
    </View>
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
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  body: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 20,
  },
  label: {
    fontSize: 20,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  hint: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  subHint: {
    fontSize: 13,
    color: colors.textMuted,
  },
  primaryButton: {
    backgroundColor: colors.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontFamily: fonts.decorative,
  },
  contentWrap: {
    width: '100%',
  },
  contentCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    marginTop: 8,
    gap: 14,
    ...shadows.soft,
  },
  contentText: {
    fontSize: 16,
    lineHeight: 26,
    color: colors.textPrimary,
    fontFamily: fonts.handwritten,
  },
  comingSoon: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  tarotQuestion: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  tarotSummary: {
    fontSize: 18,
    lineHeight: 27,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
});
