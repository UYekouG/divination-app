import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';
import { colors } from '../../lib/theme';

const CARD_WIDTH = 70;
const CARD_HEIGHT = 100;
const OVERLAP = 40;

type Props = {
  count: number;
  onConfirm: (index: number) => void;
};

function SpreadCard({
  index,
  isSelected,
  onPress,
}: {
  index: number;
  isSelected: boolean;
  onPress: () => void;
}) {
  const lift = useSharedValue(0);

  useEffect(() => {
    lift.value = withTiming(isSelected ? -28 : 0, { duration: 200 });
  }, [isSelected, lift]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }],
  }));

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
        <SpreadCard key={i} index={i} isSelected={selected === i} onPress={() => onCardPress(i)} />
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
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.cardFrame,
    borderWidth: 1,
    borderColor: colors.border,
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
