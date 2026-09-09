export type SpreadPosition = { label_zh: string; label_en: string; x: number; y: number };

export type Spread = {
  id: string;
  name_zh: string;
  name_en: string;
  positions: SpreadPosition[];
};

// 内置牌阵目录：每个位置的 x/y 是 0-1 的相对坐标，摊牌区按这个比例摆放
export const BUILTIN_SPREADS: Spread[] = [
  {
    id: 'single',
    name_zh: '单张牌',
    name_en: 'Single Card',
    positions: [{ label_zh: '本质', label_en: 'Essence', x: 0.5, y: 0.5 }],
  },
  {
    id: 'three-card',
    name_zh: '三张牌阵',
    name_en: 'Three-Card Spread',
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
  positions: { label: string; x: number; y: number }[];
};

export function resolveSpread(selected: SelectedSpread, language: string): ResolvedSpread {
  if (selected.kind === 'custom') {
    return { id: 'custom', name: selected.name, positions: selected.positions };
  }
  const spread = getBuiltinSpread(selected.id) ?? BUILTIN_SPREADS[0];
  return {
    id: spread.id,
    name: localizedSpreadName(spread, language),
    positions: spread.positions.map((p) => ({ label: localizedPositionLabel(p, language), x: p.x, y: p.y })),
  };
}
