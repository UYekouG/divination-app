// Supabase Edge Function：代理调用 Claude API，生成每日运势的详细解析
// 部署：supabase functions deploy interpret-daily-fortune
// 复用 interpret-divination 已经设置好的 secret：ANTHROPIC_API_KEY

import { createClient } from 'jsr:@supabase/supabase-js@2';

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const MODEL = 'claude-haiku-4-5-20251001';

// 跟客户端 lib/luckyColors.ts 保持一致，AI 只能从这几个名字里选，
// 这样返回的颜色名一定能在 App 里映射到一个跟主题搭配的色块
const LUCKY_COLOR_NAMES = ['薰衣草紫', '鼠尾草绿', '天空蓝', '暖阳金', '玫瑰粉'];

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
  cardNameZh: string;
  isReversed: boolean;
  cardMeaning: string;
};

type FortuneDetail = {
  overall: string;
  love: string;
  wealth: string;
  career: string;
  health: string;
  study: string;
  luckyColor: string;
  luckyNumber: number;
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

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: '请求体格式错误' }, 400);
  }

  if (!body.cardNameZh || !body.cardMeaning) {
    return json({ error: '缺少必要参数' }, 400);
  }

  const systemPrompt =
    '你是一位温暖、有洞察力的塔罗占卜师，负责生成用户的每日运势详细解读。' +
    '语气亲切、有共情，避免空泛套话，给出具体、可行动的角度，但不要做绝对化的预言。' +
    '只输出一个 JSON 对象，不要有任何其他文字、不要用 markdown 代码块包裹。JSON 的字段：' +
    'overall（整体运势，40字以内）、love（感情，30字以内）、wealth（财富，30字以内）、' +
    'career（事业，30字以内）、health（身心，30字以内）、study（学业，30字以内）、' +
    `luckyColor（幸运色，必须是这几个词之一：${LUCKY_COLOR_NAMES.join('、')}）、` +
    'luckyNumber（幸运数字，1到99之间的整数）。所有文字用中文，不要使用任何 markdown 格式。';

  const userPrompt = [
    `今天抽到的牌：${body.cardNameZh}${body.isReversed ? '（逆位）' : '（正位）'}`,
    `这张牌${body.isReversed ? '逆位' : '正位'}的一般含义：${body.cardMeaning}`,
    '请结合这张牌生成今日运势的 JSON 解读。',
  ].join('\n');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 600,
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
  const raw: string | undefined = data.content?.[0]?.text?.trim();
  if (!raw) {
    return json({ error: 'AI 没有返回有效内容' }, 502);
  }

  let detail: FortuneDetail;
  try {
    const cleaned = raw.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
    detail = JSON.parse(cleaned);
  } catch {
    console.error('Failed to parse AI JSON', raw);
    return json({ error: 'AI 返回格式有误' }, 502);
  }

  if (!LUCKY_COLOR_NAMES.includes(detail.luckyColor)) {
    detail.luckyColor = LUCKY_COLOR_NAMES[0];
  }
  detail.luckyNumber = Math.max(1, Math.min(99, Math.round(Number(detail.luckyNumber)) || 1));

  return json({ detail });
});
