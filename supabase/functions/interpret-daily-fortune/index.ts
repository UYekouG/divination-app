// Supabase Edge Function：代理调用 Claude API，生成每日运势的详细解析
// 部署：supabase functions deploy interpret-daily-fortune
// 复用 interpret-divination 已经设置好的 secret：ANTHROPIC_API_KEY

import { createClient } from 'jsr:@supabase/supabase-js@2';

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const MODEL = 'claude-haiku-4-5-20251001';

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
// 每次只给 AI 一小组随机候选色——不然模型会反复偏爱同几个颜色，幸运色就失去了"每天不一样"的意思
const COLOR_CANDIDATE_COUNT = 7;

const DOMAINS = ['love', 'wealth', 'career', 'health', 'study'] as const;
type Domain = (typeof DOMAINS)[number];
const DOMAIN_NAMES: Record<Domain, { zh: string; en: string }> = {
  love: { zh: '感情', en: 'Love' },
  wealth: { zh: '财富', en: 'Wealth' },
  career: { zh: '事业', en: 'Career' },
  health: { zh: '身心', en: 'Wellbeing' },
  study: { zh: '学业', en: 'Study' },
};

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
    notSignedIn: '未登录',
    sessionExpired: '登录已过期，请重新登录',
    badRequest: '请求体格式错误',
    missingParams: '缺少必要参数',
    aiUnavailable: 'AI 解析暂时不可用，请稍后再试',
    aiEmpty: 'AI 没有返回有效内容',
    aiMalformed: 'AI 返回格式有误',
  },
  en: {
    notSignedIn: 'Not signed in',
    sessionExpired: 'Your session has expired — please sign in again',
    badRequest: 'Malformed request body',
    missingParams: 'Missing required parameters',
    aiUnavailable: 'AI interpretation is temporarily unavailable, please try again later',
    aiEmpty: 'AI did not return a valid response',
    aiMalformed: 'AI returned malformed data',
  },
};

type CardDescription = { cardName: string; isReversed: boolean; cardMeaning: string };

type RequestBody = CardDescription & {
  // 每个领域各自的辅助牌；旧客户端不传时，所有领域都只看主牌
  domainCards?: Partial<Record<Domain, CardDescription>>;
  language?: Language;
};

type FortuneDetail = {
  mood: string;
  overall: string;
  love: string;
  wealth: string;
  career: string;
  health: string;
  study: string;
  luckyColor: string;
  luckyNumber: number;
};

