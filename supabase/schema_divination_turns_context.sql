-- "补充情况"：用户在看完第一次解读后，补充自己的真实处境，AI 用同样的牌重新细读。
-- 这类记录的 cards / spread 跟本轮第一条一样，question 也沿用原问题，补充的文字存在 user_context 里；
-- 普通提问（以及旧的追问记录）这一列是 null。
alter table public.divination_turns add column if not exists user_context text;
