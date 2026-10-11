import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { PaperStyle } from '../../lib/paperStyles';
import { colors, fonts } from '../../lib/theme';
import { PaperStar, PaperStrip } from './PaperShapes';

// 彻底放弃"模拟真实折纸"的思路：技术成本高，视觉上又容易变成随意拉扯/扭曲。
// 换成一个更简单、更稳定的小仪式——纸带被喂进一台可爱的桌面小机器 Star Maker，
// 机器负责"遮住"最复杂的中间变化，只用 translate / scale / rotate / opacity / z-index
// 就能把整段体验讲清楚：纸带滑进机器 -> 机器轻轻工作一下 -> 星星从出口冒出来 ->
// 停顿欣赏 -> 木塞打开 -> 星星掉进（示意的）罐口 -> 木塞盖回。
// 落进真正玻璃罐里的那部分物理效果（附近星星轻微移动、碰一下、稳定）交给外面
// 已有的 matter-js 物理系统（onDone 之后走的是原来那条真实落罐流程），这里不重复模拟。
const STAGE_W = 240;
const STAGE_H = 210;

const MACHINE_W = 100;
const MACHINE_H = 84;
const MACHINE_LEFT = (STAGE_W - MACHINE_W) / 2;
const MACHINE_TOP = 8;

const STRIP_W = 70;
const STRIP_H = 24;
const STRIP_LEFT0 = MACHINE_LEFT - 76;
const STRIP_TOP = MACHINE_TOP + 20;
const STRIP_TARGET_LEFT = MACHINE_LEFT + (MACHINE_W - STRIP_W) / 2;

const OUTLET_X = MACHINE_LEFT + MACHINE_W / 2;
const STAR_SIZE = 72;
const STAR_LEFT = OUTLET_X - STAR_SIZE / 2;
const STAR_HIDDEN_TOP = MACHINE_TOP + MACHINE_H - STAR_SIZE * 0.62; // 藏在出口缝隙后面
const STAR_REST_TOP = MACHINE_TOP + MACHINE_H + 14; // 冒出来之后，落罐前的停留位置

const RIM_W = 40;
const RIM_H = 14;
const RIM_LEFT = OUTLET_X - RIM_W / 2;
const RIM_TOP = STAR_REST_TOP + 58;
const CORK_W = 24;
const CORK_H = 18;
const CORK_LEFT = OUTLET_X - CORK_W / 2;
const CORK_SEALED_TOP = RIM_TOP - CORK_H * 0.6;

// 各阶段时长（ms），跟设计稿的建议范围对齐
const T_ENTER = 550; // 450-650ms：纸带滑进机器
const T_WORK = 380; // 300-450ms：机器工作反馈
const T_POP = 380; // 300-450ms：星星从出口出现
const T_ADMIRE = 250; // 200-300ms：停顿欣赏
const T_CORK_OPEN = 300; // 250-350ms
const T_DROP = 500; // 450-650ms：星星掉落
const T_CORK_CLOSE = 300; // 250-350ms

const enterEnd = T_ENTER;
const workEnd = enterEnd + T_WORK;
const popEnd = workEnd + T_POP;
const admireEnd = popEnd + T_ADMIRE;
const corkOpenEnd = admireEnd + T_CORK_OPEN;
const dropEnd = corkOpenEnd + T_DROP;
const TOTAL_MS = dropEnd + T_CORK_CLOSE;

type Props = {
  style: PaperStyle;
  text: string;
  onDone: () => void;
};

