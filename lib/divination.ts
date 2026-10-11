import { localizedCardMeaning, localizedCardName } from './cardLocale';
import i18n, { type LanguageCode } from './i18n';
import { resolveSpread, type SelectedSpread } from './spreads';
import { supabase } from './supabase';
import { buildCardMap, drawRandomCards, fetchAllTarotCards } from './tarot';
import type {
  DivinationSession,
  DivinationTurn,
  InterpretationSegments,
  PositionInterpretation,
  ResolvedDivinationCard,
  ResolvedDivinationTurn,
  TarotCard,
} from './types';

export type PreparedTurn = {
  spreadRaw: SelectedSpread;
  spreadName: string;
  positions: { label: string; x: number; y: number }[];
  cards: { card: TarotCard; isReversed: boolean }[];
  interpretation: string;
  interpretationSegments: InterpretationSegments | null;
  positionInterpretations: PositionInterpretation[] | null;
  // 只有"补充情况"重新细读时才有值
  userContext: string | null;
  language: LanguageCode;
};

function spreadRawFromTurn(turn: DivinationTurn): SelectedSpread {
  if (turn.spread_id === 'custom' && turn.spread_custom) {
    return { kind: 'custom', name: turn.spread_custom.name, positions: turn.spread_custom.positions };
  }
  return { kind: 'builtin', id: turn.spread_id };
}

export function resolveTurnCards(
  turn: DivinationTurn,
  cardMap: Map<string, TarotCard>,
  language: LanguageCode
): ResolvedDivinationTurn {
  const resolved = resolveSpread(spreadRawFromTurn(turn), language);
  const resolvedCards: ResolvedDivinationCard[] = (turn.cards ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((c) => ({
      ...c,
      card: cardMap.get(c.cardId) as TarotCard,
      label: resolved.positions[c.position]?.label ?? '',
      x: resolved.positions[c.position]?.x ?? 0.5,
      y: resolved.positions[c.position]?.y ?? 0.5,
    }))
    .filter((c) => Boolean(c.card));

  return { ...turn, resolvedCards, spreadName: resolved.name };
}

export async function fetchActiveSession(userId: string): Promise<DivinationSession | null> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .select('*')
    .eq('user_id', userId)
    .is('ended_at', null)
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as DivinationSession | null;
}

export async function startSession(userId: string): Promise<DivinationSession> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .insert({ user_id: userId })
    .select('*')
    .single();

  if (error) throw error;
  return data as DivinationSession;
}

export async function fetchSessionTurns(
  sessionId: string,
  language: LanguageCode
): Promise<ResolvedDivinationTurn[]> {
  const { data, error } = await supabase
    .from('divination_turns')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  const cardMap = buildCardMap(await fetchAllTarotCards());
  return ((data ?? []) as DivinationTurn[]).map((t) => resolveTurnCards(t, cardMap, language));
}

type InterpretationResult = Pick<
  PreparedTurn,
  'interpretation' | 'interpretationSegments' | 'positionInterpretations'
>;

async function requestInterpretation(params: {
  question: string;
  spreadName: string;
  positions: { label: string }[];
  cards: { card: TarotCard; isReversed: boolean }[];
  previousTurns: ResolvedDivinationTurn[];
  userContext: string | null;
  language: LanguageCode;
}): Promise<InterpretationResult> {
  const { question, spreadName, positions, cards, previousTurns, userContext, language } = params;
  const { data: aiData, error: aiError } = await supabase.functions.invoke('interpret-divination', {
    body: {
      question,
      language,
      spreadName,
      userContext: userContext ?? undefined,
      cards: cards.map((d, i) => ({
        position: i,
        label: positions[i]?.label ?? '',
        cardName: localizedCardName(d.card, language),
        isReversed: d.isReversed,
        cardMeaning: localizedCardMeaning(d.card, d.isReversed, language),
      })),
      history: previousTurns.map((turn) => ({
        question: turn.question,
        userContext: turn.user_context ?? undefined,
        cards: turn.resolvedCards.map((c) => ({
          label: c.label,
          cardName: localizedCardName(c.card, language),
          isReversed: c.isReversed,
        })),
        interpretation: turn.interpretation,
      })),
    },
  });

  if (aiError) {
    const message = (aiError as { context?: { error?: string } }).context?.error ?? aiError.message;
    throw new Error(message);
  }
  if (aiData?.error) {
    throw new Error(aiData.error as string);
  }

  const interpretation = aiData?.interpretation as string | undefined;
  if (!interpretation) {
    throw new Error(i18n.t('errors.aiEmpty'));
  }
  return {
    interpretation,
    interpretationSegments: (aiData?.segments as InterpretationSegments | undefined) ?? null,
    positionInterpretations: Array.isArray(aiData?.positions) ? (aiData.positions as PositionInterpretation[]) : null,
  };
}

// 抽牌 + 调用 AI，但先不写数据库——配合洗牌/摊牌的仪式感动画，
// 让网络请求在动画播放期间就在后台完成
export async function prepareTurn(
  question: string,
  previousTurns: ResolvedDivinationTurn[],
  selectedSpread: SelectedSpread,
  language: LanguageCode
): Promise<PreparedTurn> {
  const resolved = resolveSpread(selectedSpread, language);
  const drawn = await drawRandomCards(resolved.positions.length);
  const result = await requestInterpretation({
    question,
    spreadName: resolved.name,
    positions: resolved.positions,
    cards: drawn,
    previousTurns,
    userContext: null,
    language,
  });

  return {
    spreadRaw: selectedSpread,
    spreadName: resolved.name,
    positions: resolved.positions,
    cards: drawn,
    ...result,
    userContext: null,
    language,
  };
}

