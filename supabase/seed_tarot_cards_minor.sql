-- 56 张小阿卡纳种子数据（权杖/圣杯/宝剑/星币，各 14 张）
-- 在 schema.sql、seed_tarot_cards.sql 之后运行

insert into tarot_cards (id, name_zh, name_en, upright_meaning_zh, upright_meaning_en, reversed_meaning_zh, reversed_meaning_en, sort_order) values

-- 权杖 Wands
('ace_of_wands', '权杖首牌', 'Ace of Wands', '新的灵感和行动力涌现，是开始新项目的好时机。', 'Fresh inspiration and drive are surging. A good moment to start something new.', '灵感落地遇阻，动力还没真正燃起来。', 'A spark that has not caught yet, or inspiration stalling before it becomes action.', 100),
('two_of_wands', '权杖二', 'Two of Wands', '站在十字路口规划长远，手握资源却还在权衡下一步。', 'Standing at a crossroads with resources in hand, weighing the next big move.', '计划过于保守，不敢迈出真正的第一步。', 'Playing it too safe, hesitant to take the real first step.', 101),
('three_of_wands', '权杖三', 'Three of Wands', '前期布局开始见效，视野也随之打开。', 'Early groundwork is paying off, and the horizon is opening up.', '进展比预期慢，需要重新评估方向。', 'Progress slower than hoped — worth reassessing the direction.', 102),
('four_of_wands', '权杖四', 'Four of Wands', '值得庆祝的阶段性成果，稳固的基础带来安全感。', 'A milestone worth celebrating; a solid foundation brings real security.', '庆祝的时机未到，或是根基还不够稳。', 'Not quite time to celebrate, or the foundation still needs shoring up.', 103),
('five_of_wands', '权杖五', 'Five of Wands', '意见纷争带来的竞争与摩擦，其实也是激发创意的机会。', 'Friction and rival opinions clash, but the sparks can fuel real creativity.', '无谓的内耗，争的不是真正重要的事。', 'Energy burned on conflict that was never worth having.', 104),
('six_of_wands', '权杖六', 'Six of Wands', '努力得到认可，自信地享受这份胜利。', 'Effort finally recognized — enjoy this win with confidence.', '认可迟迟未到，或是把外界评价看得太重。', 'Recognition slow to arrive, or weighing others opinions too heavily.', 105),
('seven_of_wands', '权杖七', 'Seven of Wands', '顶住压力守住立场，你比想象中更有底气。', 'Holding your ground under pressure — you are steadier than you think.', '疲于应付各方挑战，感觉快撑不住了。', 'Worn down by challenges from every side, close to burning out.', 106),
('eight_of_wands', '权杖八', 'Eight of Wands', '事情正快速推进，消息和行动都会很快到来。', 'Things are moving fast — news and action are both close at hand.', '进度被延误，沟通出现卡顿。', 'Momentum stalling, communication getting stuck.', 107),
('nine_of_wands', '权杖九', 'Nine of Wands', '带着伤还在坚持，最后一步的韧性最关键。', 'Bruised but still standing — the resilience for this last stretch matters most.', '身心俱疲，需要先喘口气再前进。', 'Running on empty — worth a real pause before pushing on.', 108),
('ten_of_wands', '权杖十', 'Ten of Wands', '责任压得喘不过气，是该考虑放下一些负担了。', 'Carrying more than feels bearable — time to consider setting some of it down.', '主动为难自己，把不必要的担子也扛在肩上。', 'Piling on burdens that were never actually required.', 109),
('page_of_wands', '权杖侍从', 'Page of Wands', '满怀热情去探索新领域，带着孩子气的勇敢。', 'Eager, wide-eyed enthusiasm for exploring something new.', '三分钟热度，计划还停留在空想阶段。', 'Enthusiasm that fizzles fast, plans still stuck at the daydream stage.', 110),
('knight_of_wands', '权杖骑士', 'Knight of Wands', '冲劲十足、说做就做，行动力是这张牌的关键词。', 'Bold and quick to act — momentum is the whole story here.', '太过冲动莽撞，没想清楚就贸然行事。', 'Charging in without thinking it through.', 111),
('queen_of_wands', '权杖皇后', 'Queen of Wands', '自信、有感染力，用热情吸引他人靠近。', 'Confident and magnetic, drawing people in with genuine warmth.', '自信变成了强势，或是内心藏着不安。', 'Confidence tipping into overbearing, or masking a quieter insecurity.', 112),
('king_of_wands', '权杖国王', 'King of Wands', '有远见的领导力，能把热情转化成实际成果。', 'Visionary leadership that turns passion into real results.', '专断独行，听不进不同的声音。', 'Ruling alone, unwilling to hear other voices.', 113),

