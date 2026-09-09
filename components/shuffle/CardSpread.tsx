import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';
import { colors, fonts } from '../../lib/theme';

const CARD_WIDTH = 92;
const CARD_HEIGHT = 132;
const OVERLAP = 54;
// 摊牌入场动画：每张牌从叠在一起的牌堆状态飞散到自己在牌列中的位置
const COLLAPSE_STEP = CARD_WIDTH * 0.7;

type Props = {
  count: number;
  cardsNeeded: number;
  onProgress?: (picked: number) => void;
  onConfirm: () => void;
};

function SpreadCard({
  index,
  isArmed,
  pickedOrder,
  spreadProgress,
  onPress,
}: {
  index: number;
  isArmed: boolean;
  pickedOrder: number;
  spreadProgress: SharedValue<number>;
  onPress: () => void;
}) {
  const lift = useSharedValue(0);
  const isPicked = pickedOrder >= 0;

  useEffect(() => {
    lift.value = withTiming(isPicked ? -48 : isArmed ? -32 : 0, { duration: 200 });
  }, [isArmed, isPicked, lift]);

  const style = useAnimatedStyle(() => {
    const collapse = (1 - spreadProgress.value) * -(index * COLLAPSE_STEP);
    const scale = 0.82 + spreadProgress.value * 0.18;
    return {
      opacity: (0.3 + spreadProgress.value * 0.7) * (isPicked ? 0.55 : 1),
      transform: [{ translateX: collapse }, { translateY: lift.value }, { scale }],
    };
  });

  return (
    <Pressable onPress={onPress} disabled={isPicked} style={[styles.slot, index === 0 && styles.firstSlot]}>
      <Animated.View style={[styles.card, isArmed && styles.cardArmed, isPicked && styles.cardPicked, style]}>
        <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
        {isPicked ? (
          <View style={styles.pickedBadge}>
            <Text style={styles.pickedBadgeText}>{pickedOrder + 1}</Text>
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

export function CardSpread({ count, cardsNeeded, onProgress, onConfirm }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const [armed, setArmed] = useState<number | null>(null);
  const spreadProgress = useSharedValue(0);

  useEffect(() => {
    spreadProgress.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCardPress = (index: number) => {
    if (picked.includes(index)) return;
    if (armed === index) {
      const next = [...picked, index];
      setPicked(next);
      setArmed(null);
      onProgress?.(next.length);
      if (next.length === cardsNeeded) {
        onConfirm();
      }
    } else {
      setArmed(index);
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
          isArmed={armed === i}
          pickedOrder={picked.indexOf(i)}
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
    overflow: 'visible',
    backgroundColor: colors.cardFrame,
  },
  cardArmed: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  cardPicked: {
    borderColor: colors.borderStrong,
    borderWidth: 1,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  pickedBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickedBadgeText: {
    color: colors.textOnPrimary,
    fontSize: 12,
    fontFamily: fonts.decorative,
  },
});
