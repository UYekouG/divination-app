import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { TarotCardImage } from '../../components/TarotCardImage';
import { DailyCanRitual } from '../../components/cans/DailyCanRitual';
import { TRAY_BOTTOM_MARGIN, TRAY_HEIGHT } from '../../components/decor/RitualTray';
import { SettingsIcon } from '../../components/decor/SettingsIcon';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { useAuth } from '../../contexts/AuthContext';
import { localizedCardName } from '../../lib/cardLocale';
import {
  deleteOldFortunes,
  drawDailyFortune,
  fetchTodayFortune,
  regenerateFortuneDetail,
} from '../../lib/dailyFortune';
import { getErrorMessage } from '../../lib/errors';
import type { LanguageCode } from '../../lib/i18n';
import { hexForLuckyColor, localizedLuckyColorName } from '../../lib/luckyColors';
import { buildCardMap, fetchAllTarotCards } from '../../lib/tarot';
import { getTarotImage } from '../../lib/tarotImages';
import { colors, fonts, shadows } from '../../lib/theme';
import type { DailyFortuneWithCard, TarotCard } from '../../lib/types';

// 标签用白字压在色块上，颜色得挑饱和度够深的那一档，浅色调白字压不住会糊掉
const DETAIL_CATEGORIES: { key: 'love' | 'wealth' | 'career' | 'health' | 'study'; accent: string }[] = [
  { key: 'love', accent: colors.accentRose },
  { key: 'wealth', accent: colors.accentGoldDeep },
  { key: 'career', accent: colors.accentBlueDeep },
  { key: 'health', accent: colors.accentGreenDeep },
  { key: 'study', accent: colors.primaryDark },
];

