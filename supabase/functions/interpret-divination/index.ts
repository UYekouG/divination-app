// Supabase Edge Function：代理调用 Claude API，解析塔罗牌阵 + 用户问题
// 部署：supabase functions deploy interpret-divination
// 需要先设置 secret：supabase secrets set ANTHROPIC_API_KEY=sk-ant-xxx

import { createClient } from 'jsr:@supabase/supabase-js@2';

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const MODEL = 'claude-haiku-4-5-20251001';
const DAILY_TURN_LIMIT = 20;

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
    rateLimitCheckFailed: '检查调用次数失败',
    aiUnavailable: 'AI 解析暂时不可用，请稍后再试',
    aiEmpty: 'AI 没有返回有效内容',
    aiMalformed: 'AI 返回格式有误',
  },
  en: {
    notSignedIn: 'Not signed in',
    sessionExpired: 'Your session has expired — please sign in again',
    badRequest: 'Malformed request body',
    missingParams: 'Missing required parameters',
    rateLimitCheckFailed: 'Failed to check usage limit',
    aiUnavailable: 'AI interpretation is temporarily unavailable, please try again later',
    aiEmpty: 'AI did not return a valid response',
    aiMalformed: 'AI returned malformed data',
  },
};

function rateLimitMessage(language: Language, limit: number): string {
  return language === 'en'
    ? `You've reached today's limit of ${limit} follow-ups — come back tomorrow`
    : `今日追问次数已达上限（${limit} 次），明天再来吧`;
}

type CardInput = {
  position: number;
  label: string;
  cardName: string;
  isReversed: boolean;
  cardMeaning: string;
};

