export type PaperPattern = 'solid' | 'stripe' | 'dot' | 'star';

export type PaperStyleId =
  | 'red-dot'
  | 'orange-stripe'
  | 'yellow-solid'
  | 'green-stripe'
  | 'cyan-dot'
  | 'blue-stripe'
  | 'purple-dot'
  | 'pink-stripe'
  | 'cream-solid'
  | 'pink-solid'
  | 'mint-solid'
  | 'lavender-solid'
  | 'sky-solid'
  | 'coral-dot'
  | 'white-rainbow-star'
  | 'blue-white-star'
  | 'pink-rainbow-star';

export type PaperStyle = {
  id: PaperStyleId;
  color: string;
  pattern: PaperPattern;
  // 花纹里第二种颜色——特意不用统一的白色，每个色系搭一个撞色，看起来更像挑过的花色而不是同一批货
  accent?: string;
  // 星星印花专用：轮流用这几个颜色画小星星，比单一撞色更有"彩色星星"的效果
  accents?: string[];
  // 选纸带轮播里显示给用户看的名字，跟颜色/花纹一一对应
  name_zh: string;
  name_en: string;
};

// 沿用 app 整体奶油+柔和粉彩的低饱和色系：纯色、波点撞色、条纹撞色三大类，
// id 是历史遗留命名（早期几种花色叫 red-dot/purple-dot 这类），已经存进数据库里旧星星的花色，
// 不能改名字，只把配色换成跟牌面插画更协调的这一套
export const PAPER_STYLES: PaperStyle[] = [
  // 纯色
  { id: 'cream-solid', color: '#FFF8EC', pattern: 'solid', name_zh: '奶油白', name_en: 'Cream White' },
  { id: 'pink-solid', color: '#F6D9D2', pattern: 'solid', name_zh: '浅粉', name_en: 'Soft Pink' },
  { id: 'mint-solid', color: '#D9EDDD', pattern: 'solid', name_zh: '薄荷绿', name_en: 'Mint Green' },
  { id: 'lavender-solid', color: '#E6DDF3', pattern: 'solid', name_zh: '淡紫', name_en: 'Soft Lavender' },
  { id: 'sky-solid', color: '#D8ECF5', pattern: 'solid', name_zh: '浅蓝', name_en: 'Sky Blue' },
  { id: 'yellow-solid', color: '#FBEAB8', pattern: 'solid', name_zh: '奶油黄', name_en: 'Butter Yellow' },
  // 波点撞色
  {
    id: 'red-dot',
    color: '#FDF7F2',
    pattern: 'dot',
    accent: '#F0A9A0',
    name_zh: '白底粉点',
    name_en: 'White · Pink Dots',
  },
  {
    id: 'purple-dot',
    color: '#FBF8FD',
    pattern: 'dot',
    accent: '#B7A3DD',
    name_zh: '白底淡紫点',
    name_en: 'White · Lavender Dots',
  },
  {
    id: 'coral-dot',
    color: '#FCEFC6',
    pattern: 'dot',
    accent: '#F0987E',
    name_zh: '淡黄底珊瑚点',
    name_en: 'Pale Yellow · Coral Dots',
  },
  {
    id: 'cyan-dot',
    color: '#C9E8D2',
    pattern: 'dot',
    accent: '#FFFFFF',
    name_zh: '薄荷绿底白点',
    name_en: 'Mint · White Dots',
  },
  // 条纹撞色
  {
    id: 'orange-stripe',
    color: '#CDE9D6',
    pattern: 'stripe',
    accent: '#9C7A5B',
    name_zh: '薄荷绿底咖啡条纹',
    name_en: 'Mint · Coffee Stripes',
  },
  {
    id: 'green-stripe',
    color: '#F3D7D9',
    pattern: 'stripe',
    accent: '#FFFFFF',
    name_zh: '淡粉底白条纹',
    name_en: 'Pink · White Stripes',
  },
  {
    id: 'pink-stripe',
    color: '#E2D6F0',
    pattern: 'stripe',
    accent: '#F5DE9E',
    name_zh: '淡紫底浅黄条纹',
    name_en: 'Lavender · Pale Yellow Stripes',
  },
  {
    id: 'blue-stripe',
    color: '#CFE6F2',
    pattern: 'stripe',
    accent: '#FFFFFF',
    name_zh: '浅蓝底白条纹',
    name_en: 'Sky Blue · White Stripes',
  },
  // 星星印花
  {
    id: 'white-rainbow-star',
    color: '#FDFAF3',
    pattern: 'star',
    accents: ['#F0A9A0', '#F0CC63', '#9FC9DB', '#B7A3DD'],
    name_zh: '白底彩色星星',
    name_en: 'White · Rainbow Stars',
  },
  {
    id: 'blue-white-star',
    color: '#CFE6F2',
    pattern: 'star',
    accents: ['#FFFFFF'],
    name_zh: '蓝底白星星',
    name_en: 'Sky Blue · White Stars',
  },
  {
    id: 'pink-rainbow-star',
    color: '#F6D9D2',
    pattern: 'star',
    accents: ['#FFFFFF', '#F0CC63', '#B7A3DD'],
    name_zh: '粉底彩色星星',
    name_en: 'Pink · Rainbow Stars',
  },
];

export function getPaperStyle(id: string): PaperStyle {
  return PAPER_STYLES.find((p) => p.id === id) ?? PAPER_STYLES[0];
}

export function randomPaperStyleId(): PaperStyleId {
  return PAPER_STYLES[Math.floor(Math.random() * PAPER_STYLES.length)].id;
}

export function localizedPaperName(style: PaperStyle, language: string): string {
  return language === 'en' ? style.name_en : style.name_zh;
}
