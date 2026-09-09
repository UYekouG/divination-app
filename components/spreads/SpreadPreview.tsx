import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { computeSpreadLayout, type LayoutPosition } from '../../lib/spreadLayout';
import { colors } from '../../lib/theme';

type Props = {
  positions: LayoutPosition[];
  width?: number;
};

// 选牌阵时用的小示意图：不画真实牌面，只用小方块表示每张牌摆在哪
export function SpreadPreview({ positions, width = 72 }: Props) {
  const [canvasWidth, setCanvasWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    setCanvasWidth(e.nativeEvent.layout.width);
  };

  const layout = computeSpreadLayout(positions, canvasWidth, { widthFrac: Math.min(0.4, 1.3 / (positions.length + 1)) });

  return (
    <View style={[styles.canvas, { width, height: layout.canvasHeight || width }]} onLayout={onLayout}>
      {canvasWidth > 0
        ? positions.map((_, i) => {
            const { left, top } = layout.items[i];
            return (
              <View
                key={i}
                style={[
                  styles.card,
                  { left, top, width: layout.cardWidth, height: layout.cardHeight },
                ]}
              />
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
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
  },
});
