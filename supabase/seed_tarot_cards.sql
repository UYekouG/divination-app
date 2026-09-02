-- 大阿卡纳 22 张牌种子数据（先跑通主链路，image_url 留空，等美术资源出来后再补图）
-- 在 schema.sql 执行完之后运行这个文件

insert into tarot_cards (id, name_zh, name_en, upright_meaning_zh, upright_meaning_en, reversed_meaning_zh, reversed_meaning_en, sort_order) values
('fool', '愚人', 'The Fool', '新的开始，勇敢地迈出未知的第一步，保持初心与冒险精神。', 'A fresh start. Step into the unknown with an open heart and a willingness to take a leap.', '冲动行事，缺乏准备，需要多一分谨慎再行动。', 'Recklessness or a lack of preparation. Slow down before you leap.', 0),
('magician', '魔术师', 'The Magician', '你已具备实现目标所需的一切资源，专注意志就能心想事成。', 'You already have the tools and resources you need. Focused will can turn intention into reality.', '资源被误用，或是空有想法却迟迟没有行动。', 'Misused talent or scattered energy that never turns into action.', 1),
('high_priestess', '女祭司', 'The High Priestess', '倾听直觉，答案往往藏在潜意识和沉静之中，不必急于表态。', 'Trust your intuition. The answer is quieter than the noise around you — listen inward.', '忽视内心的声音，或是隐瞒了本该说出口的真相。', 'Ignoring your inner voice, or a truth being kept hidden.', 2),
('empress', '皇后', 'The Empress', '丰盛、滋养与创造力正在生长，享受这份自然流动的富足。', 'Abundance, nurturing, and creativity are flowing. Let growth happen naturally.', '过度付出导致耗竭，或是创造力暂时受阻。', 'Overgiving leading to burnout, or blocked creativity.', 3),
('emperor', '皇帝', 'The Emperor', '用清晰的结构和纪律为目标搭建稳固的框架，掌控大局。', 'Structure and discipline give your goals a solid foundation. Take charge with clarity.', '过度控制，或是权威受到挑战，需要放松掌控。', 'Excessive control, or authority being challenged — time to loosen the grip.', 4),
('hierophant', '教皇', 'The Hierophant', '传统、经验与他人的指导会给你带来有用的参照。', 'Tradition, mentorship, and established wisdom offer a useful guide right now.', '打破常规，走一条属于自己的路，不必墨守成规。', 'Breaking with convention and finding your own path instead of the expected one.', 5),
('lovers', '恋人', 'The Lovers', '一次重要的选择或连接正在发生，忠于内心的价值观去决定。', 'An important choice or connection is at hand. Choose in line with your real values.', '关系中的失衡，或是一个让你左右为难的抉择。', 'Imbalance in a relationship, or a decision that pulls you in two directions.', 6),
('chariot', '战车', 'The Chariot', '凭借意志力和专注，你能在冲突的力量之间开出一条路。', 'Willpower and focus let you drive forward even amid conflicting forces.', '方向感缺失，或是被内耗拖住了前进的脚步。', 'Loss of direction, or being held back by internal conflict.', 7),
('strength', '力量', 'Strength', '用温柔而坚定的耐心去驯服恐惧，内在的力量比蛮力更持久。', 'Gentle, patient resolve tames fear. Inner strength outlasts brute force.', '自我怀疑，或是用强硬压制代替了真正的耐心。', 'Self-doubt, or forcing things instead of holding steady with patience.', 8),
('hermit', '隐者', 'The Hermit', '退一步向内探寻，独处带来的洞察值得你慢下来聆听。', 'Step back and look inward. Solitude brings insight worth slowing down for.', '过度孤立自己，或是逃避该面对的人和事。', 'Withdrawing too far, or avoiding people and situations you need to face.', 9),
('wheel_of_fortune', '命运之轮', 'Wheel of Fortune', '变化的节点已经到来，顺势而为比强行抗拒更明智。', 'A turning point has arrived. Flow with the change rather than resist it.', '感觉被命运摆布，或是一段循环还未真正打破。', 'Feeling at the mercy of circumstance, or stuck in a cycle not yet broken.', 10),
('justice', '正义', 'Justice', '如实面对因果，公正、诚实和平衡会带来清晰的结果。', 'Face cause and effect honestly. Fairness and balance bring a clear outcome.', '结果有失公允，或是逃避了本该承担的责任。', 'An unfair outcome, or avoiding a responsibility you need to own.', 11),
('hanged_man', '倒吊人', 'The Hanged Man', '暂停下来换个角度看问题，主动的等待也是一种前进。', 'Pause and see things from a new angle. Willing surrender is its own kind of progress.', '停滞不前，或是抗拒一个其实必要的暂停。', 'Feeling stuck, or resisting a pause that is actually necessary.', 12),
('death', '死神', 'Death', '一个阶段正在结束，为新的开始腾出空间，不必恐惧告别。', 'An ending is unfolding, making space for something new. Do not fear the closing chapter.', '抗拒改变，或是紧抓着早该放下的东西不放。', 'Resisting change, or clinging to something that already needs to be let go.', 13),
('temperance', '节制', 'Temperance', '在两个极端之间找到平衡，耐心调和会带来长久的和谐。', 'Balance between extremes. Patient blending creates lasting harmony.', '失衡与过度，生活中某个部分需要重新校准。', 'Imbalance or excess — something in your life needs recalibrating.', 14),
('devil', '恶魔', 'The Devil', '留意让你上瘾或束缚自己的模式，看清它才能选择自由。', 'Notice the patterns or attachments that bind you. Awareness is the first step to freedom.', '正在挣脱一段束缚关系或习惯，解放已经开始。', 'Breaking free from a binding pattern or relationship — liberation is underway.', 15),
('tower', '塔', 'The Tower', '突如其来的变故会打破旧结构，废墟之下往往藏着必要的真相。', 'A sudden upheaval breaks down old structures. Necessary truth often hides in the rubble.', '一直逃避的危机终将到来，不如主动面对以减少冲击。', 'An avoided crisis is catching up — better to face it than let it force its way in.', 16),
('star', '星星', 'The Star', '风暴过后重燃希望，静静地相信事情正在往好的方向走。', 'Hope returns after the storm. Quietly trust that things are moving toward better days.', '信心动摇，或是暂时看不清前方的光。', 'Faltering hope, or a moment where the light ahead feels hard to see.', 17),
('moon', '月亮', 'The Moon', '事情还笼罩在迷雾中，先别急着下判断，让直觉慢慢引路。', 'Things are still shrouded in uncertainty. Hold off on conclusions and let intuition guide you.', '迷雾正在散去，被隐藏的真相即将浮出水面。', 'The fog is lifting — a hidden truth is about to come into view.', 18),
('sun', '太阳', 'The Sun', '明朗、喜悦与成就感照进当下，尽情享受这份好状态。', 'Clarity, joy, and a sense of accomplishment light up the present. Enjoy this bright stretch.', '短暂的低落，好事被一时的乌云稍稍遮住。', 'A brief dip in mood — good things are only temporarily clouded over.', 19),
('judgement', '审判', 'Judgement', '一次自我觉醒或重新评估，召唤你迈向更真实的自己。', 'A moment of awakening or reassessment calls you toward a more authentic self.', '对自己过于苛责，或是还没准备好回应内心的召唤。', 'Being too hard on yourself, or not yet ready to answer an inner calling.', 20),
('world', '世界', 'The World', '一个完整的循环圆满结束，成就感与新的可能同时到来。', 'A full cycle reaches completion. Fulfillment arrives alongside new possibility.', '收尾未尽，或是还差最后一步才能真正圆满。', 'Something left unfinished — one more step stands between you and completion.', 21)
on conflict (id) do update set
  name_zh = excluded.name_zh,
  name_en = excluded.name_en,
  upright_meaning_zh = excluded.upright_meaning_zh,
  upright_meaning_en = excluded.upright_meaning_en,
  reversed_meaning_zh = excluded.reversed_meaning_zh,
  reversed_meaning_en = excluded.reversed_meaning_en,
  sort_order = excluded.sort_order;
