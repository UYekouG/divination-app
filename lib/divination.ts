import { localizedCardMeaning, localizedCardName } from './cardLocale';
import i18n, { type LanguageCode } from './i18n';
import { newId, readJSON, STORE_KEYS, writeJSON } from './localStore';
import { resolveSpread, type SelectedSpread } from './spreads';
import { supabase } from './supabase';
import { buildCardMap, drawRandomCards } from './tarot';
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

// ---- 本机存储：所有轮次 / 每条解读都存在这台设备上 ----

export async function readAllSessions(): Promise<DivinationSession[]> {
  return readJSON<DivinationSession[]>(STORE_KEYS.sessions, []);
}

export async function readAllTurns(): Promise<DivinationTurn[]> {
  return readJSON<DivinationTurn[]>(STORE_KEYS.turns, []);
}

async function writeSessions(sessions: DivinationSession[]): Promise<void> {
  await writeJSON(STORE_KEYS.sessions, sessions);
}

async function writeTurns(turns: DivinationTurn[]): Promise<void> {
  await writeJSON(STORE_KEYS.turns, turns);
}

export async function fetchActiveSession(): Promise<DivinationSession | null> {
  const sessions = await readAllSessions();
  const active = sessions
    .filter((s) => s.ended_at == null)
    .sort((a, b) => b.started_at.localeCompare(a.started_at));
  return active[0] ?? null;
}

export async function startSession(): Promise<DivinationSession> {
  const session: DivinationSession = { id: newId(), started_at: new Date().toISOString(), ended_at: null };
  const sessions = await readAllSessions();
  await writeSessions([...sessions, session]);
  return session;
}

export async function fetchSessionTurns(
  sessionId: string,
  language: LanguageCode
): Promise<ResolvedDivinationTurn[]> {
  const turns = await readAllTurns();
  const cardMap = buildCardMap();
  return turns
    .filter((t) => t.session_id === sessionId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((t) => resolveTurnCards(t, cardMap, language));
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

// 抽牌 + 调用 AI，但先不保存——配合洗牌/摊牌的仪式感动画，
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

// 用户完成翻牌仪式后，把已经准备好的结果存到本机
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

  const turn: DivinationTurn = {
    id: newId(),
    session_id: session.id,
    question,
    spread_id,
    spread_custom,
    cards,
    interpretation: prepared.interpretation,
    interpretation_segments: prepared.interpretationSegments,
    position_interpretations: prepared.positionInterpretations,
    language: prepared.language,
    user_context: prepared.userContext,
    created_at: new Date().toISOString(),
  };
  const turns = await readAllTurns();
  await writeTurns([...turns, turn]);
  return resolveTurnCards(turn, buildCardMap(), prepared.language);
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

  const turns = await readAllTurns();
  await writeTurns(
    turns.map((t) =>
      t.id === turn.id
        ? {
            ...t,
            interpretation,
            interpretation_segments: interpretationSegments,
            position_interpretations: positionInterpretations,
            language,
          }
        : t
    )
  );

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

// 一轮占卜结束：每条解读在出结果时就已经存好了，这里只是把这一轮标记为结束
export async function endSession(sessionId: string): Promise<void> {
  const sessions = await readAllSessions();
  await writeSessions(
    sessions.map((s) => (s.id === sessionId ? { ...s, ended_at: new Date().toISOString() } : s))
  );
}

export async function deleteTurn(id: string): Promise<void> {
  const turns = await readAllTurns();
  await writeTurns(turns.filter((t) => t.id !== id));
}

export async function fetchSessionById(id: string): Promise<DivinationSession | null> {
  const sessions = await readAllSessions();
  return sessions.find((s) => s.id === id) ?? null;
}

// 删除整轮占卜，连同这一轮里的每条解读
export async function deleteSession(id: string): Promise<void> {
  const [sessions, turns] = await Promise.all([readAllSessions(), readAllTurns()]);
  await writeTurns(turns.filter((t) => t.session_id !== id));
  await writeSessions(sessions.filter((s) => s.id !== id));
}
