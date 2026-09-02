import { supabase } from './supabase';
import type { TarotCard } from './types';

export async function drawRandomCard(): Promise<{ card: TarotCard; isReversed: boolean }> {
  const { data: cards, error } = await supabase.from('tarot_cards').select('*');
  if (error) throw error;
  if (!cards || cards.length === 0) {
    throw new Error('牌库为空，请先在 Supabase SQL Editor 里执行 supabase/seed_tarot_cards.sql');
  }

  const card = cards[Math.floor(Math.random() * cards.length)] as TarotCard;
  const isReversed = Math.random() < 0.5;
  return { card, isReversed };
}
