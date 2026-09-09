import { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { cardBackImage, getTarotImage } from '../lib/tarotImages';
import { colors, fonts } from '../lib/theme';

type Props = {
  // 传 null 表示还在洗牌中；有值时触发翻牌动画露出正面
  cardId: string | null;
  cardName?: string;
  isReversed?: boolean;
  onRevealEnd?: () => void;
  // 多张牌一起翻的时候，每张牌错开一点时间开始翻，看起来更有层次
  revealDelayMs?: number;
};

export function CardDrawAnimation({ cardId, cardName, isReversed, onRevealEnd, revealDelayMs = 0 }: Props) {
  const shuffle = useSharedValue(0);
  const rotateY = useSharedValue(0);

  useEffect(() => {
    if (!cardId) {
      rotateY.value = 0;
      shuffle.value = withRepeat(
        withSequence(
          withTiming(-1, { duration: 220, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 220, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        true
      );
      return;
    }

    shuffle.value = withTiming(0, { duration: 150 });
    rotateY.value = withDelay(
      150 + revealDelayMs,
      withTiming(180, { duration: 550, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (finished && onRevealEnd) runOnJS(onRevealEnd)();
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  const shuffleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shuffle.value * 10 }, { rotate: `${shuffle.value * 4}deg` }],
  }));

  // 淡黄色卡框是卡牌本身的一部分，翻牌时正反两面（各自带着自己的卡框）一起转，
  // 而不是让卡框固定不动、只有里面的插画在转
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${rotateY.value}deg` }],
  }));

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${rotateY.value + 180}deg` }],
  }));

  const frontSource = cardId ? getTarotImage(cardId) : undefined;

  return (
    <Animated.View style={[styles.frame, shuffleStyle]}>
      <Animated.View style={[styles.face, backStyle]}>
        <View style={styles.imageWrapper}>
          <Image source={cardBackImage} style={styles.image} resizeMode="cover" />
        </View>
      </Animated.View>
      <Animated.View style={[styles.face, styles.faceAbsolute, frontStyle]}>
        <View style={styles.imageWrapper}>
          {frontSource ? (
            <Image
              source={frontSource}
              style={[styles.image, isReversed && styles.imageReversed]}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>{cardName}</Text>
            </View>
          )}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 0.72,
  },
  face: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    padding: 8,
    backgroundColor: colors.cardFrame,
    backfaceVisibility: 'hidden',
  },
  faceAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  imageWrapper: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.imagePlaceholder,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageReversed: {
    transform: [{ rotate: '180deg' }],
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  placeholderText: {
    fontSize: 18,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    textAlign: 'center',
  },
});
