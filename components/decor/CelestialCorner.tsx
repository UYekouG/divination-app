import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colors } from '../../lib/theme';
import { DiamondDot, MoonCrescent, Sparkle } from './Celestial';

type Props = {
  style?: ViewStyle;
};

// 角落里的一小簇月亮+星芒装饰，呼应牌背/App 图标的视觉语言，
// 让页面顶部原本一块纯色的区域有点氛围感。纯装饰，不接受点击
export function CelestialCorner({ style }: Props) {
  return (
    <View style={[styles.container, style]} pointerEvents="none">
      <MoonCrescent size={44} color={colors.moonBody} opacity={0.6} />
      <View style={styles.sparkleTopLeft}>
        <Sparkle size={16} color={colors.sparkleLavender} opacity={0.5} />
      </View>
      <View style={styles.dotBottomRight}>
        <DiamondDot size={9} color={colors.accentGold} opacity={0.4} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 60,
    height: 60,
  },
  sparkleTopLeft: {
    position: 'absolute',
    top: -4,
    left: -22,
  },
  dotBottomRight: {
    position: 'absolute',
    bottom: 2,
    right: -14,
  },
});
