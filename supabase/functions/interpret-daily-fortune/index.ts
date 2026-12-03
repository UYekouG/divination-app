// Supabase Edge Function：代理调用 Claude API，生成每日运势的详细解析
// 部署：supabase functions deploy interpret-daily-fortune --no-verify-jwt（App 没有登录，请求不带用户 JWT）
// 复用 interpret-divination 已经设置好的 secret：ANTHROPIC_API_KEY
//
// 每日运势只抽一张牌。为了让感情/财富/事业/身心/学业不是同一句话换个说法，
// 这里按单张牌解读的常用做法，先把这张牌拆成几个维度（花色元素、数字、宫廷人物、正逆位），
// 再用"元素尊贵"（elemental dignities）给每个领域定一个基调：
// 跟牌同元素的领域是这张牌的主场、能量最直接；友好元素的领域顺势；对立元素的领域有张力、需要留意。
// 这些事实由服务端按牌 id 算好交给 AI，不让模型自己猜。

import { consumeDailyQuota } from '../_shared/usageLimit.ts';

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!;

const MODEL = 'claude-haiku-4-5-20251001';
// 每个来源每天最多生成几次今日运势（抽牌 + 切换语言重新生成都算）
const DAILY_FORTUNE_LIMIT = 12;

// 跟客户端 lib/luckyColors.ts 保持一致——AI 只从这些 id 里选，展示时客户端再按语言取名字
const LUCKY_COLORS: Record<string, { zh: string; en: string }> = {
  vermilion: { zh: '朱砂红', en: 'Vermilion' },
  wine: { zh: '酒红', en: 'Wine Red' },
  coral: { zh: '珊瑚橙', en: 'Coral' },
  tangerine: { zh: '橘子橙', en: 'Tangerine' },
  apricot: { zh: '杏色', en: 'Apricot' },
  gold: { zh: '暖阳金', en: 'Sunlit Gold' },
  lemon: { zh: '柠檬黄', en: 'Lemon' },
  olive: { zh: '橄榄绿', en: 'Olive' },
  sage: { zh: '鼠尾草绿', en: 'Sage Green' },
  mint: { zh: '薄荷绿', en: 'Mint' },
  forest: { zh: '森林绿', en: 'Forest Green' },
  teal: { zh: '湖水青', en: 'Teal' },
  sky: { zh: '天空蓝', en: 'Sky Blue' },
  ocean: { zh: '海洋蓝', en: 'Ocean Blue' },
  navy: { zh: '深海蓝', en: 'Navy' },
  periwinkle: { zh: '长春花蓝', en: 'Periwinkle' },
  lavender: { zh: '薰衣草紫', en: 'Lavender' },
  violet: { zh: '紫罗兰', en: 'Violet' },
  plum: { zh: '梅子紫', en: 'Plum' },
  rose: { zh: '玫瑰粉', en: 'Rose Pink' },
  blossom: { zh: '樱花粉', en: 'Cherry Blossom' },
  caramel: { zh: '焦糖棕', en: 'Caramel' },
  cream: { zh: '奶油白', en: 'Cream' },
  silver: { zh: '月光银', en: 'Moonlight Silver' },
  ink: { zh: '墨黑', en: 'Ink Black' },
};
const LUCKY_COLOR_IDS = Object.keys(LUCKY_COLORS);
// 每次只给 AI 一小组随机候选色——不然模型会反复偏爱同几个颜色
const COLOR_CANDIDATE_COUNT = 7;

type Element = 'fire' | 'water' | 'air' | 'earth';
type Domain = 'love' | 'wealth' | 'career' | 'health' | 'study';
const DOMAINS: Domain[] = ['love', 'wealth', 'career', 'health', 'study'];

const ELEMENT_NAMES: Record<Element, { zh: string; en: string }> = {
  fire: { zh: '火（行动、热情、意志、能量）', en: 'Fire (action, passion, will, energy)' },
  water: { zh: '水（情感、关系、直觉、感受）', en: 'Water (emotion, relationships, intuition, feeling)' },
  air: { zh: '风（思考、沟通、判断、冲突）', en: 'Air (thought, communication, judgement, conflict)' },
  earth: { zh: '土（金钱、身体、现实、积累）', en: 'Earth (money, body, practical matters, building)' },
};

