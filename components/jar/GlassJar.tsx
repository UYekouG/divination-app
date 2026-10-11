import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors } from '../../lib/theme';

// 罐子轮廓的设计尺寸，实际渲染时按传入的 width 整体缩放（高度按 VIEW_H/VIEW_W 的比例算）
const VIEW_W = 240;
const VIEW_H = 280;

// 给物理引擎用的"罐身"圆形范围——比实际画出来的罐身瘦一圈、矮一截，
// 确保星星堆积时不管落在哪个角度，都还在瓶身轮廓以内，不会露出瓶壁外面
const BODY_CX = 120;
const BODY_CY = 172;
const BODY_R = 88;

// 木塞：拱形塞头 + 短短一截塞身，插进瓶口
const CORK_D =
  'M84,10 C100,4 140,4 156,10 C161,14 160,20 159,26 L157,34 C157,37 153,40 148,40 ' +
  'L92,40 C87,40 83,37 83,34 L81,26 C80,20 79,14 84,10 Z';
// 塞头上几粒不规则的小斑点，意思一下软木质感，不做细密纹理
const CORK_SPOTS = [
  { cx: 103, cy: 16, r: 1.7 },
  { cx: 128, cy: 12, r: 1.3 },
  { cx: 140, cy: 22, r: 1.5 },
  { cx: 111, cy: 27, r: 1.2 },
];

// 瓶口玻璃沿：比木塞更宽一圈，鼓成一个圆润的环，再收回到肩部——
// 是整根罐子里除了木塞之外唯一比罐身更"实"一点的地方
const RIM_D =
  'M92,40 L148,40 C152,44 166,47 166,53 C166,60 154,64 148,66 ' +
  'L92,66 C86,64 74,60 74,53 C74,47 88,44 92,40 Z';
const RIM_HIGHLIGHT_D = 'M78,50 h84 a4,4 0 0 1 4,4 v2 a4,4 0 0 1 -4,4 h-84 a4,4 0 0 1 -4,-4 v-2 a4,4 0 0 1 4,-4 Z';

// 真正的罐子轮廓：圆肩 → 浑圆饱满的瓶身 → 收成一个稳当的圆底，左右对称，
// 转折都是柔和的弧线，不做尖角，也不做横平竖直的直筒
const BODY_D =
  'M88,66 ' +
  'C56,68 28,78 26,106 ' +
  'C24,142 24,186 26,220 ' +
  'C27,240 36,254 50,258 ' +
  'C90,264 150,264 190,258 ' +
  'C204,254 213,240 214,220 ' +
  'C216,186 216,142 214,106 ' +
  'C212,78 184,68 152,66 ' +
  'Z';

// 归一化的圆形罐身范围（除以 VIEW_W——因为宽高是同一个缩放系数，这样换算最简单），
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

// 轻磨砂玻璃罐：不靠描边勾轮廓，靠左右渐变 + 一条竖向的浅色光带把体积感"衬"出来，
// 瓶底再加一圈淡淡的椭圆弧暗示"能看到罐底"的透明感。磨砂只留很轻的一层
// （渐变本身的不透明度 + 星星上方一层很淡的模糊），以后里面的星星还是看得清颜色
export function GlassJar({ width, children }: Props) {
  const height = (VIEW_H / VIEW_W) * width;
  const scale = width / VIEW_W;
  const circleSize = BODY_R * 2 * scale;
  const circleLeft = (BODY_CX - BODY_R) * scale;
  const circleTop = (BODY_CY - BODY_R) * scale;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
        <Defs>
          <LinearGradient id="bodyGrad" gradientUnits="userSpaceOnUse" x1={16} y1={0} x2={224} y2={0}>
            <Stop offset="0%" stopColor={colors.jarGlassCool} stopOpacity={0.34} />
            <Stop offset="18%" stopColor={colors.jarGlassCool} stopOpacity={0.15} />
            <Stop offset="55%" stopColor={colors.jarGlass} stopOpacity={0.07} />
            <Stop offset="82%" stopColor={colors.jarGlassCool} stopOpacity={0.17} />
            <Stop offset="100%" stopColor={colors.jarGlassCool} stopOpacity={0.3} />
          </LinearGradient>
          <LinearGradient id="corkGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.corkTan} />
            <Stop offset="100%" stopColor={colors.corkTanDeep} />
          </LinearGradient>
          <ClipPath id="bodyClip">
            <Path d={BODY_D} />
          </ClipPath>
        </Defs>

        {/* 罐子的影子直接画成贴地的软椭圆，而不是给外层矩形容器加 box-shadow——
            矩形阴影会在罐子周围投出一圈隐约可见的方形轮廓 */}
        <Ellipse cx={BODY_CX} cy={272} rx={70} ry={8} fill={colors.textPrimary} fillOpacity={0.04} />
        <Ellipse cx={BODY_CX} cy={271} rx={48} ry={5} fill={colors.textPrimary} fillOpacity={0.05} />

        {/* 罐身：靠渐变而不是描边显出弧度 */}
        <Path d={BODY_D} fill="url(#bodyGrad)" />
        {/* 竖向的浅色光带，暗示光线穿过玻璃——裁在罐身轮廓以内，不会溢出去 */}
        <Ellipse cx={92} cy={175} rx={20} ry={108} fill="#FFFFFF" fillOpacity={0.28} clipPath="url(#bodyClip)" />
        {/* 瓶底一圈淡淡的椭圆弧，暗示隔着玻璃能看到罐底，加强透明感 */}
        <Ellipse
          cx={BODY_CX}
          cy={246}
          rx={66}
          ry={11}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.4}
          strokeWidth={2}
          clipPath="url(#bodyClip)"
        />

        {/* 瓶沿：偏中性的灰白，比罐身更"实"，中间叠一条浅浅的高光带 */}
        <Path d={RIM_D} fill={colors.jarRim} fillOpacity={0.55} />
        <Path d={RIM_HIGHLIGHT_D} fill="#FFFFFF" fillOpacity={0.55} />

        {/* 木塞：暖棕色竖向渐变，带一点点体积感，配几粒疏落的小斑点 */}
        <Path d={CORK_D} fill="url(#corkGrad)" />
        {CORK_SPOTS.map((s, i) => (
          <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={colors.corkTanDeep} fillOpacity={0.45} />
        ))}
      </Svg>

      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {children}
      </View>

      {/* 盖在星星上面那层磨砂——很轻的一层模糊，只挡视觉，点击要能穿透到下面的星星 */}
      <View
        pointerEvents="none"
        style={[
          styles.frostMask,
          { width: circleSize, height: circleSize, left: circleLeft, top: circleTop, borderRadius: circleSize / 2 },
        ]}
      >
        <BlurView intensity={3} tint="light" style={StyleSheet.absoluteFill} />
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
