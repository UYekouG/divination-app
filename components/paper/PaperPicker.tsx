import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { PAPER_STYLES, type PaperStyle } from '../../lib/paperStyles';
import { colors } from '../../lib/theme';
import { PaperStrip } from './PaperShapes';

const STRIP_WIDTH = 46;
const STRIP_HEIGHT = 250;
const OVERLAP = 28;
const DEAL_DURATION = 520;
const DEAL_STAGGER_MS = 40;

type Props = {
  onConfirm: (style: PaperStyle) => void;
};

function PaperTile({
  style,
  isArmed,
  index,
  onPress,
}: {
  style: PaperStyle;
  isArmed: boolean;
  index: number;
  onPress: () => void;
}) {
  const lift = useSharedValue(0);
  const dealProgress = useSharedValue(0);

  useEffect(() => {
    dealProgress.value = withDelay(
      index * DEAL_STAGGER_MS,
      withTiming(1, { duration: DEAL_DURATION, easing: Easing.out(Easing.cubic) })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    lift.value = withTiming(isArmed ? -40 : 0, { duration: 240, easing: Easing.out(Easing.quad) });
  }, [isArmed, lift]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + dealProgress.value * 0.65,
    transform: [{ translateY: lift.value }, { scale: 0.85 + dealProgress.value * 0.15 }],
  }));

  return (
    <Pressable onPress={onPress} style={[styles.slot, index === 0 && styles.firstSlot]}>
      <Animated.View style={[styles.tile, isArmed && styles.tileArmed, animatedStyle]}>
        <PaperStrip style={style} width={STRIP_WIDTH} height={STRIP_HEIGHT} />
      </Animated.View>
    </Pressable>
  );
}

// 一沓不同花色的纸条，跟摊牌选牌一个手势：点一下抬起来看看，再点一下确认选它
export function PaperPicker({ onConfirm }: Props) {
  const [armed, setArmed] = useState<number | null>(null);

  const onTilePress = (index: number) => {
    if (armed === index) {
      onConfirm(PAPER_STYLES[index]);
    } else {
      setArmed(index);
    }
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {PAPER_STYLES.map((style, i) => (
        <PaperTile key={style.id} style={style} index={i} isArmed={armed === i} onPress={() => onTilePress(i)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 30,
  },
  slot: {
    marginLeft: -OVERLAP,
  },
  firstSlot: {
    marginLeft: 0,
  },
  tile: {
    width: STRIP_WIDTH,
    height: STRIP_HEIGHT,
    borderRadius: STRIP_WIDTH / 2,
  },
  tileArmed: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
});
