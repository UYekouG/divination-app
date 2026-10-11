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
    ? `You've reached today's limit of ${limit} readings — come back tomorrow`
    : `今日解读次数已达上限（${limit} 次），明天再来吧`;
}

type CardInput = {
  position: number;
  label: string;
  cardName: string;
  isReversed: boolean;
  cardMeaning: string;
};

type HistoryTurn = {
  question: string;
  userContext?: string;
  cards: { label: string; cardName: string; isReversed: boolean }[];
  interpretation: string;
};

type RequestBody = {
  question: string;
  spreadName: string;
  cards: CardInput[];
  language?: Language;
  // 用户补充的真实情况；有值时是"用同一组牌结合具体处境重新细读"
  userContext?: string;
  history?: HistoryTurn[];
};

// 所有解读共用的写法要求：让文字有画面、贴着问题本身说话，而不是一套放之四海皆准的说辞
const STYLE_ZH =
  '写法要求：像一位真正坐在对面、认真看着牌的人在说话——' +
  '先讲你从牌面上"看到"了什么（人物的姿态、手里的东西、背景里的天气或光线），再把它连到用户的问题上；' +
  '贴着用户问题里的具体对象和处境说，用一两个具体的生活场景或画面让人对号入座；' +
  '既说出顺的地方，也坦白地点出卡住的、需要面对的地方，不要一味安慰；' +
  '禁止"保持积极""顺其自然""相信自己""一切都会好起来"这类放在任何问题上都成立的空话；' +
  '不要做绝对化的预言（不说"一定会""肯定不会"）。语气亲切、有共情，但要有洞察而不是客套。';

const STYLE_EN =
  'Style: speak like someone actually sitting across from them, looking closely at the cards — ' +
  'first say what you notice in the card imagery (a figure\'s posture, what they hold, the weather or light behind them), ' +
  "then tie it to the user's question; stay with the specific people and situation in their question and use one or two " +
  'concrete everyday scenes they can recognize themselves in; name what is flowing AND be honest about what is stuck or ' +
  'needs facing, rather than only reassuring; never use one-size-fits-all lines like "stay positive", "go with the ' +
  'flow", "trust yourself", "everything will work out"; never make absolute predictions. Warm and empathetic, but ' +
  'insightful rather than polite filler.';

const CONTEXT_ZH =
  '这次是"结合真实情况重新细读"：牌还是之前那几张，用户补充了自己的具体处境。' +
  '请把补充里的具体人、事、顾虑逐一落到牌上，读出之前只凭问题读不出来的东西；' +
  '可以修正或深化之前的解读，但不要把之前的解读换个说法再讲一遍。';

