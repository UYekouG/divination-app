import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { computeSpreadLayout } from '../../lib/spreadLayout';
import { colors, fonts } from '../../lib/theme';
import type { ResolvedDivinationCard } from '../../lib/types';
import { TarotCardImage } from '../TarotCardImage';

// 每张牌上面的位置标签 + 下面的牌名，大概占用的额外高度
const LABEL_BUDGET = 40;

type Props = {
  cards: ResolvedDivinationCard[];
  cardName: (card: ResolvedDivinationCard) => string;
};

// 已完成的追问记录里静态展示牌阵——按位置摆好，不带翻牌动画。
// 画布高度按这个牌阵实际用到的纵向范围现算，横向排的牌阵矮，金字塔这种竖着摊开的牌阵会自动留够高度，
// 不会撑破容器、也不会跟下面的解读文字叠在一起
export function SpreadCardsDisplay({ cards, cardName }: Props) {
  const { t } = useTranslation();
  const [canvasWidth, setCanvasWidth] = useState(0);

  const fullName = (c: ResolvedDivinationCard) =>
    `${cardName(c)}${c.isReversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}`;

  const onLayout = (e: LayoutChangeEvent) => {
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  const layout = computeSpreadLayout(cards, canvasWidth, { topBudget: LABEL_BUDGET });

  return (
    <View style={[styles.canvas, { height: layout.canvasHeight }]} onLayout={onLayout}>
      {canvasWidth > 0
        ? cards.map((c, i) => {
            const { left, top } = layout.items[i];
            return (
              <View key={i} style={[styles.slot, { left, top, width: layout.cardWidth }]}>
                <Text style={[styles.label, { width: layout.cardWidth }]} numberOfLines={1}>
                  {c.label}
                </Text>
                <View style={{ width: layout.cardWidth, height: layout.cardHeight }}>
                  <TarotCardImage cardId={c.card.id} cardName={cardName(c)} isReversed={c.isReversed} />
                </View>
                <Text style={[styles.cardNameText, { width: layout.cardWidth }]} numberOfLines={1}>
                  {fullName(c)}
                </Text>
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
  },
  slot: {
    position: 'absolute',
    alignItems: 'center',
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
  },
  cardNameText: {
    fontSize: 11,
    color: colors.primaryDark,
    textAlign: 'center',
  },
});
