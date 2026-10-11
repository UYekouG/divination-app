import { colors } from './theme';

// 每日运势的幸运色色板：覆盖红橙黄绿青蓝紫粉棕黑白灰各个色系，AI 每天从中挑一个；
// 用 id 存储，展示时再按语言取名字。最早的 5 个 id（lavender/sage/sky/gold/rose）保留不变，兼容旧记录。
// 这份列表要跟 supabase/functions/interpret-daily-fortune 里的 LUCKY_COLORS 保持一致
export const LUCKY_COLORS: { id: string; name_zh: string; name_en: string; hex: string }[] = [
  { id: 'vermilion', name_zh: '朱砂红', name_en: 'Vermilion', hex: '#D9534F' },
  { id: 'wine', name_zh: '酒红', name_en: 'Wine Red', hex: '#8C2F45' },
  { id: 'coral', name_zh: '珊瑚橙', name_en: 'Coral', hex: '#F2836B' },
  { id: 'tangerine', name_zh: '橘子橙', name_en: 'Tangerine', hex: '#F4A259' },
  { id: 'apricot', name_zh: '杏色', name_en: 'Apricot', hex: '#F7C59F' },
  { id: 'gold', name_zh: '暖阳金', name_en: 'Sunlit Gold', hex: colors.accentGold },
  { id: 'lemon', name_zh: '柠檬黄', name_en: 'Lemon', hex: '#F2E26B' },
  { id: 'olive', name_zh: '橄榄绿', name_en: 'Olive', hex: '#9AA65B' },
  { id: 'sage', name_zh: '鼠尾草绿', name_en: 'Sage Green', hex: colors.accentGreen },
  { id: 'mint', name_zh: '薄荷绿', name_en: 'Mint', hex: '#9DDCC3' },
  { id: 'forest', name_zh: '森林绿', name_en: 'Forest Green', hex: '#4F7F5B' },
  { id: 'teal', name_zh: '湖水青', name_en: 'Teal', hex: '#4FA3A5' },
  { id: 'sky', name_zh: '天空蓝', name_en: 'Sky Blue', hex: colors.accentBlue },
  { id: 'ocean', name_zh: '海洋蓝', name_en: 'Ocean Blue', hex: '#4A8FC7' },
  { id: 'navy', name_zh: '深海蓝', name_en: 'Navy', hex: '#34477A' },
  { id: 'periwinkle', name_zh: '长春花蓝', name_en: 'Periwinkle', hex: '#9AA7E0' },
  { id: 'lavender', name_zh: '薰衣草紫', name_en: 'Lavender', hex: colors.primary },
  { id: 'violet', name_zh: '紫罗兰', name_en: 'Violet', hex: '#7E5BB5' },
  { id: 'plum', name_zh: '梅子紫', name_en: 'Plum', hex: '#8E4E7E' },
  { id: 'rose', name_zh: '玫瑰粉', name_en: 'Rose Pink', hex: colors.accentRose },
  { id: 'blossom', name_zh: '樱花粉', name_en: 'Cherry Blossom', hex: '#F6C1CF' },
  { id: 'caramel', name_zh: '焦糖棕', name_en: 'Caramel', hex: '#B9814F' },
  { id: 'cream', name_zh: '奶油白', name_en: 'Cream', hex: '#F3E9D2' },
  { id: 'silver', name_zh: '月光银', name_en: 'Moonlight Silver', hex: '#C9CDD3' },
  { id: 'ink', name_zh: '墨黑', name_en: 'Ink Black', hex: '#3E3A45' },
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
