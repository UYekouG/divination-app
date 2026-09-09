import { useState } from 'react';
import { Image, LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { CARD_ASPECT, type LayoutPosition } from '../../lib/spreadLayout';
import { colors } from '../../lib/theme';
import { cardBackImage } from '../../lib/tarotImages';

type Props = {
  positions: LayoutPosition[];
  width?: number;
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
export function SpreadPreview({ positions, width = 72 }: Props) {
  const [canvasWidth, setCanvasWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  const rows = groupIntoRows(positions);
  const maxCols = Math.max(...rows.map((row) => row.length), 1);
  const gap = canvasWidth * 0.06;

  const cardWidth = (canvasWidth - (maxCols - 1) * gap) / maxCols;
  const cardHeight = cardWidth / CARD_ASPECT;
  const canvasHeight = rows.length * cardHeight + (rows.length - 1) * gap;

  const items: { left: number; top: number }[] = new Array(positions.length);
  rows.forEach((row, rowIndex) => {
    const rowWidth = row.length * cardWidth + (row.length - 1) * gap;
    const startX = (canvasWidth - rowWidth) / 2;
    const top = rowIndex * (cardHeight + gap);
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