type RequestBody = {
  question: string;
  spreadName: string;
  cards: CardInput[];
  language?: Language;
  history?: { question: string; cards: { label: string; cardName: string; isReversed: boolean }[]; interpretation: string }[];
};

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
  const userId = userData.user.id;

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: MESSAGES.zh.badRequest }, 400);
  }

  const language: Language = body.language === 'en' ? 'en' : 'zh';
  const msg = MESSAGES[language];

  if (!body.question?.trim() || !body.spreadName || !Array.isArray(body.cards) || body.cards.length === 0) {
    return json({ error: msg.missingParams }, 400);
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const { count, error: countError } = await supabase
    .from('divination_turns')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfToday.toISOString());

  if (countError) {
    return json({ error: msg.rateLimitCheckFailed }, 500);
  }
  if ((count ?? 0) >= DAILY_TURN_LIMIT) {
    return json({ error: rateLimitMessage(language, DAILY_TURN_LIMIT) }, 429);
  }

  const cardCount = body.cards.length;
  const isMultiCard = cardCount > 1;

  const cardLine = (c: CardInput) =>
    language === 'en'
      ? `${c.label}: ${c.cardName}${c.isReversed ? ' (Reversed)' : ' (Upright)'} — general meaning: ${c.cardMeaning}`
      : `${c.label}：${c.cardName}${c.isReversed ? '（逆位）' : '（正位）'}——一般含义：${c.cardMeaning}`;

  const cardsText = body.cards.map(cardLine).join('\n');

  const historyText = (body.history ?? [])
    .map((turn, i) => {
      const cardsSummary = turn.cards
        .map((c) =>
          language === 'en'
            ? `${c.label}: ${c.cardName}${c.isReversed ? ' (Reversed)' : ' (Upright)'}`
            : `${c.label}：${c.cardName}${c.isReversed ? '（逆位）' : '（正位）'}`
        )
        .join(language === 'en' ? '; ' : '；');
      return language === 'en'
        ? `Q${i + 1}: ${turn.question}\nCards: ${cardsSummary}\nReading: ${turn.interpretation}`
        : `第 ${i + 1} 问：${turn.question}\n抽到：${cardsSummary}\n解读：${turn.interpretation}`;
    })
    .join('\n\n');

  // 每个位置的解读字数；综合解读拆成三段：一句话直觉总结、详细段落、一句话建议，牌越多详细段字数适当放宽
  const perPositionWords = 55;
  const summaryWords = 20;
  const adviceWords = 30;
  const detailWords = isMultiCard ? Math.min(190, 90 + 18 * (cardCount - 1)) : 130;
  const maxTokens = isMultiCard ? Math.min(1900, 550 + 260 * cardCount) : 650;

  const segmentFieldsDesc =
    language === 'en'
      ? '"summary" (a one-sentence gut-reaction takeaway, the very first impression the cards give, ' +
        `under ${summaryWords} words), ` +
        `"detail" (the fuller reading, under ${detailWords} words), and ` +
        `"advice" (one sentence of concrete guidance or a next action, under ${adviceWords} words). ` +
        "These three should not repeat each other's content."
      : `"summary"（一句话直觉总结，像是看到牌的第一反应，${summaryWords} 字以内）、` +
        `"detail"（详细解读段落，${detailWords} 字以内）、` +
        `"advice"（一句话建议或行动指引，${adviceWords} 字以内）。三段内容不要互相重复。`;

  let systemPrompt: string;
  let userPrompt: string;

  if (isMultiCard) {
    systemPrompt =
      language === 'en'
        ? 'You are a warm, insightful tarot reader. The user asked a specific question and drew a tarot spread ' +
          '(multiple cards, each in a named position). ' +
          'Output ONLY a single JSON object, no other text, no markdown code fences. JSON fields: ' +
          `"positions" (an array with one entry per card, each {"position": <number>, "text": <the reading for ` +
          `just that position, addressing what that specific card in that specific position means for the ` +
          `user's question, under ${perPositionWords} words>}), plus ${segmentFieldsDesc} The summary and detail ` +
          "should speak to the spread as a whole, tying the positions together and showing how they relate to " +
          "and build on each other — don't just repeat the per-position texts. " +
          'Speak warmly and empathetically, avoid vague platitudes, give concrete and actionable perspective, and ' +
          "never make absolute predictions (don't say things will \"definitely\" happen or \"definitely not\" " +
          'happen). All text in English, no markdown formatting, no repeating the question or card names verbatim.'
        : '你是一位温暖、有洞察力的塔罗占卜师。用户提出了具体问题，并抽了一个塔罗牌阵（多张牌，每张牌对应一个命名的位置）。' +
          '只输出一个 JSON 对象，不要有任何其他文字、不要用 markdown 代码块包裹。JSON 字段：' +
          `"positions"（数组，每张牌一条，格式为 {"position": 数字, "text": 只针对这一个位置的解读，说明这张牌在这个` +
          `位置上对用户问题意味着什么，${perPositionWords} 字以内}），再加上 ${segmentFieldsDesc}` +
          'summary 和 detail 要着眼于整个牌阵，把各个位置串联起来，说明它们之间如何呼应、递进，不要只是把各位置的话重复一遍。' +
          '语气亲切、有共情，避免空泛套话，给出具体、可行动的角度，但不要做绝对化的预言（比如不要说"一定会""肯定不会"）。' +
          '所有文字用中文，不要使用任何 markdown 格式，不需要逐字重复问题或牌名。';

    userPrompt = [
      historyText ? (language === 'en' ? `Earlier follow-ups this round:\n${historyText}\n` : `本轮之前的追问记录：\n${historyText}\n`) : '',
      language === 'en' ? `Current question: ${body.question}` : `当前问题：${body.question}`,
      language === 'en'
        ? `Spread: ${body.spreadName} (${cardCount} cards)`
        : `牌阵：${body.spreadName}（${cardCount} 张牌）`,
      language === 'en' ? `Cards drawn:\n${cardsText}` : `抽到的牌：\n${cardsText}`,
      language === 'en'
        ? 'Please generate the JSON reading for this spread based on the question above.'
        : '请根据以上问题，生成这个牌阵的 JSON 解读。',
    ]
      .filter(Boolean)
      .join('\n');
  } else {
    systemPrompt =
      language === 'en'
        ? 'You are a warm, insightful tarot reader. The user will ask a specific question and draw a tarot card; ' +
          'interpret the card in light of their question. ' +
          `Output ONLY a single JSON object, no other text, no markdown code fences. JSON fields: ${segmentFieldsDesc} ` +
          'Speak warmly and empathetically, avoid vague platitudes, ' +
          "and offer concrete, actionable perspective — but never make absolute predictions (don't say things " +
          'will "definitely" happen or "definitely not" happen). All text in English, without repeating the ' +
          'question or card name verbatim, no markdown formatting (no ** bold, # headings, - lists, etc).'
        : '你是一位温暖、有洞察力的塔罗占卜师。用户会提出具体问题并抽一张塔罗牌，你需要结合牌义和问题给出解读。' +
          `只输出一个 JSON 对象，不要有任何其他文字、不要用 markdown 代码块包裹。JSON 字段：${segmentFieldsDesc}` +
          '语气亲切、有共情，避免空泛套话，给出具体、可行动的角度，但不要做绝对化的预言（比如不要说"一定会""肯定不会"）。' +
          '所有文字用中文，不需要重复问题或牌名，不要使用任何 markdown 格式（不要用 ** 加粗、# 标题、- 列表等符号）。';

    userPrompt = [
      historyText ? (language === 'en' ? `Earlier follow-ups this round:\n${historyText}\n` : `本轮之前的追问记录：\n${historyText}\n`) : '',
      language === 'en' ? `Current question: ${body.question}` : `当前问题：${body.question}`,
      language === 'en'
        ? `Card drawn: ${body.cards[0].cardName}${body.cards[0].isReversed ? ' (Reversed)' : ' (Upright)'}`
        : `抽到的牌：${body.cards[0].cardName}${body.cards[0].isReversed ? '（逆位）' : '（正位）'}`,
      language === 'en'
        ? `General meaning of this card ${body.cards[0].isReversed ? 'reversed' : 'upright'}: ${body.cards[0].cardMeaning}`
        : `这张牌${body.cards[0].isReversed ? '逆位' : '正位'}的一般含义：${body.cards[0].cardMeaning}`,
      language === 'en'
        ? "Please interpret this card's meaning in light of the user's question."
        : '请结合这张牌的含义，针对用户的问题给出解读。',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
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

  try {
    const cleaned = raw.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(cleaned) as {
      summary?: string;
      detail?: string;
      advice?: string;
      positions?: { position: number; text: string }[];
    };
    if (!parsed.summary || !parsed.detail || !parsed.advice) {
      throw new Error('missing fields');
    }
    if (isMultiCard && !Array.isArray(parsed.positions)) {
      throw new Error('missing positions');
    }
    // interpretation 保留完整拼接文本，供追问历史上下文、老版本客户端等非分段场景使用
    const interpretation = [parsed.summary, parsed.detail, parsed.advice].join('\n\n');
    return json({
      interpretation,
      segments: { summary: parsed.summary, detail: parsed.detail, advice: parsed.advice },
      positions: parsed.positions ?? null,
    });
  } catch {
    console.error('Failed to parse AI JSON', raw);
    return json({ error: msg.aiMalformed }, 502);
  }
});
