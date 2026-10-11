import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { createCustomSpread } from '../../lib/customSpreads';
import { getErrorMessage } from '../../lib/errors';
import type { CustomSpread } from '../../lib/spreads';
import { colors, fonts, shadows } from '../../lib/theme';

const MIN_CARDS = 2;
const MAX_CARDS = 8;
const MARKER_SIZE = 38;
const SECTION_GAP = 24;
const GRID_SPACING = 26;

type Point = { x: number; y: number };

// 画布底纹用一层极淡的方格代替单一十字线，帮助用户目测对齐，
// 但不承担任何吸附逻辑——纯视觉参考
function CanvasGrid({ width, height }: { width: number; height: number }) {
  if (width === 0 || height === 0) return null;
  const cols = Math.floor(width / GRID_SPACING);
  const rows = Math.floor(height / GRID_SPACING);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: cols - 1 }, (_, i) => (
        <View key={`v${i}`} style={[styles.gridLineV, { left: (i + 1) * GRID_SPACING }]} />
      ))}
      {Array.from({ length: rows - 1 }, (_, i) => (
        <View key={`h${i}`} style={[styles.gridLineH, { top: (i + 1) * GRID_SPACING }]} />
      ))}
    </View>
  );
}

function defaultLayout(count: number, width: number, height: number): Point[] {
  const margin = MARKER_SIZE;
  const usable = Math.max(width - margin * 2, 1);
  return Array.from({ length: count }, (_, i) => ({
    x: margin + (usable * (i + 0.5)) / count,
    y: height / 2,
  }));
}

// 拖拽时轻微放大 + 阴影加深，给出"拿起来"的手感；松手回弹，纯视觉效果，不影响落点逻辑
function DraggableMarker({
  index,
  point,
  onMove,
}: {
  index: number;
  point: Point;
  onMove: (index: number, dx: number, dy: number) => void;
}) {
  const lift = useSharedValue(0);

  const pan = Gesture.Pan()
    .onBegin(() => {
      'worklet';
      lift.value = withSpring(1, { damping: 14, stiffness: 220 });
    })
    .onChange((e) => {
      'worklet';
      runOnJS(onMove)(index, e.changeX, e.changeY);
    })
    .onFinalize(() => {
      'worklet';
      lift.value = withSpring(0, { damping: 14, stiffness: 220 });
    });

  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + lift.value * 0.14 }],
    shadowOpacity: 0.16 + lift.value * 0.14,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          styles.marker,
          { left: point.x - MARKER_SIZE / 2, top: point.y - MARKER_SIZE / 2 },
          liftStyle,
        ]}
      >
        <Text style={styles.markerText}>{index + 1}</Text>
      </Animated.View>
    </GestureDetector>
  );
}

type Props = {
  userId: string;
  onCancel: () => void;
  onSaved: (spread: CustomSpread) => void;
};