const CONTEXT_EN =
  'This is a "re-read with real context": the cards are the same as before, and the user has now shared their actual ' +
  'situation. Map the specific people, events, and worries they mention onto the cards, and surface what could not be ' +
  'seen from the question alone. You may correct or deepen the earlier reading, but do not restate it in new words.';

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
  const en = language === 'en';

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
  const userContext = body.userContext?.trim() || '';

  const cardLine = (c: CardInput) =>
    en
      ? `${c.label}: ${c.cardName}${c.isReversed ? ' (Reversed)' : ' (Upright)'} — general meaning: ${c.cardMeaning}`
      : `${c.label}：${c.cardName}${c.isReversed ? '（逆位）' : '（正位）'}——一般含义：${c.cardMeaning}`;

  const cardsText = body.cards.map(cardLine).join('\n');

  const historyText = (body.history ?? [])
    .map((turn, i) => {
      const cardsSummary = turn.cards
        .map((c) =>
          en
            ? `${c.label}: ${c.cardName}${c.isReversed ? ' (Reversed)' : ' (Upright)'}`
            : `${c.label}：${c.cardName}${c.isReversed ? '（逆位）' : '（正位）'}`
        )
        .join(en ? '; ' : '；');
      const contextLine = turn.userContext ? (en ? `\nUser's added context: ${turn.userContext}` : `\n用户补充的情况：${turn.userContext}`) : '';
      return en
        ? `Reading ${i + 1} — question: ${turn.question}${contextLine}\nCards: ${cardsSummary}\nReading: ${turn.interpretation}`
        : `第 ${i + 1} 次解读——问题：${turn.question}${contextLine}\n牌：${cardsSummary}\n解读：${turn.interpretation}`;
    })
    .join('\n\n');

  // 字数比之前放宽一些，给具体场景和画面留出空间；补充情况后的细读再多给一点
  const contextBoost = userContext ? 1.25 : 1;
  const perPositionWords = Math.round(75 * contextBoost);
  const summaryWords = 24;
  const adviceWords = 40;
  const detailWords = Math.round((isMultiCard ? Math.min(260, 140 + 25 * (cardCount - 1)) : 190) * contextBoost);
  const maxTokens = isMultiCard ? Math.min(3200, 900 + 380 * cardCount) : 1100;

  const segmentFieldsDesc = en
    ? '"summary" (one striking, image-like sentence: your gut reaction on seeing the cards, ' +
      `under ${summaryWords} words), ` +
      `"detail" (the full reading, under ${detailWords} words), and ` +
      `"advice" (one concrete thing they could do in the next few days, specific enough to act on, under ${adviceWords} words). ` +
      "These three should not repeat each other's content."
    : `"summary"（一句有画面感的话，像是看到牌的第一反应，${summaryWords} 字以内）、` +
      `"detail"（完整的解读段落，${detailWords} 字以内）、` +
      `"advice"（一件接下来几天就能去做的具体小事，具体到能直接照着做，${adviceWords} 字以内）。三段内容不要互相重复。`;

  const outputRule = en
    ? 'Output ONLY a single JSON object, no other text, no markdown code fences. JSON fields: '
    : '只输出一个 JSON 对象，不要有任何其他文字、不要用 markdown 代码块包裹。JSON 字段：';
  const languageRule = en
    ? 'All text in English, no markdown formatting (no ** bold, # headings, - lists), no repeating the question or card names verbatim.'
    : '所有文字用中文，不要使用任何 markdown 格式（不要用 ** 加粗、# 标题、- 列表等符号），不需要逐字重复问题或牌名。';

  const persona = en
    ? 'You are a warm, perceptive tarot reader with a vivid, grounded voice. '
    : '你是一位温暖、敏锐、说话有画面感的塔罗占卜师。';

  let systemPrompt: string;
  if (isMultiCard) {
    systemPrompt =
      persona +
      (en
        ? 'The user asked a specific question and drew a spread of several cards, each in a named position. '
        : '用户提出了具体问题，并抽了一个牌阵（多张牌，每张牌对应一个命名的位置）。') +
      outputRule +
      (en
        ? `"positions" (an array with one entry per card, each {"position": <number>, "text": <what that card in that ` +
          `position says about their question — start from something you see in the card, under ${perPositionWords} words>}), ` +
          `plus ${segmentFieldsDesc} The summary and detail should read the spread as a whole: how the positions echo, ` +
          "pull against, or build on each other — the story the cards tell together, not a repeat of the per-position texts. "
        : `"positions"（数组，每张牌一条，格式为 {"position": 数字, "text": 这张牌在这个位置上对用户问题意味着什么——` +
          `从你在牌面上看到的东西说起，${perPositionWords} 字以内}），再加上 ${segmentFieldsDesc}` +
          'summary 和 detail 要把整个牌阵当作一个故事来读：各位置之间如何呼应、拉扯或递进，不要只是把各位置的话重复一遍。') +
      (en ? STYLE_EN : STYLE_ZH) +
      (userContext ? (en ? CONTEXT_EN : CONTEXT_ZH) : '') +
      languageRule;
  } else {
    systemPrompt =
      persona +
      (en
        ? 'The user asked a specific question and drew one tarot card; read the card in light of their question. '
        : '用户提出了具体问题并抽了一张塔罗牌，你需要结合牌面和问题给出解读。') +
      outputRule +
      segmentFieldsDesc +
      (en ? STYLE_EN : STYLE_ZH) +
      (userContext ? (en ? CONTEXT_EN : CONTEXT_ZH) : '') +
      languageRule;
  }

  const userPrompt = [
    historyText ? (en ? `Earlier readings this round:\n${historyText}\n` : `本轮之前的解读：\n${historyText}\n`) : '',
    en ? `Question: ${body.question}` : `问题：${body.question}`,
    userContext ? (en ? `The user's actual situation, in their own words: ${userContext}` : `用户补充的真实情况（原话）：${userContext}`) : '',
    isMultiCard
      ? en
        ? `Spread: ${body.spreadName} (${cardCount} cards)\nCards drawn:\n${cardsText}`
        : `牌阵：${body.spreadName}（${cardCount} 张牌）\n抽到的牌：\n${cardsText}`
      : en
        ? `Card drawn: ${cardLine(body.cards[0])}`
        : `抽到的牌：${cardLine(body.cards[0])}`,
    userContext
      ? en
        ? 'Please re-read these same cards in light of their situation and output the JSON.'
        : '请结合用户的真实情况，重新细读这几张牌，输出 JSON。'
      : en
        ? 'Please generate the JSON reading.'
        : '请生成 JSON 解读。',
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
    // interpretation 保留完整拼接文本，供历史上下文、老版本客户端等非分段场景使用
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
