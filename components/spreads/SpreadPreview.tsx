import { useState } from 'react';
import { Image, LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { CARD_ASPECT, type LayoutPosition } from '../../lib/spreadLayout';
import { colors } from '../../lib/theme';
import { cardBackImage } from '../../lib/tarotImages';

type Props = {
  positions: LayoutPosition[];
  width?: number;
  // 给定了就按"contain"方式把牌阵缩放到这个固定框里居中——用在网格里让每个牌阵预览图大小一致；
  // 不给就还是按牌阵实际形状自己算一个刚好够用的高度（详情弹窗用这种）
  height?: number;
};

// 把位置按 y 值分行（允许一点误差），同一行内按 x 排序，
// 这样不管牌阵本身的坐标间距多大/多小，预览图都能紧凑地按"行"堆叠展示
function groupIntoRows(positions: LayoutPosition[], tolerance = 0.12) {
  const indexed = positions.map((p, i) => ({ ...p, i }));
  const sorted = [...indexed].sort((a, b) => a.y - b.y);

  const rows: (typeof indexed)[] = [];
  let current: typeof indexed = [];
  let currentY = 0;

  for (const p of sorted) {
    if (current.length === 0 || Math.abs(p.y - currentY) <= tolerance) {
      current.push(p);
      currentY = current.reduce((sum, c) => sum + c.y, 0) / current.length;
    } else {
      rows.push(current);
      current = [p];
      currentY = p.y;
    }
  }
  if (current.length) rows.push(current);
  rows.forEach((row) => row.sort((a, b) => a.x - b.x));
  return rows;
}

// 选牌阵时用的小示意图：用牌背素材紧凑地按行摆放，直观地表示这个牌阵长什么样
export function SpreadPreview({ positions, width = 72, height: fixedHeight }: Props) {
  const [canvasWidth, setCanvasWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  const rows = groupIntoRows(positions);
  const maxCols = Math.max(...rows.map((row) => row.length), 1);
  const gap = canvasWidth * 0.06;

  const cardWidthFromW = (canvasWidth - (maxCols - 1) * gap) / maxCols;
  const cardHeightFromW = cardWidthFromW / CARD_ASPECT;
  const heightFromW = rows.length * cardHeightFromW + (rows.length - 1) * gap;

  let cardWidth = cardWidthFromW;
  let cardHeight = cardHeightFromW;
  let canvasHeight = heightFromW;
  let offsetY = 0;

  if (fixedHeight !== undefined) {
    canvasHeight = fixedHeight;
    if (heightFromW > fixedHeight) {
      // 按宽度算出来的高度超了，改成按高度反推卡牌大小（此时牌阵是被"高度"卡住的，比如竖着摊开的牌阵）
      cardHeight = (fixedHeight - (rows.length - 1) * gap) / rows.length;
      cardWidth = cardHeight * CARD_ASPECT;
    } else {
      // 按宽度算出来的整体比框矮，居中留白
      offsetY = (fixedHeight - heightFromW) / 2;
    }
  }

  const items: { left: number; top: number }[] = new Array(positions.length);
  rows.forEach((row, rowIndex) => {
    const rowWidth = row.length * cardWidth + (row.length - 1) * gap;
    const startX = (canvasWidth - rowWidth) / 2;
    const top = offsetY + rowIndex * (cardHeight + gap);
    row.forEach((p, colIndex) => {
      items[p.i] = { left: startX + colIndex * (cardWidth + gap), top };
    });
  });

  return (
    <View style={[styles.canvas, { width, height: canvasHeight || width }]} onLayout={onLayout}>
      {canvasWidth > 0
        ? positions.map((_, i) => {
            const { left, top } = items[i];
            return (
              <View key={i} style={[styles.card, { left, top, width: cardWidth, height: cardHeight }]}>
                <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    alignSelf: 'center',
  },
  card: {
    position: 'absolute',
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: colors.cardFrame,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
});
