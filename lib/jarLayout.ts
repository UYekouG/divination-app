// 罐子里星星怎么摆：按 id 算一个固定的随机数种子，同一颗星星每次渲染位置都一样，
// 不会因为重新渲染就跳来跳去；整体按"一行行从罐底往上堆"的规律分布，再加一点随机抖动看起来自然一些

export type StarPlacement = {
  // x/y 是 0..1 的归一化坐标，相对罐身（不含瓶口瓶盖）那部分的包围盒
  x: number;
  y: number;
  rotation: number;
  // 每颗星星摇晃反应快慢/幅度都略有不同，晃罐子的时候才不会所有星星像一个整体那样呆板地一起动
  wobbleFactor: number;
};

function hashSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h || 1;
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const PER_ROW = 4;
const ROW_HEIGHT = 0.14;

export function computeJarLayout(ids: string[]): Record<string, StarPlacement> {
  const result: Record<string, StarPlacement> = {};
  ids.forEach((id, i) => {
    const rand = seededRandom(hashSeed(id));
    const row = Math.floor(i / PER_ROW);
    const col = i % PER_ROW;
    const jitterX = (rand() - 0.5) * 0.14;
    const jitterY = (rand() - 0.5) * 0.05;
    const x = 0.2 + ((col + 0.5) / PER_ROW) * 0.6 + jitterX;
    const y = 0.92 - row * ROW_HEIGHT + jitterY;
    const rotation = (rand() - 0.5) * 55;
    const wobbleFactor = 0.7 + rand() * 0.6;
    result[id] = {
      x: clamp(x, 0.14, 0.86),
      y: clamp(y, 0.42, 0.94),
      rotation,
      wobbleFactor,
    };
  });
  return result;
}
