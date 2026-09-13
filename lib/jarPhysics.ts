import Matter from 'matter-js';
import { useEffect, useRef } from 'react';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

import type { JournalEntry } from './types';

export type StarBody = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotation: SharedValue<number>;
};

// 圆罐身：中心 + 半径
type CircleBounds = { cx: number; cy: number; r: number };

const GRAVITY_Y = 0.65;
const RESTITUTION = 0.18;
const FRICTION = 0.55;
const FRICTION_AIR = 0.03;
const WALL_THICKNESS = 16;
const WALL_SEGMENTS = 22;
// 罐口留空的角度（正上方 270° 为中心），留给瓶颈那个开口，其余一整圈都围上墙
const MOUTH_GAP_DEG = 70;
const KICK_FORCE_SCALE = 0.00035;

function hashSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h || 1;
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// 圆罐身没法用几面直墙围出来，用一圈短直墙首尾相接去近似这个圆——
// 每一段都沿圆周切线方向摆放，稍微加长一点互相搭一点边，免得球从接缝里漏出去
function buildCircularWalls(cx: number, cy: number, r: number): Matter.Body[] {
  const startDeg = 270 + MOUTH_GAP_DEG / 2;
  const sweepDeg = 360 - MOUTH_GAP_DEG;
  const arcLen = (sweepDeg / 360) * 2 * Math.PI * r;
  const segLength = (arcLen / WALL_SEGMENTS) * 1.6;

  const bodies: Matter.Body[] = [];
  for (let i = 0; i <= WALL_SEGMENTS; i++) {
    const deg = startDeg + (sweepDeg * i) / WALL_SEGMENTS;
    const rad = (deg * Math.PI) / 180;
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    bodies.push(
      Matter.Bodies.rectangle(x, y, segLength, WALL_THICKNESS, {
        isStatic: true,
        angle: rad + Math.PI / 2,
        friction: FRICTION,
      })
    );
  }
  return bodies;
}

// 罐子里的星星用真正的 2D 物理引擎（matter-js）模拟：重力让它们自然落下堆叠，
// 晃罐子的时候（kick）对每颗星星施加一个横向的力，而不是套用一个弹簧动画假装在动。
// 每一帧从引擎里读出的位置直接写进 reanimated 的 SharedValue（makeMutable 创建，
// 不是 useSharedValue——星星数量是动态的列表，没法在循环里调 hook），
// 全程不触发 React re-render，UI 线程照常按 60fps 读取渲染
export function useJarPhysics(
  entries: JournalEntry[],
  starSize: number,
  circle: CircleBounds,
  dropInId: string | null | undefined,
  kick: SharedValue<number>
): Map<string, StarBody> {
  const engineRef = useRef<Matter.Engine | null>(null);
  const bodiesRef = useRef<Map<string, Matter.Body>>(new Map());
  const valuesRef = useRef<Map<string, StarBody>>(new Map());

  if (!engineRef.current) {
    const engine = Matter.Engine.create();
    engine.gravity.y = GRAVITY_Y;
    engineRef.current = engine;
  }

  // 这一步必须在渲染阶段同步做，不能挪到 effect 里：JSX 是在这次渲染里就把
  // entries.map(...) 求值好的，如果 SharedValue 要等 effect 跑完才创建，
  // 第一次渲染时 bodies.get(id) 全是 undefined，星星就永远渲染不出来——
  // 因为 ref 的变化不会像 state 那样触发重新渲染，没人会再算一遍那个 map()
  entries.forEach((entry) => {
    if (!valuesRef.current.has(entry.id)) {
      valuesRef.current.set(entry.id, { x: makeMutable(0), y: makeMutable(0), rotation: makeMutable(0) });
    }
  });

  const entryIds = entries.map((e) => e.id).join(',');

  useEffect(() => {
    const engine = engineRef.current!;
    const world = engine.world;
    Matter.Composite.clear(world, false);
    bodiesRef.current.clear();

    const radius = starSize * 0.42;
    const { cx, cy, r } = circle;
    Matter.Composite.add(world, buildCircularWalls(cx, cy, r));

    entries.forEach((entry, i) => {
      const rand = seededRandom(hashSeed(entry.id));
      const isDropIn = entry.id === dropInId;
      let startX: number;
      let startY: number;
      if (isDropIn) {
        startX = cx;
        startY = cy - r - starSize * 3;
      } else {
        // 罐底附近按行堆叠 + 一点随机偏移，行越靠上，圆变窄，横向抖动范围跟着收一收
        const row = Math.floor(i / 4);
        const rowY = cy + r * 0.55 - row * radius * 1.5;
        const safeHalfWidth = Math.max(Math.sqrt(Math.max(r * r - (rowY - cy) * (rowY - cy), 0)) - radius, 0);
        startX = cx + (rand() - 0.5) * 2 * safeHalfWidth * 0.85;
        startY = rowY - rand() * radius * 0.4;
      }

      const body = Matter.Bodies.circle(startX, startY, radius, {
        restitution: RESTITUTION,
        friction: FRICTION,
        frictionAir: FRICTION_AIR,
        angle: rand() * Math.PI * 2,
      });
      bodiesRef.current.set(entry.id, body);
      Matter.Composite.add(world, body);

      const values = valuesRef.current.get(entry.id);
      if (values) {
        values.x.value = startX;
        values.y.value = startY;
        values.rotation.value = body.angle;
      }
    });

    let rafId: number;
    let lastTime: number | null = null;

    const tick = (time: number) => {
      const delta = lastTime === null ? 16 : Math.min(time - lastTime, 32);
      lastTime = time;

      const force = kick.value * KICK_FORCE_SCALE;
      if (force !== 0) {
        bodiesRef.current.forEach((body) => {
          Matter.Body.applyForce(body, body.position, { x: force, y: 0 });
        });
      }

      Matter.Engine.update(engine, delta);

      bodiesRef.current.forEach((body, id) => {
        const v = valuesRef.current.get(id);
        if (v) {
          v.x.value = body.position.x;
          v.y.value = body.position.y;
          v.rotation.value = body.angle;
        }
      });

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
    // dropInId 故意不放进依赖数组：它只在这次 effect 因为 entryIds 变化而重跑时，
    // 决定"新加的这颗星星"用什么初始高度落体；之后 dropInId 单独清空成 null 不应该再触发整个物理世界重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryIds, starSize, circle.cx, circle.cy, circle.r]);

  return valuesRef.current;
}
