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

export type DailyFortune = {
  id: string;
  user_id: string;
  fortune_date: string;
  card_id: string;
  is_reversed: boolean;
  interpretation: string;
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
