-- 在 Supabase SQL Editor 里跑，紧接着前面几个 schema 文件之后执行

create table if not exists divination_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  mood text,
  reflection text,
  decision text,
  created_at timestamptz not null default now()
);

alter table divination_sessions enable row level security;

drop policy if exists "users select own divination sessions" on divination_sessions;
create policy "users select own divination sessions"
  on divination_sessions for select
  using (auth.uid() = user_id);

drop policy if exists "users insert own divination sessions" on divination_sessions;
create policy "users insert own divination sessions"
  on divination_sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists "users update own divination sessions" on divination_sessions;
create policy "users update own divination sessions"
  on divination_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists divination_turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references divination_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question text not null,
  card_id text not null references tarot_cards (id),
  is_reversed boolean not null default false,
  interpretation text not null,
  created_at timestamptz not null default now()
);

create index if not exists divination_turns_session_idx
  on divination_turns (session_id, created_at);

create index if not exists divination_turns_user_created_idx
  on divination_turns (user_id, created_at);

alter table divination_turns enable row level security;

drop policy if exists "users select own divination turns" on divination_turns;
create policy "users select own divination turns"
  on divination_turns for select
  using (auth.uid() = user_id);

drop policy if exists "users insert own divination turns" on divination_turns;
create policy "users insert own divination turns"
  on divination_turns for insert
  with check (auth.uid() = user_id);
