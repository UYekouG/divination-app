import { colors } from './theme';

// 每日运势"幸运色"固定从这几个跟牌面/主题一致的颜色里选，
// 保证 AI 给出的颜色总能对应到一个好看的色块；用 id 存储，展示时再按语言取名字
export const LUCKY_COLORS: { id: string; name_zh: string; name_en: string; hex: string }[] = [
  { id: 'lavender', name_zh: '薰衣草紫', name_en: 'Lavender', hex: colors.primary },
  { id: 'sage', name_zh: '鼠尾草绿', name_en: 'Sage Green', hex: colors.accentGreen },
  { id: 'sky', name_zh: '天空蓝', name_en: 'Sky Blue', hex: colors.accentBlue },
  { id: 'gold', name_zh: '暖阳金', name_en: 'Sunlit Gold', hex: colors.accentGold },
  { id: 'rose', name_zh: '玫瑰粉', name_en: 'Rose Pink', hex: colors.accentRose },
];

// 兼容旧记录：早期存的是中文名而不是 id，所以三个字段都参与匹配
function findLuckyColor(value: string) {
  return LUCKY_COLORS.find((c) => c.id === value || c.name_zh === value || c.name_en === value);
}

export function hexForLuckyColor(value: string): string {
  return findLuckyColor(value)?.hex ?? colors.primary;
}

export function localizedLuckyColorName(value: string, language: string): string {
  const entry = findLuckyColor(value);
  if (!entry) return value;
  return language === 'en' ? entry.name_en : entry.name_zh;
}