// 每个领域在传统塔罗里最贴近的元素
const DOMAIN_ELEMENT: Record<Domain, Element> = {
  love: 'water',
  wealth: 'earth',
  career: 'fire',
  health: 'earth',
  study: 'air',
};
const DOMAIN_NAMES: Record<Domain, { zh: string; en: string }> = {
  love: { zh: '感情', en: 'Love' },
  wealth: { zh: '财富', en: 'Wealth' },
  career: { zh: '事业', en: 'Career' },
  health: { zh: '身心', en: 'Wellbeing' },
  study: { zh: '学业', en: 'Study' },
};

const SUIT_ELEMENT: Record<string, Element> = { cups: 'water', pentacles: 'earth', swords: 'air', wands: 'fire' };
const SUIT_NAMES: Record<string, { zh: string; en: string }> = {
  cups: { zh: '圣杯', en: 'Cups' },
  pentacles: { zh: '星币', en: 'Pentacles' },
  swords: { zh: '宝剑', en: 'Swords' },
  wands: { zh: '权杖', en: 'Wands' },
};

const RANKS: Record<string, { number: number; zh: string; en: string }> = {
  ace: { number: 1, zh: '1（种子、新的开始、最纯粹的潜能）', en: '1 (seed, a fresh start, raw potential)' },
  two: { number: 2, zh: '2（平衡、选择、两方的关系）', en: '2 (balance, choice, a pairing)' },
  three: { number: 3, zh: '3（生长、合作、表达）', en: '3 (growth, collaboration, expression)' },
  four: { number: 4, zh: '4（稳定、结构、休整，也可能停滞）', en: '4 (stability, structure, rest — or stagnation)' },
  five: { number: 5, zh: '5（摩擦、失去、被迫改变）', en: '5 (friction, loss, forced change)' },
  six: { number: 6, zh: '6（和谐、给予与接受、恢复）', en: '6 (harmony, give-and-take, recovery)' },
  seven: { number: 7, zh: '7（反思、考验、坚持立场）', en: '7 (reflection, a test, holding your ground)' },
  eight: { number: 8, zh: '8（推进、投入、熟练）', en: '8 (momentum, effort, mastery)' },
  nine: { number: 9, zh: '9（接近完成、内在状态浮现）', en: '9 (almost there, the inner state surfacing)' },
  ten: { number: 10, zh: '10（圆满或负担、一个周期的终点）', en: '10 (culmination or burden, the end of a cycle)' },
};
const COURTS: Record<string, { zh: string; en: string }> = {
  page: { zh: '侍从（好奇、学习者、带来消息）', en: 'Page (curiosity, the learner, a message)' },
  knight: { zh: '骑士（行动、追求、容易冲动）', en: 'Knight (movement, pursuit, can be impulsive)' },
  queen: { zh: '王后（向内的成熟、滋养、感受力）', en: 'Queen (inner mastery, nurturing, sensitivity)' },
  king: { zh: '国王（向外的成熟、掌控、责任）', en: 'King (outer mastery, command, responsibility)' },
};

// 大阿卡纳：牌序 + 黄金黎明体系里对应的元素
const MAJORS: Record<string, { number: number; element: Element }> = {
  fool: { number: 0, element: 'air' },
  magician: { number: 1, element: 'air' },
  high_priestess: { number: 2, element: 'water' },
  empress: { number: 3, element: 'earth' },
  emperor: { number: 4, element: 'fire' },
  hierophant: { number: 5, element: 'earth' },
  lovers: { number: 6, element: 'air' },
  chariot: { number: 7, element: 'water' },
  strength: { number: 8, element: 'fire' },
  hermit: { number: 9, element: 'earth' },
  wheel_of_fortune: { number: 10, element: 'fire' },
  justice: { number: 11, element: 'air' },
  hanged_man: { number: 12, element: 'water' },
  death: { number: 13, element: 'water' },
  temperance: { number: 14, element: 'fire' },
  devil: { number: 15, element: 'earth' },
  tower: { number: 16, element: 'fire' },
  star: { number: 17, element: 'air' },
  moon: { number: 18, element: 'water' },
  sun: { number: 19, element: 'fire' },
  judgement: { number: 20, element: 'fire' },
  world: { number: 21, element: 'earth' },
};

type Tone = 'home' | 'supportive' | 'tension' | 'neutral';
const FRIENDLY: Record<Element, Element> = { fire: 'air', air: 'fire', water: 'earth', earth: 'water' };
const OPPOSITE: Record<Element, Element> = { fire: 'water', water: 'fire', air: 'earth', earth: 'air' };

function dignity(card: Element, domain: Element): Tone {
  if (card === domain) return 'home';
  if (FRIENDLY[card] === domain) return 'supportive';
  if (OPPOSITE[card] === domain) return 'tension';
  return 'neutral';
}

