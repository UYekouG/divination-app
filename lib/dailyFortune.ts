import { supabase } from './supabase';
import type { DailyFortuneWithCard, TarotCard } from './types';

function todayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function fetchTodayFortune(userId: string): Promise<DailyFortuneWithCard | null> {
  const { data, error } = await supabase
    .from('daily_fortunes')
    .select('*, card:tarot_cards(*)')
    .eq('user_id', userId)
    .eq('fortune_date', todayDateString())
    .maybeSingle();

  if (error) throw error;
  return data as DailyFortuneWithCard | null;
}

export async function drawDailyFortune(userId: string): Promise<DailyFortuneWithCard> {
  const { data: cards, error: cardsError } = await supabase.from('tarot_cards').select('*');
  if (cardsError) throw cardsError;
  if (!cards || cards.length === 0) {
    throw new Error('牌库为空，请先在 Supabase SQL Editor 里执行 supabase/seed_tarot_cards.sql');
  }

  const card = cards[Math.floor(Math.random() * cards.length)] as TarotCard;
  const isReversed = Math.random() < 0.5;
  const interpretation = isReversed ? card.reversed_meaning_zh : card.upright_meaning_zh;

  const { data, error } = await supabase
    .from('daily_fortunes')
    .insert({
      user_id: userId,
      fortune_date: todayDateString(),
      card_id: card.id,
      is_reversed: isReversed,
      interpretation,
    })
    .select('*, card:tarot_cards(*)')
    .single();

  if (error) {
    if (error.code === '23505') {
      const existing = await fetchTodayFortune(userId);
      if (existing) return existing;
    }
    throw error;
  }

  return data as DailyFortuneWithCard;
}
