-- 在 Supabase SQL Editor 里跑：给"历史提问"列表加删除功能，需要这条 RLS 策略才能真正删掉

drop policy if exists "users delete own divination turns" on divination_turns;
create policy "users delete own divination turns"
  on divination_turns for delete
  using (auth.uid() = user_id);