// "补充情况"：不重新抽牌，用本轮第一次抽到的同一组牌，结合用户补充的真实处境重新细读
export async function prepareContextTurn(
  baseTurn: ResolvedDivinationTurn,
  userContext: string,
  previousTurns: ResolvedDivinationTurn[],
  language: LanguageCode
): Promise<PreparedTurn> {
  const spreadRaw = spreadRawFromTurn(baseTurn);
  const resolved = resolveSpread(spreadRaw, language);
  const cards = baseTurn.resolvedCards.map((c) => ({ card: c.card, isReversed: c.isReversed }));
  const result = await requestInterpretation({
    question: baseTurn.question,
    spreadName: resolved.name,
    positions: resolved.positions,
    cards,
    previousTurns,
    userContext,
    language,
  });

  return {
    spreadRaw,
    spreadName: resolved.name,
    positions: resolved.positions,
    cards,
    ...result,
    userContext,
    language,
  };
}

// 用户完成翻牌仪式后，把已经准备好的结果落库
export async function commitTurn(
  session: DivinationSession,
  question: string,
  prepared: PreparedTurn
): Promise<ResolvedDivinationTurn> {
  const spread_id = prepared.spreadRaw.kind === 'custom' ? 'custom' : prepared.spreadRaw.id;
  const spread_custom =
    prepared.spreadRaw.kind === 'custom'
      ? { name: prepared.spreadRaw.name, positions: prepared.spreadRaw.positions }
      : null;
  const cards = prepared.cards.map((c, i) => ({ position: i, cardId: c.card.id, isReversed: c.isReversed }));

  const { data, error } = await supabase
    .from('divination_turns')
    .insert({
      session_id: session.id,
      user_id: session.user_id,
      question,
      spread_id,
      spread_custom,
      cards,
      interpretation: prepared.interpretation,
      interpretation_segments: prepared.interpretationSegments,
      position_interpretations: prepared.positionInterpretations,
      language: prepared.language,
      ...(prepared.userContext ? { user_context: prepared.userContext } : {}),
    })
    .select('*')
    .single();

  if (error) throw error;
  const cardMap = buildCardMap(await fetchAllTarotCards());
  return resolveTurnCards(data as DivinationTurn, cardMap, prepared.language);
}

// 问题、牌阵、抽到的牌都不变，只是把这条记录的解读文字换成当前语言重新生成一份
export async function regenerateTurnInterpretation(
  turn: ResolvedDivinationTurn,
  language: LanguageCode
): Promise<ResolvedDivinationTurn> {
  const resolved = resolveSpread(spreadRawFromTurn(turn), language);

  const { data: aiData, error: aiError } = await supabase.functions.invoke('interpret-divination', {
    body: {
      question: turn.question,
      language,
      spreadName: resolved.name,
      userContext: turn.user_context ?? undefined,
      cards: turn.resolvedCards.map((c) => ({
        position: c.position,
        label: resolved.positions[c.position]?.label ?? c.label,
        cardName: localizedCardName(c.card, language),
        isReversed: c.isReversed,
        cardMeaning: localizedCardMeaning(c.card, c.isReversed, language),
      })),
    },
  });

  const interpretation = !aiError && !aiData?.error ? (aiData?.interpretation as string | undefined) : undefined;
  if (!interpretation) return turn;
  const positionInterpretations = Array.isArray(aiData?.positions)
    ? (aiData.positions as PositionInterpretation[])
    : null;
  const interpretationSegments = (aiData?.segments as InterpretationSegments | undefined) ?? null;

  const { error } = await supabase
    .from('divination_turns')
    .update({
      interpretation,
      interpretation_segments: interpretationSegments,
      position_interpretations: positionInterpretations,
      language,
    })
    .eq('id', turn.id);

  if (error) throw error;

  return {
    ...turn,
    interpretation,
    interpretation_segments: interpretationSegments,
    position_interpretations: positionInterpretations,
    language,
    spreadName: resolved.name,
    resolvedCards: turn.resolvedCards.map((c) => ({
      ...c,
      label: resolved.positions[c.position]?.label ?? c.label,
    })),
  };
}

export async function endSession(
  sessionId: string,
  mood: string | null,
  reflection: string | null,
  decision: string | null
): Promise<DivinationSession> {
  const { data, error } = await supabase
    .from('divination_sessions')
    .update({
      ended_at: new Date().toISOString(),
      mood: mood || null,
      reflection: reflection || null,
      decision: decision || null,
    })
    .eq('id', sessionId)
    .select('*')
    .single();

  if (error) throw error;
  return data as DivinationSession;
}

export async function deleteTurn(id: string): Promise<void> {
  const { error } = await supabase.from('divination_turns').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchSessionById(id: string): Promise<DivinationSession> {
  const { data, error } = await supabase.from('divination_sessions').select('*').eq('id', id).single();
  if (error) throw error;
  return data as DivinationSession;
}

// 时间罐头"封存这次占卜"用：按 id 单独取一条追问记录，解析方式跟 fetchSessionTurns 里的每一条一样
export async function fetchTurnById(id: string, language: LanguageCode): Promise<ResolvedDivinationTurn> {
  const { data, error } = await supabase.from('divination_turns').select('*').eq('id', id).single();
  if (error) throw error;
  const cardMap = buildCardMap(await fetchAllTarotCards());
  return resolveTurnCards(data as DivinationTurn, cardMap, language);
}

// 删除整轮占卜；divination_turns 通过外键 on delete cascade 挂在 session 下面，会跟着一起删掉
export async function deleteSession(id: string): Promise<void> {
  const { error } = await supabase.from('divination_sessions').delete().eq('id', id);
  if (error) throw error;
}
