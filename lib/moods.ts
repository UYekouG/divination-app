export type MoodId = 'great' | 'good' | 'okay' | 'sad' | 'angry';

export type Mood = {
  id: MoodId;
  emoji: string;
  label_zh: string;
  label_en: string;
};

// 先用 emoji 占位，等手绘表情素材出来后替换成图片
export const MOODS: Mood[] = [
  { id: 'great', emoji: '🤩', label_zh: '超棒', label_en: 'Great' },
  { id: 'good', emoji: '🙂', label_zh: '开心', label_en: 'Good' },
  { id: 'okay', emoji: '😐', label_zh: '一般', label_en: 'Okay' },
  { id: 'sad', emoji: '😔', label_zh: '难过', label_en: 'Sad' },
  { id: 'angry', emoji: '😠', label_zh: '烦躁', label_en: 'Upset' },
];

export function getMood(id: string): Mood | undefined {
  return MOODS.find((mood) => mood.id === id);
}

export function moodLabel(mood: Mood, language: string): string {
  return language === 'en' ? mood.label_en : mood.label_zh;
}
