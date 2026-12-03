import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { localizedCardName } from '../../lib/cardLocale';
import { hexForLuckyColor, localizedLuckyColorName } from '../../lib/luckyColors';
import { colors, fonts, shadows } from '../../lib/theme';
import type { DailyFortuneWithCard } from '../../lib/types';
import { TarotCardImage } from '../TarotCardImage';
import { DomainReadings } from './DomainReadings';

type Props = {
  fortune: DailyFortuneWithCard;
  language: string;
  isRelocalizing?: boolean;
};

// 每日运势结果页：牌 → 氛围短语 → 今日主题 → 各方面运势（分领域标签）→ 幸运小物。
// 每一段是一个独立的视觉块，长文字不再连成一整面墙
export function FortuneResult({ fortune, language, isRelocalizing }: Props) {
  const { t } = useTranslation();
  const detail = fortune.detail;
  const cardName = localizedCardName(fortune.card, language);

  return (
    <View style={styles.wrap}>
      <TarotCardImage cardId={fortune.card.id} cardName={cardName} isReversed={fortune.is_reversed} />
      <View style={styles.titleBlock}>
        <Text style={styles.cardName}>
          {cardName}
          {fortune.is_reversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}
        </Text>
        {/* 氛围短语是 AI 单独写的一句意象，不再截取下面段落的第一句——两者内容不重复；旧记录没有就不显示 */}
        {detail?.mood ? <Text style={styles.moodText}>{detail.mood}</Text> : null}
      </View>

      {isRelocalizing ? (
        <View style={styles.relocalizingRow}>
          <ActivityIndicator size="small" color={colors.primaryDark} />
          <Text style={styles.relocalizingText}>{t('common.updating')}</Text>
        </View>
      ) : null}

      <Animated.View entering={FadeInUp.duration(420).delay(80)} style={styles.themeCard}>
        <Text style={styles.eyebrow}>{t('home.overallLead')}</Text>
        <Text style={styles.overall}>{detail?.overall ?? fortune.interpretation}</Text>
      </Animated.View>

      {detail ? (
        <>
          <Animated.View entering={FadeInUp.duration(420).delay(180)} style={styles.fullWidth}>
            <DomainReadings detail={detail} />
          </Animated.View>

          <Animated.View entering={FadeInUp.duration(400).delay(280)} style={styles.luckyRow}>
            <View style={styles.luckyChip}>
              <View style={[styles.colorDot, { backgroundColor: hexForLuckyColor(detail.luckyColor) }]} />
              <View style={styles.luckyTextCol}>
                <Text style={styles.luckyLabel}>{t('home.luckyColor')}</Text>
                <Text style={styles.luckyValue}>{localizedLuckyColorName(detail.luckyColor, language)}</Text>
              </View>
            </View>
            <View style={styles.luckyChip}>
              <View style={styles.numberBadge}>
                <Text style={styles.numberText}>{detail.luckyNumber}</Text>
              </View>
              <Text style={styles.luckyValue}>{t('home.luckyNumber')}</Text>
            </View>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignItems: 'center',
    gap: 18,
  },
  fullWidth: {
    width: '100%',
  },
  titleBlock: {
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  cardName: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  moodText: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
    textAlign: 'center',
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
  // 今日主题：跟下面各领域卡片同一套暖白面片，左侧一道很淡的薰衣草竖线点出"这是今天的总基调"
  themeCard: {
    width: '100%',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.primaryLight,
    ...shadows.soft,
  },
  eyebrow: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    letterSpacing: 1,
  },
  overall: {
    fontSize: 15,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  luckyChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...shadows.soft,
  },
  luckyTextCol: {
    gap: 1,
  },
  // 色板里有奶油白、月光银这类很浅的颜色，加一圈极淡的描边，落在浅色底上也看得见
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(75,68,92,0.12)',
  },
  numberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  luckyLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  luckyValue: {
    fontSize: 14,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
});
