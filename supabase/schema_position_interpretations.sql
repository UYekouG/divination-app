-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 多牌阵除了整体解读，还要给每个位置各自的解读；单张牌不需要，这一列会是 null

alter table divination_turns add column if not exists position_interpretations jsonb;
