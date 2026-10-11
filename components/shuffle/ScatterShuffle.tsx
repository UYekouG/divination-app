import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  makeMutable,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';

// 牌数比整副 78 张少三成左右，画面中央留出呼吸感，不再被牌堆"淹没"；
// 牌堆本身也只占容器中间约 72% 的区域，四周留一圈空气，而不是铺到容器边缘
const CARD_COUNT = 56;
const CARD_WIDTH = 64;
const CARD_HEIGHT = 92;
const TOUCH_RADIUS = 110;
const CLUSTER_RATIO = 0.72;

type CardPose = { x: number; y: number; rotate: number };

function randomPose(maxX: number, maxY: number): CardPose {
  const insetX = (maxX * (1 - CLUSTER_RATIO)) / 2;
  const insetY = (maxY * (1 - CLUSTER_RATIO)) / 2;
  return {
    x: insetX + Math.random() * Math.max(maxX * CLUSTER_RATIO, 1),
    y: insetY + Math.random() * Math.max(maxY * CLUSTER_RATIO, 1),
    rotate: Math.random() * 70 - 35,
  };
}

function useCardMutables(count: number) {
  const ref = useRef<SharedValue<CardPose>[] | null>(null);
  if (!ref.current) {
    ref.current = Array.from({ length: count }, () => makeMutable<CardPose>({ x: 0, y: 0, rotate: 0 }));
  }
  return ref.current;
}

// 慢起-加速-缓停：洗牌散开、收拢都用这一条曲线，速度连续变化，不会突然加速或急停
const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.25, 1);
const SPILL_MS = 760;
const GATHER_MS = 520;
// 收拢时每张牌各自错开一点点出发，整体读起来像一把把拢过来，而不是同时被吸走
const GATHER_STAGGER_MAX = 180;
export const GATHER_TOTAL_MS = GATHER_MS + GATHER_STAGGER_MAX;

// entry / gather 都是 0→1 的标量进度，跟 pose（当前目标位置）做插值——
// 避免直接对 pose 这个对象型 shared value 做嵌套动画赋值（这种写法在 web 上不生效）。
// 起点和终点都是容器正中间的一叠牌：先从牌堆里散开，洗完再拢回一叠，跟后面"从牌堆摊开"接得上
function ScatterCard({
  pose,
  pile,
  gathering,
}: {
  pose: SharedValue<CardPose>;
  pile: { x: number; y: number };
  gathering: boolean;
}) {
  const entry = useSharedValue(0);
  const gather = useSharedValue(0);
  // 牌堆里每张牌都歪一点点、错开一两个像素，才像一叠真实的牌
  const jitter = useMemo(
    () => ({ x: Math.random() * 6 - 3, y: Math.random() * 6 - 3, rotate: Math.random() * 10 - 5 }),
    []
  );

  useEffect(() => {
    entry.value = withDelay(Math.random() * 320, withTiming(1, { duration: SPILL_MS, easing: EASE_IN_OUT }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!gathering) return;
    gather.value = withDelay(Math.random() * GATHER_STAGGER_MAX, withTiming(1, { duration: GATHER_MS, easing: EASE_IN_OUT }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gathering]);

  const style = useAnimatedStyle(() => {
    const pileX = pile.x + jitter.x;
    const pileY = pile.y + jitter.y;
    const scatteredX = pileX + (pose.value.x - pileX) * entry.value;
    const scatteredY = pileY + (pose.value.y - pileY) * entry.value;
    const scatteredR = jitter.rotate + (pose.value.rotate - jitter.rotate) * entry.value;
    const g = gather.value;
    return {
      transform: [
        { translateX: scatteredX + (pileX - scatteredX) * g },
        { translateY: scatteredY + (pileY - scatteredY) * g },
        { rotate: `${scatteredR + (jitter.rotate - scatteredR) * g}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.card, style]} pointerEvents="none">
      <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
    </Animated.View>
  );
}

export function ScatterShuffle({ gathering = false }: { gathering?: boolean }) {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const cardPoses = useCardMutables(CARD_COUNT);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setContainerSize({ width, height });
  };

  useEffect(() => {
    if (containerSize.width === 0 || containerSize.height === 0) return;
    const maxX = containerSize.width - CARD_WIDTH;
    const maxY = containerSize.height - CARD_HEIGHT;
    // 目标位置直接定下来，每张牌各自的入场动画（见 ScatterCard 的 entry）负责把它从原点带过去
    cardPoses.forEach((sv) => {
      sv.value = randomPose(maxX, maxY);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerSize.width, containerSize.height]);

  const pile = useMemo(
    () => ({ x: (containerSize.width - CARD_WIDTH) / 2, y: (containerSize.height - CARD_HEIGHT) / 2 }),
    [containerSize.width, containerSize.height]
  );

  const panGesture = useMemo(() => {
    const maxX = containerSize.width - CARD_WIDTH;
    const maxY = containerSize.height - CARD_HEIGHT;
    return Gesture.Pan().enabled(!gathering).onChange((e) => {
      'worklet';
      const dx = e.changeX;
      const dy = e.changeY;
      for (let i = 0; i < cardPoses.length; i++) {
        const sv = cardPoses[i];
        const p = sv.value;
        const cx = p.x + CARD_WIDTH / 2;
        const cy = p.y + CARD_HEIGHT / 2;
        const dist = Math.hypot(e.x - cx, e.y - cy);
        if (dist < TOUCH_RADIUS) {
          const falloff = 1 - dist / TOUCH_RADIUS;
          const nx = Math.min(Math.max(p.x + dx * falloff, -CARD_WIDTH * 0.4), maxX + CARD_WIDTH * 0.4);
          const ny = Math.min(Math.max(p.y + dy * falloff, -CARD_HEIGHT * 0.4), maxY + CARD_HEIGHT * 0.4);
          sv.value = { x: nx, y: ny, rotate: p.rotate + dx * falloff * 0.6 };
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerSize.width, containerSize.height, gathering]);

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.container} onLayout={onLayout}>
        {containerSize.width > 0
          ? cardPoses.map((pose, i) => <ScatterCard key={i} pose={pose} pile={pile} gathering={gathering} />)
          : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    position: 'absolute',
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 8,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
});
