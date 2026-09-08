-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 切换语言时需要把今天运势的文字解读重新生成一份并覆盖写回同一条记录

drop policy if exists "users update own daily fortunes" on daily_fortunes;
create policy "users update own daily fortunes"
  on daily_fortunes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
