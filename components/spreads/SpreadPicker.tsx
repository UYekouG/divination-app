import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import { CARD_ASPECT } from '../../lib/spreadLayout';
import {
  BUILTIN_SPREADS,
  getBuiltinSpread,
  localizedSpreadName,
  localizedSpreadTagline,
  resolveSpread,
  type CustomSpread,
  type ResolvedSpread,
  type SelectedSpread,
} from '../../lib/spreads';
import { colors, fonts, shadows } from '../../lib/theme';
import { cardBackImage } from '../../lib/tarotImages';
import { SpreadDetailModal } from './SpreadDetailModal';

// 牌阵预览不再靠罐头颜色区分——用真实牌阵结构说话。所有预览统一用同一张牌背图、
// 同一个卡牌尺寸，只靠位置的 overlap/偏移表达"这是什么形状的牌阵"，
// 绝不为了塞进小卡片就把某个牌阵的卡牌单独缩小
const PREVIEW_CARD_W = 56;
const PREVIEW_CARD_H = PREVIEW_CARD_W / CARD_ASPECT;
// 网格里的小卡片用更紧凑的重叠幅度；推荐牌阵那张更宽的卡片给牌之间多留一点呼吸感
const GRID_SPAN_W = 62;
const GRID_SPAN_H = 54;
const WIDE_SPAN_W = 100;
const WIDE_SPAN_H = 40;

// 每个内置牌阵一个很小、很淡的"包装标签"词——罐头语言在这里只是点缀，不承担说明责任。
// 故意保持英文大写（跟罐身上的 "DAILY" 一致），不随语言切换
const CATEGORY_LABEL_KEY: Record<string, string> = {
  single: 'spreads.categoryQuick',
  'three-card': 'spreads.categoryClassic',
  'two-choices': 'spreads.categoryChoice',
  'lovers-pyramid': 'spreads.categoryRelation',
  insight: 'spreads.categoryInsight',
};

type PreviewPosition = { x: number; y: number };

