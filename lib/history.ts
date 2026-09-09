import { localDateStringFromISO } from './date';
import { resolveTurnCards } from './divination';
import type { LanguageCode } from './i18n';
import { supabase } from './supabase';
import { buildCardMap, fetchAllTarotCards } from './tarot';
import type { DivinationTurn, JournalEntry, ResolvedDivinationTurn } from './types';

export type DayHistory = {
  date: string;
  journalEntries: JournalEntry[];
};

// 历史总览点进某一天：只看"记录"里写的内容，占卜结果不在这里展示
// （占卜的历史记录在"问事"界面自己的"历史提问"里看）
export async function fetchDayHistory(userId: string, date: string): Promise<DayHistory> {
  const { data, error } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .eq('entry_date', date)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return { date, journalEntries: (data ?? []) as JournalEntry[] };
}

export type PastQuestion = {
  date: string;
  turn: ResolvedDivinationTurn;
};

// 问事界面里"历史提问"列表用：只取已结束轮次里的追问
export async function fetchPastQuestions(
  userId: string,
  language: LanguageCode,
  limit = 20
): Promise<PastQuestion[]> {
  const { data: sessions, error: sessionsError } = await supabase
    .from('divination_sessions')
    .select('id, started_at')
    .eq('user_id', userId)
    .not('ended_at', 'is', null)
    .order('started_at', { ascending: false })
    .limit(limit);

  if (sessionsError) throw sessionsError;
  if (!sessions || sessions.length === 0) return [];

  const dateBySession = new Map(sessions.map((s) => [s.id, localDateStringFromISO(s.started_at)]));

  const { data: turns, error: turnsError } = await supabase
    .from('divination_turns')
    .select('*')
    .in(
      'session_id',
      sessions.map((s) => s.id)
    )
    .order('created_at', { ascending: false });

  if (turnsError) throw turnsError;

  const cardMap = buildCardMap(await fetchAllTarotCards());

  return ((turns ?? []) as DivinationTurn[]).map((turn) => ({
    date: dateBySession.get(turn.session_id) ?? '',
    turn: resolveTurnCards(turn, cardMap, language),
  }));
}
