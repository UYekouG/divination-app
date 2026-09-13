import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import { colors, shadows } from '../../lib/theme';

// 罐子轮廓的设计尺寸，实际渲染时按传入的 width 整体缩放（高度按 VIEW_H/VIEW_W 的比例算）
const VIEW_W = 240;
const VIEW_H = 260;

// 圆罐身
const BODY_CX = 120;
const BODY_CY = 160;
const BODY_R = 95;

// 球形盖钮
const KNOB_CX = 120;
const KNOB_CY = 10;
const KNOB_R = 10;
// 扁平的玻璃盖片
const LID_D = 'M76,22 h88 a8,8 0 0 1 8,8 v7 a8,8 0 0 1 -8,8 h-88 a8,8 0 0 1 -8,-8 v-7 a8,8 0 0 1 8,-8 Z';
const NECK_D = 'M82,45 h76 v13 c0,5 -5,7 -9,7 h-58 c-4,0 -9,-2 -9,-7 Z';

// 归一化的圆形罐身参数（除以 VIEW_W——因为宽高是同一个缩放系数，这样换算最简单），
// 给物理引擎和摆星星的地方用
export const JAR_CIRCLE = {
  cx: BODY_CX / VIEW_W,
  cy: BODY_CY / VIEW_W,
  r: BODY_R / VIEW_W,
};

type Props = {
  width: number;
  children?: ReactNode;
};

// 磨砂玻璃圆罐：没有描边，罐身是纯色磨砂玻璃质感（半透明+颗粒感），
// 里面的星星隔着一层 BlurView 看过去是朦朦胧胧的，不是纤毫毕现
export function GlassJar({ width, children }: Props) {
  const height = (VIEW_H / VIEW_W) * width;
  const scale = width / VIEW_W;
  const circleSize = BODY_R * 2 * scale;
  const circleLeft = (BODY_CX - BODY_R) * scale;
  const circleTop = (BODY_CY - BODY_R) * scale;

  return (
    <View style={[{ width, height }, shadows.soft]}>
      <Svg width={width} height={height} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
        <Defs>
          <Pattern id="frostGrain" width={7} height={7} patternUnits="userSpaceOnUse">
            <Circle cx={1.5} cy={1.5} r={0.7} fill="#FFFFFF" opacity={0.8} />
            <Circle cx={4.5} cy={4} r={0.6} fill="#FFFFFF" opacity={0.6} />
            <Circle cx={3} cy={6} r={0.5} fill={colors.primaryDark} opacity={0.16} />
          </Pattern>
        </Defs>

        {/* 白色背景下纯白玻璃会完全隐形，所以罐身/瓶颈/瓶盖都带一点淡紫色调，
            既能在白底上看出轮廓，又还是"半透明磨砂"而不是实色；统统不描边 */}
        <Path d={NECK_D} fill={colors.primaryLight} fillOpacity={0.6} />
        <Path d={LID_D} fill={colors.primaryLight} fillOpacity={0.75} />
        <Circle cx={KNOB_CX} cy={KNOB_CY} r={KNOB_R} fill={colors.primaryLight} fillOpacity={0.8} />
        <Circle cx={KNOB_CX - 3} cy={KNOB_CY - 3} r={3} fill="#FFFFFF" opacity={0.8} />

        {/* 圆罐身：磨砂半透明，无描边 */}
        <Circle cx={BODY_CX} cy={BODY_CY} r={BODY_R} fill={colors.primaryLight} fillOpacity={0.55} />
        <Circle cx={BODY_CX} cy={BODY_CY} r={BODY_R} fill="url(#frostGrain)" />
      </Svg>

      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {children}
      </View>

      {/* 盖在星星上面那层磨砂——只挡视觉，点击要能穿透到下面的星星 */}
      <View
        pointerEvents="none"
        style={[
          styles.frostMask,
          { width: circleSize, height: circleSize, left: circleLeft, top: circleTop, borderRadius: circleSize / 2 },
        ]}
      >
        <BlurView intensity={22} tint="light" style={StyleSheet.absoluteFill} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frostMask: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