export default function HomeScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;
  const insets = useSafeAreaInsets();
  const trayClearance = insets.bottom + TRAY_BOTTOM_MARGIN + TRAY_HEIGHT + 16;

  const [fortune, setFortune] = useState<DailyFortuneWithCard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // 今天已经开过罐了吗——刚进页面发现今天已经抽过，直接跳过仪式看结果；
  // 还没抽过就先假，让开罐仪式接管画面，仪式播完（用户真的看到了翻出来的牌）才置真
  const [ritualDone, setRitualDone] = useState(false);
  const [isRelocalizing, setIsRelocalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 各领域辅助牌只存了 id，展示牌名时需要整副牌的资料；只有今天的运势带辅助牌时才去取
  const [cardMap, setCardMap] = useState<Map<string, TarotCard> | null>(null);
  const hasDomainCards = Boolean(fortune?.detail?.domainCards);

  useEffect(() => {
    if (!hasDomainCards || cardMap) return;
    fetchAllTarotCards()
      .then((cards) => setCardMap(buildCardMap(cards)))
      .catch(() => {
        // 拿不到牌名就只是不显示辅助牌标签，文字解读照常展示
      });
  }, [hasDomainCards, cardMap]);

  const loadTodayFortune = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      await deleteOldFortunes(userId);
      const existing = await fetchTodayFortune(userId);
      setFortune(existing);
      if (existing) setRitualDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadTodayFortune();
    }, [loadTodayFortune])
  );

  // 牌不变，但如果这段文字解读是用另一种语言生成的，切换语言后自动重新生成一份
  useEffect(() => {
    if (!fortune || !ritualDone || fortune.detail?.language === language) return;
    let cancelled = false;
    setIsRelocalizing(true);
    regenerateFortuneDetail(fortune, language)
      .then((updated) => {
        if (!cancelled) setFortune(updated);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setIsRelocalizing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fortune, language, ritualDone]);

  // 拉环拉下去的那一刻调用——罐子那边的开罐动作已经自己在播了，这里只管把真正的抽牌请求发出去
  const onPullTab = async () => {
    if (!userId) return;
    setError(null);
    try {
      const drawn = await drawDailyFortune(userId, language);
      setFortune(drawn);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <SkyBackground>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: trayClearance }]}>
        <View style={styles.header}>
          <Pressable style={styles.settingsButton} onPress={() => router.push('/settings')} hitSlop={8}>
            <SettingsIcon size={26} color={colors.textSecondary} />
          </Pressable>
          <Text style={styles.title}>{t('home.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {isLoading ? (
          <Animated.View entering={FadeIn.duration(300)}>
            <ActivityIndicator color={colors.primary} />
          </Animated.View>
        ) : !ritualDone ? (
          <Animated.View entering={FadeIn.duration(380)} style={styles.card}>
            <Text style={styles.placeholder}>{t('home.drawPrompt')}</Text>
            <DailyCanRitual
              cardId={fortune?.card.id ?? null}
              isReversed={fortune?.is_reversed}
              hasError={Boolean(error)}
              onPullTab={onPullTab}
              onComplete={() => setRitualDone(true)}
            />
          </Animated.View>
        ) : fortune ? (
          <Animated.View entering={FadeInUp.duration(450)} style={styles.card}>
            <TarotCardImage
              cardId={fortune.card.id}
              cardName={localizedCardName(fortune.card, language)}
              isReversed={fortune.is_reversed}
            />
            <Text style={styles.cardName}>
              {localizedCardName(fortune.card, language)}
              {fortune.is_reversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}
            </Text>
            {isRelocalizing ? (
              <View style={styles.relocalizingRow}>
                <ActivityIndicator size="small" color={colors.primaryDark} />
                <Text style={styles.relocalizingText}>{t('common.updating')}</Text>
              </View>
            ) : null}
            {/* 氛围短语是 AI 单独写的一句意象，不再截取下面段落的第一句——两者内容不重复；旧记录没有就不显示 */}
            {fortune.detail?.mood ? (
              <View style={styles.moodBlock}>
                <Text style={styles.moodLead}>{t('home.moodLead')}</Text>
                <Text style={styles.moodText}>{fortune.detail.mood}</Text>
              </View>
            ) : null}
            <Text style={styles.interpretation}>{fortune.detail?.overall ?? fortune.interpretation}</Text>

            {fortune.detail ? (
              <>
                <View style={styles.detailGrid}>
                  {DETAIL_CATEGORIES.map((cat, i) => {
                    const domain = fortune.detail?.domainCards?.[cat.key];
                    const domainCard = domain ? cardMap?.get(domain.cardId) : undefined;
                    const domainImage = domain ? getTarotImage(domain.cardId) : undefined;
                    return (
                      <Animated.View
                        key={cat.key}
                        entering={FadeInUp.duration(400).delay(150 + i * 70)}
                        style={styles.detailRow}
                      >
                        <View style={styles.detailHeader}>
                          <View style={[styles.detailLabelChip, { backgroundColor: cat.accent }]}>
                            <Text style={styles.detailLabelText}>{t(`home.categories.${cat.key}`)}</Text>
                          </View>
                          {domain && domainCard ? (
                            <View style={styles.domainCardTag}>
                              {domainImage ? (
                                <Image
                                  source={domainImage}
                                  style={[styles.domainCardThumb, domain.isReversed && styles.domainCardReversed]}
                                  resizeMode="cover"
                                />
                              ) : null}
                              <Text style={styles.domainCardName} numberOfLines={1}>
                                {localizedCardName(domainCard, language)}
                                <Text style={styles.domainCardSuffix}>
                                  {domain.isReversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}
                                </Text>
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.detailText}>{fortune.detail![cat.key]}</Text>
                      </Animated.View>
                    );
                  })}
                </View>

                <Animated.View
                  entering={FadeInUp.duration(400).delay(150 + DETAIL_CATEGORIES.length * 70)}
                  style={styles.luckyRow}
                >
                  <View style={styles.luckyChip}>
                    <View
                      style={[styles.colorDot, { backgroundColor: hexForLuckyColor(fortune.detail.luckyColor) }]}
                    />
                    <Text style={styles.luckyLabel}>{t('home.luckyColor')}</Text>
                    <Text style={styles.luckyValue}>
                      {localizedLuckyColorName(fortune.detail.luckyColor, language)}
                    </Text>
                  </View>
                  <View style={styles.luckyChip}>
                    <Text style={styles.luckyLabel}>{t('home.luckyNumber')}</Text>
                    <Text style={styles.luckyNumber}>{fortune.detail.luckyNumber}</Text>
                  </View>
                </Animated.View>
              </>
            ) : null}
          </Animated.View>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 24,
    gap: 22,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsButton: {
    width: 36,
  },
  headerSpacer: {
    width: 36,
  },
  title: {
    flex: 1,
    fontSize: 26,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  // 不再用一整块浅紫色面板把内容框起来——让牌面和文字直接落在奶油色背景上，
  // 只留必要的间距，视觉上更轻、更不"卡片感"
  card: {
    width: '100%',
    maxWidth: 340,
    paddingVertical: 8,
    gap: 16,
    alignItems: 'center',
  },
  cardName: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    marginTop: 4,
  },
  interpretation: {
    fontSize: 15,
    lineHeight: 25,
    textAlign: 'center',
    color: colors.textPrimary,
    marginTop: 4,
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
  moodBlock: {
    gap: 4,
    alignItems: 'center',
    marginTop: -4,
  },
  moodLead: {
    fontSize: 12,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  moodText: {
    fontSize: 18,
    lineHeight: 26,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    textAlign: 'center',
  },
  detailGrid: {
    width: '100%',
    gap: 14,
    marginTop: 6,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  detailRow: {
    gap: 6,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  domainCardTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  domainCardThumb: {
    width: 18,
    height: 25,
    borderRadius: 3,
  },
  domainCardReversed: {
    transform: [{ rotate: '180deg' }],
  },
  domainCardName: {
    fontSize: 12,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  domainCardSuffix: {
    color: colors.primary,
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
    lineHeight: 21,
    color: colors.textPrimary,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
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
    ...shadows.soft,
  },
  // 色板里有奶油白、月光银这类很浅的颜色，加一圈极淡的描边，落在浅色底上也看得见
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(75,68,92,0.12)',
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
  placeholder: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
});
