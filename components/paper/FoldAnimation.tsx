import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { PaperStyle } from '../../lib/paperStyles';
import { PaperStar, PaperStrip } from './PaperShapes';

const STRIP_WIDTH = 74;
const STRIP_HEIGHT = 220;
const STAR_SIZE = 96;

type Props = {
  style: PaperStyle;
  onDone: () => void;
};

// 折星星的动画：不追求真实折纸物理，用"纸条几段式压扁+轻微转动"营造折叠感，
// 收成一小团之后淡出，跟五角星交叉淡入，连起来就是一个"长条变成星星"的过程
// 折叠+五角星的总时长，跟下面动画序列手动对齐——用一个普通的 JS 定时器来收尾，
// 不依赖 withSpring 的完成回调（弹簧动画什么时候算"停稳"这件事跨版本/跨引擎不总是可靠触发）
const TOTAL_DURATION_MS = 1150;

export function FoldAnimation({ style, onDone }: Props) {
  const scaleY = useSharedValue(1);
  const scaleX = useSharedValue(1);
  const rotate = useSharedValue(0);
  const stripOpacity = useSharedValue(1);
  const starOpacity = useSharedValue(0);
  const starScale = useSharedValue(0.4);
  const doneRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone();
      }
    }, TOTAL_DURATION_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scaleY.value = withSequence(
      withTiming(0.62, { duration: 160, easing: Easing.inOut(Easing.quad) }),
      withTiming(0.34, { duration: 150, easing: Easing.inOut(Easing.quad) }),
      withTiming(0.18, { duration: 140, easing: Easing.inOut(Easing.quad) }),
      withTiming(0.08, { duration: 130, easing: Easing.inOut(Easing.quad) })
    );
    scaleX.value = withSequence(
      withTiming(1.1, { duration: 160 }),
      withTiming(1.22, { duration: 150 }),
      withTiming(1.3, { duration: 140 }),
      withTiming(1.05, { duration: 130 })
    );
    rotate.value = withSequence(
      withTiming(-10, { duration: 160 }),
      withTiming(9, { duration: 150 }),
      withTiming(-7, { duration: 140 }),
      withTiming(0, { duration: 130 })
    );
    stripOpacity.value = withDelay(560, withTiming(0, { duration: 160 }));
    starOpacity.value = withDelay(620, withTiming(1, { duration: 220 }));
    starScale.value = withDelay(620, withSpring(1, { damping: 8, stiffness: 120 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stripStyle = useAnimatedStyle(() => ({
    opacity: stripOpacity.value,
    transform: [{ scaleY: scaleY.value }, { scaleX: scaleX.value }, { rotate: `${rotate.value}deg` }],
  }));

  const starStyle = useAnimatedStyle(() => ({
    opacity: starOpacity.value,
    transform: [{ scale: starScale.value }],
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.layer, stripStyle]}>
        <PaperStrip style={style} width={STRIP_WIDTH} height={STRIP_HEIGHT} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.layer, starStyle]}>
        <PaperStar style={style} size={STAR_SIZE} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: STRIP_WIDTH * 1.4,
    height: STRIP_HEIGHT,
  },
  layer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
