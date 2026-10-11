import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import type { LanguageCode } from '../../lib/i18n';
import { localizedPaperName, PAPER_STYLES, type PaperPattern, type PaperStyle } from '../../lib/paperStyles';
import { colors, fonts, shadows } from '../../lib/theme';
import { PaperStrip } from './PaperShapes';

const CATEGORIES: PaperPattern[] = ['solid', 'dot', 'stripe', 'star'];
const ROW_HEIGHT = 46;
// 撕下一段的动画节奏：先往前一顶，再"抽长"一截，最后轻轻一甩带出撕下的手感——
// 每一拍都很短，加起来也就半秒出头
const POP_MS = 130;
const STRETCH_MS = 170;
const SNAP_MS = 150;
const TOTAL_TEAR_MS = POP_MS + STRETCH_MS + SNAP_MS + 60;

type Props = {
  onConfirm: (style: PaperStyle) => void;
};

// "选纸"改成"选纸带"：不再是卡片式的一张张纸，而是文具收纳格那样一排排细长的胶带/纸带样品——
// 点一条，就从这卷带子上轻轻撕下一段，撕下来的这一段才是接下来要写字、要折的那条纸带
export function TapePicker({ onConfirm }: Props) {
  const { t, i18n } = useTranslation();
  const language = i18n.language as LanguageCode;
  const { width: screenWidth } = useWindowDimensions();
  const rowWidth = Math.min(screenWidth - 88, 300);

  const [category, setCategory] = useState<PaperPattern>('solid');
  const categoryStyles = useMemo(() => PAPER_STYLES.filter((p) => p.pattern === category), [category]);
  const [tearingId, setTearingId] = useState<string | null>(null);

  const onRowConfirmed = (style: PaperStyle) => {
    setTearingId(null);
    onConfirm(style);
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat}
            style={[styles.tab, category === cat && styles.tabActive]}
            onPress={() => setCategory(cat)}
            disabled={tearingId !== null}
          >
            <Text style={[styles.tabText, category === cat && styles.tabTextActive]}>
              {t(`journal.picker.category.${cat}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {categoryStyles.map((style) => (
          <TapeRow
            key={style.id}
            style={style}
            width={rowWidth}
            name={localizedPaperName(style, language)}
            isTearing={tearingId === style.id}
            disabled={tearingId !== null && tearingId !== style.id}
            onPress={() => {
              if (tearingId !== null) return;
              setTearingId(style.id);
              setTimeout(() => onRowConfirmed(style), TOTAL_TEAR_MS);
            }}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function TapeRow({
  style,
  width,
  name,
  isTearing,
  disabled,
  onPress,
}: {
  style: PaperStyle;
  width: number;
  name: string;
  isTearing: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const translateX = useSharedValue(0);
  const scaleX = useSharedValue(1);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);

  const handlePress = () => {
    if (disabled) return;
    // 1) 轻轻前移一下，像从卷筒上捏起一段；2) 抽长一截；3) 快速一甩+轻转，像真的撕断了；4) 淡出交给下一页
    translateX.value = withSequence(
      withTiming(6, { duration: POP_MS, easing: Easing.out(Easing.quad) }),
      withTiming(6, { duration: STRETCH_MS }),
      withTiming(16, { duration: SNAP_MS, easing: Easing.out(Easing.quad) })
    );
    scaleX.value = withSequence(
      withTiming(1, { duration: POP_MS }),
      withTiming(1.16, { duration: STRETCH_MS, easing: Easing.out(Easing.quad) }),
      withTiming(1.24, { duration: SNAP_MS })
    );
    rotate.value = withSequence(
      withTiming(0, { duration: POP_MS + STRETCH_MS }),
      withTiming(-2.5, { duration: SNAP_MS * 0.5 }),
      withTiming(1.5, { duration: SNAP_MS * 0.5 })
    );
    opacity.value = withSequence(withTiming(1, { duration: POP_MS + STRETCH_MS + SNAP_MS }), withTiming(0, { duration: 60 }));
    onPress();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }, { scaleX: scaleX.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <Pressable onPress={handlePress} disabled={disabled} style={styles.row}>
      <Animated.View style={[styles.rowInner, shadows.soft, animatedStyle]}>
        <PaperStrip style={style} width={width} height={ROW_HEIGHT} />
      </Animated.View>
      <Text style={[styles.rowName, isTearing && styles.rowNameActive]} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    gap: 14,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
  },
  tab: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.surfaceWarm,
  },
  tabActive: {
    backgroundColor: colors.primaryLight,
  },
  tabText: {
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  list: {
    width: '100%',
  },
  listContent: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
    paddingBottom: 16,
  },
  row: {
    alignItems: 'center',
    gap: 4,
  },
  rowInner: {
    borderRadius: 12,
  },
  rowName: {
    fontSize: 11.5,
    color: colors.textMuted,
  },
  rowNameActive: {
    color: colors.primaryDark,
  },
});