-- 圣杯 Cups
('ace_of_cups', '圣杯首牌', 'Ace of Cups', '新的情感或关系正在萌芽，心是满溢的。', 'A new feeling or connection is beginning to bloom, heart wide open.', '情感表达受阻，或是压抑了真实感受。', 'Feelings blocked from surfacing, or a real emotion being held back.', 114),
('two_of_cups', '圣杯二', 'Two of Cups', '一段彼此认可、平等流动的连接正在建立。', 'A mutual, evenly matched connection is forming.', '关系失衡，沟通出现了断层。', 'Imbalance in a relationship, communication breaking down.', 115),
('three_of_cups', '圣杯三', 'Three of Cups', '朋友间的支持与庆祝，快乐因为分享而加倍。', 'Friends celebrating together — joy that doubles when shared.', '小团体里的摩擦，或是有人被排除在外。', 'Friction in a group, or someone left out.', 116),
('four_of_cups', '圣杯四', 'Four of Cups', '对眼前的选择提不起兴趣，其实新的机会就在旁边等你察觉。', 'Feeling numb to what is on offer, while a new option waits nearby unnoticed.', '开始走出麻木，重新对生活有了期待。', 'Coming out of that numbness, curiosity about life returning.', 117),
('five_of_cups', '圣杯五', 'Five of Cups', '沉浸在失落里，别忘了回头看看还剩下的部分。', 'Sitting with a loss — remember to look at what still remains.', '开始释怀，逐渐把注意力转向还拥有的东西。', 'Starting to let go, attention shifting to what is still there.', 118),
('six_of_cups', '圣杯六', 'Six of Cups', '怀旧的温情，也许某段过去正在以新的方式回来。', 'A nostalgic warmth — something from the past may be returning in a new form.', '过度沉溺过去，忘了活在当下。', 'Lingering too long in the past, losing touch with now.', 119),
('seven_of_cups', '圣杯七', 'Seven of Cups', '选择太多反而迷失，需要先看清哪些是真实的。', 'Too many options, losing focus — worth sorting the real from the illusion.', '幻想开始褪去，看清了真正想要的是什么。', 'The illusions are fading, clarity about what is really wanted setting in.', 120),
('eight_of_cups', '圣杯八', 'Eight of Cups', '主动离开看似完整却不再满足的处境，去寻找更深的意义。', 'Walking away from something that looks complete but no longer satisfies, in search of deeper meaning.', '想走却犹豫不决，害怕改变带来的未知。', 'Wanting to leave but hesitating, afraid of the unknown that change brings.', 121),
('nine_of_cups', '圣杯九', 'Nine of Cups', '满足感和心愿达成，享受这份属于自己的圆满。', 'A wish fulfilled — enjoy this contentment, it is earned.', '满足只是表面，内心其实还有空缺。', 'Satisfaction that is only surface-deep, something still missing underneath.', 122),
('ten_of_cups', '圣杯十', 'Ten of Cups', '情感生活的圆满，家人朋友之间的和谐让人安心。', 'Emotional fulfillment — harmony among family and friends that feels steady.', '表面和谐下藏着未解决的矛盾。', 'Harmony on the surface hiding a conflict still unresolved.', 123),
('page_of_cups', '圣杯侍从', 'Page of Cups', '带着好奇心去感受新的情感体验，直觉正悄悄传递讯息。', 'Curious about a new emotional experience, intuition quietly sending signals.', '情绪化或不成熟，容易被一时的感觉带着走。', 'Swept along by a passing feeling, reacting rather than reflecting.', 124),
('knight_of_cups', '圣杯骑士', 'Knight of Cups', '浪漫、理想主义，愿意为了感情或梦想主动追寻。', 'Romantic and idealistic, willing to chase after a feeling or a dream.', '说得多做得少，承诺可能只是一时兴起。', 'More talk than action — a promise that may just be a passing mood.', 125),
('queen_of_cups', '圣杯皇后', 'Queen of Cups', '温柔而敏感，用同理心照顾自己也照顾他人。', 'Gentle and perceptive, holding both self-care and care for others.', '情绪被他人过度影响，边界感有些模糊。', 'Absorbing others emotions too easily, boundaries getting blurry.', 126),
('king_of_cups', '圣杯国王', 'King of Cups', '情绪稳定成熟，能在关心他人的同时不失自己的分寸。', 'Emotionally steady and mature, caring for others without losing yourself.', '表面平静，实则压抑了真实情绪。', 'Calm on the surface while real feelings stay bottled up.', 127),

