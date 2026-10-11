-- 在 Supabase SQL Editor 里跑，紧接着 schema.sql 之后执行
-- "时间罐头 / Time Capsule" 收藏功能：用户把一段内容（文字/图片/语音/视频/占卜结果）
-- 封进一只罐头，选一个未来的开启时间，到时间之前都打不开

create table if not exists time_cans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- 标签：给未来的我 / 今天的心情 / 一段回忆 / 不想忘记 / 一个愿望 / 一次占卜 / 自定义文字
  label text not null,
  -- 罐头样式 id，对应 components/cans/CanVisual 里的占位/正式美术资源
  can_style text not null,
  content_type text not null check (content_type in ('text', 'photo', 'audio', 'video', 'tarot')),
  -- 灵活存放不同内容类型的payload：{ text } / { photoUrl } / { audioUrl } / { videoUrl } / { tarotTurnId, ... }
  content jsonb not null,
  sealed_at timestamptz not null default now(),
  open_at timestamptz not null,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists time_cans_user_open_idx
  on time_cans (user_id, open_at asc);

alter table time_cans enable row level security;

drop policy if exists "users select own time cans" on time_cans;
create policy "users select own time cans"
  on time_cans for select
  using (auth.uid() = user_id);

drop policy if exists "users insert own time cans" on time_cans;
create policy "users insert own time cans"
  on time_cans for insert
  with check (auth.uid() = user_id);

drop policy if exists "users update own time cans" on time_cans;
create policy "users update own time cans"
  on time_cans for update
  using (auth.uid() = user_id);

drop policy if exists "users delete own time cans" on time_cans;
create policy "users delete own time cans"
  on time_cans for delete
  using (auth.uid() = user_id);
