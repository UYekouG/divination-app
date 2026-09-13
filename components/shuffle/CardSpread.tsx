import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';
import { colors, fonts } from '../../lib/theme';

const CARD_WIDTH = 92;
const CARD_HEIGHT = 132;
const OVERLAP = 54;
// 摊牌入场动画：每张牌从叠在一起的牌堆状态飞散到自己在牌列中的位置。
// 每张牌自己的动画错开一点开始，看起来像手动展开一样有先后顺序，而不是齐刷刷一起动；
// 但错开的量要封顶，不然 78 张牌排到最后要等很久才轮到它开始动。
// 用弹簧动画代替固定时长的 timing——弹簧的速度是持续变化的（先快后慢，末尾还有一点点回弹），
// 比一条写死的三次贝塞尔曲线看起来更顺滑自然
const COLLAPSE_STEP = CARD_WIDTH * 0.7;
const DEAL_STAGGER_MS = 14;
const DEAL_STAGGER_CAP_MS = 260;
const DEAL_SPRING = { damping: 16, stiffness: 120, mass: 0.7 };
const LIFT_SPRING = { damping: 14, stiffness: 180 };

type Props = {
  count: number;
  cardsNeeded: number;
  onConfirm: () => void;
};

function SpreadCard({
  index,
  isArmed,
  pickedOrder,
  onPress,
}: {
  index: number;
  isArmed: boolean;
  pickedOrder: number;
  onPress: () => void;
}) {
  const lift = useSharedValue(0);
  const dealProgress = useSharedValue(0);
  const isPicked = pickedOrder >= 0;

  useEffect(() => {
    const delay = Math.min(index * DEAL_STAGGER_MS, DEAL_STAGGER_CAP_MS);
    dealProgress.value = withDelay(delay, withSpring(1, DEAL_SPRING));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    lift.value = withSpring(isPicked ? -48 : isArmed ? -32 : 0, LIFT_SPRING);
  }, [isArmed, isPicked, lift]);

  const style = useAnimatedStyle(() => {
    const collapse = (1 - dealProgress.value) * -(index * COLLAPSE_STEP);
    const scale = 0.82 + dealProgress.value * 0.18;
    return {
      opacity: (0.3 + dealProgress.value * 0.7) * (isPicked ? 0.55 : 1),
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

export function CardSpread({ count, cardsNeeded, onConfirm }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const [armed, setArmed] = useState<number | null>(null);

  const onCardPress = (index: number) => {
    if (picked.includes(index)) return;
    if (armed === index) {
      const next = [...picked, index];
      setPicked(next);
      setArmed(null);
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
