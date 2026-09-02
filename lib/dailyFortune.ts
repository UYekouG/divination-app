import { todayDateString } from './date';
import { supabase } from './supabase';
import { drawRandomCard } from './tarot';
import type { DailyFortuneWithCard } from './types';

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
  const { card, isReversed } = await drawRandomCard();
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
