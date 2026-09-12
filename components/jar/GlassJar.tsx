import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { colors } from '../../lib/theme';

// 罐子轮廓的设计尺寸，实际渲染时按传入的 width 整体缩放
const VIEW_W = 220;
const VIEW_H = 300;

const LID_D =
  'M66,4 h88 a10,10 0 0 1 10,10 v12 a6,6 0 0 1 -6,6 h-96 a6,6 0 0 1 -6,-6 v-12 a10,10 0 0 1 10,-10 Z';
const NECK_D = 'M64,24 h92 v16 c0,10 -8,12 -16,12 h-60 c-8,0 -16,-2 -16,-12 Z';
const BODY_D =
  'M44,44 C18,54 10,76 10,110 L10,238 C10,268 32,290 62,290 L158,290 C188,290 210,268 210,238 L210,110 C210,76 202,54 176,44 Z';

// 罐身内部大致可以放星星的区域（不含瓶口瓶颈），给上层按 0..1 归一化坐标摆星星用
export const JAR_BELLY_BOUNDS = {
  left: 10 / VIEW_W,
  right: 210 / VIEW_W,
  top: 60 / VIEW_H,
  bottom: 286 / VIEW_H,
};

type Props = {
  width: number;
  children?: ReactNode;
};

// 磨砂玻璃罐子：扁平风格，不追求写实——罐身半透明带一点高光斜纹，金色瓶盖跟牌阵配色呼应
export function GlassJar({ width, children }: Props) {
  const height = (VIEW_H / VIEW_W) * width;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
        <Defs>
          <ClipPath id="jarBody">
            <Path d={BODY_D} />
          </ClipPath>
        </Defs>

        <Path d={NECK_D} fill={colors.accentGold} opacity={0.9} />
        <Path d={LID_D} fill={colors.accentGold} stroke={colors.primaryDark} strokeWidth={1.5} strokeOpacity={0.3} />

        <Path d={BODY_D} fill={colors.surface} fillOpacity={0.38} stroke={colors.borderStrong} strokeWidth={2.5} />

        <G clipPath="url(#jarBody)">
          <Rect x={26} y={30} width={30} height={290} fill="#FFFFFF" opacity={0.4} transform="rotate(-16 41 175)" />
          <Rect x={158} y={30} width={16} height={290} fill="#FFFFFF" opacity={0.28} transform="rotate(-16 166 175)" />
        </G>

        <Path d={BODY_D} fill="none" stroke={colors.borderStrong} strokeWidth={2.5} opacity={0.6} />
      </Svg>

      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
}
