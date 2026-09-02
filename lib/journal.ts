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
