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

type RequestBody = {
  question: string;
  cardNameZh: string;
  isReversed: boolean;
  cardMeaning: string;
  history?: { question: string; cardNameZh: string; interpretation: string }[];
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
    return json({ error: '未登录' }, 401);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: '登录已过期，请重新登录' }, 401);
  }
  const userId = userData.user.id;

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: '请求体格式错误' }, 400);
  }

  if (!body.question?.trim() || !body.cardNameZh || !body.cardMeaning) {
    return json({ error: '缺少必要参数' }, 400);
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const { count, error: countError } = await supabase
    .from('divination_turns')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfToday.toISOString());

  if (countError) {
    return json({ error: '检查调用次数失败' }, 500);
  }
  if ((count ?? 0) >= DAILY_TURN_LIMIT) {
    return json({ error: `今日追问次数已达上限（${DAILY_TURN_LIMIT} 次），明天再来吧` }, 429);
  }

  const historyText = (body.history ?? [])
    .map((turn, i) => `第 ${i + 1} 问：${turn.question}\n抽到：${turn.cardNameZh}\n解读：${turn.interpretation}`)
    .join('\n\n');

  const systemPrompt =
    '你是一位温暖、有洞察力的塔罗占卜师。用户会提出具体问题并抽一张塔罗牌，你需要结合牌义和问题给出解读。' +
    '语气亲切、有共情，避免空泛套话，给出具体、可行动的角度，但不要做绝对化的预言（比如不要说"一定会""肯定不会"）。' +
    '用中文回答，控制在 150 字以内，不需要重复问题或牌名。输出纯文本，不要使用任何 markdown 格式（不要用 ** 加粗、# 标题、- 列表等符号）。';

  const userPrompt = [
    historyText ? `本轮之前的追问记录：\n${historyText}\n` : '',
    `当前问题：${body.question}`,
    `抽到的牌：${body.cardNameZh}${body.isReversed ? '（逆位）' : '（正位）'}`,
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
    return json({ error: 'AI 解析暂时不可用，请稍后再试' }, 502);
  }

  const data = await response.json();
  const interpretation: string | undefined = data.content?.[0]?.text?.trim();
  if (!interpretation) {
    return json({ error: 'AI 没有返回有效内容' }, 502);
  }

  return json({ interpretation });
});
