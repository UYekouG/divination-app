import { todayDateString } from './date';
import { supabase } from './supabase';
import { drawRandomCard } from './tarot';
import type { DailyFortuneDetail, DailyFortuneWithCard } from './types';

// 每日运势不需要长期保留，过了今天就没有意义了——每次打开首页顺手清掉旧记录
export async function deleteOldFortunes(userId: string): Promise<void> {
  const { error } = await supabase
    .from('daily_fortunes')
    .delete()
    .eq('user_id', userId)
    .neq('fortune_date', todayDateString());

  if (error) throw error;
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

async function generateDetail(
  cardNameZh: string,
  isReversed: boolean,
  cardMeaning: string
): Promise<DailyFortuneDetail | null> {
  try {
    const { data, error } = await supabase.functions.invoke('interpret-daily-fortune', {
      body: { cardNameZh, isReversed, cardMeaning },
    });
    if (error || !data?.detail) return null;
    return data.detail as DailyFortuneDetail;
  } catch {
    return null;
  }
}

export async function drawDailyFortune(userId: string): Promise<DailyFortuneWithCard> {
  const { card, isReversed } = await drawRandomCard();
  const cardMeaning = isReversed ? card.reversed_meaning_zh : card.upright_meaning_zh;
  // 详细解析生成失败也不阻塞抽牌本身，此时只保留基础的正逆位含义
  const detail = await generateDetail(card.name_zh, isReversed, cardMeaning);
  const interpretation = detail?.overall ?? cardMeaning;

  const { data, error } = await supabase
    .from('daily_fortunes')
    .insert({
      user_id: userId,
      fortune_date: todayDateString(),
      card_id: card.id,
      is_reversed: isReversed,
      interpretation,
      detail,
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