const TONE_TEXT: Record<Tone, { zh: string; en: string }> = {
  home: {
    zh: '主场：这张牌的能量在这里表现得最直接、最强烈',
    en: "home turf: the card's energy shows up here most directly and strongly",
  },
  supportive: { zh: '顺势：这股能量在这里能被顺利接住、起到助力', en: 'supportive: the energy is easily received here and helps' },
  tension: {
    zh: '张力：这股能量在这里不太合拍，容易用力过度或被卡住，需要调整方式',
    en: 'tension: the energy clashes here — easy to overdo or get stuck; needs a different approach',
  },
  neutral: { zh: '间接：影响是侧面的、细小的，更多体现在一个小细节上', en: 'indirect: the influence is sideways and small, showing up in one detail' },
};

type CardFacts = { element: Element | null; lines: string[] };

function cardFacts(cardId: string | undefined, language: 'zh' | 'en'): CardFacts {
  if (!cardId) return { element: null, lines: [] };
  const major = MAJORS[cardId];
  if (major) {
    return {
      element: major.element,
      lines:
        language === 'en'
          ? [
              `Major Arcana, number ${major.number} — a "big theme" day: one lesson colours everything`,
              `Element: ${ELEMENT_NAMES[major.element].en}`,
            ]
          : [`大阿卡纳，第 ${major.number} 号——今天是"大主题日"：一个人生课题贯穿各个方面`, `对应元素：${ELEMENT_NAMES[major.element].zh}`],
    };
  }
  const match = cardId.match(/^([a-z]+)_of_([a-z]+)$/);
  if (!match) return { element: null, lines: [] };
  const [, rank, suit] = match;
  const element = SUIT_ELEMENT[suit];
  if (!element) return { element: null, lines: [] };
  const lines =
    language === 'en'
      ? [`Minor Arcana, suit of ${SUIT_NAMES[suit].en} — element ${ELEMENT_NAMES[element].en}`]
      : [`小阿卡纳，${SUIT_NAMES[suit].zh}牌组——元素：${ELEMENT_NAMES[element].zh}`];
  if (RANKS[rank]) lines.push(language === 'en' ? `Number: ${RANKS[rank].en}` : `数字：${RANKS[rank].zh}`);
  if (COURTS[rank]) lines.push(language === 'en' ? `Court card: ${COURTS[rank].en}` : `宫廷牌：${COURTS[rank].zh}`);
  return { element, lines };
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'content-type': 'application/json' },
  });
}

type Language = 'zh' | 'en';

const MESSAGES: Record<Language, Record<string, string>> = {
  zh: {
    rateLimited: '今天生成运势的次数太多了，明天再来吧',
    badRequest: '请求体格式错误',
    missingParams: '缺少必要参数',
    aiUnavailable: 'AI 解析暂时不可用，请稍后再试',
    aiEmpty: 'AI 没有返回有效内容',
    aiMalformed: 'AI 返回格式有误',
  },
  en: {
    rateLimited: "Too many fortunes generated today — come back tomorrow",
    badRequest: 'Malformed request body',
    missingParams: 'Missing required parameters',
    aiUnavailable: 'AI interpretation is temporarily unavailable, please try again later',
    aiEmpty: 'AI did not return a valid response',
    aiMalformed: 'AI returned malformed data',
  },
};

type RequestBody = {
  // 牌 id（如 ace_of_cups、tower）：服务端靠它算出花色元素、数字等确定的事实；旧客户端可能不传
  cardId?: string;
  cardName: string;
  isReversed: boolean;
  cardMeaning: string;
  language?: Language;
};

type DomainReading = { reading: string; tip: string };

// 给界面用的各领域基调：focus 今日重点 / flow 顺势 / caution 留意 / steady 平稳
type DomainTone = 'focus' | 'flow' | 'caution' | 'steady';

type FortuneDetail = {
  mood: string;
  overall: string;
  love: DomainReading;
  wealth: DomainReading;
  career: DomainReading;
  health: DomainReading;
  study: DomainReading;
  luckyColor: string;
  luckyNumber: number;
  tones?: Record<Domain, DomainTone>;
};

// 逆位时，主场领域恰恰是能量被卡住、用过头最明显的地方
function displayTone(tone: Tone, isReversed: boolean): DomainTone {
  if (tone === 'home') return isReversed ? 'caution' : 'focus';
  if (tone === 'supportive') return 'flow';
  if (tone === 'tension') return 'caution';
  return 'steady';
}

