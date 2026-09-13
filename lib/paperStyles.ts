export type PaperPattern = 'solid' | 'stripe' | 'dot';

export type PaperStyleId =
  | 'red-dot'
  | 'orange-stripe'
  | 'yellow-solid'
  | 'green-stripe'
  | 'cyan-dot'
  | 'blue-stripe'
  | 'purple-dot'
  | 'pink-stripe';

export type PaperStyle = {
  id: PaperStyleId;
  color: string;
  pattern: PaperPattern;
  // 花纹里第二种颜色——特意不用统一的白色，每个色系搭一个撞色，看起来更像挑过的花色而不是同一批货
  accent?: string;
};

// 8 种低饱和色系，红橙黄绿青蓝紫粉各一个，每个搭配不同花纹和撞色
export const PAPER_STYLES: PaperStyle[] = [
  { id: 'red-dot', color: '#E3A8A3', pattern: 'dot', accent: '#F0D48A' },
  { id: 'orange-stripe', color: '#EDBA8C', pattern: 'stripe', accent: '#8FC4C0' },
  { id: 'yellow-solid', color: '#EDDA9E', pattern: 'solid' },
  { id: 'green-stripe', color: '#A7CBA6', pattern: 'stripe', accent: '#E8AFC4' },
  { id: 'cyan-dot', color: '#9DCDCC', pattern: 'dot', accent: '#E8927E' },
  { id: 'blue-stripe', color: '#9FBEDD', pattern: 'stripe', accent: '#EDC28A' },
  { id: 'purple-dot', color: '#BBA7DA', pattern: 'dot', accent: '#D8E39A' },
  { id: 'pink-stripe', color: '#E4AFC8', pattern: 'stripe', accent: '#9BC9A0' },
];

export function getPaperStyle(id: string): PaperStyle {
  return PAPER_STYLES.find((p) => p.id === id) ?? PAPER_STYLES[0];
}

export function randomPaperStyleId(): PaperStyleId {
  return PAPER_STYLES[Math.floor(Math.random() * PAPER_STYLES.length)].id;
}