-- 宝剑 Swords
('ace_of_swords', '宝剑首牌', 'Ace of Swords', '思路突然清晰，真相或关键的想法浮出水面。', 'A sudden burst of clarity — the truth, or a key idea, surfaces.', '想法还很混乱，沟通容易产生误解。', 'Thoughts still tangled, communication prone to misreading.', 128),
('two_of_swords', '宝剑二', 'Two of Swords', '两难之间刻意回避抉择，内心其实已有答案。', 'Avoiding a hard choice between two options, though the answer is already known inside.', '逃避太久，是时候摘下眼罩面对选择。', 'The avoidance has gone on long enough — time to take off the blindfold.', 129),
('three_of_swords', '宝剑三', 'Three of Swords', '直面伤痛，坦白往往比隐忍更早带来疗愈。', 'Facing the hurt head-on — honesty tends to heal faster than silence.', '旧伤还在隐隐作痛，需要更多时间消化。', 'An old wound still aching, needing more time to process.', 130),
('four_of_swords', '宝剑四', 'Four of Swords', '主动按下暂停键，休整是为了走得更远。', 'Choosing to pause on purpose — rest now so you can go further later.', '休息不够，或是被迫暂停带来焦虑。', 'Not resting enough, or an enforced pause that breeds anxiety instead of calm.', 131),
('five_of_swords', '宝剑五', 'Five of Swords', '争到了表面的胜利，却可能因此失去了关系。', 'A win on the surface that may have cost a relationship.', '冲突留下裂痕，需要主动去修复。', 'A conflict has left a crack that needs deliberate repair.', 132),
('six_of_swords', '宝剑六', 'Six of Swords', '带着过去的经历，缓慢却确定地驶向平静水域。', 'Carrying the past along, moving slowly but surely toward calmer water.', '转变还未完成，仍在过渡期里挣扎。', 'Still mid-transition, struggling through the in-between.', 133),
('seven_of_swords', '宝剑七', 'Seven of Swords', '想找条捷径独自解决，但可能瞒不住太久。', 'Trying to solve it alone via a shortcut — one that may not stay hidden for long.', '隐瞒即将败露，坦诚反而更省力。', 'A hidden thing about to surface — honesty would actually be the easier path.', 134),
('eight_of_swords', '宝剑八', 'Eight of Swords', '感觉被困住，但束缚往往来自自己的想法。', 'Feeling trapped, though the restriction is often coming from the mind itself.', '开始看清出路，束缚正在松动。', 'Starting to see a way out, the restriction loosening.', 135),
('nine_of_swords', '宝剑九', 'Nine of Swords', '深夜的焦虑被放大了，事情不一定有想的那么糟。', 'Late-night worry blown out of proportion — it may not be as bad as it feels.', '焦虑正在缓解，开始能理性看待担忧。', 'The anxiety easing, room opening up to look at the worry more clearly.', 136),
('ten_of_swords', '宝剑十', 'Ten of Swords', '触底之后就是转折，最难的部分已经过去。', 'Having hit bottom, the turn is close — the hardest part is already behind.', '还没到谷底，或是不愿承认结束已经发生。', 'Not quite at the bottom yet, or reluctant to admit that an ending has already happened.', 137),
('page_of_swords', '宝剑侍从', 'Page of Swords', '好奇心和敏锐观察力，渴望了解事情的全貌。', 'Curious and sharp-eyed, eager to understand the full picture.', '消息还不完整就急着下结论。', 'Jumping to conclusions before the full story is in.', 138),
('knight_of_swords', '宝剑骑士', 'Knight of Swords', '直冲目标、雷厉风行，但也容易忽略细节。', 'Charging straight at the goal, fast and decisive, but prone to missing details.', '冲动行事，说话不经思考容易伤人。', 'Acting on impulse, words landing sharper than intended.', 139),
('queen_of_swords', '宝剑皇后', 'Queen of Swords', '清醒独立，用理性而不带偏见的态度看问题。', 'Clear-eyed and independent, seeing things rationally without bias.', '过于尖锐，用距离感掩饰真实情绪。', 'Too sharp-edged, using distance to hide a real feeling.', 140),
('king_of_swords', '宝剑国王', 'King of Swords', '逻辑清晰、公正客观，用权威推动理性决策。', 'Logical and fair, using authority to drive clear-headed decisions.', '过分严苛，缺乏应有的温度。', 'Too harsh, missing the warmth the moment actually calls for.', 141),

