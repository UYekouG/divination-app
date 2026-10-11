import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { colors } from '../../lib/theme';

type Props = {
  children: ReactNode;
  style?: ViewStyle;
};

// 暖奶油底 + 一层稀疏的浅紫波点做氛围感，不跟内容抢注意力
export function SkyBackground({ children, style }: Props) {
  return (
    <View style={[styles.fill, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id="skyDots" width={26} height={26} patternUnits="userSpaceOnUse">
            <Circle cx={13} cy={13} r={1.6} fill={colors.dotPattern} fillOpacity={0.3} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill={colors.background} />
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#skyDots)" />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
