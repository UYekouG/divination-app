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

// 新记录每个领域是 {reading, tip}；旧记录是一整段字符串
export type FortuneDomainReading = string | { reading: string; tip?: string };

// 各领域今天的基调，由牌的元素关系算出：今日重点 / 顺势 / 留意 / 平稳
export type FortuneDomainTone = 'focus' | 'flow' | 'caution' | 'steady';

export type DailyFortuneDetail = {
  // 一句很短的意象化氛围短语，跟 overall 是不同的内容；旧记录没有这个字段
  mood?: string;
  overall: string;
  love: FortuneDomainReading;
  wealth: FortuneDomainReading;
  career: FortuneDomainReading;
  health: FortuneDomainReading;
  study: FortuneDomainReading;
  luckyColor: string;
  luckyNumber: number;
  tones?: Partial<Record<FortuneDomain, FortuneDomainTone>>;
  // 记录这段文字是用哪种语言生成的，切换语言时用来判断要不要重新生成
  language?: 'zh' | 'en';
};

export type DailyFortune = {
  id: string;
  fortune_date: string;
  card_id: string;
  is_reversed: boolean;
  interpretation: string;
  detail: DailyFortuneDetail | null;
  created_at: string;
};

export type DailyFortuneWithCard = DailyFortune & { card: TarotCard };

export type DivinationSession = {
  id: string;
  started_at: string;
  ended_at: string | null;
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
};

export type ResolvedDivinationCard = DivinationCard & { card: TarotCard; label: string; x: number; y: number };

// 界面渲染用：把 cards 里的 id 换成完整的 TarotCard，牌阵名字/位置标签也按当前语言解析好了
export type ResolvedDivinationTurn = DivinationTurn & {
  resolvedCards: ResolvedDivinationCard[];
  spreadName: string;
};
