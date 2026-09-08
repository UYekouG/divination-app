-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 每日运势不需要长期保留：允许用户删除自己的旧记录，
-- App 每次打开"今日运势"时会自动清掉不是今天的记录

drop policy if exists "users delete own daily fortunes" on daily_fortunes;
create policy "users delete own daily fortunes"
  on daily_fortunes for delete
  using (auth.uid() = user_id);
