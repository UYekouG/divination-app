import { colors } from './theme';

export type CardSuit = 'wands' | 'cups' | 'swords' | 'pentacles' | 'major';

// 牌库里没有单独存花色字段，牌 id 本身就带着花色信息（如 king_of_cups），
// 大阿尔卡纳（如 fool、tower）没有 "_of_x" 后缀，归为 major
export function getCardSuit(cardId: string): CardSuit {
  if (cardId.endsWith('_of_wands')) return 'wands';
  if (cardId.endsWith('_of_cups')) return 'cups';
  if (cardId.endsWith('_of_swords')) return 'swords';
  if (cardId.endsWith('_of_pentacles')) return 'pentacles';
  return 'major';
}

// 翻牌揭晓瞬间的色调反馈：每个花色一个主题色，大阿尔卡纳用主色调突出"抽到大牌"的仪式感
export const suitColors: Record<CardSuit, string> = {
  wands: colors.accentGold,
  cups: colors.accentBlue,
  swords: '#B8C4D9',
  pentacles: colors.accentGreen,
  major: colors.primary,
};
