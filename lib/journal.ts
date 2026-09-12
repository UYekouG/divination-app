import { todayDateString } from './date';
import { supabase } from './supabase';
import type { JournalEntry } from './types';
import type { MoodId } from './moods';

export async function fetchTodayEntries(userId: string): Promise<JournalEntry[]> {
  const { data, error } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .eq('entry_date', todayDateString())
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as JournalEntry[];
}

// 历史总览的日历用：每天只取最新一条记录的心情
export async function fetchMoodByDate(userId: string): Promise<Record<string, MoodId>> {
  const { data, error } = await supabase
    .from('journal_entries')
    .select('entry_date, mood, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const map: Record<string, MoodId> = {};
  for (const row of data ?? []) {
    if (!(row.entry_date in map)) {
      map[row.entry_date] = row.mood as MoodId;
    }
  }
  return map;
}

export async function createJournalEntry(
  userId: string,
  mood: MoodId,
  content: string
): Promise<JournalEntry> {
  const { data, error } = await supabase
    .from('journal_entries')
    .insert({
      user_id: userId,
      entry_date: todayDateString(),
      mood,
      content,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as JournalEntry;
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const { error } = await supabase.from('journal_entries').delete().eq('id', id);
  if (error) throw error;
}
