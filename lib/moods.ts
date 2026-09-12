export type MoodId =
  | 'great'
  | 'good'
  | 'anticipation'
  | 'shy'
  | 'okay'
  | 'plain'
  | 'anxious'
  | 'tired'
  | 'sad'
  | 'angry';

export type Mood = {
  id: MoodId;
  label_zh: string;
  label_en: string;
};

// 每种心情对应一个专属形状 + 颜色 + 表情组合，具体图形在 components/MoodIcon.tsx 里
export const MOODS: Mood[] = [
  { id: 'great', label_zh: '超棒', label_en: 'Great' },
  { id: 'good', label_zh: '开心', label_en: 'Good' },
  { id: 'anticipation', label_zh: '期待', label_en: 'Excited' },
  { id: 'shy', label_zh: '心动', label_en: 'Flustered' },
  { id: 'okay', label_zh: '一般', label_en: 'Okay' },
  { id: 'plain', label_zh: '平淡', label_en: 'Plain' },
  { id: 'anxious', label_zh: '焦虑', label_en: 'Anxious' },
  { id: 'tired', label_zh: '疲惫', label_en: 'Tired' },
  { id: 'sad', label_zh: '难过', label_en: 'Sad' },
  { id: 'angry', label_zh: '烦躁', label_en: 'Upset' },
];

export function getMood(id: string): Mood | undefined {
  return MOODS.find((mood) => mood.id === id);
}

export function moodLabel(mood: Mood, language: string): string {
  return language === 'en' ? mood.label_en : mood.label_zh;
}
