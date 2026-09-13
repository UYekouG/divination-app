-- 在 Supabase SQL Editor 里跑：历史提问按整轮占卜删除，需要这条 RLS 策略才能真正删掉
-- （divination_turns 通过外键 on delete cascade 挂在 session 下面，删 session 时会跟着一起删）

drop policy if exists "users delete own divination sessions" on divination_sessions;
create policy "users delete own divination sessions"
  on divination_sessions for delete
  using (auth.uid() = user_id);
