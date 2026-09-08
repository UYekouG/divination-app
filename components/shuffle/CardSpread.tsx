import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';
import { colors } from '../../lib/theme';

const CARD_WIDTH = 92;
const CARD_HEIGHT = 132;
const OVERLAP = 54;
// 摊牌入场动画：每张牌从叠在一起的牌堆状态飞散到自己在牌列中的位置
const COLLAPSE_STEP = CARD_WIDTH * 0.7;

type Props = {
  count: number;
  onConfirm: (index: number) => void;
};

function SpreadCard({
  index,
  isSelected,
  spreadProgress,
  onPress,
}: {
  index: number;
  isSelected: boolean;
  spreadProgress: SharedValue<number>;
  onPress: () => void;
}) {
  const lift = useSharedValue(0);

  useEffect(() => {
    lift.value = withTiming(isSelected ? -32 : 0, { duration: 200 });
  }, [isSelected, lift]);

  const style = useAnimatedStyle(() => {
    const collapse = (1 - spreadProgress.value) * -(index * COLLAPSE_STEP);
    const scale = 0.82 + spreadProgress.value * 0.18;
    return {
      opacity: 0.3 + spreadProgress.value * 0.7,
      transform: [
        { translateX: collapse },
        { translateY: lift.value },
        { scale },
      ],
    };
  });

  return (
    <Pressable onPress={onPress} style={[styles.slot, index === 0 && styles.firstSlot]}>
      <Animated.View style={[styles.card, isSelected && styles.cardSelected, style]}>
        <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
      </Animated.View>
    </Pressable>
  );
}

export function CardSpread({ count, onConfirm }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const spreadProgress = useSharedValue(0);

  useEffect(() => {
    spreadProgress.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCardPress = (index: number) => {
    if (selected === index) {
      onConfirm(index);
    } else {
      setSelected(index);
    }
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {Array.from({ length: count }, (_, i) => (
        <SpreadCard
          key={i}
          index={i}
          isSelected={selected === i}
          spreadProgress={spreadProgress}
          onPress={() => onCardPress(i)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  slot: {
    marginLeft: -OVERLAP,
  },
  firstSlot: {
    marginLeft: 0,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.cardFrame,
  },
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
});
