-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- Project Settings 左侧菜单 -> SQL Editor -> New query -> 粘贴 -> Run

create table if not exists tarot_cards (
  id text primary key,
  name_zh text not null,
  name_en text not null,
  image_url text,
  upright_meaning_zh text not null,
  upright_meaning_en text not null,
  reversed_meaning_zh text not null,
  reversed_meaning_en text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table tarot_cards enable row level security;

drop policy if exists "tarot_cards readable by everyone" on tarot_cards;
create policy "tarot_cards readable by everyone"
  on tarot_cards for select
  using (true);

create table if not exists daily_fortunes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fortune_date date not null,
  card_id text not null references tarot_cards (id),
  is_reversed boolean not null default false,
  interpretation text not null,
  created_at timestamptz not null default now(),
  unique (user_id, fortune_date)
);

alter table daily_fortunes enable row level security;

drop policy if exists "users select own daily fortunes" on daily_fortunes;
create policy "users select own daily fortunes"
  on daily_fortunes for select
  using (auth.uid() = user_id);

drop policy if exists "users insert own daily fortunes" on daily_fortunes;
create policy "users insert own daily fortunes"
  on daily_fortunes for insert
  with check (auth.uid() = user_id);