export function CustomSpreadBuilder({ userId, onCancel, onSaved }: Props) {
  const { t } = useTranslation();
  const [count, setCount] = useState(3);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [points, setPoints] = useState<Point[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [nameFocused, setNameFocused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (canvasSize.width === 0 || canvasSize.height === 0) return;
    setPoints(defaultLayout(count, canvasSize.width, canvasSize.height));
    setLabels((prev) => Array.from({ length: count }, (_, i) => prev[i] ?? ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, canvasSize.width, canvasSize.height]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setCanvasSize({ width, height });
  };

  const onMove = (index: number, dx: number, dy: number) => {
    setPoints((prev) => {
      const next = [...prev];
      const p = next[index];
      if (!p) return prev;
      next[index] = {
        x: Math.min(Math.max(p.x + dx, MARKER_SIZE / 2), Math.max(canvasSize.width - MARKER_SIZE / 2, MARKER_SIZE / 2)),
        y: Math.min(Math.max(p.y + dy, MARKER_SIZE / 2), Math.max(canvasSize.height - MARKER_SIZE / 2, MARKER_SIZE / 2)),
      };
      return next;
    });
  };

  const onSave = async () => {
    if (canvasSize.width === 0 || points.length !== count) return;
    setIsSaving(true);
    setError(null);
    try {
      const positions = points.map((p, i) => ({
        label: labels[i]?.trim() || t('spreads.builder.defaultLabel', { n: i + 1 }),
        x: p.x / canvasSize.width,
        y: p.y / canvasSize.height,
      }));
      const spread = await createCustomSpread(userId, name.trim() || t('spreads.builder.defaultName'), positions);
      onSaved(spread);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('spreads.builder.title')}</Text>
        <Text style={styles.hint}>{t('spreads.builder.hint')}</Text>
      </View>

      <View style={styles.settingsSection}>
        <TextInput
          style={[styles.nameInput, nameFocused && styles.nameInputFocused]}
          placeholder={t('spreads.builder.namePlaceholder')}
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
          onFocus={() => setNameFocused(true)}
          onBlur={() => setNameFocused(false)}
        />

        <View style={styles.countRow}>
          <Text style={styles.countLabel}>{t('spreads.builder.cardCount')}</Text>
          <View style={styles.stepper}>
            <Pressable
              style={({ pressed }) => [
                styles.stepperButton,
                count <= MIN_CARDS && styles.stepperButtonDisabled,
                pressed && styles.stepperButtonPressed,
              ]}
              onPress={() => setCount((c) => Math.max(MIN_CARDS, c - 1))}
              disabled={count <= MIN_CARDS}
            >
              <Text style={styles.stepperButtonText}>−</Text>
            </Pressable>
            <Text style={styles.stepperValue}>{count}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.stepperButton,
                count >= MAX_CARDS && styles.stepperButtonDisabled,
                pressed && styles.stepperButtonPressed,
              ]}
              onPress={() => setCount((c) => Math.min(MAX_CARDS, c + 1))}
              disabled={count >= MAX_CARDS}
            >
              <Text style={styles.stepperButtonText}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.canvasSection}>
        <Text style={styles.sectionLabel}>{t('spreads.builder.canvasSectionTitle')}</Text>
        <View style={styles.canvas} onLayout={onLayout}>
          <CanvasGrid width={canvasSize.width} height={canvasSize.height} />
          {canvasSize.width > 0
            ? points.map((p, i) => <DraggableMarker key={i} index={i} point={p} onMove={onMove} />)
            : null}
        </View>
      </View>

      <View style={styles.positionsSection}>
        <Text style={styles.sectionLabel}>{t('spreads.builder.positionsSectionTitle')}</Text>
        <View style={styles.labelList}>
          {Array.from({ length: count }, (_, i) => (
            <View key={i} style={styles.labelRow}>
              <View style={styles.labelBadge}>
                <Text style={styles.labelBadgeText}>{i + 1}</Text>
              </View>
              <TextInput
                style={styles.labelInput}
                placeholder={t('spreads.builder.labelPlaceholder', { n: i + 1 })}
                placeholderTextColor={colors.textMuted}
                value={labels[i] ?? ''}
                onChangeText={(text) =>
                  setLabels((prev) => {
                    const next = [...prev];
                    next[i] = text;
                    return next;
                  })
                }
              />
            </View>
          ))}
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.cancelButton, pressed && styles.cancelButtonPressed]}
          onPress={onCancel}
        >
          <Text style={styles.cancelButtonText}>{t('spreads.builder.cancel')}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.saveButton, pressed && styles.saveButtonPressed]}
          onPress={onSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color={colors.textOnPrimary} />
          ) : (
            <Text style={styles.saveButtonText}>{t('spreads.builder.save')}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 容器改成暖白底 + 极轻阴影，让整块弹窗像"浮"在页面上，而不是一大块紫色色块
  container: {
    padding: 24,
    borderRadius: 26,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  header: {
    marginBottom: SECTION_GAP + 2,
  },
  title: {
    fontSize: 20,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginBottom: 5,
  },
  hint: {
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 19,
  },
  // 小标题统一样式：牌阵名称/画布/含义列表都靠它建立"这是一个分区"的感觉，
  // 但字号和颜色都很轻，不抢主内容
  sectionLabel: {
    fontSize: 12.5,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: 10,
  },
  settingsSection: {
    gap: 16,
  },
  nameInput: {
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.cardFrame,
  },
  nameInputFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  // 胶囊形整体控制器：淡紫底托住两个圆形按钮，中间数字居中，读起来是"一个控件"而不是三个零件
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 20,
    paddingHorizontal: 5,
    paddingVertical: 5,
    gap: 2,
  },
  stepperButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonPressed: {
    backgroundColor: colors.primaryLight,
  },
  stepperButtonDisabled: {
    opacity: 0.35,
  },
  stepperButtonText: {
    fontSize: 16,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
    lineHeight: 18,
  },
  stepperValue: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    minWidth: 30,
    textAlign: 'center',
  },
  canvasSection: {
    marginTop: SECTION_GAP,
  },
  // 画布底色比容器略深一档暖白，靠这一点点色差把它读成"一个独立的编辑台"，
  // 而不是又一个输入框
  canvas: {
    height: 200,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
  },
  // 极淡的方格参考线，帮助目测对齐位置，不参与任何吸附逻辑
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.borderSubtle,
    opacity: 0.55,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.borderSubtle,
    opacity: 0.55,
  },
  marker: {
    position: 'absolute',
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    borderRadius: MARKER_SIZE / 2,
    backgroundColor: colors.primaryLight,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  markerText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontFamily: fonts.decorative,
  },
  positionsSection: {
    marginTop: SECTION_GAP,
  },
  labelList: {
    gap: 10,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  labelBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelBadgeText: {
    fontSize: 11,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
  },
  labelInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.cardFrame,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
    marginTop: 6,
    fontSize: 13,
  },
  // 顶部一条极淡分隔线，把操作区从内容区里"拎"出来
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SECTION_GAP + 2,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: colors.cardFrame,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cancelButtonPressed: {
    backgroundColor: colors.surfaceTint,
  },
  cancelButtonText: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  saveButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: colors.primaryDark,
    ...shadows.soft,
  },
  saveButtonPressed: {
    opacity: 0.9,
  },
  saveButtonText: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.textOnPrimary,
  },
});
