import type { CustomSpread, CustomSpreadPosition } from './spreads';
import { supabase } from './supabase';

export async function fetchCustomSpreads(userId: string): Promise<CustomSpread[]> {
  const { data, error } = await supabase
    .from('custom_spreads')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as CustomSpread[];
}

export async function createCustomSpread(
  userId: string,
  name: string,
  positions: CustomSpreadPosition[]
): Promise<CustomSpread> {
  const { data, error } = await supabase
    .from('custom_spreads')
    .insert({ user_id: userId, name, positions })
    .select('*')
    .single();

  if (error) throw error;
  return data as CustomSpread;
}

export async function deleteCustomSpread(id: string): Promise<void> {
  const { error } = await supabase.from('custom_spreads').delete().eq('id', id);
  if (error) throw error;
}
