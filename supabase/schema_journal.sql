-- 在 Supabase SQL Editor 里跑，紧接着 schema.sql 之后执行

create table if not exists journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  mood text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists journal_entries_user_date_idx
  on journal_entries (user_id, entry_date desc, created_at desc);

alter table journal_entries enable row level security;

drop policy if exists "users select own journal entries" on journal_entries;
create policy "users select own journal entries"
  on journal_entries for select
  using (auth.uid() = user_id);

drop policy if exists "users insert own journal entries" on journal_entries;
create policy "users insert own journal entries"
  on journal_entries for insert
  with check (auth.uid() = user_id);
