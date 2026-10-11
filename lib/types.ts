export type TarotCard = {
  id: string;
  name_zh: string;
  name_en: string;
  image_url: string | null;
  upright_meaning_zh: string;
  upright_meaning_en: string;
  reversed_meaning_zh: string;
  reversed_meaning_en: string;
  sort_order: number;
};

export type FortuneDomain = 'love' | 'wealth' | 'career' | 'health' | 'study';

export type DailyFortuneDetail = {
  // 一句很短的意象化氛围短语，跟 overall 是不同的内容；旧记录没有这个字段
  mood?: string;
  overall: string;
  love: string;
  wealth: string;
  career: string;
  health: string;
  study: string;
  luckyColor: string;
  luckyNumber: number;
  // 每个领域各自的辅助牌：主牌定一天的基调，各领域再各看一张，走向才不会千篇一律；旧记录没有
  domainCards?: Partial<Record<FortuneDomain, { cardId: string; isReversed: boolean }>>;
  // 记录这段文字是用哪种语言生成的，切换语言时用来判断要不要重新生成
  language?: 'zh' | 'en';
};

export type DailyFortune = {
  id: string;
  user_id: string;
  fortune_date: string;
  card_id: string;
  is_reversed: boolean;
  interpretation: string;
  detail: DailyFortuneDetail | null;
  created_at: string;
};

export type DailyFortuneWithCard = DailyFortune & { card: TarotCard };

export type JournalEntry = {
  id: string;
  user_id: string;
  entry_date: string;
  paper_style: string;
  content: string;
  created_at: string;
};

export type DivinationSession = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  mood: string | null;
  reflection: string | null;
  decision: string | null;
  created_at: string;
};

export type DivinationCard = {
  position: number;
  cardId: string;
  isReversed: boolean;
};

export type PositionInterpretation = {
  position: number;
  text: string;
};

// 综合解读拆成三段用于逐段揭示：一句话直觉总结、详细段落、一句话建议
export type InterpretationSegments = {
  summary: string;
  detail: string;
  advice: string;
};

export type DivinationTurn = {
  id: string;
  session_id: string;
  user_id: string;
  question: string;
  // 内置牌阵目录里的 id（如 'single'/'three-card'），或者 'custom'
  spread_id: string;
  // 只有自定义牌阵才有值：创建当时的名字和每个位置的定义，快照下来不受后续编辑影响
  spread_custom: { name: string; positions: { label: string; x: number; y: number }[] } | null;
  cards: DivinationCard[];
  interpretation: string;
  // interpretation 的分段版本，用于逐段揭示；旧数据没有这一列时是 null，回退成一次性展示 interpretation
  interpretation_segments: InterpretationSegments | null;
  // 每个位置各自的解读；只有多张牌的牌阵才有，单张牌是 null
  position_interpretations: PositionInterpretation[] | null;
  language: 'zh' | 'en' | null;
  // 用户补充的真实情况；有值说明这条是"结合情况重新细读"，牌跟本轮第一条相同
  user_context: string | null;
  created_at: string;
  // 旧数据留下的列，新记录不再写入
  card_id: string | null;
  is_reversed: boolean | null;
};

export type ResolvedDivinationCard = DivinationCard & { card: TarotCard; label: string; x: number; y: number };

// 界面渲染用：把 cards 里的 id 换成完整的 TarotCard，牌阵名字/位置标签也按当前语言解析好了
export type ResolvedDivinationTurn = DivinationTurn & {
  resolvedCards: ResolvedDivinationCard[];
  spreadName: string;
};

// "时间罐头 / Time Capsule"：把一段内容封起来，留到未来某个时间点才能再打开
export type TimeCanContentType = 'text' | 'photo' | 'audio' | 'video' | 'tarot';

// 不同内容类型各自的 payload——先只有 text 是真正可用的，其余几种先占住数据形状，
// 等对应的选择器/播放器接进来之后再真正读写里面的字段
export type TimeCanContent =
  | { type: 'text'; text: string }
  | { type: 'photo'; photoUrl: string }
  | { type: 'audio'; audioUrl: string }
  | { type: 'video'; videoUrl: string }
  | { type: 'tarot'; turnId: string };

export type TimeCan = {
  id: string;
  user_id: string;
  label: string;
  can_style: string;
  content_type: TimeCanContentType;
  content: TimeCanContent;
  sealed_at: string;
  open_at: string;
  opened_at: string | null;
  created_at: string;
};

// 派生状态，不落库：由 open_at / opened_at 跟当前时间比较算出来
export type TimeCanStatus = 'sealed' | 'ready' | 'opened';
