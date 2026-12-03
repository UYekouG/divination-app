import { localDateStringFromISO } from './date';
import { readAllSessions, readAllTurns, resolveTurnCards } from './divination';
import type { LanguageCode } from './i18n';
import { buildCardMap } from './tarot';
import type { DivinationTurn } from './types';

export type PastSessionSummary = {
  id: string;
  date: string;
  firstQuestion: string;
  spreadName: string;
  turnCount: number;
};

// 问事界面里"历史提问"列表用：按整轮占卜分组——补充情况后的细读和最初的问题本来就是同一轮里发生的事，
// 不应该在列表里被拆成互不相干的两条。解读出结果就自动保存，没有任何解读的空轮次会被跳过
export async function fetchPastSessions(language: LanguageCode, limit = 20): Promise<PastSessionSummary[]> {
  const [sessions, turns] = await Promise.all([readAllSessions(), readAllTurns()]);
  if (sessions.length === 0) return [];

  const cardMap = buildCardMap();
  const turnsBySession = new Map<string, DivinationTurn[]>();
  for (const turn of [...turns].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const list = turnsBySession.get(turn.session_id) ?? [];
    list.push(turn);
    turnsBySession.set(turn.session_id, list);
  }

  const summaries: PastSessionSummary[] = [];
  const ordered = [...sessions].sort((a, b) => b.started_at.localeCompare(a.started_at));
  for (const session of ordered) {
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
    if (summaries.length >= limit) break;
  }
  return summaries;
}
