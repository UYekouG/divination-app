import { colors } from './theme';

export type PaperPattern = 'solid' | 'stripe' | 'dot';

export type PaperStyleId =
  | 'rose-solid'
  | 'rose-stripe'
  | 'rose-dot'
  | 'sky-solid'
  | 'sky-stripe'
  | 'sky-dot'
  | 'gold-solid'
  | 'gold-stripe'
  | 'gold-dot';

export type PaperStyle = {
  id: PaperStyleId;
  color: string;
  pattern: PaperPattern;
};

// 折纸条的花色目录：3 种色调 x 3 种图案，跟心情表情用过的 3x3 排布呼应
export const PAPER_STYLES: PaperStyle[] = [
  { id: 'rose-solid', color: colors.accentRose, pattern: 'solid' },
  { id: 'rose-stripe', color: colors.accentRose, pattern: 'stripe' },
  { id: 'rose-dot', color: colors.accentRose, pattern: 'dot' },
  { id: 'sky-solid', color: colors.accentBlue, pattern: 'solid' },
  { id: 'sky-stripe', color: colors.accentBlue, pattern: 'stripe' },
  { id: 'sky-dot', color: colors.accentBlue, pattern: 'dot' },
  { id: 'gold-solid', color: colors.accentGold, pattern: 'solid' },
  { id: 'gold-stripe', color: colors.accentGold, pattern: 'stripe' },
  { id: 'gold-dot', color: colors.accentGold, pattern: 'dot' },
];

export function getPaperStyle(id: string): PaperStyle {
  return PAPER_STYLES.find((p) => p.id === id) ?? PAPER_STYLES[0];
}

export function randomPaperStyleId(): PaperStyleId {
  return PAPER_STYLES[Math.floor(Math.random() * PAPER_STYLES.length)].id;
}
