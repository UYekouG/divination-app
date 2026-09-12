import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import type { PaperStyle } from '../../lib/paperStyles';

// 每张星星纸自己的 <Svg> 都是独立的绘制上下文，所以这里的 pattern id 可以放心重复用，不会互相冲突
const PATTERN_ID = 'p';

function PatternDefs({ color, pattern }: Pick<PaperStyle, 'color' | 'pattern'>) {
  if (pattern === 'solid') return null;
  if (pattern === 'stripe') {
    return (
      <Pattern id={PATTERN_ID} width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <Rect width={9} height={9} fill={color} />
        <Rect width={4.5} height={9} fill="#FFFFFF" fillOpacity={0.22} />
      </Pattern>
    );
  }
  return (
    <Pattern id={PATTERN_ID} width={9} height={9} patternUnits="userSpaceOnUse">
      <Rect width={9} height={9} fill={color} />
      <Circle cx={4.5} cy={4.5} r={1.4} fill="#FFFFFF" fillOpacity={0.4} />
    </Pattern>
  );
}

function fillFor(style: PaperStyle) {
  return style.pattern === 'solid' ? style.color : `url(#${PATTERN_ID})`;
}

// 长条状折纸：两头是半圆的"跑道形"，跟现实里那种细长纸条一个意思
export function PaperStrip({ style, width, height }: { style: PaperStyle; width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <PatternDefs color={style.color} pattern={style.pattern} />
      </Defs>
      <Rect
        x={0.75}
        y={0.75}
        width={width - 1.5}
        height={height - 1.5}
        rx={(height - 1.5) / 2}
        fill={fillFor(style)}
        stroke="#FFFFFF"
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />
    </Svg>
  );
}

// 五角星路径：外顶点+内顶点交替，从正上方那个顶点开始画
export function starPath(cx: number, cy: number, outerR: number, innerRatio = 0.46): string {
  const points = 5;
  const innerR = outerR * innerRatio;
  const step = Math.PI / points;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)} `;
  }
  return d + 'Z';
}

export function PaperStar({ style, size }: { style: PaperStyle; size: number }) {
  const d = starPath(size / 2, size / 2, size / 2 - 1);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <PatternDefs color={style.color} pattern={style.pattern} />
      </Defs>
      <Path d={d} fill={fillFor(style)} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1.25} strokeLinejoin="round" />
    </Svg>
  );
}
