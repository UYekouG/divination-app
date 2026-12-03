-- 去掉账号系统后，AI 解读的每日次数上限改为按来源 IP 计数。
-- 只存 IP 的加盐哈希（每天的盐都不同），不存原始 IP，也不存任何问题内容。
create table if not exists public.ai_usage (
  ip_hash text not null,
  day date not null,
  kind text not null,
  count integer not null default 0,
  primary key (ip_hash, day, kind)
);

-- 开启 RLS 且不建任何 policy：客户端（publishable key）完全读写不到，只有 Edge Function 用 service role 访问
alter table public.ai_usage enable row level security;

-- 原子地 +1 并返回当天累计次数
create or replace function public.increment_ai_usage(p_ip_hash text, p_kind text, p_day date)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.ai_usage (ip_hash, day, kind, count)
  values (p_ip_hash, p_day, p_kind, 1)
  on conflict (ip_hash, day, kind) do update set count = public.ai_usage.count + 1
  returning count;
$$;

revoke all on function public.increment_ai_usage(text, text, date) from public, anon, authenticated;
grant execute on function public.increment_ai_usage(text, text, date) to service_role;
