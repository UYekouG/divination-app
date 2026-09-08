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

export type DailyFortuneDetail = {
  overall: string;
  love: string;
  wealth: string;
  career: string;
  health: string;
  study: string;
  luckyColor: string;
  luckyNumber: number;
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
  mood: string;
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

export type DivinationTurn = {
  id: string;
  session_id: string;
  user_id: string;
  question: string;
  card_id: string;
  is_reversed: boolean;
  interpretation: string;
  language: 'zh' | 'en' | null;
  created_at: string;
};

export type DivinationTurnWithCard = DivinationTurn & { card: TarotCard };
