import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { DailyCanRitual } from '../../components/cans/DailyCanRitual';
import { FortuneResult } from '../../components/fortune/FortuneResult';
import { TRAY_BOTTOM_MARGIN, TRAY_HEIGHT } from '../../components/decor/RitualTray';
import { SettingsIcon } from '../../components/decor/SettingsIcon';
import { SkyBackground } from '../../components/decor/SkyBackground';
import {
  deleteOldFortunes,
  drawDailyFortune,
  fetchTodayFortune,
  regenerateFortuneDetail,
} from '../../lib/dailyFortune';
import { getErrorMessage } from '../../lib/errors';
import type { LanguageCode } from '../../lib/i18n';
import { colors, fonts } from '../../lib/theme';
import type { DailyFortuneWithCard } from '../../lib/types';

export default function HomeScreen() {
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

  const loadTodayFortune = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await deleteOldFortunes();
      const existing = await fetchTodayFortune();
      setFortune(existing);
      if (existing) setRitualDone(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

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
    setError(null);
    try {
      const drawn = await drawDailyFortune(language);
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
            <FortuneResult fortune={fortune} language={language} isRelocalizing={isRelocalizing} />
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
  placeholder: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
});
