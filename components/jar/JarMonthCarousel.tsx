import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { JournalEntry } from '../../lib/types';
import { JarView } from './JarView';

export type MonthSlot = {
  key: string;
  label: string;
  entries: JournalEntry[];
};

type Props = {
  prev: MonthSlot | null;
  current: MonthSlot;
  next: MonthSlot | null;
  dropInId?: string | null;
  onNavigate: (direction: -1 | 1) => void;
  onStarPress: (entry: JournalEntry) => void;
};

const SWIPE_DISTANCE_THRESHOLD = 60;
const SWIPE_VELOCITY_THRESHOLD = 700;
const JAR_ASPECT = 260 / 240;

// 左右滑动在月份罐子之间切换：拖动时先跟手位移，松手够远/够快就滑到底并"晃"一下罐子里的星星，
// 否则弹回原位。切换成功后靠 key={current.key} 强制整个滑动轨道重新挂载——
// 挂载前最后一帧（拖到底、旧的"上一个月"落在正中央）跟挂载后第一帧（新的"当前月"正好也在正中央）像素完全对得上，
// 所以看起来是无缝衔接，不需要手动去同步归位的时机
export function JarMonthCarousel({ prev, current, next, dropInId, onNavigate, onStarPress }: Props) {
  const [pageWidth, setPageWidth] = useState(0);
  const height = pageWidth > 0 ? pageWidth * 0.66 * JAR_ASPECT : 0;

  const onLayout = (e: LayoutChangeEvent) => setPageWidth(e.nativeEvent.layout.width);

  return (
    <View style={[styles.container, { height }]} onLayout={onLayout}>
      {pageWidth > 0 ? (
        <CarouselTrack
          key={current.key}
          pageWidth={pageWidth}
          prev={prev}
          current={current}
          next={next}
          dropInId={dropInId}
          onNavigate={onNavigate}
          onStarPress={onStarPress}
        />
      ) : null}
    </View>
  );
}

function CarouselTrack({ pageWidth, prev, current, next, dropInId, onNavigate, onStarPress }: Props & { pageWidth: number }) {
  const translateX = useSharedValue(0);
  const kick = useSharedValue(0);
  const jarWidth = pageWidth * 0.66;
  const canGoNext = next !== null;
  const canGoPrev = prev !== null;

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      let x = e.translationX;
      if (x < 0 && !canGoNext) x *= 0.25;
      if (x > 0 && !canGoPrev) x *= 0.25;
      translateX.value = x;
      kick.value = Math.max(-3, Math.min(3, x / 40));
    })
    .onEnd((e) => {
      const goPrev = canGoPrev && (e.translationX > SWIPE_DISTANCE_THRESHOLD || e.velocityX > SWIPE_VELOCITY_THRESHOLD);
      const goNext = canGoNext && (e.translationX < -SWIPE_DISTANCE_THRESHOLD || e.velocityX < -SWIPE_VELOCITY_THRESHOLD);
      if (goPrev) {
        translateX.value = withTiming(pageWidth, { duration: 240 }, (finished) => {
          if (finished) runOnJS(onNavigate)(-1);
        });
      } else if (goNext) {
        translateX.value = withTiming(-pageWidth, { duration: 240 }, (finished) => {
          if (finished) runOnJS(onNavigate)(1);
        });
      } else {
        translateX.value = withSpring(0, { damping: 18 });
      }
      kick.value = withSpring(0);
    });

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.track, trackStyle]}>
        {prev ? (
          <View style={[styles.page, { width: pageWidth, left: -pageWidth }]}>
            <JarView width={jarWidth} entries={prev.entries} kick={kick} onStarPress={onStarPress} />
          </View>
        ) : null}
        <View style={[styles.page, { width: pageWidth, left: 0 }]}>
          <JarView width={jarWidth} entries={current.entries} kick={kick} dropInId={dropInId} onStarPress={onStarPress} />
        </View>
        {next ? (
          <View style={[styles.page, { width: pageWidth, left: pageWidth }]}>
            <JarView width={jarWidth} entries={next.entries} kick={kick} onStarPress={onStarPress} />
          </View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  track: {
    flex: 1,
  },
  page: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
  },
});
