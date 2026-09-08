import { colors } from './theme';

// 每日运势"幸运色"固定从这几个跟牌面/主题一致的颜色里选，
// 保证 AI 给出的颜色名字总能对应到一个好看的色块
export const LUCKY_COLORS: { name: string; hex: string }[] = [
  { name: '薰衣草紫', hex: colors.primary },
  { name: '鼠尾草绿', hex: colors.accentGreen },
  { name: '天空蓝', hex: colors.accentBlue },
  { name: '暖阳金', hex: colors.accentGold },
  { name: '玫瑰粉', hex: colors.accentRose },
];

export function hexForLuckyColor(name: string): string {
  return LUCKY_COLORS.find((c) => c.name === name)?.hex ?? colors.primary;
}
