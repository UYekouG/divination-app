import Matter from 'matter-js';
import { useEffect, useRef } from 'react';
import { makeMutable, type SharedValue } from 'react-native-reanimated';

import type { JournalEntry } from './types';

export type StarBody = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotation: SharedValue<number>;
};

type Bounds = { left: number; right: number; top: number; bottom: number };

const GRAVITY_Y = 0.65;
const RESTITUTION = 0.18;
const FRICTION = 0.55;
const FRICTION_AIR = 0.03;
const WALL_THICKNESS = 60;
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

// 罐子里的星星用真正的 2D 物理引擎（matter-js）模拟：重力让它们自然落下堆叠，
// 晃罐子的时候（kick）对每颗星星施加一个横向的力，而不是套用一个弹簧动画假装在动。
// 每一帧从引擎里读出的位置直接写进 reanimated 的 SharedValue（makeMutable 创建，
// 不是 useSharedValue——星星数量是动态的列表，没法在循环里调 hook），
// 全程不触发 React re-render，UI 线程照常按 60fps 读取渲染
export function useJarPhysics(
  entries: JournalEntry[],
  starSize: number,
  bounds: Bounds,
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
    const innerWidth = bounds.right - bounds.left;
    const midX = (bounds.left + bounds.right) / 2;
    const midY = (bounds.top + bounds.bottom) / 2;
    const wallHeight = (bounds.bottom - bounds.top) * 2 + WALL_THICKNESS;

    const floor = Matter.Bodies.rectangle(
      midX,
      bounds.bottom + WALL_THICKNESS / 2,
      innerWidth + WALL_THICKNESS * 2,
      WALL_THICKNESS,
      { isStatic: true, friction: FRICTION }
    );
    const leftWall = Matter.Bodies.rectangle(bounds.left - WALL_THICKNESS / 2, midY, WALL_THICKNESS, wallHeight, {
      isStatic: true,
    });
    const rightWall = Matter.Bodies.rectangle(bounds.right + WALL_THICKNESS / 2, midY, WALL_THICKNESS, wallHeight, {
      isStatic: true,
    });
    Matter.Composite.add(world, [floor, leftWall, rightWall]);

    entries.forEach((entry, i) => {
      const rand = seededRandom(hashSeed(entry.id));
      const isDropIn = entry.id === dropInId;
      const jitterX = (rand() - 0.5) * Math.max(innerWidth - radius * 2, 0) * 0.8;
      const startX = midX + jitterX;
      const startY = isDropIn
        ? bounds.top - starSize * 3
        : bounds.bottom - radius - i * radius * 0.3 - rand() * radius;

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
  }, [entryIds, starSize, bounds.left, bounds.right, bounds.top, bounds.bottom]);

  return valuesRef.current;
}
