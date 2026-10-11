import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { PreparedTurn } from '../../lib/divination';
import { computeSpreadLayout } from '../../lib/spreadLayout';
import { colors, fonts } from '../../lib/theme';
import { CardDrawAnimation } from '../CardDrawAnimation';

const LABEL_BUDGET = 28;
const STAGGER_MS = 260;
// 全部翻完后停留多久自动进入解读文字；期间也可以直接点击提前继续
const AUTO_ADVANCE_MS = 1500;

type Props = {
  positions: { label: string; x: number; y: number }[];
  prepared: PreparedTurn | null;
  onDone: () => void;
};

// 抽牌阶段结束、正式进入解读之前，统一在这里把抽到的牌一起翻开——
// 在这之前任何一张牌都还是背面朝上，不提前露出牌面
export function MultiCardReveal({ positions, prepared, onDone }: Props) {
  const { t } = useTranslation();
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [revealedCount, setRevealedCount] = useState(0);
  const doneRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onLayout = (e: LayoutChangeEvent) => setCanvasWidth(e.nativeEvent.layout.width);
  const layout = computeSpreadLayout(positions, canvasWidth, {
    widthFrac: positions.length > 1 ? 0.34 : 0.46,
    topBudget: LABEL_BUDGET,
  });

  const allRevealed = revealedCount >= positions.length;

  const advance = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    onDone();
  };

  useEffect(() => {
    if (!allRevealed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {
      // 触觉反馈在不支持的平台上会拒绝，翻牌流程不该被这个打断
    });
    timerRef.current = setTimeout(advance, AUTO_ADVANCE_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRevealed]);

  return (
    <Pressable style={styles.container} onPress={allRevealed ? advance : undefined} disabled={!allRevealed}>
      <View style={[styles.canvas, { height: layout.canvasHeight || 1 }]} onLayout={onLayout}>
        {canvasWidth > 0
          ? positions.map((p, i) => {
              const { left, top } = layout.items[i];
              const card = prepared?.cards[i];
              return (
                <View key={i} style={[styles.slot, { left, top, width: layout.cardWidth }]}>
                  <Text style={styles.label} numberOfLines={1}>
                    {p.label}
                  </Text>
                  <View style={{ width: layout.cardWidth }}>
                    <CardDrawAnimation
                      cardId={card?.card.id ?? null}
                      isReversed={card?.isReversed}
                      revealDelayMs={i * STAGGER_MS}
                      onRevealEnd={() => setRevealedCount((c) => c + 1)}
                    />
                  </View>
                </View>
              );
            })
          : null}
      </View>
      <Text style={[styles.hint, !allRevealed && styles.hintHidden]}>{t('shuffle.tapToContinue')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
  },
  canvas: {
    width: '100%',
  },
  slot: {
    position: 'absolute',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
  },
  hint: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.textMuted,
  },
  hintHidden: {
    opacity: 0,
  },
});
