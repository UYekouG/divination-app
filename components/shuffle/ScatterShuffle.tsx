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

const CARD_COUNT = 78;
const CARD_WIDTH = 64;
const CARD_HEIGHT = 92;
const TOUCH_RADIUS = 110;

type CardPose = { x: number; y: number; rotate: number };

function randomPose(maxX: number, maxY: number): CardPose {
  return {
    x: Math.random() * Math.max(maxX, 1),
    y: Math.random() * Math.max(maxY, 1),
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

// entry 从 0 到 1 只是个简单的标量进度，跟 pose（当前目标位置）相乘做插值，
// 卡牌就从原点飞到目标位置——避免直接对 pose 这个对象型 shared value 做嵌套动画赋值
// （这种写法在 web 上不生效，牌会直接卡在原点不动）
function ScatterCard({ pose, index }: { pose: SharedValue<CardPose>; index: number }) {
  const entry = useSharedValue(0);

  useEffect(() => {
    const delay = Math.min(index * 4, 260);
    entry.value = withDelay(delay, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: pose.value.x * entry.value },
      { translateY: pose.value.y * entry.value },
      { rotate: `${pose.value.rotate * entry.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.card, style]} pointerEvents="none">
      <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
    </Animated.View>
  );
}

export function ScatterShuffle() {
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

  const panGesture = useMemo(() => {
    const maxX = containerSize.width - CARD_WIDTH;
    const maxY = containerSize.height - CARD_HEIGHT;
    return Gesture.Pan().onChange((e) => {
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
  }, [containerSize.width, containerSize.height]);

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.container} onLayout={onLayout}>
        {containerSize.width > 0
          ? cardPoses.map((pose, i) => <ScatterCard key={i} pose={pose} index={i} />)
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