function shuffled<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const METHOD_ZH =
  '解读方法（单张牌看多个领域的做法）：不要把这张牌的同一个意思在五个领域里换着说法重复。' +
  '先抓住这张牌的核心能量，再把它拆开：花色/元素说明「这股能量是什么性质」，数字或宫廷人物说明「事情走到了哪一步、以什么姿态出现」，' +
  '牌面意象（人物的动作、手里的东西、背景、天气光线）提供具体画面，正逆位说明能量是顺畅流动，还是被卡住、向内收、用力过度。' +
  '每个领域选这张牌里最贴近它的一个侧面来讲，五个领域用到的侧面、画面、场景都要不一样。' +
  '下面给出了每个领域和这张牌的元素关系（主场/顺势/张力/间接），各领域的基调要照着它来：' +
  '主场的领域写得最笃定、最具体；顺势的领域是助力；张力的领域要坦白说出可能卡住的地方和怎么调整；间接的领域只点出一个小细节。' +
  '逆位时，主场领域是这股能量被卡住或用过头感受最明显的地方。' +
  '这些关系只是给你定基调用的，正文里不要出现主场、顺势、张力、间接、元素这类分析用语，直接说事情本身。' +
  '写法：像一位温暖、敏锐、说话有画面感的占卜师在跟朋友讲今天——点出一个日常里的小场景或小时刻（比如「那条一直没回的消息」「午饭后犯困的那一个小时」），' +
  '每个领域另外给一件今天就能做的小事，放在 tip 字段里，reading 里不要再重复这件事；禁止「保持积极」「顺其自然」「相信自己」这类放到哪都成立的空话，也不要做绝对化的预言。';

