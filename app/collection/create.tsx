import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CanVisual, type CanVisualKind } from '../../components/cans/CanVisual';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import { localDateStringFromISO } from '../../lib/date';
import { fetchTurnById } from '../../lib/divination';
import { getErrorMessage } from '../../lib/errors';
import type { LanguageCode } from '../../lib/i18n';
import { firstSentence } from '../../lib/text';
import { createTimeCan } from '../../lib/timeCans';
import { colors, fonts, shadows } from '../../lib/theme';
import type { ResolvedDivinationTurn, TimeCanContentType } from '../../lib/types';

const CAN_STYLES: CanVisualKind[] = ['time-can-1', 'time-can-2', 'time-can-3', 'time-can-4', 'time-can-5'];
const LABEL_PRESETS = ['future', 'mood', 'memory', 'unforgettable', 'wish', 'reading', 'custom'] as const;
const CONTENT_TYPES: TimeCanContentType[] = ['text', 'photo', 'audio', 'video', 'tarot'];
// Phase 1 只有文字内容真正可用，其余几种先露出入口、标好"即将支持"
const AVAILABLE_CONTENT_TYPES: TimeCanContentType[] = ['text'];
const DURATION_PRESETS = ['d7', 'd30', 'm3', 'm6', 'y1', 'custom'] as const;
const DURATION_DAYS: Record<string, number> = { d7: 7, d30: 30, m3: 90, m6: 182, y1: 365 };

type LabelPreset = (typeof LABEL_PRESETS)[number];
type DurationPreset = (typeof DURATION_PRESETS)[number];

const STEP_COUNT = 5;

