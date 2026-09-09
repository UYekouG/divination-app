import { supabase } from './supabase';
import type { TarotCard } from './types';

export async function fetchAllTarotCards(): Promise<TarotCard[]> {
  const { data: cards, error } = await supabase.from('tarot_cards').select('*');
  if (error) throw error;
  if (!cards || cards.length === 0) {
    throw new Error('牌库为空，请先在 Supabase SQL Editor 里执行 supabase/seed_tarot_cards.sql');
  }
  return cards as TarotCard[];
}

export function buildCardMap(cards: TarotCard[]): Map<string, TarotCard> {
  return new Map(cards.map((c) => [c.id, c]));
}

export async function drawRandomCard(): Promise<{ card: TarotCard; isReversed: boolean }> {
  const cards = await fetchAllTarotCards();
  const card = cards[Math.floor(Math.random() * cards.length)];
  const isReversed = Math.random() < 0.5;
  return { card, isReversed };
}

// 从牌堆里不重复地抽 n 张牌，每张各自独立判断正逆位——一个牌阵里不会出现重复的牌
export async function drawRandomCards(n: number): Promise<{ card: TarotCard; isReversed: boolean }[]> {
  const cards = await fetchAllTarotCards();
  const shuffled = [...cards].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n).map((card) => ({ card, isReversed: Math.random() < 0.5 }));
}
