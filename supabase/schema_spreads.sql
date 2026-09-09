-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 支持多牌阵：一次追问可以抽不止一张牌，每张牌对应牌阵里的一个位置

-- 旧的单卡列不再是必填（新记录改用下面的 cards jsonb），但保留列本身，
-- 已有数据不受影响
alter table divination_turns alter column card_id drop not null;
alter table divination_turns alter column is_reversed drop not null;

alter table divination_turns add column if not exists spread_id text not null default 'single';
alter table divination_turns add column if not exists spread_custom jsonb;
alter table divination_turns add column if not exists cards jsonb;

-- 把旧的单卡记录回填成新的 cards 数组格式，这样界面只需要一套渲染逻辑
update divination_turns
set cards = jsonb_build_array(jsonb_build_object('position', 0, 'cardId', card_id, 'isReversed', is_reversed))
where cards is null and card_id is not null;

-- 用户自定义牌阵：保存下来才能反复使用，不用每次都重新摆一遍
create table if not exists custom_spreads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  positions jsonb not null,
  created_at timestamptz not null default now()
);

alter table custom_spreads enable row level security;

drop policy if exists "users select own custom spreads" on custom_spreads;
create policy "users select own custom spreads"
  on custom_spreads for select
  using (auth.uid() = user_id);

drop policy if exists "users insert own custom spreads" on custom_spreads;
create policy "users insert own custom spreads"
  on custom_spreads for insert
  with check (auth.uid() = user_id);

drop policy if exists "users delete own custom spreads" on custom_spreads;
create policy "users delete own custom spreads"
  on custom_spreads for delete
  using (auth.uid() = user_id);