function SpreadPreview({
  positions,
  spanW,
  spanH,
}: {
  positions: PreviewPosition[];
  spanW: number;
  spanH: number;
}) {
  // 离中心越近的牌越靠后画（在最上层）——避免像"问题透视"这种十字形牌阵里，
  // 正中间那张牌被左右两张完全压在底下、连边都露不出来
  const ordered = positions
    .map((p, i) => ({ p, i, dist: Math.hypot(p.x - 0.5, p.y - 0.5) }))
    .sort((a, b) => b.dist - a.dist);

  return (
    <View style={{ width: PREVIEW_CARD_W + spanW, height: PREVIEW_CARD_H + spanH }}>
      {ordered.map(({ p, i }) => {
        const translateX = (p.x - 0.5) * spanW;
        const translateY = (p.y - 0.5) * spanH;
        // 轻微的扇形倾斜——横向偏移越大，牌倾斜得越多，像手里摊开的一叠牌，而不是死板对齐
        const rotate = (p.x - 0.5) * 16;
        return (
          <Image
            key={i}
            source={cardBackImage}
            resizeMode="cover"
            style={[
              styles.previewCard,
              {
                left: '50%',
                top: '50%',
                marginLeft: -PREVIEW_CARD_W / 2 + translateX,
                marginTop: -PREVIEW_CARD_H / 2 + translateY,
                transform: [{ rotate: `${rotate}deg` }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

type Props = {
  customSpreads: CustomSpread[];
  onSelect: (spread: SelectedSpread) => void;
  onCreateCustom: () => void;
};

export function SpreadPicker({ customSpreads, onSelect, onCreateCustom }: Props) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const [detail, setDetail] = useState<{ selected: SelectedSpread; resolved: ResolvedSpread; nameEn?: string } | null>(
    null
  );

  const openDetail = (selected: SelectedSpread) => {
    const nameEn = selected.kind === 'builtin' ? getBuiltinSpread(selected.id)?.name_en : undefined;
    setDetail({ selected, resolved: resolveSpread(selected, language), nameEn });
  };

  // 默认推荐三张牌阵——不是算出来的，就是这个页面第一眼想让人看到的那一张
  const recommended = BUILTIN_SPREADS.find((s) => s.id === 'three-card') ?? BUILTIN_SPREADS[0];
  const otherBuiltins = BUILTIN_SPREADS.filter((s) => s.id !== recommended.id);

  return (
    <>
      <View style={styles.intro}>
        <Text style={styles.introLead}>{t('spreads.pickSubtitleLead')}</Text>
        <Text style={styles.introSub}>{t('spreads.pickSubtitleSub')}</Text>
      </View>

      <Animated.View entering={FadeIn.duration(400)}>
        <Text style={styles.recommendedEyebrow}>{t('spreads.recommendedLabel')}</Text>
        <Pressable
          style={styles.recommendedCard}
          onPress={() => openDetail({ kind: 'builtin', id: recommended.id })}
        >
          <SpreadPreview positions={recommended.positions} spanW={WIDE_SPAN_W} spanH={WIDE_SPAN_H} />
          <View style={styles.recommendedBody}>
            {CATEGORY_LABEL_KEY[recommended.id] ? (
              <Text style={styles.categoryLabel}>{t(CATEGORY_LABEL_KEY[recommended.id])}</Text>
            ) : null}
            <Text style={styles.recommendedName}>{localizedSpreadName(recommended, language)}</Text>
            <Text style={styles.recommendedTagline}>{localizedSpreadTagline(recommended, language)}</Text>
            <Text style={styles.recommendedDescription} numberOfLines={2}>
              {t('spreads.recommendedDescription')}
            </Text>
          </View>
          <Text style={styles.recommendedArrow}>→</Text>
        </Pressable>
      </Animated.View>

      <Text style={styles.othersTitle}>{t('spreads.othersTitle')}</Text>
      <View style={styles.grid}>
        {otherBuiltins.map((spread, i) => (
          <Animated.View
            key={spread.id}
            style={styles.gridItem}
            entering={FadeInUp.duration(360).delay(i * 60)}
          >
            <Pressable style={styles.tile} onPress={() => openDetail({ kind: 'builtin', id: spread.id })}>
              <View style={styles.tilePreviewWrap}>
                <SpreadPreview positions={spread.positions} spanW={GRID_SPAN_W} spanH={GRID_SPAN_H} />
              </View>
              {CATEGORY_LABEL_KEY[spread.id] ? (
                <Text style={styles.categoryLabel}>{t(CATEGORY_LABEL_KEY[spread.id])}</Text>
              ) : null}
              <Text style={styles.tileName} numberOfLines={1}>
                {localizedSpreadName(spread, language)}
              </Text>
              <Text style={styles.tileTagline} numberOfLines={1}>
                {localizedSpreadTagline(spread, language)}
              </Text>
            </Pressable>
          </Animated.View>
        ))}

        {customSpreads.map((cs, i) => (
          <Animated.View
            key={cs.id}
            style={styles.gridItem}
            entering={FadeInUp.duration(360).delay((otherBuiltins.length + i) * 60)}
          >
            <Pressable
              style={styles.tile}
              onPress={() => openDetail({ kind: 'custom', name: cs.name, positions: cs.positions })}
            >
              <View style={styles.tilePreviewWrap}>
                <SpreadPreview positions={cs.positions} spanW={GRID_SPAN_W} spanH={GRID_SPAN_H} />
              </View>
              <Text style={styles.tileName} numberOfLines={1}>
                {cs.name}
              </Text>
              <Text style={styles.tileTagline} numberOfLines={1}>
                {t('spreads.customTagline')}
              </Text>
            </Pressable>
          </Animated.View>
        ))}
      </View>

      <Animated.View entering={FadeInUp.duration(360).delay((otherBuiltins.length + customSpreads.length) * 60)}>
        <Pressable style={styles.createRow} onPress={onCreateCustom}>
          <View style={styles.createRowIcon}>
            <Text style={styles.createRowPlus}>+</Text>
          </View>
          <View style={styles.createRowText}>
            <Text style={styles.createRowTitle}>{t('spreads.createOwn')}</Text>
            <Text style={styles.createRowHint}>{t('spreads.createOwnHint')}</Text>
          </View>
        </Pressable>
      </Animated.View>

      <SpreadDetailModal
        spread={detail?.resolved ?? null}
        nameEn={detail?.nameEn}
        onCancel={() => setDetail(null)}
        onConfirm={() => {
          if (detail) onSelect(detail.selected);
          setDetail(null);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: 2,
    marginBottom: 4,
  },
  introLead: {
    fontSize: 19,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  introSub: {
    fontSize: 12.5,
    color: colors.textMuted,
  },
  // 小小的、很淡的"包装标签"字——罐头语言在这里只是点缀，不是信息主体
  categoryLabel: {
    fontSize: 9.5,
    fontFamily: fonts.condensed,
    color: colors.textMuted,
    letterSpacing: 1.2,
  },
  recommendedEyebrow: {
    fontSize: 12,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    letterSpacing: 1,
    marginBottom: 8,
  },
  // 推荐牌阵是这个页面第一视觉重点——比普通卡片更宽、阴影更明显一档，
  // 但底色依然是暖白，不用紫色描边框住
  recommendedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 14,
    ...shadows.card,
  },
  recommendedBody: {
    flex: 1,
    gap: 2,
  },
  recommendedName: {
    fontSize: 18,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  recommendedTagline: {
    fontSize: 12.5,
    color: colors.primaryDark,
    marginBottom: 2,
  },
  recommendedDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  recommendedArrow: {
    fontSize: 18,
    color: colors.textMuted,
    alignSelf: 'flex-end',
  },
  othersTitle: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    letterSpacing: 1.2,
    marginTop: 22,
    marginBottom: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    flexBasis: '47%',
    flexGrow: 1,
  },
  // 不再用一圈紫色描边框住卡片——牌阵预览本身就是视觉重心，
  // 卡片只靠背景色差 + 极轻投影立起来，减少"白盒子网格"的感觉
  tile: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  tilePreviewWrap: {
    height: PREVIEW_CARD_H + GRID_SPAN_H,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tileName: {
    fontSize: 14,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    maxWidth: '100%',
  },
  tileTagline: {
    fontSize: 11,
    color: colors.textMuted,
    maxWidth: '100%',
  },
  // 单张预览牌本身——轻微圆角、不裁切牌背，靠很轻的投影增加"实物感"
  previewCard: {
    position: 'absolute',
    width: PREVIEW_CARD_W,
    height: PREVIEW_CARD_H,
    borderRadius: 7,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  // "创建自己的牌阵"是一个动作入口，不是又一张牌阵卡片——横向条状，
  // 用很浅的薰衣草色 + 虚线小卡牌轮廓，跟固定牌阵拉开一档
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.surfaceTint,
  },
  createRowIcon: {
    width: 40,
    height: 40 / CARD_ASPECT,
    borderRadius: 7,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createRowPlus: {
    fontSize: 18,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    lineHeight: 20,
  },
  createRowText: {
    flex: 1,
    gap: 1,
  },
  createRowTitle: {
    fontSize: 14,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  createRowHint: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
