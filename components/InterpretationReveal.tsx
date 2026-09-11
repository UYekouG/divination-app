import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { colors, fonts } from '../lib/theme';
import type { InterpretationSegments } from '../lib/types';

// 每段展示后按字数估算停留多久再自动往下翻，太短的给个下限，太长的给个上限，避免等太久
const AUTO_MIN_MS = 1400;
const AUTO_MAX_MS = 8000;
const AUTO_MS_PER_CHAR = 55;

function autoDelay(text: string) {
  return Math.min(AUTO_MAX_MS, Math.max(AUTO_MIN_MS, text.length * AUTO_MS_PER_CHAR));
}

type Props = {
  interpretation: string;
  segments: InterpretationSegments | null;
  onDone: () => void;
};

// 抽完牌后逐段揭示解读：先给一句话直觉总结，再展开详细段落，最后给一句话建议——
// 而不是一次性甩一整段文字。点击或等待都能翻到下一段，翻完最后一段后进入下一步（落库并回到正常界面）
export function InterpretationReveal({ interpretation, segments, onDone }: Props) {
  const { t } = useTranslation();
  const parts = segments
    ? [
        { key: 'summary', text: segments.summary, style: styles.summary },
        { key: 'detail', text: segments.detail, style: styles.detail },
        { key: 'advice', text: segments.advice, style: styles.advice },
      ]
    : [{ key: 'detail', text: interpretation, style: styles.detail }];

  const [visibleCount, setVisibleCount] = useState(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const text = parts[visibleCount - 1]?.text ?? '';
    timerRef.current = setTimeout(handleAdvance, autoDelay(text));
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleCount]);

  const handleAdvance = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (visibleCount >= parts.length) {
      if (doneRef.current) return;
      doneRef.current = true;
      onDone();
    } else {
      setVisibleCount((c) => c + 1);
    }
  };

  return (
    <Pressable style={styles.container} onPress={handleAdvance}>
      <View style={styles.stack}>
        {parts.slice(0, visibleCount).map((part) => (
          <Animated.View key={part.key} entering={FadeInUp.duration(450)}>
            <Text style={part.style}>{part.text}</Text>
          </Animated.View>
        ))}
      </View>
      <Text style={styles.hint}>{t('shuffle.tapToContinue')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 18,
  },
  stack: {
    gap: 16,
  },
  summary: {
    fontSize: 19,
    lineHeight: 28,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  detail: {
    fontSize: 15,
    lineHeight: 25,
    color: colors.textPrimary,
  },
  advice: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.primaryDark,
    backgroundColor: colors.primaryLight,
    borderRadius: 14,
    padding: 14,
    overflow: 'hidden',
  },
  hint: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.textMuted,
  },
});
