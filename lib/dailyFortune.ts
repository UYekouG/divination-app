import { localizedCardMeaning, localizedCardName } from './cardLocale';
import { todayDateString } from './date';
import type { LanguageCode } from './i18n';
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
  cardName: string,
  isReversed: boolean,
  cardMeaning: string,
  language: LanguageCode
): Promise<DailyFortuneDetail | null> {
  try {
    const { data, error } = await supabase.functions.invoke('interpret-daily-fortune', {
      body: { cardName, isReversed, cardMeaning, language },
    });
    if (error || !data?.detail) return null;
    return { ...(data.detail as DailyFortuneDetail), language };
  } catch {
    return null;
  }
}

export async function drawDailyFortune(userId: string, language: LanguageCode): Promise<DailyFortuneWithCard> {
  const { card, isReversed } = await drawRandomCard();
  const cardName = localizedCardName(card, language);
  const cardMeaning = localizedCardMeaning(card, isReversed, language);
  // 详细解析生成失败也不阻塞抽牌本身，此时只保留基础的正逆位含义
  const detail = await generateDetail(cardName, isReversed, cardMeaning, language);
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

// 今天的牌不变，只是把文字解读换成用户当前选的语言重新生成一份
export async function regenerateFortuneDetail(
  fortune: DailyFortuneWithCard,
  language: LanguageCode
): Promise<DailyFortuneWithCard> {
  const cardName = localizedCardName(fortune.card, language);
  const cardMeaning = localizedCardMeaning(fortune.card, fortune.is_reversed, language);
  const detail = await generateDetail(cardName, fortune.is_reversed, cardMeaning, language);
  if (!detail) return fortune;

  const { data, error } = await supabase
    .from('daily_fortunes')
    .update({ interpretation: detail.overall, detail })
    .eq('id', fortune.id)
    .select('*, card:tarot_cards(*)')
    .single();

  if (error) throw error;
  return data as DailyFortuneWithCard;
}
