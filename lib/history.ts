import { localDateStringFromISO } from './date';
import { getMood } from './moods';
import { supabase } from './supabase';
import type { DailyFortuneWithCard, DivinationSession, DivinationTurnWithCard, JournalEntry } from './types';

export type DivinationSessionWithTurns = DivinationSession & { turns: DivinationTurnWithCard[] };

export type DayHistory = {
  date: string;
  fortune: DailyFortuneWithCard | null;
  journalEntries: JournalEntry[];
  divinationSessions: DivinationSessionWithTurns[];
};

function emptyDay(date: string): DayHistory {
  return { date, fortune: null, journalEntries: [], divinationSessions: [] };
}

export async function fetchHistory(userId: string): Promise<DayHistory[]> {
  const [
    { data: fortunes, error: fortuneError },
    { data: entries, error: entriesError },
    { data: sessions, error: sessionsError },
    { data: turns, error: turnsError },
  ] = await Promise.all([
    supabase
      .from('daily_fortunes')
      .select('*, card:tarot_cards(*)')
      .eq('user_id', userId)
      .order('fortune_date', { ascending: false }),
    supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('divination_sessions')
      .select('*')
      .eq('user_id', userId)
      .not('ended_at', 'is', null)
      .order('started_at', { ascending: false }),
    supabase
      .from('divination_turns')
      .select('*, card:tarot_cards(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
  ]);

  if (fortuneError) throw fortuneError;
  if (entriesError) throw entriesError;
  if (sessionsError) throw sessionsError;
  if (turnsError) throw turnsError;

  const turnsBySession = new Map<string, DivinationTurnWithCard[]>();
  for (const turn of (turns ?? []) as DivinationTurnWithCard[]) {
    const list = turnsBySession.get(turn.session_id) ?? [];
    list.push(turn);
    turnsBySession.set(turn.session_id, list);
  }

  const byDate = new Map<string, DayHistory>();
  const getDay = (date: string): DayHistory => {
    let day = byDate.get(date);
    if (!day) {
      day = emptyDay(date);
      byDate.set(date, day);
    }
    return day;
  };

  for (const fortune of (fortunes ?? []) as DailyFortuneWithCard[]) {
    getDay(fortune.fortune_date).fortune = fortune;
  }
  for (const entry of (entries ?? []) as JournalEntry[]) {
    getDay(entry.entry_date).journalEntries.push(entry);
  }
  for (const s of (sessions ?? []) as DivinationSession[]) {
    const date = localDateStringFromISO(s.started_at);
    getDay(date).divinationSessions.push({ ...s, turns: turnsBySession.get(s.id) ?? [] });
  }

  return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function fetchDayHistory(userId: string, date: string): Promise<DayHistory> {
  const all = await fetchHistory(userId);
  return all.find((day) => day.date === date) ?? emptyDay(date);
}

export type PastQuestion = {
  date: string;
  turn: DivinationTurnWithCard;
};

// 问事界面里"历史提问"列表用：只取已结束轮次里的追问
export async function fetchPastQuestions(userId: string, limit = 20): Promise<PastQuestion[]> {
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
    .select('*, card:tarot_cards(*)')
    .in(
      'session_id',
      sessions.map((s) => s.id)
    )
    .order('created_at', { ascending: false });

  if (turnsError) throw turnsError;

  return ((turns ?? []) as DivinationTurnWithCard[]).map((turn) => ({
    date: dateBySession.get(turn.session_id) ?? '',
    turn,
  }));
}

export function summarizeDay(day: DayHistory): { emoji: string; preview: string } {
  const moodEvents = [
    ...day.journalEntries.map((entry) => ({ time: entry.created_at, mood: entry.mood, preview: entry.content })),
    ...day.divinationSessions
      .filter((s): s is DivinationSessionWithTurns & { mood: string; ended_at: string } => Boolean(s.mood && s.ended_at))
      .map((s) => ({ time: s.ended_at, mood: s.mood, preview: s.reflection ?? '' })),
  ].sort((a, b) => (a.time < b.time ? 1 : -1));

  const latest = moodEvents[0];
  if (latest) {
    return { emoji: getMood(latest.mood)?.emoji ?? '❓', preview: latest.preview };
  }
  if (day.fortune) {
    return {
      emoji: '🔮',
      preview: `${day.fortune.card.name_zh}${day.fortune.is_reversed ? '（逆位）' : '（正位）'}`,
    };
  }
  if (day.divinationSessions.length > 0) {
    return { emoji: '🔮', preview: '一轮占卜' };
  }
  return { emoji: '❓', preview: '' };
}
