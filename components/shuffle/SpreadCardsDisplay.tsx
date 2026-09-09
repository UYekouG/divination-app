import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '../../lib/theme';
import type { ResolvedDivinationCard } from '../../lib/types';
import { TarotCardImage } from '../TarotCardImage';

const CARD_ASPECT = 0.72;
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
  const n = cards.length;

  const fullName = (c: ResolvedDivinationCard) =>
    `${cardName(c)}${c.isReversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}`;

  if (n === 1) {
    // 单张牌就用原来那种居中放大的展示方式，不需要走坐标布局
    return (
      <View style={styles.singleWrap}>
        <TarotCardImage cardId={cards[0].card.id} cardName={cardName(cards[0])} isReversed={cards[0].isReversed} />
        <Text style={styles.singleName}>{fullName(cards[0])}</Text>
      </View>
    );
  }

  const onLayout = (e: LayoutChangeEvent) => {
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  const ys = cards.map((c) => c.y);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const yRange = Math.max(maxY - minY, 0.001);

  // 卡牌高度不能超过相邻两"行"之间的间距，否则金字塔这类竖着摊开的牌阵会彼此叠在一起
  const uniqueYs = [...new Set(ys)].sort((a, b) => a - b);
  let minRowGap = Infinity;
  for (let i = 1; i < uniqueYs.length; i++) {
    minRowGap = Math.min(minRowGap, uniqueYs[i] - uniqueYs[i - 1]);
  }
  const maxHeightFromRows = Number.isFinite(minRowGap) ? canvasWidth * minRowGap * 0.62 : Infinity;

  const widthDrivenWidth = canvasWidth * Math.min(0.42, 1.5 / (n + 1));
  const widthDrivenHeight = widthDrivenWidth / CARD_ASPECT;
  const cardHeight = Math.min(widthDrivenHeight, maxHeightFromRows);
  const cardWidth = cardHeight * CARD_ASPECT;

  const topMargin = cardHeight / 2 + LABEL_BUDGET;
  const verticalBand = canvasWidth * yRange;
  const canvasHeight = topMargin * 2 + verticalBand;

  return (
    <View style={[styles.canvas, { height: canvasHeight }]} onLayout={onLayout}>
      {canvasWidth > 0
        ? cards.map((c, i) => {
            const centerY = topMargin + ((c.y - minY) / yRange) * verticalBand;
            const left = c.x * canvasWidth - cardWidth / 2;
            const top = centerY - cardHeight / 2 - (LABEL_BUDGET * 0.55);
            return (
              <View key={i} style={[styles.slot, { left, top, width: cardWidth }]}>
                <Text style={[styles.label, { width: cardWidth }]} numberOfLines={1}>
                  {c.label}
                </Text>
                <View style={{ width: cardWidth, height: cardHeight }}>
                  <TarotCardImage cardId={c.card.id} cardName={cardName(c)} isReversed={c.isReversed} />
                </View>
                <Text style={[styles.cardNameText, { width: cardWidth }]} numberOfLines={1}>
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
  singleWrap: {
    width: '60%',
    maxWidth: 200,
    alignSelf: 'center',
    gap: 8,
  },
  singleName: {
    fontSize: 16,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    textAlign: 'center',
  },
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
