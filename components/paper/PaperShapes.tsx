import Svg, { Circle, Defs, G, Line, Path, Pattern, Rect } from 'react-native-svg';

import type { PaperStyle } from '../../lib/paperStyles';

// react-native-svg 在网页端渲染的是真正的内联 <svg> DOM 节点，id 在整个页面里是全局的——
// 罐子/选纸时同屏会有好几张纸用到 PatternDefs，如果都叫同一个 id，
// 网页端会全部撞到同一份 pattern 定义上（表现为花色全都跑成同一种）。
// 用 style.id（每种花色唯一）拼出 pattern id，同花色的多个实例重复定义也没关系，反正内容一样
function patternIdFor(style: PaperStyle) {
  return `paper-pattern-${style.id}`;
}

function PatternDefs({ style }: { style: PaperStyle }) {
  const { color, pattern, accent = '#FFFFFF' } = style;
  if (pattern === 'solid') return null;
  const id = patternIdFor(style);
  if (pattern === 'stripe') {
    return (
      <Pattern id={id} width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <Rect width={8} height={8} fill={color} />
        <Rect width={4} height={8} fill={accent} fillOpacity={0.85} />
      </Pattern>
    );
  }
  return (
    <Pattern id={id} width={10} height={10} patternUnits="userSpaceOnUse">
      <Rect width={10} height={10} fill={color} />
      <Circle cx={5} cy={5} r={2.4} fill={accent} fillOpacity={0.9} />
    </Pattern>
  );
}

function fillFor(style: PaperStyle) {
  return style.pattern === 'solid' ? style.color : `url(#${patternIdFor(style)})`;
}

// 长条状折纸：两头是半圆的"跑道形"，跟现实里那种细长纸条一个意思
export function PaperStrip({ style, width, height }: { style: PaperStyle; width: number; height: number }) {
  if (!style) return null;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <PatternDefs style={style} />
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

// 圆润的"折纸星"轮廓：跟尖角五角星不同，这里把 10 个顶点当成二次贝塞尔的控制点、
// 相邻顶点的中点当成真正落笔的锚点，画出来是一圈鼓鼓的、边角都被磨圆的星形——
// 更接近现实里拿布料/纸捏出来的折纸星，而不是几何课本里那种尖五角星
function puffyStarPoints(cx: number, cy: number, outerR: number, innerRatio: number) {
  const points = 5;
  const innerR = outerR * innerRatio;
  const step = Math.PI / points;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI / 2;
    pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
  }
  return pts;
}

export function puffyStarPath(cx: number, cy: number, outerR: number, innerRatio = 0.62): string {
  const pts = puffyStarPoints(cx, cy, outerR, innerRatio);
  const n = pts.length;
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });
  const startMid = mid(pts[n - 1], pts[0]);
  let d = `M${startMid.x.toFixed(2)},${startMid.y.toFixed(2)} `;
  for (let i = 0; i < n; i++) {
    const next = pts[(i + 1) % n];
    const m = mid(pts[i], next);
    d += `Q${pts[i].x.toFixed(2)},${pts[i].y.toFixed(2)} ${m.x.toFixed(2)},${m.y.toFixed(2)} `;
  }
  return d + 'Z';
}

export function PaperStar({ style, size }: { style: PaperStyle; size: number }) {
  // 折叠/写字动画在切换步骤时会有一帧父组件已经把 style 清空但这颗还没卸载完的时候，
  // 防御一下避免那一帧崩掉
  if (!style) return null;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 1.5;
  const innerRatio = 0.62;
  const d = puffyStarPath(cx, cy, outerR, innerRatio);
  // 五条折痕：从中心往每个外顶点方向走一小段，模拟捏出来的折纸棱线
  const outerPts = puffyStarPoints(cx, cy, outerR, innerRatio).filter((_, i) => i % 2 === 0);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <PatternDefs style={style} />
      </Defs>
      <Path d={d} fill={fillFor(style)} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1} strokeLinejoin="round" />
      <G opacity={0.16}>
        {outerPts.map((p, i) => (
          <Line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + (p.x - cx) * 0.82}
            y2={cy + (p.y - cy) * 0.82}
            stroke="#000000"
            strokeWidth={size * 0.02}
            strokeLinecap="round"
          />
        ))}
      </G>
      <Circle cx={cx - outerR * 0.18} cy={cy - outerR * 0.22} r={outerR * 0.28} fill="#FFFFFF" opacity={0.18} />
    </Svg>
  );
}
