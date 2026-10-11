import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { colors } from '../../lib/theme';

// 罐头视觉资源抽象层：正式美术资源还没到位之前，先用简单的扁平占位图形顶上。
// 页面只认 kind（一个字符串枚举），不关心具体形状/尺寸/颜色从哪来——
// 以后接正式素材时，只需要改这一个文件内部的实现（比如换成 <Image source={...}/>），
// 所有调用 <CanVisual kind="..." /> 的地方完全不用动。
// 今日开罐用的是真实分层美术（见 components/cans/DailyCanRitual.tsx），不走这套占位抽象
export type CanVisualKind =
  // 牌阵选择："占卜罐"，每种牌阵对应一个罐头样式
  | 'spread-can-single'
  | 'spread-can-three-card'
  | 'spread-can-choice'
  | 'spread-can-love'
  | 'spread-can-custom'
  // 时间罐头：先给 5 种可选样式占位
  | 'time-can-1'
  | 'time-can-2'
  | 'time-can-3'
  | 'time-can-4'
  | 'time-can-5';

type Props = {
  kind: CanVisualKind;
  size: number;
};

// 内置牌阵 id -> 占卜罐样式；不在表里的（自定义牌阵）统一用 spread-can-custom
const SPREAD_CAN_KIND: Record<string, CanVisualKind> = {
  single: 'spread-can-single',
  'three-card': 'spread-can-three-card',
  'two-choices': 'spread-can-choice',
  'lovers-pyramid': 'spread-can-love',
};

export function canKindForSpreadId(id: string): CanVisualKind {
  return SPREAD_CAN_KIND[id] ?? 'spread-can-custom';
}

const CANISTER_PALETTE: Record<string, { body: string; band: string; label: string }> = {
  'spread-can-single': { body: colors.primaryLight, band: colors.primary, label: colors.primaryDark },
  'spread-can-three-card': { body: colors.accentBlue, band: colors.accentBlueDeep, label: colors.textPrimary },
  'spread-can-choice': { body: colors.accentGreen, band: colors.accentGreenDeep, label: colors.textPrimary },
  'spread-can-love': { body: colors.accentRose, band: '#D97C68', label: colors.textPrimary },
  'time-can-1': { body: colors.primaryLight, band: colors.primary, label: colors.primaryDark },
  'time-can-2': { body: colors.accentBlue, band: colors.accentBlueDeep, label: colors.textPrimary },
  'time-can-3': { body: colors.accentGreen, band: colors.accentGreenDeep, label: colors.textPrimary },
  'time-can-4': { body: colors.accentGold, band: colors.accentGoldDeep, label: colors.textPrimary },
  'time-can-5': { body: colors.accentRose, band: '#D97C68', label: colors.textPrimary },
};

// 一整只"罐藏罐头"：圆润的扁平罐身 + 一圈标签色带 + 顶部一道浅浅的开合缝线——
// flat illustration，只用一层很轻的内阴影模拟体积，不做金属反光/写实材质
function Canister({ size, body, band, label }: { size: number; body: string; band: string; label: string }) {
  const w = size * 0.78;
  const h = size;
  const x = (size - w) / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Rect x={x} y={size * 0.06} width={w} height={h * 0.88} rx={w * 0.22} fill={body} />
      <Rect x={x} y={size * 0.32} width={w} height={h * 0.14} fill={band} opacity={0.55} />
      <Ellipse cx={size / 2} cy={size * 0.1} rx={w / 2} ry={h * 0.045} fill="#FFFFFF" opacity={0.35} />
      <Rect x={x + w * 0.28} y={size * 0.6} width={w * 0.44} height={h * 0.1} rx={h * 0.03} fill={label} opacity={0.16} />
    </Svg>
  );
}

// 自定义牌阵专用：跟现有"+ 自定义牌阵"卡片呼应，虚线轮廓 + 一个 "+"，
// 视觉上仍然是"罐头"的比例，但明确读出来是"自己定义一个"
function CustomCanister({ size }: { size: number }) {
  const w = size * 0.78;
  const h = size;
  const x = (size - w) / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Rect
        x={x}
        y={size * 0.06}
        width={w}
        height={h * 0.88}
        rx={w * 0.22}
        fill="none"
        stroke={colors.primary}
        strokeWidth={1.5}
        strokeDasharray={`${size * 0.045} ${size * 0.045}`}
      />
      <Path
        d={`M${size / 2 - h * 0.07},${size / 2} h${h * 0.14} M${size / 2},${size / 2 - h * 0.07} v${h * 0.14}`}
        stroke={colors.primary}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CanVisual({ kind, size }: Props) {
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {(() => {
        switch (kind) {
          case 'spread-can-custom':
            return <CustomCanister size={size} />;
          default: {
            const palette = CANISTER_PALETTE[kind] ?? CANISTER_PALETTE['time-can-1'];
            return <Canister size={size} body={palette.body} band={palette.band} label={palette.label} />;
          }
        }
      })()}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
