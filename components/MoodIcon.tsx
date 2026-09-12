import { Image, StyleSheet } from 'react-native';

import type { MoodId } from '../lib/moods';

type Props = {
  id: MoodId;
  size?: number;
};

// 手绘的心情插画，每种心情一个专属的形状 + 颜色 + 表情
const MOOD_IMAGES: Record<MoodId, number> = {
  great: require('../assets/moods/mood-great.png'),
  good: require('../assets/moods/mood-good.png'),
  anticipation: require('../assets/moods/mood-anticipation.png'),
  shy: require('../assets/moods/mood-shy.png'),
  okay: require('../assets/moods/mood-okay.png'),
  plain: require('../assets/moods/mood-plain.png'),
  anxious: require('../assets/moods/mood-anxious.png'),
  tired: require('../assets/moods/mood-tired.png'),
  sad: require('../assets/moods/mood-sad.png'),
  angry: require('../assets/moods/mood-angry.png'),
};

export function MoodIcon({ id, size = 40 }: Props) {
  return (
    <Image source={MOOD_IMAGES[id]} style={[styles.image, { width: size, height: size }]} resizeMode="contain" />
  );
}

const styles = StyleSheet.create({
  image: {},
});
