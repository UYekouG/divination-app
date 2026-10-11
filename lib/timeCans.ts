import { supabase } from './supabase';
import type { TimeCan, TimeCanContent, TimeCanContentType, TimeCanStatus } from './types';

// 罐藏首页用：所有罐头，开启时间越近排越前面
export async function fetchTimeCans(userId: string): Promise<TimeCan[]> {
  const { data, error } = await supabase
    .from('time_cans')
    .select('*')
    .eq('user_id', userId)
    .order('open_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as TimeCan[];
}

export async function fetchTimeCan(id: string): Promise<TimeCan> {
  const { data, error } = await supabase.from('time_cans').select('*').eq('id', id).single();
  if (error) throw error;
  return data as TimeCan;
}

export async function createTimeCan(
  userId: string,
  params: { label: string; canStyle: string; contentType: TimeCanContentType; content: TimeCanContent; openAt: Date }
): Promise<TimeCan> {
  const { data, error } = await supabase
    .from('time_cans')
    .insert({
      user_id: userId,
      label: params.label,
      can_style: params.canStyle,
      content_type: params.contentType,
      content: params.content,
      open_at: params.openAt.toISOString(),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as TimeCan;
}

// 到了开启时间之后，用户主动点"现在打开"才写这一列——到点了不代表自动打开
export async function markTimeCanOpened(id: string): Promise<TimeCan> {
  const { data, error } = await supabase
    .from('time_cans')
    .update({ opened_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;
  return data as TimeCan;
}

export async function deleteTimeCan(id: string): Promise<void> {
  const { error } = await supabase.from('time_cans').delete().eq('id', id);
  if (error) throw error;
}

// 状态不落库，靠 open_at / opened_at 跟当前时间比较现算：
// 已经打开过 -> opened；到了开启时间但还没点开过 -> ready；还没到时间 -> sealed
export function timeCanStatus(can: TimeCan): TimeCanStatus {
  if (can.opened_at) return 'opened';
  return new Date(can.open_at).getTime() <= Date.now() ? 'ready' : 'sealed';
}

// 封存中的罐头列表用："还剩 X 天" 这类粗粒度倒计时——不需要精确到秒
export function daysUntil(target: string): number {
  const ms = new Date(target).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}
