import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '../../lib/theme';

const STEP_KEYS = ['ask', 'shuffle', 'draw', 'reveal'] as const;

type Props = {
  // 当前处于第几步（0-3）；只是"我正在完成一次完整的占卜仪式"的极淡提示，
  // 不是传统 progress bar，不抢页面主视觉
  current: number;
};

export function RitualSteps({ current }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      {STEP_KEYS.map((key, i) => {
        const isPast = i < current;
        const isCurrent = i === current;
        return (
          <View key={key} style={styles.step}>
            <View style={[styles.dot, isCurrent && styles.dotCurrent, isPast && styles.dotPast]} />
            <Text style={[styles.label, isCurrent && styles.labelCurrent, isPast && styles.labelPast]}>
              {t(`ask.ritual.${key}`)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  step: {
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
  },
  dotCurrent: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.primaryDark,
  },
  dotPast: {
    backgroundColor: colors.textDisabled,
  },
  label: {
    fontSize: 10.5,
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
  labelCurrent: {
    color: colors.primaryDark,
  },
  labelPast: {
    color: colors.textDisabled,
  },
});
