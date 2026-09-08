import { localizedCardMeaning, localizedCardName } from './cardLocale';
import i18n, { type LanguageCode } from './i18n';
import { supabase } from './supabase';
import { drawRandomCard } from './tarot';
import type { DivinationSession, DivinationTurnWithCard, TarotCard } from './types';

export type PreparedTurn = {
  card: TarotCard;
  isReversed: boolean;
  interpretation: string;
  language: LanguageCode;
};

export async function fetchActiveSession(userId: string): Promise<DivinationSession | null> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .select('*')
    .eq('user_id', userId)
    .is('ended_at', null)
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as DivinationSession | null;
}

export async function startSession(userId: string): Promise<DivinationSession> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .insert({ user_id: userId })
    .select('*')
    .single();

  if (error) throw error;
  return data as DivinationSession;
}

export async function fetchSessionTurns(sessionId: string): Promise<DivinationTurnWithCard[]> {
  const { data, error } = await supabase
    .from('divination_turns')
    .select('*, card:tarot_cards(*)')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as DivinationTurnWithCard[];
}

// 抽牌 + 调用 AI，但先不写数据库——配合洗牌/摊牌的仪式感动画，
// 让网络请求在动画播放期间就在后台完成
export async function prepareTurn(
  question: string,
  previousTurns: DivinationTurnWithCard[],
  language: LanguageCode
): Promise<PreparedTurn> {
  const { card, isReversed } = await drawRandomCard();
  const cardName = localizedCardName(card, language);
  const cardMeaning = localizedCardMeaning(card, isReversed, language);

  const { data: aiData, error: aiError } = await supabase.functions.invoke('interpret-divination', {
    body: {
      question,
      cardName,
      isReversed,
      cardMeaning,
      language,
      history: previousTurns.map((turn) => ({
        question: turn.question,
        cardName: localizedCardName(turn.card, language),
        interpretation: turn.interpretation,
      })),
    },
  });

  if (aiError) {
    const message = (aiError as { context?: { error?: string } }).context?.error ?? aiError.message;
    throw new Error(message);
  }
  if (aiData?.error) {
    throw new Error(aiData.error as string);
  }

  const interpretation = aiData?.interpretation as string | undefined;
  if (!interpretation) {
    throw new Error(i18n.t('errors.aiEmpty'));
  }

  return { card, isReversed, interpretation, language };
}

// 用户完成翻牌仪式后，把已经准备好的结果落库
export async function commitTurn(
  session: DivinationSession,
  question: string,
  prepared: PreparedTurn
): Promise<DivinationTurnWithCard> {
  const { data, error } = await supabase
    .from('divination_turns')
    .insert({
      session_id: session.id,
      user_id: session.user_id,
      question,
      card_id: prepared.card.id,
      is_reversed: prepared.isReversed,
      interpretation: prepared.interpretation,
      language: prepared.language,
    })
    .select('*, card:tarot_cards(*)')
    .single();

  if (error) throw error;
  return data as DivinationTurnWithCard;
}

// 问题和牌都不变，只是把这条记录的解读文字换成当前语言重新生成一份
export async function regenerateTurnInterpretation(
  turn: DivinationTurnWithCard,
  language: LanguageCode
): Promise<DivinationTurnWithCard> {
  const cardName = localizedCardName(turn.card, language);
  const cardMeaning = localizedCardMeaning(turn.card, turn.is_reversed, language);

  const { data: aiData, error: aiError } = await supabase.functions.invoke('interpret-divination', {
    body: { question: turn.question, cardName, isReversed: turn.is_reversed, cardMeaning, language },
  });

  const interpretation = !aiError && !aiData?.error ? (aiData?.interpretation as string | undefined) : undefined;
  if (!interpretation) return turn;

  const { data, error } = await supabase
    .from('divination_turns')
    .update({ interpretation, language })
    .eq('id', turn.id)
    .select('*, card:tarot_cards(*)')
    .single();

  if (error) throw error;
  return data as DivinationTurnWithCard;
}

export async function endSession(
  sessionId: string,
  mood: string | null,
  reflection: string | null,
  decision: string | null
): Promise<DivinationSession> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .update({
      ended_at: new Date().toISOString(),
      mood: mood || null,
      reflection: reflection || null,
      decision: decision || null,
    })
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) throw error;
  return data as DivinationSession;
}