export function StarMakerAnimation({ style, text, onDone }: Props) {
  const { t } = useTranslation();
  const doneRef = useRef(false);

  // 纸带滑入
  const stripX = useSharedValue(0);
  const stripRotate = useSharedValue(-3);

  // 机器工作反馈：轻轻一压 + 左右各晃一下 + 指示灯亮一下
  const machineY = useSharedValue(0);
  const machineScaleY = useSharedValue(1);
  const machineShakeX = useSharedValue(0);
  const glowOpacity = useSharedValue(0.22);

  // 星星从出口冒出来
  const starOpacity = useSharedValue(0);
  const starTop = useSharedValue(STAR_HIDDEN_TOP);
  const starScale = useSharedValue(0.88);
  const starRotate = useSharedValue(0);

  // 木塞开合
  const corkY = useSharedValue(0);
  const corkX = useSharedValue(0);
  const corkRotate = useSharedValue(0);
  const corkScaleY = useSharedValue(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onDone();
      }
    }, TOTAL_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // 纸带滑进机器：只有 translate + 一点点 rotate，机器本身用更高的 zIndex 盖住它——
    // 不需要遮罩/裁剪，纸带一旦滑到机器身下就被自然挡住了
    stripX.value = withTiming(STRIP_TARGET_LEFT - STRIP_LEFT0, {
      duration: T_ENTER,
      easing: Easing.out(Easing.cubic),
    });
    stripRotate.value = withTiming(0, { duration: T_ENTER, easing: Easing.out(Easing.cubic) });

    // 机器工作：向下轻压一下再弹回，左右各轻轻晃一次，指示灯亮起来再回落到一个温热的常亮状态
    machineY.value = withDelay(
      enterEnd,
      withSequence(
        withTiming(5, { duration: T_WORK * 0.28, easing: Easing.out(Easing.quad) }),
        withTiming(5, { duration: T_WORK * 0.28 }),
        withTiming(0, { duration: T_WORK * 0.44, easing: Easing.out(Easing.quad) })
      )
    );
    machineScaleY.value = withDelay(
      enterEnd,
      withSequence(
        withTiming(0.96, { duration: T_WORK * 0.28, easing: Easing.out(Easing.quad) }),
        withTiming(0.96, { duration: T_WORK * 0.28 }),
        withTiming(1, { duration: T_WORK * 0.44 })
      )
    );
    machineShakeX.value = withDelay(
      enterEnd,
      withSequence(
        withTiming(0, { duration: T_WORK * 0.28 }),
        withTiming(-2, { duration: T_WORK * 0.14 }),
        withTiming(2, { duration: T_WORK * 0.14 }),
        withTiming(0, { duration: T_WORK * 0.44 })
      )
    );
    glowOpacity.value = withDelay(
      enterEnd,
      withSequence(
        withTiming(1, { duration: T_WORK * 0.5, easing: Easing.out(Easing.quad) }),
        withTiming(0.55, { duration: T_WORK * 0.5 })
      )
    );

    // 星星从出口冒出来 -> 停顿欣赏 -> 掉落进罐口：同一个 shared value 只在这里赋值一次，
    // 把"冒出来"和"掉下去"两段动作写进同一个序列里——分两次赋值会让后一次把前一次
    // 还没触发的延迟动画顶掉（这是这一整轮开发里反复踩过的坑，这次直接一次写完整个生命周期）
    starOpacity.value = withDelay(
      workEnd,
      withSequence(
        withTiming(1, { duration: T_POP * 0.35 }), // 冒出来：淡入
        withTiming(1, { duration: T_POP * 0.65 + T_ADMIRE + T_CORK_OPEN + T_DROP * 0.72 }), // 停留 + 掉落前 72%
        withTiming(0, { duration: T_DROP * 0.28 }) // 接近罐口，淡出示意"进去了"
      )
    );
    starTop.value = withDelay(
      workEnd,
      withSequence(
        withTiming(STAR_REST_TOP, { duration: T_POP * 0.75, easing: Easing.out(Easing.cubic) }), // 冒出来滑到停留位
        withTiming(STAR_REST_TOP, { duration: T_POP * 0.25 + T_ADMIRE + T_CORK_OPEN }), // 停留，直到木塞开完
        withTiming(RIM_TOP, { duration: T_DROP, easing: Easing.in(Easing.quad) }) // 掉向罐口
      )
    );
    starScale.value = withDelay(
      workEnd,
      withSequence(
        withTiming(1.03, { duration: T_POP * 0.65, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: T_POP * 0.35 })
      )
    );
    starRotate.value = withDelay(
      workEnd,
      withSequence(
        withTiming(5, { duration: T_POP, easing: Easing.out(Easing.quad) }), // 冒出来，定格一个小角度
        withTiming(5, { duration: T_ADMIRE + T_CORK_OPEN }), // 停留
        withTiming(14, { duration: T_DROP, easing: Easing.in(Easing.quad) }) // 掉落时再多转一点点
      )
    );

    // 木塞开 -> 停留 -> 合：同样一次性写成一个序列
    corkY.value = withDelay(
      admireEnd,
      withSequence(
        withTiming(-6, { duration: T_CORK_OPEN * 0.4, easing: Easing.out(Easing.quad) }),
        withTiming(-20, { duration: T_CORK_OPEN * 0.6, easing: Easing.out(Easing.quad) }),
        withTiming(-20, { duration: T_DROP }),
        withTiming(0, { duration: T_CORK_CLOSE, easing: Easing.out(Easing.quad) })
      )
    );
    corkX.value = withDelay(
      admireEnd,
      withSequence(
        withTiming(12, { duration: T_CORK_OPEN, easing: Easing.out(Easing.quad) }),
        withTiming(12, { duration: T_DROP }),
        withTiming(0, { duration: T_CORK_CLOSE, easing: Easing.out(Easing.quad) })
      )
    );
    corkRotate.value = withDelay(
      admireEnd,
      withSequence(
        withTiming(-10, { duration: T_CORK_OPEN, easing: Easing.out(Easing.quad) }),
        withTiming(-10, { duration: T_DROP }),
        withTiming(0, { duration: T_CORK_CLOSE, easing: Easing.out(Easing.quad) })
      )
    );
    // 木塞压回瓶口时轻轻压扁一点点再回弹，这个值只在盖回这一下用到，独立赋值一次没问题
    corkScaleY.value = withDelay(
      dropEnd,
      withSequence(
        withTiming(0.98, { duration: T_CORK_CLOSE * 0.6, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: T_CORK_CLOSE * 0.4 })
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: stripX.value }, { rotate: `${stripRotate.value}deg` }],
  }));
  const machineStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: machineY.value },
      { translateX: machineShakeX.value },
      { scaleY: machineScaleY.value },
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glowOpacity.value }));
  const starStyle = useAnimatedStyle(() => ({
    opacity: starOpacity.value,
    top: starTop.value,
    transform: [{ scale: starScale.value }, { rotate: `${starRotate.value}deg` }],
  }));
  const corkStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: corkY.value },
      { translateX: corkX.value },
      { rotate: `${corkRotate.value}deg` },
      { scaleY: corkScaleY.value },
    ],
  }));

  return (
    <View style={styles.stage}>
      <Text style={styles.hint}>{t('journal.picker.starMakerHint')}</Text>

      {/* 纸带：只做 translate + 轻微 rotate，滑到机器身下自然被盖住——
          文字跟纸带是同一个图层，一起滑走，被机器挡住之后自然就看不见了，不用单独淡出 */}
      <Animated.View
        style={[styles.strip, { left: STRIP_LEFT0, top: STRIP_TOP, width: STRIP_W, height: STRIP_H }, stripStyle]}
      >
        <PaperStrip style={style} width={STRIP_W} height={STRIP_H} />
        <Text style={styles.stripText} numberOfLines={1}>
          {text}
        </Text>
      </Animated.View>

      {/* 罐口 + 木塞：先摆在纸带和机器后面同一个场景里，星星掉落时才用到 */}
      <View style={[styles.rim, { left: RIM_LEFT, top: RIM_TOP, width: RIM_W, height: RIM_H }]} />
      <Animated.View
        style={[styles.shapeAbs, { left: CORK_LEFT, top: CORK_SEALED_TOP, width: CORK_W, height: CORK_H }, corkStyle]}
      >
        <View style={styles.cork} />
      </Animated.View>

      {/* 幸运星：从机器出口冒出来，停一下，再掉向罐口 */}
      <Animated.View style={[styles.shapeAbs, { left: STAR_LEFT, width: STAR_SIZE, height: STAR_SIZE }, starStyle]}>
        <PaperStar style={style} size={STAR_SIZE} />
      </Animated.View>

      {/* Star Maker 本体：盖在纸带上面，负责挡住"纸带怎么变成星星"这个最难的中间过程 */}
      <Animated.View
        style={[styles.machineWrap, { left: MACHINE_LEFT, top: MACHINE_TOP, width: MACHINE_W, height: MACHINE_H }, machineStyle]}
      >
        <StarMakerBox />
        <Animated.View style={[styles.glow, glowStyle]} />
      </Animated.View>
    </View>
  );
}

