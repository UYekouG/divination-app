import { localDateStringFromISO } from './date';
import { resolveTurnCards } from './divination';
import type { LanguageCode } from './i18n';
import { supabase } from './supabase';
import { buildCardMap, fetchAllTarotCards } from './tarot';
import type { DivinationTurn } from './types';

export type PastSessionSummary = {
  id: string;
  date: string;
  firstQuestion: string;
  spreadName: string;
  turnCount: number;
};

// 问事界面里"历史提问"列表用：按整轮占卜分组——追问和最初的问题本来就是同一轮里发生的事，
// 不应该在列表里被拆成互不相干的两条
export async function fetchPastSessions(
  userId: string,
  language: LanguageCode,
  limit = 20
): Promise<PastSessionSummary[]> {
  const { data: sessions, error: sessionsError } = await supabase
    .from('divination_sessions')
    .select('id, started_at')
    .eq('user_id', userId)
    .not('ended_at', 'is', null)
    .order('started_at', { ascending: false })
    .limit(limit);

  if (sessionsError) throw sessionsError;
  if (!sessions || sessions.length === 0) return [];

  const { data: turns, error: turnsError } = await supabase
    .from('divination_turns')
    .select('*')
    .in(
      'session_id',
      sessions.map((s) => s.id)
    )
    .order('created_at', { ascending: true });

  if (turnsError) throw turnsError;

  const cardMap = buildCardMap(await fetchAllTarotCards());
  const turnsBySession = new Map<string, DivinationTurn[]>();
  for (const turn of (turns ?? []) as DivinationTurn[]) {
    const list = turnsBySession.get(turn.session_id) ?? [];
    list.push(turn);
    turnsBySession.set(turn.session_id, list);
  }

  const summaries: PastSessionSummary[] = [];
  for (const session of sessions) {
    const sessionTurns = turnsBySession.get(session.id);
    if (!sessionTurns || sessionTurns.length === 0) continue;
    const first = sessionTurns[0];
    const resolvedFirst = resolveTurnCards(first, cardMap, language);
    summaries.push({
      id: session.id,
      date: localDateStringFromISO(session.started_at),
      firstQuestion: first.question,
      spreadName: resolvedFirst.spreadName,
      turnCount: sessionTurns.length,
    });
  }
  return summaries;
}
