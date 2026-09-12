import { todayDateString } from './date';
import type { PaperStyleId } from './paperStyles';
import { supabase } from './supabase';
import type { JournalEntry } from './types';

function monthRange(year: number, month: number) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const start = `${year}-${pad(month + 1)}-01`;
  const nextMonth = new Date(year, month + 1, 1);
  const end = `${nextMonth.getFullYear()}-${pad(nextMonth.getMonth() + 1)}-01`;
  return { start, end };
}

// 罐子用：取某一个月份折进去的所有星星，按写的先后顺序（老星星在下面）
export async function fetchStarsForMonth(userId: string, year: number, month: number): Promise<JournalEntry[]> {
  const { start, end } = monthRange(year, month);
  const { data, error } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .gte('entry_date', start)
    .lt('entry_date', end)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as JournalEntry[];
}

export async function createStar(userId: string, paperStyle: PaperStyleId, content: string): Promise<JournalEntry> {
  const { data, error } = await supabase
    .from('journal_entries')
    .insert({
      user_id: userId,
      entry_date: todayDateString(),
      paper_style: paperStyle,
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