function shuffled<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cardText(c: CardDescription, language: Language) {
  return language === 'en'
    ? `${c.cardName}${c.isReversed ? ' (Reversed)' : ' (Upright)'} — ${c.cardMeaning}`
    : `${c.cardName}${c.isReversed ? '（逆位）' : '（正位）'}——${c.cardMeaning}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return json({ error: MESSAGES.zh.notSignedIn }, 401);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: MESSAGES.zh.sessionExpired }, 401);
  }

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: MESSAGES.zh.badRequest }, 400);
  }

  const language: Language = body.language === 'en' ? 'en' : 'zh';
  const msg = MESSAGES[language];

  if (!body.cardName || !body.cardMeaning) {
    return json({ error: msg.missingParams }, 400);
  }

  const candidates = shuffled(LUCKY_COLOR_IDS).slice(0, COLOR_CANDIDATE_COUNT);
  const colorList = candidates.map((id) => `${id}（${LUCKY_COLORS[id][language]}）`).join(language === 'en' ? ', ' : '、');
  const domainCards = body.domainCards ?? {};
  const hasDomainCards = DOMAINS.some((d) => domainCards[d]);

  const systemPrompt =
    language === 'en'
      ? 'You are a warm, perceptive tarot reader with a vivid, grounded voice, writing someone\'s reading for today. ' +
        "The main card sets the overall tone of the day. Each life area also has its own supporting card: read each area " +
        'mainly through its own card, with the main card as the backdrop. Because the cards differ, the areas should ' +
        'NOT all point the same way — some can flow easily, some may call for care or patience; let each card decide. ' +
        'Write concretely: name a small everyday scene, moment, or action (e.g. "a message you\'ve been putting off", ' +
        '"the hour after lunch"), refer to the imagery of the card where it helps, and end each area with one small thing ' +
        'they could actually do today. Avoid empty platitudes ("stay positive", "go with the flow") and never make ' +
        'absolute predictions. ' +
        'Output ONLY a single JSON object, no other text, no markdown code fences. JSON fields: ' +
        'mood (a short, image-like phrase capturing the feel of the day, under 8 words, must not repeat overall), ' +
        'overall (the day\'s tone and its one key point, under 50 words), ' +
        'love, wealth, career, health (wellbeing), study (each under 40 words), ' +
        `luckyColor (must be exactly one of these ids: ${candidates.join(', ')} — pick the one whose feel best echoes ` +
        `today's cards; options: ${colorList}), ` +
        'luckyNumber (an integer between 1 and 99). All text in English, no markdown formatting.'
      : '你是一位温暖、敏锐、说话有画面感的塔罗占卜师，正在为用户写今天的运势。' +
        '主牌定下这一天的整体基调；每个生活领域还各自抽了一张辅助牌——解读每个领域时，以该领域自己的辅助牌为主、主牌为背景。' +
        '牌不一样，各领域的走向就不该千篇一律：有的顺，有的需要放慢或留意，由每张牌自己决定，不要把所有领域都写成同一个方向。' +
        '写法要具体：点出一个日常里的小场景、小时刻或小动作（比如"那条一直没回的消息""午饭后的那一个小时"），' +
        '需要时可以借用牌面上的意象，每个领域最后落到一件今天就能做的小事。' +
        '避免"保持积极""顺其自然"之类的空话，也不要做绝对化的预言。' +
        '只输出一个 JSON 对象，不要有任何其他文字、不要用 markdown 代码块包裹。JSON 的字段：' +
        'mood（今天的氛围，一句很短的意象化短语，12 字以内，不能和 overall 重复，例如"雨停之后的清透"）、' +
        'overall（整体运势：今天的基调和一个最需要注意的重点，60 字以内）、' +
        'love（感情）、wealth（财富）、career（事业）、health（身心）、study（学业），每个 45 字以内、' +
        `luckyColor（幸运色，必须是这几个 id 之一：${candidates.join('、')}，对应 ${colorList}，选一个与今天牌面气质最呼应的）、` +
        'luckyNumber（幸运数字，1 到 99 之间的整数）。所有文字用中文，不要使用任何 markdown 格式。';

  const domainLines = hasDomainCards
    ? DOMAINS.filter((d) => domainCards[d]).map((d) =>
        language === 'en'
          ? `- ${DOMAIN_NAMES[d].en}: ${cardText(domainCards[d]!, language)}`
          : `- ${DOMAIN_NAMES[d].zh}：${cardText(domainCards[d]!, language)}`
      )
    : [];

  const userPrompt =
    language === 'en'
      ? [
          `Main card for today: ${cardText(body, language)}`,
          hasDomainCards ? `Supporting card for each area:\n${domainLines.join('\n')}` : '',
          "Please write today's fortune as JSON.",
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `今天的主牌：${cardText(body, language)}`,
          hasDomainCards ? `各领域的辅助牌：\n${domainLines.join('\n')}` : '',
          '请生成今天运势的 JSON 解读。',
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
      max_tokens: 1100,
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
    const cleaned = raw.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
    detail = JSON.parse(cleaned);
  } catch {
    console.error('Failed to parse AI JSON', raw);
    return json({ error: msg.aiMalformed }, 502);
  }

  if (!LUCKY_COLOR_IDS.includes(detail.luckyColor)) {
    detail.luckyColor = candidates[0];
  }
  detail.luckyNumber = Math.max(1, Math.min(99, Math.round(Number(detail.luckyNumber)) || 1));

  return json({ detail });
});
