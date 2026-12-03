import { TAROT_CARDS } from './tarotCards';
import type { TarotCard } from './types';

// 牌库是打包在 App 里的静态数据；保留 async 签名，调用方不用改
export async function fetchAllTarotCards(): Promise<TarotCard[]> {
  return TAROT_CARDS;
}

export function buildCardMap(cards: TarotCard[] = TAROT_CARDS): Map<string, TarotCard> {
  return new Map(cards.map((c) => [c.id, c]));
}

export async function drawRandomCard(): Promise<{ card: TarotCard; isReversed: boolean }> {
  const card = TAROT_CARDS[Math.floor(Math.random() * TAROT_CARDS.length)];
  const isReversed = Math.random() < 0.5;
  return { card, isReversed };
}

// 从牌堆里不重复地抽 n 张牌，每张各自独立判断正逆位——一个牌阵里不会出现重复的牌
export async function drawRandomCards(n: number): Promise<{ card: TarotCard; isReversed: boolean }[]> {
  const shuffled = [...TAROT_CARDS];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, n).map((card) => ({ card, isReversed: Math.random() < 0.5 }));
}
