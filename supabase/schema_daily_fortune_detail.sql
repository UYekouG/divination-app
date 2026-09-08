-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 给每日运势增加更细致的分类解析（感情/财富/事业/身心/学业 + 幸运色/幸运数字）

alter table daily_fortunes add column if not exists detail jsonb;
