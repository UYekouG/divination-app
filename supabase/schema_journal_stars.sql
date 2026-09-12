-- 在 Supabase SQL Editor 里跑，紧接着 schema_journal.sql 之后执行
-- 记录功能从"选心情+写文字"改成"折一颗纸星星"：journal_entries 加一列 paper_style，
-- 旧记录自动补一个随机花色，心情不再是必填项（列还在，只是不再用）

alter table journal_entries add column if not exists paper_style text;

update journal_entries
set paper_style = (
  array['rose-solid','rose-stripe','rose-dot','sky-solid','sky-stripe','sky-dot','gold-solid','gold-stripe','gold-dot']
)[floor(random() * 9 + 1)]
where paper_style is null;

alter table journal_entries alter column paper_style set not null;
alter table journal_entries alter column mood drop not null;

drop policy if exists "users delete own journal entries" on journal_entries;
create policy "users delete own journal entries"
  on journal_entries for delete
  using (auth.uid() = user_id);

drop policy if exists "users update own journal entries" on journal_entries;
create policy "users update own journal entries"
  on journal_entries for update
  using (auth.uid() = user_id);
