import { supabase } from './supabase';
import type { DailyFortuneWithCard, JournalEntry } from './types';

export type DayHistory = {
  date: string;
  fortune: DailyFortuneWithCard | null;
  journalEntries: JournalEntry[];
};

export async function fetchHistory(userId: string): Promise<DayHistory[]> {
  const [{ data: fortunes, error: fortuneError }, { data: entries, error: entriesError }] = await Promise.all([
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
  ]);

  if (fortuneError) throw fortuneError;
  if (entriesError) throw entriesError;

  const byDate = new Map<string, DayHistory>();

  const getDay = (date: string): DayHistory => {
    let day = byDate.get(date);
    if (!day) {
      day = { date, fortune: null, journalEntries: [] };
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

  return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
}

export async function fetchDayHistory(userId: string, date: string): Promise<DayHistory> {
  const [{ data: fortune, error: fortuneError }, { data: entries, error: entriesError }] = await Promise.all([
    supabase
      .from('daily_fortunes')
      .select('*, card:tarot_cards(*)')
      .eq('user_id', userId)
      .eq('fortune_date', date)
      .maybeSingle(),
    supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .eq('entry_date', date)
      .order('created_at', { ascending: false }),
  ]);

  if (fortuneError) throw fortuneError;
  if (entriesError) throw entriesError;

  return {
    date,
    fortune: (fortune as DailyFortuneWithCard | null) ?? null,
    journalEntries: (entries ?? []) as JournalEntry[],
  };
}
