import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import type { PaperStyle } from '../../lib/paperStyles';
import { PaperStar } from '../paper/PaperShapes';

type Props = {
  style: PaperStyle;
  size: number;
  left: number;
  top: number;
  restRotation: number;
  wobbleFactor: number;
  // 晃罐子时外部统一驱动的力度（正负代表方向），每颗星星再按自己的 wobbleFactor 放大/缩小反应
  kick: SharedValue<number>;
  // 刚折好、正要掉进罐子里的那颗星星：从上方带一点回弹地落到自己该待的位置
  dropIn?: boolean;
  onPress: () => void;
};

export function JarStar({ style, size, left, top, restRotation, wobbleFactor, kick, dropIn, onPress }: Props) {
  const dropY = useSharedValue(dropIn ? -260 : 0);

  useEffect(() => {
    if (dropIn) {
      dropY.value = withSpring(0, { damping: 9, stiffness: 90 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropIn]);

  const wobble = useDerivedValue(() =>
    withSpring(kick.value * 16 * wobbleFactor, { damping: 5, stiffness: 70 })
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dropY.value }, { rotate: `${restRotation + wobble.value}deg` }],
  }));

  return (
    <View
      style={{
        position: 'absolute',
        left: left - size / 2,
        top: top - size / 2,
        width: size,
        height: size,
      }}
    >
      <Animated.View style={animatedStyle}>
        <Pressable onPress={onPress} hitSlop={6}>
          <PaperStar style={style} size={size} />
        </Pressable>
      </Animated.View>
    </View>
  );
}
