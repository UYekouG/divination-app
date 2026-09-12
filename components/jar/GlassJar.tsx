import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Pattern, Rect } from 'react-native-svg';

import { colors, shadows } from '../../lib/theme';

// 罐子轮廓的设计尺寸，实际渲染时按传入的 width 整体缩放
const VIEW_W = 220;
const VIEW_H = 300;

// 球形盖钮
const KNOB_CX = 110;
const KNOB_CY = 14;
const KNOB_R = 11;
// 扁平的玻璃盖片
const LID_D = 'M62,26 h96 a9,9 0 0 1 9,9 v8 a9,9 0 0 1 -9,9 h-96 a9,9 0 0 1 -9,-9 v-8 a9,9 0 0 1 9,-9 Z';
const NECK_D = 'M68,52 h84 v14 c0,5 -5,5 -9,5 h-66 c-4,0 -9,0 -9,-5 Z';
const BODY_D =
  'M48,71 C40,73 34,78 34,88 L34,266 C34,282 47,295 64,295 L156,295 C173,295 186,282 186,266 L186,88 C186,78 180,73 172,71 Z';

// 罐身内部大致可以放星星的区域（不含瓶口瓶颈），给上层按 0..1 归一化坐标摆星星用
export const JAR_BELLY_BOUNDS = {
  left: 34 / VIEW_W,
  right: 186 / VIEW_W,
  top: 95 / VIEW_H,
  bottom: 291 / VIEW_H,
};

type Props = {
  width: number;
  children?: ReactNode;
};

// 磨砂玻璃罐子：半透明磨砂质感、没有实线描边，盖子也是同款玻璃材质配一个球形提手，
// 呼应参考图里那种药罐/糖果罐的样子；磨砂颗粒感用一层稀疏小圆点的贴图模拟，
// 不用 SVG 滤镜（feTurbulence 在原生端渲染不稳定，圆点贴图哪个平台都好使）
export function GlassJar({ width, children }: Props) {
  const height = (VIEW_H / VIEW_W) * width;

  return (
    <View style={[{ width, height }, shadows.soft]}>
      <Svg width={width} height={height} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
        <Defs>
          <ClipPath id="jarBody">
            <Path d={BODY_D} />
          </ClipPath>
          <ClipPath id="jarLid">
            <Path d={LID_D} />
          </ClipPath>
          <Pattern id="frostGrain" width={7} height={7} patternUnits="userSpaceOnUse">
            <Circle cx={1.5} cy={1.5} r={0.7} fill="#FFFFFF" opacity={0.7} />
            <Circle cx={4.5} cy={4} r={0.6} fill="#FFFFFF" opacity={0.5} />
            <Circle cx={3} cy={6} r={0.5} fill={colors.primaryDark} opacity={0.14} />
          </Pattern>
        </Defs>

        {/* 罐身：磨砂白半透明，用一圈很淡的高光边代替实线描边，勾出轮廓又不像硬边框 */}
        <Path d={BODY_D} fill={colors.surface} fillOpacity={0.5} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.2} />
        <G clipPath="url(#jarBody)">
          <Rect x={34} y={71} width={152} height={224} fill="url(#frostGrain)" />
          <Ellipse cx={68} cy={180} rx={18} ry={112} fill="#FFFFFF" opacity={0.32} />
          <Ellipse cx={168} cy={170} rx={11} ry={102} fill="#FFFFFF" opacity={0.22} />
        </G>

        {/* 瓶颈 */}
        <Path d={NECK_D} fill={colors.surface} fillOpacity={0.55} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={1} />

        {/* 玻璃盖片 + 磨砂颗粒 + 球形提手 */}
        <Path d={LID_D} fill={colors.surface} fillOpacity={0.65} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1.2} />
        <G clipPath="url(#jarLid)">
          <Rect x={53} y={26} width={114} height={26} fill="url(#frostGrain)" />
        </G>
        <Circle cx={KNOB_CX} cy={KNOB_CY} r={KNOB_R} fill={colors.surface} fillOpacity={0.7} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1} />
        <Circle cx={KNOB_CX - 3} cy={KNOB_CY - 3} r={3.5} fill="#FFFFFF" opacity={0.7} />
      </Svg>

      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
}
