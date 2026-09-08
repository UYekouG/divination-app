// Supabase Edge Function：代理调用 Claude API，解析塔罗牌 + 用户问题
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
  },
  en: {
    notSignedIn: 'Not signed in',
    sessionExpired: 'Your session has expired — please sign in again',
    badRequest: 'Malformed request body',
    missingParams: 'Missing required parameters',
    rateLimitCheckFailed: 'Failed to check usage limit',
    aiUnavailable: 'AI interpretation is temporarily unavailable, please try again later',
    aiEmpty: 'AI did not return a valid response',
  },
};

function rateLimitMessage(language: Language, limit: number): string {
  return language === 'en'
    ? `You've reached today's limit of ${limit} follow-ups — come back tomorrow`
    : `今日追问次数已达上限（${limit} 次），明天再来吧`;
}

type RequestBody = {
  question: string;
  cardName: string;
  isReversed: boolean;
  cardMeaning: string;
  language?: Language;
  history?: { question: string; cardName: string; interpretation: string }[];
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

  if (!body.question?.trim() || !body.cardName || !body.cardMeaning) {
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

  const historyText = (body.history ?? [])
    .map((turn, i) =>
      language === 'en'
        ? `Q${i + 1}: ${turn.question}\nCard: ${turn.cardName}\nReading: ${turn.interpretation}`
        : `第 ${i + 1} 问：${turn.question}\n抽到：${turn.cardName}\n解读：${turn.interpretation}`
    )
    .join('\n\n');

  const systemPrompt =
    language === 'en'
      ? 'You are a warm, insightful tarot reader. The user will ask a specific question and draw a tarot card; ' +
        'interpret the card in light of their question. Speak warmly and empathetically, avoid vague platitudes, ' +
        "and offer concrete, actionable perspective — but never make absolute predictions (don't say things " +
        'will "definitely" happen or "definitely not" happen). Reply in English, under 150 words, without ' +
        'repeating the question or card name verbatim. Output plain text only — no markdown formatting ' +
        '(no ** bold, # headings, - lists, etc).'
      : '你是一位温暖、有洞察力的塔罗占卜师。用户会提出具体问题并抽一张塔罗牌，你需要结合牌义和问题给出解读。' +
        '语气亲切、有共情，避免空泛套话，给出具体、可行动的角度，但不要做绝对化的预言（比如不要说"一定会""肯定不会"）。' +
        '用中文回答，控制在 150 字以内，不需要重复问题或牌名。输出纯文本，不要使用任何 markdown 格式（不要用 ** 加粗、# 标题、- 列表等符号）。';

  const userPrompt =
    language === 'en'
      ? [
          historyText ? `Earlier follow-ups this round:\n${historyText}\n` : '',
          `Current question: ${body.question}`,
          `Card drawn: ${body.cardName}${body.isReversed ? ' (Reversed)' : ' (Upright)'}`,
          `General meaning of this card ${body.isReversed ? 'reversed' : 'upright'}: ${body.cardMeaning}`,
          "Please interpret this card's meaning in light of the user's question.",
        ]
          .filter(Boolean)
          .join('\n')
      : [
          historyText ? `本轮之前的追问记录：\n${historyText}\n` : '',
          `当前问题：${body.question}`,
          `抽到的牌：${body.cardName}${body.isReversed ? '（逆位）' : '（正位）'}`,
          `这张牌${body.isReversed ? '逆位' : '正位'}的一般含义：${body.cardMeaning}`,
          '请结合这张牌的含义，针对用户的问题给出解读。',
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
      max_tokens: 500,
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
  const interpretation: string | undefined = data.content?.[0]?.text?.trim();
  if (!interpretation) {
    return json({ error: msg.aiEmpty }, 502);
  }

  return json({ interpretation });
});
