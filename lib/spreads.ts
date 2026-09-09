export type SpreadPosition = { label_zh: string; label_en: string; x: number; y: number };

export type Spread = {
  id: string;
  name_zh: string;
  name_en: string;
  description_zh: string;
  description_en: string;
  positions: SpreadPosition[];
};

// 内置牌阵目录：每个位置的 x/y 是 0-1 的相对坐标，摊牌区按这个比例摆放
export const BUILTIN_SPREADS: Spread[] = [
  {
    id: 'single',
    name_zh: '单张牌',
    name_en: 'Single Card',
    description_zh: '最简单直接的牌阵，适合问题明确、想快速获得一个核心指引或答案的时候。',
    description_en: 'The simplest spread — best for a clear, specific question when you want one direct piece of guidance.',
    positions: [{ label_zh: '本质', label_en: 'Essence', x: 0.5, y: 0.5 }],
  },
  {
    id: 'three-card',
    name_zh: '三张牌阵',
    name_en: 'Three-Card Spread',
    description_zh: '经典的过去-现在-未来牌阵，适合想梳理一件事情来龙去脉、看清它会往哪个方向发展的时候。',
    description_en: 'The classic Past–Present–Future spread — good for tracing how a situation developed and where it may be heading.',
    positions: [
      { label_zh: '过去', label_en: 'Past', x: 0.18, y: 0.5 },
      { label_zh: '现在', label_en: 'Present', x: 0.5, y: 0.5 },
      { label_zh: '未来', label_en: 'Future', x: 0.82, y: 0.5 },
    ],
  },
  {
    id: 'two-choices',
    name_zh: '二选一牌阵',
    name_en: 'Two Choices',
    description_zh: '在两个选项之间难以取舍时使用，分别看清每个选择可能带来的走向，再给出一点建议。',
    description_en: "Use this when you're torn between two options — it looks at where each path might lead, plus a card of guidance.",
    positions: [
      { label_zh: '选项 A', label_en: 'Option A', x: 0.22, y: 0.35 },
      { label_zh: '选项 B', label_en: 'Option B', x: 0.78, y: 0.35 },
      { label_zh: '建议', label_en: 'Guidance', x: 0.5, y: 0.85 },
    ],
  },
  {
    id: 'lovers-pyramid',
    name_zh: '恋人金字塔',
    name_en: 'Lovers Pyramid',
    description_zh: '适合分析一段感情或关系，从你和对方各自的状态，到关系本身，再到可能的结果。',
    description_en: 'Suited for examining a relationship — where each of you stands, the relationship itself, and where it may lead.',
    positions: [
      { label_zh: '你', label_en: 'You', x: 0.25, y: 0.8 },
      { label_zh: '对方', label_en: 'Partner', x: 0.75, y: 0.8 },
      { label_zh: '关系', label_en: 'Relationship', x: 0.5, y: 0.45 },
      { label_zh: '结果', label_en: 'Outcome', x: 0.5, y: 0.1 },
    ],
  },
];

export function getBuiltinSpread(id: string): Spread | undefined {
  return BUILTIN_SPREADS.find((s) => s.id === id);
}

export function localizedSpreadName(spread: Spread, language: string): string {
  return language === 'en' ? spread.name_en : spread.name_zh;
}

export function localizedSpreadDescription(spread: Spread, language: string): string {
  return language === 'en' ? spread.description_en : spread.description_zh;
}

export function localizedPositionLabel(position: SpreadPosition, language: string): string {
  return language === 'en' ? position.label_en : position.label_zh;
}

// 自定义牌阵的位置：label 是用户自己填的文字，没有中英文之分
export type CustomSpreadPosition = { label: string; x: number; y: number };

export type CustomSpread = {
  id: string;
  user_id: string;
  name: string;
  positions: CustomSpreadPosition[];
  created_at: string;
};

// 用户在问事界面选中的牌阵：内置的按 id 查目录（随语言自动变），
// 自定义的直接带着自己的名字和位置定义
export type SelectedSpread =
  | { kind: 'builtin'; id: string }
  | { kind: 'custom'; name: string; positions: CustomSpreadPosition[] };

export type ResolvedSpread = {
  id: string;
  name: string;
  description: string;
  positions: { label: string; x: number; y: number }[];
};

export function resolveSpread(selected: SelectedSpread, language: string): ResolvedSpread {
  if (selected.kind === 'custom') {
    const description =
      language === 'en'
        ? `Positions: ${selected.positions.map((p) => p.label).join(', ')}`
        : `包含位置：${selected.positions.map((p) => p.label).join('、')}`;
    return { id: 'custom', name: selected.name, description, positions: selected.positions };
  }
  const spread = getBuiltinSpread(selected.id) ?? BUILTIN_SPREADS[0];
  return {
    id: spread.id,
    name: localizedSpreadName(spread, language),
    description: localizedSpreadDescription(spread, language),
    positions: spread.positions.map((p) => ({ label: localizedPositionLabel(p, language), x: p.x, y: p.y })),
  };
}
