import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import { localizedCardName } from '../../lib/cardLocale';
import { colors, fonts } from '../../lib/theme';
import type { TarotCard } from '../../lib/types';
import { CardDrawAnimation } from '../CardDrawAnimation';

const STAGGER_MS = 180;
const CARD_ASPECT = 0.72;

type PreparedCard = { card: TarotCard; isReversed: boolean };

type Props = {
  positions: { label: string; x: number; y: number }[];
  cards: PreparedCard[] | null;
  language: string;
  onRevealEnd: () => void;
};

export function MultiCardReveal({ positions, cards, language, onRevealEnd }: Props) {
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const n = positions.length;
  // 位置越多，牌就摆得越小，避免挤在一起
  const cardWidthFrac = Math.min(0.46, 1.55 / (n + 1.2));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setCanvasSize({ width, height });
  };

  // 卡牌高度也不能超过相邻两"行"之间的间距，否则金字塔这类竖着摊开的牌阵会彼此叠在一起
  const ys = positions.map((p) => p.y);
  const uniqueYs = [...new Set(ys)].sort((a, b) => a - b);
  let minRowGap = Infinity;
  for (let i = 1; i < uniqueYs.length; i++) {
    minRowGap = Math.min(minRowGap, uniqueYs[i] - uniqueYs[i - 1]);
  }
  const maxHeightFromRows = Number.isFinite(minRowGap) ? canvasSize.height * minRowGap * 0.7 : Infinity;

  const widthDrivenWidth = canvasSize.width * cardWidthFrac;
  const widthDrivenHeight = widthDrivenWidth / CARD_ASPECT;
  const cardHeight = Math.min(widthDrivenHeight, maxHeightFromRows);
  const cardWidth = cardHeight * CARD_ASPECT;

  return (
    <View style={styles.canvas} onLayout={onLayout}>
      {canvasSize.width > 0
        ? positions.map((pos, i) => {
            const left = pos.x * canvasSize.width - cardWidth / 2;
            const top = pos.y * canvasSize.height - cardHeight / 2;
            const prepared = cards?.[i];
            return (
              <View key={i} style={[styles.slot, { left, top, width: cardWidth }]}>
                <Text style={[styles.label, { width: cardWidth }]} numberOfLines={1}>
                  {pos.label}
                </Text>
                <View style={{ width: cardWidth, height: cardHeight }}>
                  <CardDrawAnimation
                    cardId={prepared?.card.id ?? null}
                    cardName={prepared ? localizedCardName(prepared.card, language) : undefined}
                    isReversed={prepared?.isReversed}
                    revealDelayMs={i * STAGGER_MS}
                    onRevealEnd={i === n - 1 ? onRevealEnd : undefined}
                  />
                </View>
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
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
});
