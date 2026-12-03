import { localizedCardMeaning, localizedCardName } from './cardLocale';
import { todayDateString } from './date';
import type { LanguageCode } from './i18n';
import { newId, readJSON, removeKey, STORE_KEYS, writeJSON } from './localStore';
import { supabase } from './supabase';
import { buildCardMap, drawRandomCard } from './tarot';
import type { DailyFortune, DailyFortuneDetail, DailyFortuneWithCard, TarotCard } from './types';

// 今日运势只在本机存一条：过了今天就没有意义了，读的时候发现日期不对就当作没有
async function readStored(): Promise<DailyFortune | null> {
  return readJSON<DailyFortune | null>(STORE_KEYS.dailyFortune, null);
}

function withCard(fortune: DailyFortune): DailyFortuneWithCard | null {
  const card = buildCardMap().get(fortune.card_id);
  return card ? { ...fortune, card } : null;
}

function stripCard(fortune: DailyFortuneWithCard): DailyFortune {
  const { card: _card, ...rest } = fortune;
  return rest;
}

export async function deleteOldFortunes(): Promise<void> {
  const stored = await readStored();
  if (stored && stored.fortune_date !== todayDateString()) {
    await removeKey(STORE_KEYS.dailyFortune);
  }
}

export async function fetchTodayFortune(): Promise<DailyFortuneWithCard | null> {
  const stored = await readStored();
  if (!stored || stored.fortune_date !== todayDateString()) return null;
  return withCard(stored);
}

// cardId 让服务端算出这张牌的花色元素、数字等确定信息，各领域的解读据此拉开差异
async function generateDetail(
  card: TarotCard,
  isReversed: boolean,
  language: LanguageCode
): Promise<DailyFortuneDetail | null> {
  try {
    const { data, error } = await supabase.functions.invoke('interpret-daily-fortune', {
      body: {
        cardId: card.id,
        cardName: localizedCardName(card, language),
        isReversed,
        cardMeaning: localizedCardMeaning(card, isReversed, language),
        language,
      },
    });
    if (error || !data?.detail) return null;
    return { ...(data.detail as DailyFortuneDetail), language };
  } catch {
    return null;
  }
}

export async function drawDailyFortune(language: LanguageCode): Promise<DailyFortuneWithCard> {
  const existing = await fetchTodayFortune();
  if (existing) return existing;

  const { card, isReversed } = await drawRandomCard();
  // 详细解析生成失败也不阻塞抽牌本身，此时只保留基础的正逆位含义
  const detail = await generateDetail(card, isReversed, language);
  const interpretation = detail?.overall ?? localizedCardMeaning(card, isReversed, language);

  const fortune: DailyFortune = {
    id: newId(),
    fortune_date: todayDateString(),
    card_id: card.id,
    is_reversed: isReversed,
    interpretation,
    detail,
    created_at: new Date().toISOString(),
  };
  await writeJSON(STORE_KEYS.dailyFortune, fortune);
  return { ...fortune, card };
}

// 今天的牌不变，只是把文字解读换成用户当前选的语言重新生成一份
export async function regenerateFortuneDetail(
  fortune: DailyFortuneWithCard,
  language: LanguageCode
): Promise<DailyFortuneWithCard> {
  const detail = await generateDetail(fortune.card, fortune.is_reversed, language);
  if (!detail) return fortune;

  const updated: DailyFortuneWithCard = { ...fortune, interpretation: detail.overall, detail };
  await writeJSON(STORE_KEYS.dailyFortune, stripCard(updated));
  return updated;
}
