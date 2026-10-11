import { useRef, useState } from 'react';
import { Image, LayoutChangeEvent, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { computeSpreadLayout } from '../../lib/spreadLayout';
import type { ResolvedSpread } from '../../lib/spreads';
import { cardBackImage } from '../../lib/tarotImages';
import { colors, fonts, shadows } from '../../lib/theme';

type Props = {
  spread: ResolvedSpread | null;
  // 内置牌阵才有；自定义牌阵没有英文名，传 undefined
  nameEn?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

// 打开这一罐 = 进入一场占卜：CTA 按下去先有一个很短的开罐反馈（轻轻一跳），
// 再真正调用 onConfirm 进入提问页
const POP_MS = 220;
// 概览只是让人看懂牌与牌的位置关系，牌要小：固定一个与屏幕宽度无关的小尺寸
const PREVIEW_CARD_WIDTH = 38;

// 弹窗内的真实牌阵布局：复用 computeSpreadLayout（本来就是"留出间距、尽量不重叠"的算法），
// 每张牌配一个位置序号 + 含义标签。纵向间距压缩到刚好放下"序号 + 牌 + 标签"，内置牌阵都能一屏看完
function SpreadLayoutPreview({ positions }: { positions: ResolvedSpread['positions'] }) {
  const [canvasWidth, setCanvasWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setCanvasWidth(e.nativeEvent.layout.width);
  const layout = computeSpreadLayout(positions, canvasWidth, {
    widthFrac: canvasWidth > 0 ? PREVIEW_CARD_WIDTH / canvasWidth : 0,
    topBudget: 18,
    yScale: 0.45,
    extraRowGap: 26,
  });

  return (
    <View style={[styles.layoutCanvas, { height: layout.canvasHeight || 1 }]} onLayout={onLayout}>
      {canvasWidth > 0
        ? positions.map((p, i) => {
            const { left, top } = layout.items[i];
            return (
              <View key={i} style={[styles.layoutSlot, { left, top, width: layout.cardWidth }]}>
                <View style={styles.layoutBadge}>
                  <Text style={styles.layoutBadgeText}>{i + 1}</Text>
                </View>
                <Image
                  source={cardBackImage}
                  resizeMode="cover"
                  style={[styles.layoutCard, { width: layout.cardWidth, height: layout.cardHeight }]}
                />
                <Text style={styles.layoutLabel} numberOfLines={2}>
                  {p.label}
                </Text>
              </View>
            );
          })
        : null}
    </View>
  );
}

export function SpreadDetailModal({ spread, nameEn, onCancel, onConfirm }: Props) {
  const { t } = useTranslation();
  const popScale = useSharedValue(1);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onOpenCan = () => {
    popScale.value = withSequence(
      withTiming(0.97, { duration: POP_MS * 0.4, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: POP_MS * 0.6, easing: Easing.out(Easing.quad) })
    );
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    confirmTimer.current = setTimeout(onConfirm, POP_MS);
  };

  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.value }],
  }));

  return (
    <Modal visible={spread !== null} animationType="fade" transparent onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Pressable style={styles.closeButton} onPress={onCancel} hitSlop={8}>
            <Text style={styles.closeButtonText}>✕</Text>
          </Pressable>

          {spread ? (
            <Animated.View key={spread.id} entering={FadeInUp.duration(320)} style={styles.body}>
              <View style={styles.header}>
                <Text style={styles.name}>{spread.name}</Text>
                {nameEn ? <Text style={styles.nameEn}>{nameEn}</Text> : null}
                <Text style={styles.count}>{t('spreads.cardCountLabel', { count: spread.positions.length })}</Text>
              </View>

              {/* 只有中间这段会在超长的自定义牌阵里滚动；确认按钮固定在底部，任何牌阵都不用下滑就能选 */}
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
              >
                <SpreadLayoutPreview positions={spread.positions} />
                <Text style={styles.description}>{spread.description}</Text>
              </ScrollView>

              <Animated.View style={[styles.confirmWrap, popStyle]}>
                <Pressable style={styles.confirmButton} onPress={onOpenCan}>
                  <Text style={styles.confirmButtonText}>{t('spreads.openCan')}</Text>
                </Pressable>
              </Animated.View>
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(75,68,92,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '86%',
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingTop: 40,
    paddingBottom: 22,
    paddingHorizontal: 22,
    ...shadows.card,
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  body: {
    flexShrink: 1,
    gap: 16,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  content: {
    gap: 14,
  },
  header: {
    alignItems: 'center',
    gap: 2,
  },
  name: {
    fontSize: 21,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  nameEn: {
    fontSize: 12,
    fontFamily: fonts.condensed,
    color: colors.textMuted,
    letterSpacing: 1.5,
  },
  count: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 3,
  },
  layoutCanvas: {
    width: '100%',
    marginBottom: 8,
  },
  layoutSlot: {
    position: 'absolute',
    alignItems: 'center',
    gap: 3,
  },
  layoutBadge: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layoutBadgeText: {
    fontSize: 9,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  layoutCard: {
    borderRadius: 5,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  // 标签宽度不跟着小牌缩：给一个比牌宽的固定宽度，居中挂在牌下面
  layoutLabel: {
    width: 72,
    fontSize: 10.5,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  confirmWrap: {
    width: '100%',
  },
  confirmButton: {
    width: '100%',
    backgroundColor: colors.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    ...shadows.soft,
  },
  confirmButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontFamily: fonts.decorative,
  },
});
