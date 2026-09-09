// 牌阵摆放的共用布局算法：摊牌揭晓动画、已完成记录的静态展示、选牌阵时的小预览图都靠它算
// 每张牌该多大、摆在哪。两种用法：
// - 不传 canvasHeight：画布高度不是外部给定的，自己按这个牌阵实际用到的纵向范围现算一个刚好够用的高度
//   （SpreadCardsDisplay、SpreadPreview 用这种，容器本来就没有固定高度）
// - 传 canvasHeight：画布高度已经是外部量好的实际可用空间，直接按这个换算每个位置的像素坐标
//   （MultiCardReveal 用这种，揭晓动画的容器是 flex:1 撑满屏幕的）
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
  opts?: { canvasHeight?: number; widthFrac?: number; rowGapFactor?: number; topBudget?: number }
): ComputedSpreadLayout {
  const n = positions.length;
  if (canvasWidth <= 0 || n === 0) {
    return { canvasHeight: 0, cardWidth: 0, cardHeight: 0, items: [] };
  }

  const widthFrac = opts?.widthFrac ?? Math.min(0.42, 1.5 / (n + 1));
  const rowGapFactor = opts?.rowGapFactor ?? 0.65;
  const topBudget = opts?.topBudget ?? 0;
  const fixedHeight = opts?.canvasHeight;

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
  const referenceForRows = fixedHeight ?? canvasWidth;
  const maxHeightFromRows = Number.isFinite(minRowGap) ? referenceForRows * minRowGap * rowGapFactor : Infinity;
  const maxHeightFromFixed = fixedHeight !== undefined ? fixedHeight * 0.9 : Infinity;

  const widthDrivenWidth = canvasWidth * widthFrac;
  const widthDrivenHeight = widthDrivenWidth / CARD_ASPECT;
  const cardHeight = Math.min(widthDrivenHeight, maxHeightFromRows, maxHeightFromFixed);
  const cardWidth = cardHeight * CARD_ASPECT;

  if (fixedHeight !== undefined) {
    const items = positions.map((p) => ({
      left: p.x * canvasWidth - cardWidth / 2,
      top: p.y * fixedHeight - cardHeight / 2,
    }));
    return { canvasHeight: fixedHeight, cardWidth, cardHeight, items };
  }

  const topMargin = cardHeight / 2 + topBudget;
  const verticalBand = canvasWidth * yRange;
  const canvasHeight = topMargin * 2 + verticalBand;
  const items = positions.map((p) => {
    const centerY = topMargin + ((p.y - minY) / yRange) * verticalBand;
    return { left: p.x * canvasWidth - cardWidth / 2, top: centerY - cardHeight / 2 };
  });

  return { canvasHeight, cardWidth, cardHeight, items };
}
