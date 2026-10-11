// 从一段解读文字里摘出"一句话总结"——结果页在牌阵和详细解读之间加一层轻量的
// 总结区，用的就是这个：先按中英文的句末标点切第一句，切不出来就退而求其次
// 摘前面一小段。这是没有后端专门生成摘要字段之前的低成本占位方案。
const SENTENCE_END = /[。！？.!?]/;
const FALLBACK_LENGTH = 42;

export function firstSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const match = SENTENCE_END.exec(trimmed);
  if (match && match.index > 0) {
    return trimmed.slice(0, match.index + 1);
  }
  if (trimmed.length <= FALLBACK_LENGTH) return trimmed;
  return `${trimmed.slice(0, FALLBACK_LENGTH)}…`;
}