export default function CreateTimeCanScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;
  // 从结果页"封存这次占卜"进来时带着 turnId——这条流程的内容步骤直接锁定成这次占卜，
  // 不再走文字/图片/语音…那几个选项
  const params = useLocalSearchParams<{ contentType?: string; turnId?: string }>();
  const isTarotMode = Boolean(params.turnId);

  const [step, setStep] = useState(0);
  const [canStyle, setCanStyle] = useState<CanVisualKind>(CAN_STYLES[0]);
  const [labelPreset, setLabelPreset] = useState<LabelPreset>(isTarotMode ? 'reading' : 'future');
  const [customLabel, setCustomLabel] = useState('');
  const [contentType, setContentType] = useState<TimeCanContentType>('text');
  const [contentText, setContentText] = useState('');
  const [durationPreset, setDurationPreset] = useState<DurationPreset>('d30');
  const [customDays, setCustomDays] = useState(14);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [tarotTurn, setTarotTurn] = useState<ResolvedDivinationTurn | null>(null);
  const [isFetchingTurn, setIsFetchingTurn] = useState(isTarotMode);

  useEffect(() => {
    if (!params.turnId) return;
    setIsFetchingTurn(true);
    setError(null);
    fetchTurnById(params.turnId, language)
      .then(setTarotTurn)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setIsFetchingTurn(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.turnId]);

  const label = labelPreset === 'custom' ? customLabel.trim() : t(`timeCapsule.create.labelPresets.${labelPreset}`);
  const days = durationPreset === 'custom' ? customDays : DURATION_DAYS[durationPreset];
  const openAt = useMemo(() => new Date(Date.now() + days * 24 * 60 * 60 * 1000), [days]);

  const canGoNext =
    (step === 1 ? label.length > 0 : true) &&
    (step === 2 ? (isTarotMode ? Boolean(tarotTurn) : contentText.trim().length > 0) : true) &&
    (step === 3 ? days > 0 : true);

  const onNext = () => setStep((s) => Math.min(s + 1, STEP_COUNT - 1));
  const onBack = () => (step === 0 ? router.back() : setStep((s) => s - 1));

  const onSeal = async () => {
    if (!userId) return;
    if (isTarotMode && !tarotTurn) return;
    setIsSaving(true);
    setError(null);
    try {
      await createTimeCan(userId, {
        label,
        canStyle,
        contentType: isTarotMode ? 'tarot' : contentType,
        content: isTarotMode && tarotTurn ? { type: 'tarot', turnId: tarotTurn.id } : { type: 'text', text: contentText.trim() },
        openAt,
      });
      setDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  if (done) {
    return (
      <SkyBackground style={styles.centered}>
        <CanVisual kind={canStyle} size={96} />
        <Text style={styles.doneText}>{t('timeCapsule.create.done')}</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.replace('/collection')}>
          <Text style={styles.primaryButtonText}>{t('timeCapsule.title')}</Text>
        </Pressable>
      </SkyBackground>
    );
  }

  return (
    <SkyBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t('timeCapsule.create.title')}</Text>
        <View style={styles.stepsRow}>
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <View key={i} style={[styles.stepDot, i === step && styles.stepDotActive]} />
          ))}
        </View>

        {step === 0 ? (
          <View style={styles.stepBlock}>
            <Text style={styles.stepTitle}>{t('timeCapsule.create.stepStyle')}</Text>
            <View style={styles.styleGrid}>
              {CAN_STYLES.map((kind) => (
                <Pressable
                  key={kind}
                  style={[styles.styleTile, canStyle === kind && styles.styleTileSelected]}
                  onPress={() => setCanStyle(kind)}
                >
                  <CanVisual kind={kind} size={56} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {step === 1 ? (
          <View style={styles.stepBlock}>
            <Text style={styles.stepTitle}>{t('timeCapsule.create.stepLabel')}</Text>
            <View style={styles.chipRow}>
              {LABEL_PRESETS.map((preset) => (
                <Pressable
                  key={preset}
                  style={[styles.chip, labelPreset === preset && styles.chipSelected]}
                  onPress={() => setLabelPreset(preset)}
                >
                  <Text style={[styles.chipText, labelPreset === preset && styles.chipTextSelected]}>
                    {t(`timeCapsule.create.labelPresets.${preset}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {labelPreset === 'custom' ? (
              <TextInput
                style={styles.textInput}
                value={customLabel}
                onChangeText={setCustomLabel}
                placeholder={t('timeCapsule.create.customLabelPlaceholder')}
                placeholderTextColor={colors.textMuted}
              />
            ) : null}
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.stepBlock}>
            <Text style={styles.stepTitle}>{t('timeCapsule.create.stepContent')}</Text>
            {isTarotMode ? (
              isFetchingTurn ? (
                <ActivityIndicator color={colors.primary} />
              ) : tarotTurn ? (
                <View style={styles.tarotPreview}>
                  <Text style={styles.tarotPreviewQuestion} numberOfLines={2}>
                    Q：{tarotTurn.question}
                  </Text>
                  <Text style={styles.tarotPreviewCards} numberOfLines={1}>
                    {tarotTurn.resolvedCards.map((c) => localizedCardName(c.card, language)).join(' · ')}
                  </Text>
                  <Text style={styles.tarotPreviewText}>{firstSentence(tarotTurn.interpretation)}</Text>
                </View>
              ) : (
                <Text style={styles.error}>{error}</Text>
              )
            ) : (
              <>
                <View style={styles.chipRow}>
                  {CONTENT_TYPES.map((type) => {
                    const available = AVAILABLE_CONTENT_TYPES.includes(type);
                    return (
                      <Pressable
                        key={type}
                        disabled={!available}
                        style={[styles.chip, contentType === type && styles.chipSelected, !available && styles.chipDisabled]}
                        onPress={() => available && setContentType(type)}
                      >
                        <Text style={[styles.chipText, contentType === type && styles.chipTextSelected]}>
                          {t(`timeCapsule.create.contentTypes.${type}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {contentType === 'text' ? (
                  <TextInput
                    style={[styles.textInput, styles.textArea]}
                    value={contentText}
                    onChangeText={setContentText}
                    placeholder={t('timeCapsule.create.contentPlaceholder')}
                    placeholderTextColor={colors.textMuted}
                    multiline
                  />
                ) : (
                  <Text style={styles.comingSoon}>{t('timeCapsule.create.contentTypePlaceholder')}</Text>
                )}
              </>
            )}
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.stepBlock}>
            <Text style={styles.stepTitle}>{t('timeCapsule.create.stepTime')}</Text>
            <View style={styles.chipRow}>
              {DURATION_PRESETS.map((preset) => (
                <Pressable
                  key={preset}
                  style={[styles.chip, durationPreset === preset && styles.chipSelected]}
                  onPress={() => setDurationPreset(preset)}
                >
                  <Text style={[styles.chipText, durationPreset === preset && styles.chipTextSelected]}>
                    {t(`timeCapsule.create.durationPresets.${preset}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
            {durationPreset === 'custom' ? (
              <View style={styles.stepperRow}>
                <Pressable style={styles.stepperButton} onPress={() => setCustomDays((d) => Math.max(1, d - 1))}>
                  <Text style={styles.stepperButtonText}>–</Text>
                </Pressable>
                <Text style={styles.stepperValue}>{t('timeCapsule.create.customDaysLabel', { days: customDays })}</Text>
                <Pressable style={styles.stepperButton} onPress={() => setCustomDays((d) => d + 1)}>
                  <Text style={styles.stepperButtonText}>+</Text>
                </Pressable>
              </View>
            ) : null}
            <Text style={styles.openDateLabel}>
              {t('timeCapsule.create.openDateLabel', { date: localDateStringFromISO(openAt.toISOString()) })}
            </Text>
          </View>
        ) : null}

        {step === 4 ? (
          <View style={styles.stepBlock}>
            <Text style={styles.stepTitle}>{t('timeCapsule.create.stepConfirm')}</Text>
            <View style={styles.summaryCard}>
              <CanVisual kind={canStyle} size={72} />
              <Text style={styles.summaryLabel}>{label}</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>{t('timeCapsule.create.confirmSummaryContent')}</Text>
                <Text style={styles.summaryValue} numberOfLines={2}>
                  {isTarotMode && tarotTurn ? `Q：${tarotTurn.question}` : contentText}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>{t('timeCapsule.create.confirmSummaryOpen')}</Text>
                <Text style={styles.summaryValue}>{localDateStringFromISO(openAt.toISOString())}</Text>
              </View>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        ) : null}

        <View style={styles.navRow}>
          <Pressable style={styles.cancelButton} onPress={onBack}>
            <Text style={styles.cancelButtonText}>
              {step === 0 ? t('timeCapsule.create.cancel') : t('timeCapsule.create.back')}
            </Text>
          </Pressable>
          {step < STEP_COUNT - 1 ? (
            <Pressable
              style={[styles.primaryButton, styles.navPrimary, !canGoNext && styles.buttonDisabled]}
              onPress={onNext}
              disabled={!canGoNext}
            >
              <Text style={styles.primaryButtonText}>{t('timeCapsule.create.next')}</Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.primaryButton, styles.navPrimary, isSaving && styles.buttonDisabled]}
              onPress={onSeal}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color={colors.textOnPrimary} />
              ) : (
                <Text style={styles.primaryButtonText}>{t('timeCapsule.create.sealButton')}</Text>
              )}
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  title: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.borderSubtle,
  },
  stepDotActive: {
    backgroundColor: colors.primaryDark,
  },
  stepBlock: {
    gap: 14,
  },
  stepTitle: {
    fontSize: 16,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
  },
  styleTile: {
    width: 84,
    height: 84,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.soft,
  },
  styleTileSelected: {
    ...shadows.card,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.surfaceWarm,
  },
  chipSelected: {
    backgroundColor: colors.primaryLight,
  },
  chipDisabled: {
    opacity: 0.45,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  textInput: {
    borderRadius: 14,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  comingSoon: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.textMuted,
    paddingVertical: 20,
  },
  tarotPreview: {
    gap: 6,
    backgroundColor: colors.surfaceWarm,
    borderRadius: 16,
    padding: 16,
  },
  tarotPreviewQuestion: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  tarotPreviewCards: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  tarotPreviewText: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textPrimary,
    marginTop: 4,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    fontSize: 18,
    color: colors.primaryDark,
  },
  stepperValue: {
    fontSize: 15,
    color: colors.textPrimary,
    minWidth: 90,
    textAlign: 'center',
  },
  openDateLabel: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.textMuted,
  },
  summaryCard: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    ...shadows.soft,
  },
  summaryLabel: {
    fontSize: 18,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  summaryRow: {
    width: '100%',
    gap: 2,
  },
  summaryKey: {
    fontSize: 12,
    color: colors.textMuted,
  },
  summaryValue: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  navRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  cancelButtonText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: colors.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  navPrimary: {
    flex: 2,
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontFamily: fonts.decorative,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  doneText: {
    fontSize: 16,
    color: colors.textPrimary,
    fontFamily: fonts.decorative,
  },
});
