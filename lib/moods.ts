export type MoodId = 'great' | 'good' | 'okay' | 'sad' | 'angry';

export type Mood = {
  id: MoodId;
  emoji: string;
  label_zh: string;
};

// 先用 emoji 占位，等手绘表情素材出来后替换成图片
export const MOODS: Mood[] = [
  { id: 'great', emoji: '🤩', label_zh: '超棒' },
  { id: 'good', emoji: '🙂', label_zh: '开心' },
  { id: 'okay', emoji: '😐', label_zh: '一般' },
  { id: 'sad', emoji: '😔', label_zh: '难过' },
  { id: 'angry', emoji: '😠', label_zh: '烦躁' },
];

export function getMood(id: string): Mood | undefined {
  return MOODS.find((mood) => mood.id === id);
}
