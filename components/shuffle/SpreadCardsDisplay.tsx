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

  // 牌名用主文字色，正/逆位后缀用薰衣草紫做一个很轻的小标签色——
  // 不再让整行文字都是同一种紫，牌名本身才是这行文字的重点
  const renderName = (c: ResolvedDivinationCard) => (
    <Text style={styles.cardNameText} numberOfLines={1}>
      {cardName(c)}
      <Text style={styles.cardSuffixText}>{c.isReversed ? t('common.reversedSuffix') : t('common.uprightSuffix')}</Text>
    </Text>
  );

  const onLayout = (e: LayoutChangeEvent) => {
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  const layout = computeSpreadLayout(cards, canvasWidth, { topBudget: LABEL_BUDGET });

  // 卡牌不再按牌数缩小，行与行挨得近的牌阵（比如金字塔）会叠在一起——
  // 叠的是牌面图，但位置标签和牌名不能被压在别的牌下面看不见，所以分两层画：
  // 第一层只画牌面图（占位用的文字用透明度隐藏，保证跟第二层的排版尺寸完全对得上），
  // 第二层只画文字，整体后画，天然盖在所有牌面图上面，不管牌怎么叠都还能看清标签
  return (
    <View style={[styles.canvas, { height: layout.canvasHeight }]} onLayout={onLayout}>
      {canvasWidth > 0 ? (
        <>
          {cards.map((c, i) => {
            const { left, top } = layout.items[i];
            return (
              <View key={`img-${i}`} style={[styles.slot, { left, top, width: layout.cardWidth }]}>
                <Text style={[styles.label, styles.hidden, { width: layout.cardWidth }]} numberOfLines={1}>
                  {c.label}
                </Text>
                <View style={{ width: layout.cardWidth, height: layout.cardHeight }}>
                  <TarotCardImage cardId={c.card.id} cardName={cardName(c)} isReversed={c.isReversed} />
                </View>
                <Text style={[styles.cardNameText, styles.hidden, { width: layout.cardWidth }]} numberOfLines={1}>
                  {fullName(c)}
                </Text>
              </View>
            );
          })}
          {cards.map((c, i) => {
            const { left, top } = layout.items[i];
            return (
              <View key={`label-${i}`} style={[styles.slot, { left, top, width: layout.cardWidth }]} pointerEvents="none">
                <View style={[styles.labelChip, { maxWidth: layout.cardWidth }]}>
                  <Text style={styles.label} numberOfLines={1}>
                    {c.label}
                  </Text>
                </View>
                <View style={{ width: layout.cardWidth, height: layout.cardHeight }} />
                <View style={[styles.labelChip, { maxWidth: layout.cardWidth }]}>{renderName(c)}</View>
              </View>
            );
          })}
        </>
      ) : null}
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
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cardSuffixText: {
    color: colors.primary,
  },
  hidden: {
    opacity: 0,
  },
  // 牌叠在一起时，标签/牌名可能会压在别的牌面图上，垫一层半透明底色，
  // 不管背后的牌面画得多花，文字都还能看清楚
  labelChip: {
    backgroundColor: 'rgba(255,251,245,0.88)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
});
