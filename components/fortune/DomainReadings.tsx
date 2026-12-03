import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';

import { colors, fonts, shadows } from '../../lib/theme';
import type { DailyFortuneDetail, FortuneDomain, FortuneDomainReading, FortuneDomainTone } from '../../lib/types';

// 标签用白字压在色块上，颜色得挑饱和度够深的那一档，浅色调白字压不住会糊掉
const DOMAINS: { key: FortuneDomain; accent: string }[] = [
  { key: 'love', accent: colors.accentRose },
  { key: 'wealth', accent: colors.accentGoldDeep },
  { key: 'career', accent: colors.accentBlueDeep },
  { key: 'health', accent: colors.accentGreenDeep },
  { key: 'study', accent: colors.primaryDark },
];

const TONE_STYLE: Record<FortuneDomainTone, { fg: string; bg: string }> = {
  focus: { fg: colors.primaryDark, bg: colors.primaryLight },
  flow: { fg: colors.accentGreenDeep, bg: colors.successBg },
  caution: { fg: '#B98A2E', bg: colors.warningBg },
  steady: { fg: colors.textSecondary, bg: colors.surfaceWarm },
};

function splitReading(value: FortuneDomainReading): { reading: string; tip: string } {
  return typeof value === 'string' ? { reading: value, tip: '' } : { reading: value.reading, tip: value.tip ?? '' };
}

// 五个领域不再一口气堆成五段长文：上面一排领域标签（小圆点是这个领域今天的基调），
// 下面只展开当前选中的那一个——基调、正文、"今天可以做"的小事分层排开
export function DomainReadings({ detail }: { detail: DailyFortuneDetail }) {
  const { t } = useTranslation();
  const tones = detail.tones;
  const [selected, setSelected] = useState<FortuneDomain>(
    () => DOMAINS.find((d) => tones?.[d.key] === 'focus')?.key ?? 'love'
  );

  const current = DOMAINS.find((d) => d.key === selected) ?? DOMAINS[0];
  const { reading, tip } = splitReading(detail[current.key]);
  const tone = tones?.[current.key];

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>{t('home.domainsTitle')}</Text>

      <View style={styles.tabRow}>
        {DOMAINS.map((d) => {
          const isSelected = d.key === selected;
          const dTone = tones?.[d.key];
          return (
            <Pressable
              key={d.key}
              onPress={() => setSelected(d.key)}
              style={[styles.tab, isSelected && { backgroundColor: d.accent }]}
              hitSlop={4}
            >
              <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>
                {t(`home.categories.${d.key}`)}
              </Text>
              {dTone ? (
                <View
                  style={[
                    styles.tabDot,
                    { backgroundColor: isSelected ? colors.textOnPrimary : TONE_STYLE[dTone].fg },
                  ]}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Animated.View key={current.key} entering={FadeIn.duration(260)} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.accentBar, { backgroundColor: current.accent }]} />
          <Text style={styles.cardTitle}>{t(`home.categories.${current.key}`)}</Text>
          {tone ? (
            <View style={[styles.tonePill, { backgroundColor: TONE_STYLE[tone].bg }]}>
              <Text style={[styles.toneText, { color: TONE_STYLE[tone].fg }]}>{t(`home.tones.${tone}`)}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.reading}>{reading}</Text>

        {tip ? (
          <View style={styles.tipBlock}>
            <Text style={styles.tipLabel}>{t('home.tipLabel')}</Text>
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    letterSpacing: 1,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  tabText: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
  },
  tabTextSelected: {
    color: colors.textOnPrimary,
  },
  tabDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    gap: 12,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accentBar: {
    width: 4,
    height: 16,
    borderRadius: 2,
  },
  cardTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  tonePill: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  toneText: {
    fontSize: 11.5,
    fontFamily: fonts.decorative,
  },
  reading: {
    fontSize: 14.5,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  // "今天可以做"单独拎出来，像便签上写着的一行小提醒，跟上面的正文拉开一档
  tipBlock: {
    gap: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  tipLabel: {
    fontSize: 11.5,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    letterSpacing: 0.5,
  },
  tipText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textPrimary,
  },
});
