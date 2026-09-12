import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { PaperStyle } from '../../lib/paperStyles';
import { PaperStar } from '../paper/PaperShapes';

type Props = {
  style: PaperStyle;
  size: number;
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotation: SharedValue<number>;
  onPress: () => void;
};

// 位置/角度完全由物理引擎（见 lib/jarPhysics.ts）逐帧驱动，这里只负责按当前的 x/y/rotation 摆放渲染
export function JarStar({ style, size, x, y, rotation, onPress }: Props) {
  const animatedStyle = useAnimatedStyle(() => ({
    left: x.value - size / 2,
    top: y.value - size / 2,
    transform: [{ rotate: `${rotation.value}rad` }],
  }));

  return (
    <Animated.View style={[styles.wrap, animatedStyle]}>
      <Pressable onPress={onPress} hitSlop={6}>
        <PaperStar style={style} size={size} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
  },
});
