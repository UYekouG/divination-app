import { localizedCardMeaning, localizedCardName } from './cardLocale';
import { todayDateString } from './date';
import type { LanguageCode } from './i18n';
import { supabase } from './supabase';
import { buildCardMap, drawRandomCards, fetchAllTarotCards } from './tarot';
import type { DailyFortuneDetail, DailyFortuneWithCard, FortuneDomain, TarotCard } from './types';

export const FORTUNE_DOMAINS: FortuneDomain[] = ['love', 'wealth', 'career', 'health', 'study'];

type DrawnCard = { card: TarotCard; isReversed: boolean };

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

function describeCard({ card, isReversed }: DrawnCard, language: LanguageCode) {
  return {
    cardName: localizedCardName(card, language),
    isReversed,
    cardMeaning: localizedCardMeaning(card, isReversed, language),
  };
}

async function generateDetail(
  main: DrawnCard,
  domainCards: Partial<Record<FortuneDomain, DrawnCard>>,
  language: LanguageCode
): Promise<DailyFortuneDetail | null> {
  const domainPayload = Object.fromEntries(
    Object.entries(domainCards).map(([domain, drawn]) => [domain, describeCard(drawn as DrawnCard, language)])
  );
  try {
    const { data, error } = await supabase.functions.invoke('interpret-daily-fortune', {
      body: { ...describeCard(main, language), domainCards: domainPayload, language },
    });
    if (error || !data?.detail) return null;
    const domainIds = Object.fromEntries(
      Object.entries(domainCards).map(([domain, drawn]) => [
        domain,
        { cardId: (drawn as DrawnCard).card.id, isReversed: (drawn as DrawnCard).isReversed },
      ])
    );
    return { ...(data.detail as DailyFortuneDetail), domainCards: domainIds, language };
  } catch {
    return null;
  }
}

export async function drawDailyFortune(userId: string, language: LanguageCode): Promise<DailyFortuneWithCard> {
  // 一次不重复地抽 6 张：第一张是今天的主牌，后面 5 张分给感情/财富/事业/身心/学业各一张
  const [main, ...rest] = await drawRandomCards(1 + FORTUNE_DOMAINS.length);
  const domainCards = Object.fromEntries(FORTUNE_DOMAINS.map((d, i) => [d, rest[i]])) as Record<
    FortuneDomain,
    DrawnCard
  >;
  // 详细解析生成失败也不阻塞抽牌本身，此时只保留基础的正逆位含义
  const detail = await generateDetail(main, domainCards, language);
  const interpretation = detail?.overall ?? localizedCardMeaning(main.card, main.isReversed, language);

  const { data, error } = await supabase
    .from('daily_fortunes')
    .insert({
      user_id: userId,
      fortune_date: todayDateString(),
      card_id: main.card.id,
      is_reversed: main.isReversed,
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

// 今天的牌（包括各领域的辅助牌）都不变，只是把文字解读换成用户当前选的语言重新生成一份
export async function regenerateFortuneDetail(
  fortune: DailyFortuneWithCard,
  language: LanguageCode
): Promise<DailyFortuneWithCard> {
  const savedDomains = fortune.detail?.domainCards ?? {};
  const domainCards: Partial<Record<FortuneDomain, DrawnCard>> = {};
  if (Object.keys(savedDomains).length > 0) {
    const cardMap = buildCardMap(await fetchAllTarotCards());
    for (const [domain, saved] of Object.entries(savedDomains)) {
      const card = saved ? cardMap.get(saved.cardId) : undefined;
      if (card && saved) domainCards[domain as FortuneDomain] = { card, isReversed: saved.isReversed };
    }
  }
  const detail = await generateDetail({ card: fortune.card, isReversed: fortune.is_reversed }, domainCards, language);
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
