import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { cardBackImage } from '../../lib/tarotImages';
import { colors, fonts } from '../../lib/theme';

const CARD_WIDTH = 92;
const CARD_HEIGHT = 132;
const OVERLAP = 58;
const STEP = CARD_WIDTH - OVERLAP;
const ROW_PADDING = 24;
// 扇面弧度：中间的牌抬高一点，越靠两侧越低，幅度都很克制，不做成传统扑克大扇面
const ARC_RANGE = 260;
const ARC_LIFT = 9;
const ARC_DROP = 6;
const ARC_TILT_DEG = 5;
// 摊牌：牌一开始叠成一叠放在屏幕正中（接着洗牌阶段拢好的那一叠），再从中间往两边展开——
// 离中心越远的牌出发越晚，像一只手把牌从中间推开；整个抽牌阶段只播一次
const DEAL_MS = 760;
const DEAL_STAGGER_MS = 20;
const DEAL_STAGGER_CAP_MS = 380;
const DEAL_EASING = Easing.bezier(0.25, 0.8, 0.3, 1);
const LIFT_SPRING = { damping: 15, stiffness: 190 };
// 选中的牌沿一条弧线飞进上方对应的牌位，边飞边缩到牌位大小；落位那一刻牌位才"点亮"
const FLIGHT_MS = 660;
const FLIGHT_EASING = Easing.bezier(0.45, 0, 0.2, 1);
const FLIGHT_ARC = 46;
// 最后一张落位之后停一下，再进入翻牌阶段
const ALL_LANDED_SETTLE_MS = 420;

const TRAY_CARD_W = 38;
const TRAY_CARD_H = 54;

type Point = { x: number; y: number };
type Flight = {
  key: number;
  from: Point;
  to: Point;
  fromRotate: number;
  toScale: number;
  tilt: number;
  // 单张牌阵没有牌位，牌往上飘起、淡出即可
  fade: boolean;
};

type Props = {
  count: number;
  positions: { label: string }[];
  onAllPicked: () => void;
};

function arcAt(distance: number) {
  'worklet';
  return {
    y: interpolate(distance, [-ARC_RANGE, 0, ARC_RANGE], [ARC_DROP, -ARC_LIFT, ARC_DROP], Extrapolation.CLAMP),
    rotate: interpolate(distance, [-ARC_RANGE, 0, ARC_RANGE], [ARC_TILT_DEG, 0, -ARC_TILT_DEG], Extrapolation.CLAMP),
  };
}

