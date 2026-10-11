// 牌阵结果页的布局算法：按牌阵实际用到的纵向范围现算一个刚好够用的画布高度
// （容器本来就没有固定高度）。选牌阵时的小预览图用的是 SpreadPreview 自己的算法，不走这里。
export const CARD_ASPECT = 0.72;

export type LayoutPosition = { x: number; y: number };

export type ComputedSpreadLayout = {
  canvasHeight: number;
  cardWidth: number;
  cardHeight: number;
  items: { left: number; top: number }[];
};

export function computeSpreadLayout(
  positions: LayoutPosition[],
  canvasWidth: number,
  // yScale 压缩牌阵原本的纵向间距；extraRowGap 给牌上下的固定高度文字（序号、标签）额外留位
  opts?: { widthFrac?: number; topBudget?: number; yScale?: number; extraRowGap?: number }
): ComputedSpreadLayout {
  const n = positions.length;
  if (canvasWidth <= 0 || n === 0) {
    return { canvasHeight: 0, cardWidth: 0, cardHeight: 0, items: [] };
  }

  // 卡牌大小只取决于 widthFrac，不再按牌数收缩——不然单张牌阵、三张牌阵、金字塔牌阵
  // 看起来会是完全不一样的大小
  const widthFrac = opts?.widthFrac ?? 0.4;
  const topBudget = opts?.topBudget ?? 0;
  const yScale = opts?.yScale ?? 1;

  const cardWidth = canvasWidth * widthFrac;
  const cardHeight = cardWidth / CARD_ASPECT;

  // 行与行之间至少留这么大的间距——不够的话（比如金字塔原本的行间距比卡牌还矮）就把行强制拉开，
  // 而不是像以前那样反过来把卡牌压小；间距本来就够宽的行不受影响，不会被平白拉得更松
  const minRowGap = cardHeight * 1.28 + (opts?.extraRowGap ?? 0);
  const uniqueYs = [...new Set(positions.map((p) => p.y))].sort((a, b) => a - b);
  const rowCenterPx = new Map<number, number>();
  let cursor = 0;
  rowCenterPx.set(uniqueYs[0], cursor);
  for (let i = 1; i < uniqueYs.length; i++) {
    const naturalGapPx = (uniqueYs[i] - uniqueYs[i - 1]) * canvasWidth * yScale;
    cursor += Math.max(naturalGapPx, minRowGap);
    rowCenterPx.set(uniqueYs[i], cursor);
  }

  const topMargin = cardHeight / 2 + topBudget;
  const canvasHeight = topMargin * 2 + cursor;
  const items = positions.map((p) => {
    const centerY = topMargin + (rowCenterPx.get(p.y) ?? 0);
    return { left: p.x * canvasWidth - cardWidth / 2, top: centerY - cardHeight / 2 };
  });

  return { canvasHeight, cardWidth, cardHeight, items };
}