// 小小的桌面星星制作器：圆润、偏平面、奶油白为主，配一点薰衣草紫和薄荷绿——
// 像一个文具/手账小工具，不做机械感、不做科技感、不做金属质感
function StarMakerBox() {
  return (
    <Svg width={MACHINE_W} height={MACHINE_H} viewBox={`0 0 ${MACHINE_W} ${MACHINE_H}`}>
      <Rect
        x={3}
        y={4}
        width={MACHINE_W - 6}
        height={MACHINE_H - 8}
        rx={24}
        fill={colors.surface}
        stroke={colors.border}
        strokeOpacity={0.55}
        strokeWidth={1}
      />
      {/* 纸带入口（左侧一个小凹槽） */}
      <Rect x={-2} y={22} width={11} height={16} rx={5} fill={colors.surfaceWarm} />
      {/* 星星出口（底部一个小凹槽） */}
      <Rect x={MACHINE_W / 2 - 10} y={MACHINE_H - 14} width={20} height={11} rx={5} fill={colors.surfaceWarm} />
      {/* 指示灯底色：常态是很淡的黄，工作时靠外面叠加的发光图层变亮 */}
      <Circle cx={MACHINE_W / 2} cy={36} r={9} fill={colors.accentGold} fillOpacity={0.28} />
      {/* 两个圆点眼睛 + 一条很浅的笑意，一点点表情但不角色化 */}
      <Circle cx={MACHINE_W / 2 - 12} cy={54} r={2.2} fill={colors.textSecondary} />
      <Circle cx={MACHINE_W / 2 + 12} cy={54} r={2.2} fill={colors.textSecondary} />
      <Path
        d={`M${MACHINE_W / 2 - 6},60 Q${MACHINE_W / 2},64 ${MACHINE_W / 2 + 6},60`}
        stroke={colors.textSecondary}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      />
      {/* 角落一点薄荷绿的小装饰扣，呼应 app 配色但只占很小面积 */}
      <Circle cx={MACHINE_W - 14} cy={16} r={3} fill={colors.accentGreen} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: STAGE_W,
    height: STAGE_H,
    alignItems: 'center',
  },
  hint: {
    position: 'absolute',
    top: -26,
    fontSize: 12,
    color: colors.textMuted,
    fontFamily: fonts.decorative,
  },
  strip: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripText: {
    position: 'absolute',
    fontSize: 11,
    color: colors.textPrimary,
    fontFamily: fonts.decorative,
  },
  shapeAbs: {
    position: 'absolute',
  },
  machineWrap: {
    position: 'absolute',
    zIndex: 5,
  },
  glow: {
    position: 'absolute',
    left: MACHINE_W / 2 - 7,
    top: 29,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.accentGold,
  },
  rim: {
    position: 'absolute',
    borderRadius: 7,
    backgroundColor: colors.jarRim,
  },
  cork: {
    flex: 1,
    borderRadius: 9,
    backgroundColor: colors.corkTan,
  },
});
