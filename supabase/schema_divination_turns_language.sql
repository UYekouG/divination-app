-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 给追问记录加语言标记，切换语言时用来判断某条历史提问是否需要重新生成解读；
-- 同时补一个 update 策略，好把重新生成的文字写回同一条记录

alter table divination_turns add column if not exists language text;

drop policy if exists "users update own divination turns" on divination_turns;
create policy "users update own divination turns"
  on divination_turns for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
