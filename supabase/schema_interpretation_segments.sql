-- 在 Supabase 项目的 SQL Editor 里粘贴运行
-- 综合解读拆成三段（一句话总结/详细段落/一句话建议）用于前端逐段揭示；旧数据没有这一列时回退成一次性展示 interpretation

alter table divination_turns add column if not exists interpretation_segments jsonb;
