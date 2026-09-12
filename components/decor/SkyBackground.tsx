import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';

import { colors } from '../../lib/theme';

type Props = {
  children: ReactNode;
  style?: ViewStyle;
};

// 用一层很淡的竖向渐变（奶油色到浅薰衣草紫）代替纯色背景，
// 给页面增加一点氛围感，不再是一块死板的纯色
export function SkyBackground({ children, style }: Props) {
  return (
    <LinearGradient colors={[colors.background, colors.surfaceTint]} style={[styles.fill, style]}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
