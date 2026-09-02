import { supabase } from './supabase';
import { drawRandomCard } from './tarot';
import type { DivinationSession, DivinationTurnWithCard } from './types';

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

export async function askQuestion(
  session: DivinationSession,
  question: string,
  previousTurns: DivinationTurnWithCard[]
): Promise<DivinationTurnWithCard> {
  const { card, isReversed } = await drawRandomCard();
  const cardMeaning = isReversed ? card.reversed_meaning_zh : card.upright_meaning_zh;

  const { data: aiData, error: aiError } = await supabase.functions.invoke('interpret-divination', {
    body: {
      question,
      cardNameZh: card.name_zh,
      isReversed,
      cardMeaning,
      history: previousTurns.map((turn) => ({
        question: turn.question,
        cardNameZh: turn.card.name_zh,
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
    throw new Error('AI 没有返回有效内容');
  }

  const { data, error } = await supabase
    .from('divination_turns')
    .insert({
      session_id: session.id,
      user_id: session.user_id,
      question,
      card_id: card.id,
      is_reversed: isReversed,
      interpretation,
    })
    .select('*, card:tarot_cards(*)')
    .single();

  if (error) throw error;
  return data as DivinationTurnWithCard;
}

export async function endSession(
  sessionId: string,
  mood: string,
  reflection: string,
  decision: string
): Promise<DivinationSession> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .update({
      ended_at: new Date().toISOString(),
      mood,
      reflection,
      decision,
    })
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) throw error;
  return data as DivinationSession;
}