-- 星币 Pentacles
('ace_of_pentacles', '星币首牌', 'Ace of Pentacles', '新的机会带来实际的保障，是打好基础的好时机。', 'A new opportunity with real, tangible security — a good time to lay a foundation.', '机会尚未成熟，或是被浪费了。', 'An opportunity not yet ripe, or one that slipped away unused.', 142),
('two_of_pentacles', '星币二', 'Two of Pentacles', '在多头绪之间灵活周旋，保持平衡感很重要。', 'Juggling more than one thing at once — staying balanced is what matters.', '顾此失彼，资源分配开始失控。', 'Dropping one thing to catch another, resources spinning out of balance.', 143),
('three_of_pentacles', '星币三', 'Three of Pentacles', '团队协作带来更扎实的成果，专业被真正看见。', 'Working together builds something sturdier, and the skill involved gets truly seen.', '配合出现分歧，各自为战难有成效。', 'Collaboration hitting friction, everyone pulling in a different direction.', 144),
('four_of_pentacles', '星币四', 'Four of Pentacles', '抓紧现有的安全感，但太紧的手也握不住新东西。', 'Holding tight to what feels secure — though a clenched fist cannot pick up anything new.', '开始松开控制，愿意冒险换取成长。', 'Loosening the grip, willing to risk something for growth.', 145),
('five_of_pentacles', '星币五', 'Five of Pentacles', '感觉被排除在外、资源紧张，其实援手可能就在附近。', 'Feeling left out and stretched thin, while help may be closer than it seems.', '困境正在好转，援助已经在路上。', 'The hard stretch is easing, help already on its way.', 146),
('six_of_pentacles', '星币六', 'Six of Pentacles', '给予与接受之间的平衡，慷慨带来良性循环。', 'A balance of giving and receiving — generosity that keeps the cycle healthy.', '施与受失衡，可能藏着隐性的控制。', 'An imbalance between giving and receiving, maybe with a quiet string attached.', 147),
('seven_of_pentacles', '星币七', 'Seven of Pentacles', '停下来评估投入的成果，耐心等待收获的时机。', 'Pausing to assess what the effort has produced, waiting patiently for the harvest.', '停滞感加重，该重新调整方法了。', 'A stronger sense of stagnation — time to adjust the approach.', 148),
('eight_of_pentacles', '星币八', 'Eight of Pentacles', '踏实打磨技艺，专注积累会带来长久回报。', 'Steadily honing a skill — focused practice pays off in the long run.', '敷衍了事，缺乏精进的耐心。', 'Going through the motions, missing the patience to actually improve.', 149),
('nine_of_pentacles', '星币九', 'Nine of Pentacles', '靠自己的努力获得的独立与富足，值得好好享受。', 'Independence and comfort earned through your own effort — worth savoring.', '表面独立，实则对未来仍有不安。', 'Independence on the surface, while worry about the future lingers underneath.', 150),
('ten_of_pentacles', '星币十', 'Ten of Pentacles', '长期积累带来家族或群体层面的丰厚成果。', 'Long-term effort paying off at the level of family or community.', '稳定表象下藏着尚未解决的分歧。', 'Stability on the surface hiding a disagreement still unresolved.', 151),
('page_of_pentacles', '星币侍从', 'Page of Pentacles', '脚踏实地学习新技能，对现实机会充满好奇。', 'Grounded curiosity about a new skill or a real-world opportunity.', '计划空有想法，缺少落地的行动。', 'A plan that stays an idea, missing the follow-through to make it real.', 152),
('knight_of_pentacles', '星币骑士', 'Knight of Pentacles', '稳扎稳打、值得信赖，用耐心换取长期成果。', 'Steady and dependable, trading patience for results that last.', '过于保守，害怕改变错失良机。', 'Too cautious, letting fear of change close off a real chance.', 153),
('queen_of_pentacles', '星币皇后', 'Queen of Pentacles', '务实又温暖，擅长把资源转化成安稳的生活。', 'Practical and warm, turning resources into a life that feels secure.', '过度操劳，忽略了自己的需要。', 'Overextended from caretaking, own needs left unattended.', 154),
('king_of_pentacles', '星币国王', 'King of Pentacles', '稳健的掌控力，用踏实的经营带来长久的富足。', 'Steady, grounded control that builds lasting prosperity.', '过度看重物质，忽略了其他层面的满足。', 'Weighing material success too heavily, other kinds of fulfillment left out.', 155)

on conflict (id) do update set
  name_zh = excluded.name_zh,
  name_en = excluded.name_en,
  upright_meaning_zh = excluded.upright_meaning_zh,
  upright_meaning_en = excluded.upright_meaning_en,
  reversed_meaning_zh = excluded.reversed_meaning_zh,
  reversed_meaning_en = excluded.reversed_meaning_en,
  sort_order = excluded.sort_order;