// memo：点一张牌只会让这一张（以及上一张被抬起的牌）重新渲染，而不是整副 78 张牌全部重渲——
// 在 web 上动画跑在 JS 线程里，整副牌重渲会让正在飞的那张牌卡一下
const SpreadCard = memo(function SpreadCard({
  index,
  isArmed,
  isPicked,
  scrollX,
  viewportCenter,
  pileOffsetX,
  dealDelay,
  onPressIndex,
  onLayout,
}: {
  index: number;
  isArmed: boolean;
  isPicked: boolean;
  scrollX: SharedValue<number>;
  viewportCenter: number;
  pileOffsetX: number;
  dealDelay: number;
  onPressIndex: (index: number) => void;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  const lift = useSharedValue(0);
  const dealProgress = useSharedValue(0);
  const pressLift = useSharedValue(0);
  const pileRotate = useMemo(() => Math.random() * 8 - 4, []);

  useEffect(() => {
    dealProgress.value = withDelay(dealDelay, withTiming(1, { duration: DEAL_MS, easing: DEAL_EASING }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    lift.value = withSpring(isArmed ? -30 : 0, LIFT_SPRING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isArmed]);

  const nominalCenterX = ROW_PADDING + index * STEP + CARD_WIDTH / 2;

  const style = useAnimatedStyle(() => {
    const d = dealProgress.value;
    const arc = arcAt(nominalCenterX - scrollX.value - viewportCenter);
    return {
      // 被选中的牌由上层的"飞行牌"接手，原位置立刻空出来——其余的牌位置、角度都不动
      opacity: isPicked ? 0 : 1,
      transform: [
        { translateX: (1 - d) * pileOffsetX },
        { translateY: arc.y * d + lift.value + pressLift.value },
        { rotate: `${pileRotate * (1 - d) + arc.rotate * d}deg` },
      ],
    };
  });

  return (
    <Pressable
      onPress={() => onPressIndex(index)}
      onLayout={onLayout}
      onPressIn={() => {
        if (!isPicked) pressLift.value = withSpring(-9, LIFT_SPRING);
      }}
      onPressOut={() => {
        pressLift.value = withSpring(0, LIFT_SPRING);
      }}
      disabled={isPicked}
      style={[styles.slot, index === 0 && styles.firstSlot]}
    >
      <Animated.View style={[styles.card, isArmed && styles.cardArmed, style]}>
        <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
      </Animated.View>
    </Pressable>
  );
});

function FlyingCard({ flight, onLanded }: { flight: Flight; onLanded: (key: number) => void }) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withTiming(1, { duration: FLIGHT_MS, easing: FLIGHT_EASING }, (finished) => {
      if (finished) runOnJS(onLanded)(flight.key);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const style = useAnimatedStyle(() => {
    const t = p.value;
    const bump = Math.sin(Math.PI * t);
    return {
      opacity: flight.fade ? 1 - Math.max(0, (t - 0.5) / 0.5) : 1,
      transform: [
        { translateX: (flight.to.x - flight.from.x) * t },
        { translateY: (flight.to.y - flight.from.y) * t - bump * FLIGHT_ARC },
        { rotate: `${flight.fromRotate * (1 - t) + bump * flight.tilt}deg` },
        { scale: 1 + (flight.toScale - 1) * t },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.card,
        styles.cardArmed,
        styles.flyingCard,
        { left: flight.from.x - CARD_WIDTH / 2, top: flight.from.y - CARD_HEIGHT / 2 },
        style,
      ]}
    >
      <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
    </Animated.View>
  );
}

// 牌堆上方的"已抽取牌位"：牌阵需要几张牌就有几个位，牌飞到哪个位、哪个位才点亮——
// 未抽的位只留一个很淡的虚线轮廓 + 位置名，不抢视觉重点
function DrawnSlots({
  positions,
  filledCount,
  onRowLayout,
  onSlotLayout,
}: {
  positions: { label: string }[];
  filledCount: number;
  onRowLayout: (e: LayoutChangeEvent) => void;
  onSlotLayout: (index: number, e: LayoutChangeEvent) => void;
}) {
  if (positions.length <= 1) return null;
  return (
    <View style={styles.trayRow} onLayout={onRowLayout}>
      {positions.map((p, i) => {
        const filled = i < filledCount;
        return (
          <View key={i} style={styles.traySlot} onLayout={(e) => onSlotLayout(i, e)}>
            <View style={[styles.trayCard, filled ? styles.trayCardFilled : styles.trayCardEmpty]}>
              {filled ? <Image source={cardBackImage} style={styles.trayCardImage} resizeMode="cover" /> : null}
            </View>
            <Text style={styles.trayLabel} numberOfLines={1}>
              {p.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function CardSpread({ count, positions, onAllPicked }: Props) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<number[]>([]);
  const [armed, setArmed] = useState<number | null>(null);
  const [landed, setLanded] = useState(0);
  const [flights, setFlights] = useState<Flight[]>([]);
  const { width: screenWidth } = useWindowDimensions();
  const scrollX = useSharedValue(0);
  const cardsNeeded = positions.length;
  const viewportCenter = screenWidth / 2;

  // 飞行起点/终点要用到的几处布局：牌列在容器里的位置、第一张牌在牌列里的纵向位置、牌位们的位置
  const deckTop = useRef(0);
  const cardTopInRow = useRef(0);
  const trayOrigin = useRef<Point>({ x: 0, y: 0 });
  const slotLayouts = useRef<{ x: number; y: number; width: number }[]>([]);

  // 一开始所有牌都叠在屏幕正中，从中间往两边展开：离中心越远的出发越晚
  const centerIndex = (viewportCenter - ROW_PADDING - CARD_WIDTH / 2) / STEP;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

  const launch = (index: number, slotIndex: number) => {
    const distance = ROW_PADDING + index * STEP + CARD_WIDTH / 2 - scrollX.value - viewportCenter;
    const arcY = interpolate(distance, [-ARC_RANGE, 0, ARC_RANGE], [ARC_DROP, -ARC_LIFT, ARC_DROP], Extrapolation.CLAMP);
    const arcRotate = interpolate(distance, [-ARC_RANGE, 0, ARC_RANGE], [ARC_TILT_DEG, 0, -ARC_TILT_DEG], Extrapolation.CLAMP);
    const from = { x: viewportCenter + distance, y: deckTop.current + cardTopInRow.current + CARD_HEIGHT / 2 + arcY - 30 };
    const slot = slotLayouts.current[slotIndex];
    const flight: Flight =
      cardsNeeded > 1 && slot
        ? {
            key: index,
            from,
            to: { x: trayOrigin.current.x + slot.x + slot.width / 2, y: trayOrigin.current.y + slot.y + TRAY_CARD_H / 2 },
            fromRotate: arcRotate,
            toScale: TRAY_CARD_W / CARD_WIDTH,
            tilt: 0,
            fade: false,
          }
        : { key: index, from, to: { x: from.x, y: from.y - 150 }, fromRotate: arcRotate, toScale: 0.86, tilt: 0, fade: true };
    flight.tilt = Math.max(-9, Math.min(9, (flight.to.x - flight.from.x) / 22));
    setFlights((prev) => [...prev, flight]);
  };

  const onLanded = (key: number) => {
    setFlights((prev) => prev.filter((f) => f.key !== key));
    setLanded((n) => n + 1);
  };

  useEffect(() => {
    if (cardsNeeded > 0 && landed >= cardsNeeded) {
      const timer = setTimeout(onAllPicked, ALL_LANDED_SETTLE_MS);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landed, cardsNeeded]);

  const onCardPress = (index: number) => {
    if (picked.includes(index) || picked.length >= cardsNeeded) return;
    if (armed === index) {
      launch(index, picked.length);
      setPicked((prev) => [...prev, index]);
      setArmed(null);
    } else {
      setArmed(index);
    }
  };

  // 给 memo 过的牌一个永远不变的回调，里面再转调最新的 onCardPress
  const onCardPressRef = useRef(onCardPress);
  onCardPressRef.current = onCardPress;
  const handleCardPress = useCallback((i: number) => onCardPressRef.current(i), []);
  const onFirstCardLayout = useCallback((e: LayoutChangeEvent) => {
    cardTopInRow.current = e.nativeEvent.layout.y;
  }, []);

  const currentPosition = picked.length < cardsNeeded ? positions[picked.length] : null;

  return (
    <View style={styles.wrap}>
      <Animated.View key={picked.length} entering={FadeIn.duration(260)} style={styles.hintBlock}>
        {cardsNeeded > 1 && currentPosition ? (
          <>
            <Text style={styles.hint}>{t('shuffle.spreadHintForPosition', { label: currentPosition.label })}</Text>
            <Text style={styles.progress}>
              {t('shuffle.drawProgress', { current: picked.length + 1, total: cardsNeeded })}
            </Text>
          </>
        ) : cardsNeeded === 1 ? (
          <Text style={styles.hint}>{t('shuffle.spreadHint')}</Text>
        ) : null}
      </Animated.View>

      <DrawnSlots
        positions={positions}
        filledCount={landed}
        onRowLayout={(e) => {
          trayOrigin.current = { x: e.nativeEvent.layout.x, y: e.nativeEvent.layout.y };
        }}
        onSlotLayout={(i, e) => {
          const { x, y, width } = e.nativeEvent.layout;
          slotLayouts.current[i] = { x, y, width };
        }}
      />

      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="normal"
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.row}
        style={styles.deck}
        onLayout={(e) => {
          deckTop.current = e.nativeEvent.layout.y;
        }}
      >
        {Array.from({ length: count }, (_, i) => {
          const nominalCenterX = ROW_PADDING + i * STEP + CARD_WIDTH / 2;
          return (
            <SpreadCard
              key={i}
              index={i}
              isArmed={armed === i}
              isPicked={picked.includes(i)}
              scrollX={scrollX}
              viewportCenter={viewportCenter}
              pileOffsetX={viewportCenter - nominalCenterX}
              dealDelay={Math.min(Math.abs(i - centerIndex) * DEAL_STAGGER_MS, DEAL_STAGGER_CAP_MS)}
              onPressIndex={handleCardPress}
              onLayout={i === 0 ? onFirstCardLayout : undefined}
            />
          );
        })}
      </Animated.ScrollView>

      {flights.map((f) => (
        <FlyingCard key={f.key} flight={f} onLanded={onLanded} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  hintBlock: {
    alignItems: 'center',
  },
  hint: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    paddingHorizontal: 24,
  },
  progress: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  trayRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
    marginTop: 14,
  },
  traySlot: {
    alignItems: 'center',
    gap: 4,
    width: TRAY_CARD_W + 16,
  },
  trayCard: {
    width: TRAY_CARD_W,
    height: TRAY_CARD_H,
    borderRadius: 6,
    overflow: 'hidden',
  },
  trayCardEmpty: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderSubtle,
  },
  trayCardFilled: {
    backgroundColor: colors.cardFrame,
  },
  trayCardImage: {
    width: '100%',
    height: '100%',
  },
  trayLabel: {
    fontSize: 10.5,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
  },
  deck: {
    flex: 1,
  },
  row: {
    alignItems: 'center',
    paddingHorizontal: ROW_PADDING,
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
    ...shadows(false),
  },
  cardArmed: {
    ...shadows(true),
  },
  flyingCard: {
    position: 'absolute',
    zIndex: 20,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
});

// 不用硬边框表达"这张牌被摸到了"——用一层更暖、更明显一档的柔和阴影代替描边
function shadows(active: boolean) {
  return active
    ? {
        shadowColor: colors.textPrimary,
        shadowOpacity: 0.22,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
      }
    : {
        shadowColor: colors.textPrimary,
        shadowOpacity: 0.1,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 3,
      };
}
