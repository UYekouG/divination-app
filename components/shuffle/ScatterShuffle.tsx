import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { makeMutable, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';
import { colors } from '../../lib/theme';

const CARD_COUNT = 78;
const CARD_WIDTH = 46;
const CARD_HEIGHT = 66;
const TOUCH_RADIUS = 90;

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

function ScatterCard({ pose }: { pose: SharedValue<CardPose> }) {
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: pose.value.x },
      { translateY: pose.value.y },
      { rotate: `${pose.value.rotate}deg` },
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
          ? cardPoses.map((pose, i) => <ScatterCard key={i} pose={pose} />)
          : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceTint,
    borderRadius: 16,
    overflow: 'hidden',
  },
  card: {
    position: 'absolute',
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: colors.cardFrame,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
});