const METHOD_EN =
  'Reading method (how one card is read across several life areas): do not repeat the same meaning of the card in five ' +
  'different wordings. Grasp the core energy, then take it apart: the suit/element says what kind of energy it is; the ' +
  'number or court figure says what stage things are at and in what manner they show up; the imagery (the figure\'s ' +
  'action, what they hold, the background, the weather or light) supplies concrete pictures; upright/reversed says ' +
  'whether the energy flows, or is blocked, turned inward, or overdone. ' +
  'For each area, pick the facet of the card that fits it best — the five areas must each use a different facet, image, ' +
  'and scene. Each area\'s relationship to the card\'s element is given below (home turf / supportive / tension / ' +
  'indirect); follow it: home turf is the most confident and concrete; supportive is a help; tension honestly names ' +
  'where things may jam and how to adjust; indirect points out just one small detail. If reversed, the home-turf area ' +
  'is where the blockage or overdoing is felt most. These relationships are only for setting the tone — never write ' +
  'words like "home turf", "supportive", "tension", "indirect" or "element" in the text; just talk about the day itself. ' +
  'Voice: a warm, perceptive reader with a vivid, grounded voice talking to a friend about their day — name a small ' +
  'everyday scene or moment ("the message you\'ve been putting off", "the sleepy hour after lunch"); put one small thing ' +
  'they can do today in the separate "tip" field and do not repeat it in "reading". Never use one-size-fits-all lines like "stay positive", "go with the flow", ' +
  '"trust yourself", and never make absolute predictions.';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }


  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: MESSAGES.zh.badRequest }, 400);
  }

  const language: Language = body.language === 'en' ? 'en' : 'zh';
  const en = language === 'en';
  const msg = MESSAGES[language];

  if (!body.cardName || !body.cardMeaning) {
    return json({ error: msg.missingParams }, 400);
  }

  if (!(await consumeDailyQuota(req, 'daily-fortune', DAILY_FORTUNE_LIMIT))) {
    return json({ error: msg.rateLimited }, 429);
  }

  const candidates = shuffled(LUCKY_COLOR_IDS).slice(0, COLOR_CANDIDATE_COUNT);
  const colorList = candidates.map((id) => `${id}（${LUCKY_COLORS[id][language]}）`).join(en ? ', ' : '、');

  const facts = cardFacts(body.cardId, language);
  const domainLines = facts.element
    ? DOMAINS.map((d) => {
        const tone = TONE_TEXT[dignity(facts.element!, DOMAIN_ELEMENT[d])];
        return en ? `- ${DOMAIN_NAMES[d].en}: ${tone.en}` : `- ${DOMAIN_NAMES[d].zh}：${tone.zh}`;
      })
    : [];

  const systemPrompt =
    (en
      ? 'You are a warm, perceptive tarot reader writing someone\'s fortune for today from a single card. '
      : '你是一位温暖、敏锐、说话有画面感的塔罗占卜师，正在根据今天抽到的一张牌为用户写今日运势。') +
    (en ? METHOD_EN : METHOD_ZH) +
    (en
      ? ' Output ONLY a single JSON object, no other text, no markdown code fences; inside string values use single quotes, never unescaped double quotes. JSON fields: ' +
        'mood (a short, image-like phrase capturing the feel of the day, under 8 words, must not repeat overall), ' +
        "overall (the day's core energy and its one key point, under 50 words), " +
        'love, wealth, career, health (wellbeing), study — each an object {"reading": how this area goes today, with a ' +
        'concrete scene, under 35 words; "tip": one small thing to do today, under 14 words}, ' +
        `luckyColor (must be exactly one of these ids: ${candidates.join(', ')} — pick the one whose feel best echoes ` +
        `the card; options: ${colorList}), ` +
        "luckyNumber (an integer between 1 and 99; it may echo the card's number). All text in English, no markdown formatting."
      : '只输出一个 JSON 对象，不要有任何其他文字、不要用 markdown 代码块包裹；字符串内容里需要引号时只用「」，不要用英文双引号。JSON 的字段：' +
        'mood（今天的氛围，一句很短的意象化短语，12 字以内，不能和 overall 重复，例如「雨停之后的清透」）、' +
        'overall（整体运势：这张牌今天的核心能量和一个最需要注意的重点，60 字以内）、' +
        'love（感情）、wealth（财富）、career（事业）、health（身心）、study（学业），每个都是一个对象 ' +
        '{"reading": 这个领域今天的状况，带一个具体场景，45 字以内, "tip": 一件今天就能做的小事，18 字以内}、' +
        `luckyColor（幸运色，必须是这几个 id 之一：${candidates.join('、')}，对应 ${colorList}，选一个与这张牌气质最呼应的）、` +
        'luckyNumber（幸运数字，1 到 99 之间的整数，可以和牌的数字呼应）。所有文字用中文，不要使用任何 markdown 格式。');

  const cardLine = en
    ? `Today's card: ${body.cardName}${body.isReversed ? ' (Reversed)' : ' (Upright)'}`
    : `今天抽到的牌：${body.cardName}${body.isReversed ? '（逆位）' : '（正位）'}`;
  const meaningLine = en
    ? `General ${body.isReversed ? 'reversed' : 'upright'} meaning: ${body.cardMeaning}`
    : `这张牌${body.isReversed ? '逆位' : '正位'}的一般含义：${body.cardMeaning}`;

  const userPrompt = [
    cardLine,
    meaningLine,
    facts.lines.length ? (en ? `Card facts:\n${facts.lines.join('\n')}` : `牌的基本信息：\n${facts.lines.join('\n')}`) : '',
    domainLines.length
      ? en
        ? `How each area relates to this card's element:\n${domainLines.join('\n')}`
        : `各领域与这张牌元素的关系：\n${domainLines.join('\n')}`
      : '',
    en ? "Please write today's fortune as JSON." : '请生成今天运势的 JSON 解读。',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1600,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Anthropic API error', response.status, errText);
    return json({ error: msg.aiUnavailable }, 502);
  }

  const data = await response.json();
  const raw: string | undefined = data.content?.[0]?.text?.trim();
  if (!raw) {
    return json({ error: msg.aiEmpty }, 502);
  }

  let detail: FortuneDetail;
  try {
    const cleaned = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
    detail = JSON.parse(cleaned);
  } catch {
    console.error('Failed to parse AI JSON', raw);
    return json({ error: msg.aiMalformed }, 502);
  }

  // 防御：模型偶尔会把某个领域写成纯字符串，统一成 {reading, tip}
  for (const d of DOMAINS) {
    const v = detail[d] as unknown;
    if (typeof v === 'string') detail[d] = { reading: v, tip: '' };
  }
  if (facts.element) {
    detail.tones = Object.fromEntries(
      DOMAINS.map((d) => [d, displayTone(dignity(facts.element!, DOMAIN_ELEMENT[d]), Boolean(body.isReversed))])
    ) as Record<Domain, DomainTone>;
  }

  if (!LUCKY_COLOR_IDS.includes(detail.luckyColor)) {
    detail.luckyColor = candidates[0];
  }
  detail.luckyNumber = Math.max(1, Math.min(99, Math.round(Number(detail.luckyNumber)) || 1));

  return json({ detail });
});
