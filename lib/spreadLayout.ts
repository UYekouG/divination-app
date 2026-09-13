// 牌阵摆放的共用布局算法：已完成记录的静态展示、选牌阵时的小预览图都靠它算每张牌该多大、摆在哪。
// 画布高度不是外部给定的，自己按这个牌阵实际用到的纵向范围现算一个刚好够用的高度
// （容器本来就没有固定高度）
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
  opts?: { widthFrac?: number; rowGapFactor?: number; topBudget?: number }
): ComputedSpreadLayout {
  const n = positions.length;
  if (canvasWidth <= 0 || n === 0) {
    return { canvasHeight: 0, cardWidth: 0, cardHeight: 0, items: [] };
  }

  // 卡牌大小固定，不再按牌数收缩——哪怕多张牌挤在一行需要重叠也没关系，
  // 不然单张牌阵和多张牌阵的牌看起来大小完全不一样
  const widthFrac = opts?.widthFrac ?? 0.4;
  const rowGapFactor = opts?.rowGapFactor ?? 0.65;
  const topBudget = opts?.topBudget ?? 0;

  const ys = positions.map((p) => p.y);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const yRange = Math.max(maxY - minY, 0.001);

  // 卡牌高度不能超过相邻两"行"之间的间距，否则金字塔这类竖着摊开的牌阵会彼此叠在一起
  const uniqueYs = [...new Set(ys)].sort((a, b) => a - b);
  let minRowGap = Infinity;
  for (let i = 1; i < uniqueYs.length; i++) {
    minRowGap = Math.min(minRowGap, uniqueYs[i] - uniqueYs[i - 1]);
  }
  const maxHeightFromRows = Number.isFinite(minRowGap) ? canvasWidth * minRowGap * rowGapFactor : Infinity;

  const widthDrivenWidth = canvasWidth * widthFrac;
  const widthDrivenHeight = widthDrivenWidth / CARD_ASPECT;
  const cardHeight = Math.min(widthDrivenHeight, maxHeightFromRows);
  const cardWidth = cardHeight * CARD_ASPECT;

  const topMargin = cardHeight / 2 + topBudget;
  const verticalBand = canvasWidth * yRange;
  const canvasHeight = topMargin * 2 + verticalBand;
  const items = positions.map((p) => {
    const centerY = topMargin + ((p.y - minY) / yRange) * verticalBand;
    return { left: p.x * canvasWidth - cardWidth / 2, top: centerY - cardHeight / 2 };
  });

  return { canvasHeight, cardWidth, cardHeight, items };
}
