import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import { localizedCardName } from '../../lib/cardLocale';
import { computeSpreadLayout } from '../../lib/spreadLayout';
import { colors, fonts } from '../../lib/theme';
import type { TarotCard } from '../../lib/types';
import { CardDrawAnimation } from '../CardDrawAnimation';

const STAGGER_MS = 180;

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

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setCanvasSize({ width, height });
  };

  const layout = computeSpreadLayout(positions, canvasSize.width, {
    canvasHeight: canvasSize.height,
    widthFrac: Math.min(0.46, 1.55 / (n + 1.2)),
  });

  return (
    <View style={styles.canvas} onLayout={onLayout}>
      {canvasSize.width > 0
        ? positions.map((pos, i) => {
            const { left, top } = layout.items[i];
            const prepared = cards?.[i];
            return (
              <View key={i} style={[styles.slot, { left, top, width: layout.cardWidth }]}>
                <Text style={[styles.label, { width: layout.cardWidth }]} numberOfLines={1}>
                  {pos.label}
                </Text>
                <View style={{ width: layout.cardWidth, height: layout.cardHeight }}>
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
