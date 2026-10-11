import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { playCanOpen, playCanShake, playContentReveal, playPullTab } from '../../lib/canSounds';
import { cardBackImage, getTarotImage } from '../../lib/tarotImages';
import { colors } from '../../lib/theme';

// 今日开罐 · 完整仪式——视觉节奏和网络请求彻底分开，cardId 只管"能不能翻面"：
// 【一定会按固定节奏完整播完，不管接口什么时候回来】
//   拉环右侧铆钉为轴、左边抬起 → 盖子连同拉环左边缘为轴转开、扭一下 → 盖子脱落飞走 →
//   盖子刚脱开，罐口就先漏出一点点光（暗、小、位置低，像是藏在罐子里）→
//   光靠 scale 一路涨大、涌出罐口，到顶之后不钉死在 1，维持一段轻呼吸 →
//   星星跟着光冒出来 → 塔罗牌背（不需要知道抽到哪张牌，素材本身就不依赖接口）
//   跟着光一起从罐身后面升出来——图层顺序"罐身背面-塔罗牌-光雾-罐口前景"天然挡住
//   还没升到位的部分 → 牌升到位后，如果接口还没回来就轻轻悬浮，不会让画面卡住干等
// 【cardId 到了之后】
//   只负责：停止悬浮 → 光轻微增强一下当反馈 → 翻牌 → 罐身（连光雾）自由落体掉出屏幕
//   （不是淡出）→ 牌再放大定格，交给外面显示解读。
//   如果数据回来得比牌背升起还快，会等牌真正升到位、悬浮也开始了才翻，不会提前翻面
const backCanSrc = require('../../assets/illustrations/daily-can-closed.png');
const frontOpenCanSrc = require('../../assets/illustrations/daily-can-front-open.png');
const glowWispSrc = require('../../assets/illustrations/daily-can-glow-wisp.png');
const lidSrc = require('../../assets/illustrations/daily-can-lid.png');
const pulltabSrc = require('../../assets/illustrations/daily-can-pulltab.png');
const starASrc = require('../../assets/illustrations/daily-can-star-a.png');
const starBSrc = require('../../assets/illustrations/daily-can-star-b.png');
const starCSrc = require('../../assets/illustrations/daily-can-star-c.png');
const starDSrc = require('../../assets/illustrations/daily-can-star-d.png');
const dotASrc = require('../../assets/illustrations/daily-can-dot-a.png');
const dotBSrc = require('../../assets/illustrations/daily-can-dot-b.png');
const dotCSrc = require('../../assets/illustrations/daily-can-dot-c.png');

// 素材各自的原始像素比例（宽:高）
const BACK_CAN_RATIO = 564 / 433;
const FRONT_OPEN_RATIO = 527 / 433;
const LID_RATIO = 165 / 434;
const PULLTAB_RATIO = 99 / 171;
const GLOW_WISP_RATIO = 284 / 446;

// 罐子特意做得比牌"宽绰"一些——这样牌升起时才能被罐身完全挡住，
// 不需要靠缩小牌本身来将就
const CAN_W = 232;
const BACK_CAN_H = CAN_W * BACK_CAN_RATIO;
const FRONT_OPEN_H = CAN_W * FRONT_OPEN_RATIO;
const LID_W = CAN_W;
const LID_H = LID_W * LID_RATIO;
const TAB_W = 92;
const TAB_H = TAB_W * PULLTAB_RATIO;
// 拉环在真实罐头上不会正好卡在正中间——往右偏一点，看着才像装在盖子上的样子
const TAB_X_OFFSET = CAN_W * 0.18;
const GLOW_W = CAN_W * 1.3;
const GLOW_H = GLOW_W * GLOW_WISP_RATIO;

const STAGE_H = 480;
// 罐子整体往下沉一些，把上面腾出来的空间留给发光、星星和升起来的牌
const CAN_BOTTOM = 16;

// 开罐四个阶段的时间线——拉环旋转 → 开盖 → 扭一下 → 脱离，严格按顺序、不重叠。
// 提到模块作用域，好让"数据准备好了"那个 effect 也能算出"盖子这会儿脱落了没"
// 每段动作都"慢起-加速-缓停"，并且下一段在上一段收尾时就开始，不再是"停死-再猛地启动"的机械节奏
const TAB_ANTICIPATION = 90; // 拉环先往下按一点点，再拉起来——有一个蓄力
const TAB_DUR = 430; // 阶段一：拉环绕右边铆钉自己转到位，盖子这时候完全不动
const OPEN_START = TAB_DUR - 60;
const OPEN_DUR = 600; // 阶段二：整个 lidGroup（盖子+已经转好的拉环）绕左边缘转开——单一动作，不含扭动
const TWIST_START = OPEN_START + OPEN_DUR;
const TWIST_DUR = 230; // 阶段三：定点只扭一下（skewY，不是来回旋转），只执行一次
const DETACH_START = TWIST_START + TWIST_DUR;
const DETACH_DUR = 560; // 阶段四：左边缘约束解除，带着转动的惯性抛物线往左下脱落

// 几条常用的平滑曲线：EASE_IN_OUT 慢起慢停；EASE_OUT_SOFT 起步不突兀、收尾很长很柔
const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.25, 1);
const EASE_OUT_SOFT = Easing.bezier(0.22, 1, 0.36, 1);

// 光、星星、牌背——这一整段是纯 UI 动画，完全不等 cardId。
// 盖子刚开始脱落，罐口就漏出第一点光；光涨起来之后星星冒出来；牌背跟着升出来。
// cardId 到了之后只负责"能不能翻面"，不再决定这些东西什么时候出现。
const GLOW_START = DETACH_START + 80;
const STARS_START = GLOW_START + 480;
const CARD_RISE_START = GLOW_START + 900;
const CARD_RISE_DUR = 860;

type StarConfig = {
  source: number;
  size: number;
  x: number;
  bottom: number;
  rotate: number;
  delay: number;
  drift: number;
};

const STARS: StarConfig[] = [
  { source: starASrc, size: 34, x: 10, bottom: BACK_CAN_H * 0.94, rotate: -6, delay: 0, drift: 40 },
  { source: starBSrc, size: 24, x: -58, bottom: BACK_CAN_H * 0.68, rotate: 12, delay: 140, drift: 32 },
  { source: starCSrc, size: 22, x: -24, bottom: BACK_CAN_H * 1.1, rotate: -18, delay: 280, drift: 34 },
  { source: starDSrc, size: 22, x: 50, bottom: BACK_CAN_H * 0.74, rotate: 20, delay: 420, drift: 29 },
  { source: dotASrc, size: 13, x: 20, bottom: BACK_CAN_H * 1.22, rotate: 0, delay: 560, drift: 24 },
  { source: dotBSrc, size: 12, x: -38, bottom: BACK_CAN_H * 1.02, rotate: 0, delay: 210, drift: 22 },
  { source: dotCSrc, size: 10, x: 34, bottom: BACK_CAN_H * 0.55, rotate: 0, delay: 490, drift: 20 },
];

type Props = {
  cardId: string | null;
  isReversed?: boolean;
  hasError?: boolean;
  onPullTab: () => void;
  onComplete: () => void;
};

export function DailyCanRitual({ cardId, isReversed, hasError, onPullTab, onComplete }: Props) {
  const [phase, setPhase] = useState<'idle' | 'opening'>('idle');
  // 记录拉环被点开的时刻——数据回来时用它算出"盖子这会儿脱落了没"，
  // 这样星星和牌才能真的卡在盖子脱落那一下冒出来，而不是不管盖子动画到哪都立刻炸开
  const openStartTimeRef = useRef(0);

  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);
  const shakeRotate = useSharedValue(0);

  // 拉环自己的局部旋转——绕右边铆钉转，第一阶段结束后定住不再重置
  const tabLiftRotate = useSharedValue(0);

  // 盖子 + 拉环之后作为一个整体被甩飞出去；lidGroupRotate 只负责"转开"这个单一动作，
  // "扭一下"单独交给 lidTwist（skewY），两者互不干扰
  const lidGroupX = useSharedValue(0);
  const lidGroupY = useSharedValue(0);
  const lidGroupRotate = useSharedValue(0);
  const lidGroupOpacity = useSharedValue(1);
  const lidTwist = useSharedValue(0);
  // 脱落时继续转——带着开盖那一下的转动惯性翻落，而不是定格角度平移出去
  const lidFallRotate = useSharedValue(0);

  // 初始状态故意"小、暗、位置低"——这样才会感觉光是藏在罐子里面，
  // 而不是一整张光雾图原地改透明度
  const glowOpacity = useSharedValue(0);
  const glowY = useSharedValue(34);
  const glowScale = useSharedValue(0.28);

  const canDiscardOpacity = useSharedValue(1);
  // 牌出来之后罐子不是淡出，是真的往下自由落体掉出屏幕——加速下坠，不减淡
  const canDiscardY = useSharedValue(0);
  const canDiscardRotate = useSharedValue(0);

  const star0 = useSharedValue(0);
  const star1 = useSharedValue(0);
  const star2 = useSharedValue(0);
  const star3 = useSharedValue(0);
  const star4 = useSharedValue(0);
  const star5 = useSharedValue(0);
  const star6 = useSharedValue(0);
  const starProgress = [star0, star1, star2, star3, star4, star5, star6];

  const cardOpacity = useSharedValue(0);
  // 牌"藏进罐子里"那一下——牌本身大小不变，只靠这个位移把它压到罐身后面
  const cardY = useSharedValue(134);
  const cardScale = useSharedValue(1);
  const cardRotateY = useSharedValue(0);
  // 翻牌时牌会被"拿起来"一点再放下——放大一点点、往上浮一点点，翻面才有分量
  const cardFlipLift = useSharedValue(0);
  // 牌升到位以后，如果数据还没回来，就轻轻悬浮——不是干等，叠加在 cardY 之上
  const cardFloatY = useSharedValue(0);
  // 翻牌之后牌"展开成结果"那一下——往上挪一点，给下面的解读文字腾位置；
  // 单独一个值，不跟 cardY（升起）或 cardFloatY（悬浮）混在一起算
  const cardResultY = useSharedValue(0);

  const resetToIdle = () => {
    tabLiftRotate.value = 0;
    lidGroupX.value = 0;
    lidGroupY.value = 0;
    lidGroupRotate.value = 0;
    lidTwist.value = 0;
    lidFallRotate.value = 0;
    lidGroupOpacity.value = withTiming(1, { duration: 200 });
    glowOpacity.value = withTiming(0, { duration: 200 });
    glowY.value = 34;
    glowScale.value = 0.28;
    canDiscardOpacity.value = withTiming(1, { duration: 200 });
    canDiscardY.value = 0;
    canDiscardRotate.value = 0;
    starProgress.forEach((s) => {
      s.value = 0;
    });
    cardOpacity.value = 0;
    cardY.value = 134;
    cardScale.value = 1;
    cardFloatY.value = 0;
    cardResultY.value = 0;
    cardFlipLift.value = 0;
    setPhase('idle');
  };

  // 拉环没抽成功（网络错误之类）——罐子悄悄合回去，卡片区域下面照常显示错误文案，可以再拉一次
  useEffect(() => {
    if (hasError && phase === 'opening' && !cardId) {
      resetToIdle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasError]);

  const shakeGesture = Gesture.Pan()
    .enabled(phase === 'idle')
    .onBegin(() => {
      'worklet';
      runOnJS(playCanShake)();
    })
    .onChange((e) => {
      'worklet';
      shakeX.value = Math.max(-40, Math.min(40, shakeX.value + e.changeX * 0.6));
      shakeY.value = Math.max(-30, Math.min(30, shakeY.value + e.changeY * 0.6));
      shakeRotate.value = Math.max(-10, Math.min(10, shakeRotate.value + e.changeX * 0.2));
    })
    .onFinalize(() => {
      'worklet';
      shakeX.value = withSpring(0, { damping: 8, stiffness: 150 });
      shakeY.value = withSpring(0, { damping: 8, stiffness: 150 });
      shakeRotate.value = withSpring(0, { damping: 8, stiffness: 150 });
    });

  const onPress = () => {
    if (phase !== 'idle') return;

    // 开罐这一刻，罐身必须绝对静止——如果用户刚摇过罐子，弹簧回弹可能还没归零
    shakeX.value = 0;
    shakeY.value = 0;
    shakeRotate.value = 0;

    setPhase('opening');
    playPullTab();
    openStartTimeRef.current = Date.now();

    // 阶段一：拉环自己的局部旋转（绕右边铆钉），盖子这段时间纹丝不动
    tabLiftRotate.value = withSequence(
      withTiming(-6, { duration: TAB_ANTICIPATION, easing: Easing.out(Easing.quad) }),
      withTiming(80, { duration: TAB_DUR - TAB_ANTICIPATION - 120, easing: EASE_IN_OUT }),
      withTiming(75, { duration: 120, easing: Easing.inOut(Easing.quad) })
    );

    // 阶段二：lidGroup 整体绕左边缘转开，拉环维持阶段一定住的角度、跟着一起转——只有这一个动作
    // 铰链被掀开：慢慢起步，掀到一点点过头再落回来
    lidGroupRotate.value = withDelay(
      OPEN_START,
      withSequence(
        withTiming(-62, { duration: OPEN_DUR - 150, easing: EASE_IN_OUT }),
        withTiming(-58, { duration: 150, easing: Easing.inOut(Easing.quad) })
      )
    );

    // 阶段三：只扭一下——0 -> -7 -> 0，绝不循环、不弹簧，由 lidTwistStyle 的 skewY 单独承担
    lidTwist.value = withDelay(
      TWIST_START,
      withSequence(
        withTiming(-7, { duration: TWIST_DUR / 2, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: TWIST_DUR / 2, easing: Easing.inOut(Easing.quad) })
      )
    );

    // 阶段四：扭动结束、左边缘约束解除之后，盖子+拉环一起往左下脱落
    // 横向几乎匀速、纵向像重力一样越落越快——两条曲线合起来就是一条自然的抛物线，
    // 而不是沿着一条斜直线加速滑走；同时继续顺着开盖方向翻转
    lidGroupX.value = withDelay(
      DETACH_START,
      withTiming(-CAN_W * 0.62, { duration: DETACH_DUR, easing: Easing.out(Easing.sin) })
    );
    lidGroupY.value = withDelay(
      DETACH_START,
      withSequence(
        withTiming(-14, { duration: DETACH_DUR * 0.22, easing: Easing.out(Easing.quad) }),
        withTiming(CAN_W * 0.62, { duration: DETACH_DUR * 0.78, easing: Easing.in(Easing.quad) })
      )
    );
    lidFallRotate.value = withDelay(DETACH_START, withTiming(-46, { duration: DETACH_DUR, easing: Easing.in(Easing.quad) }));
    // 移动到快出画面才迅速隐藏——不要一边飞一边慢慢淡出，那样像魔法消失而不是真的掉出去
    lidGroupOpacity.value = withDelay(DETACH_START + DETACH_DUR - 60, withTiming(0, { duration: 60 }));

    // 从这里开始，光、星星、牌背全部是固定节奏的纯 UI 动画，完全不等 cardId——
    // 数据回来之前该怎么播还怎么播，cardId 只负责后面"能不能翻面"

    // 光：盖子刚脱开一点点就先漏出一丝微光（罐内、暗、小），
    // 再一路涨大变亮，涌出罐口；到顶之后不是钉死在 1，而是在 0.66~0.86 之间轻呼吸，
    // 更像柔光而不是一整张贴图突然满亮
    glowOpacity.value = withDelay(
      GLOW_START,
      withSequence(
        withTiming(0.82, { duration: 820, easing: Easing.bezier(0.4, 0, 0.3, 1) }),
        withRepeat(
          withSequence(
            withTiming(0.66, { duration: 650, easing: Easing.inOut(Easing.quad) }),
            withTiming(0.86, { duration: 650, easing: Easing.inOut(Easing.quad) })
          ),
          -1,
          true
        )
      )
    );
    // scale 才是"光从里面涨出来"的关键——同一张光雾图，靠缩放模拟从藏在罐里到漫出罐口
    glowScale.value = withDelay(
      GLOW_START,
      withSequence(
        withTiming(1.04, { duration: 900, easing: Easing.bezier(0.4, 0, 0.25, 1) }),
        withRepeat(
          withSequence(
            withTiming(0.96, { duration: 750, easing: Easing.inOut(Easing.quad) }),
            withTiming(1.04, { duration: 750, easing: Easing.inOut(Easing.quad) })
          ),
          -1,
          true
        )
      )
    );
    glowY.value = withDelay(GLOW_START, withTiming(-8, { duration: 950, easing: EASE_OUT_SOFT }));

    // 星星紧跟着光冒出来——不等 cardId
    STARS.forEach((star, i) => {
      starProgress[i].value = withDelay(
        STARS_START + star.delay,
        withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })
      );
    });

    // 牌背也不等 cardId——牌背素材本来就不依赖接口，直接跟着光一起从罐子里升出来；
    // 升到位以后如果数据还没回来，就轻轻悬浮，不会让画面卡在那不动
    cardOpacity.value = withDelay(CARD_RISE_START, withTiming(1, { duration: 240 }));
    cardY.value = withDelay(
      CARD_RISE_START,
      withTiming(0, { duration: CARD_RISE_DUR, easing: Easing.bezier(0.35, 0, 0.15, 1) })
    );
    cardFloatY.value = withDelay(
      CARD_RISE_START + CARD_RISE_DUR,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    runOnJS(playCanOpen)();
    onPullTab();
  };

  // 光、星星、牌背升起全部已经在 onPress 里按固定节奏播完了，不依赖这里的 cardId。
  // 这个 effect 现在只负责："数据到了，能不能翻面、翻完之后怎么收尾"
  useEffect(() => {
    if (!cardId || phase !== 'opening') return;

    // 竞态：如果数据回来得比牌背升起还快，不能立刻翻——要等牌真的升到位、
    // 悬浮也已经开始了才翻；如果数据回来得晚，牌早就在那悬浮着了，几乎立刻就翻
    const elapsed = Date.now() - openStartTimeRef.current;
    const EARLIEST_FLIP_TIME = CARD_RISE_START + CARD_RISE_DUR + 180;
    const flipDelay = Math.max(150, EARLIEST_FLIP_TIME - elapsed);

    // "结果已经准备好了"的反馈（停止悬浮、光稍微增强）要跟在 flip 前一点点，
    // 不能立刻执行——数据如果回来得比光/牌背的固定节奏还早，立刻赋值会打断、
    // 甚至取消掉还没开始播的那段机械动画（覆盖同一个 shared value 会连带取消它排队中的动画）
    const preFlightStart = Math.max(0, flipDelay - 200);
    cardFloatY.value = withDelay(preFlightStart, withTiming(0, { duration: 180 }));
    glowOpacity.value = withDelay(preFlightStart, withTiming(0.95, { duration: 180 }));
    glowScale.value = withDelay(preFlightStart, withTiming(1.08, { duration: 180 }));

    const FLIP_DUR = 560;
    const FACE_HOLD = 160; // 翻完之后先停一下——没有这个停顿，大脑还来不及认出"翻开了"就开始放大，两个动作会糊在一起
    const EXPAND_DUR = 760;
    const EXPAND_START = flipDelay + FLIP_DUR + FACE_HOLD;

    cardRotateY.value = withDelay(
      flipDelay,
      withTiming(180, { duration: FLIP_DUR, easing: Easing.bezier(0.5, 0, 0.2, 1) }, (finished) => {
        if (finished) runOnJS(playContentReveal)();
      })
    );
    cardFlipLift.value = withDelay(
      flipDelay,
      withSequence(
        withTiming(1, { duration: FLIP_DUR * 0.45, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: FLIP_DUR * 0.55, easing: Easing.inOut(Easing.quad) })
      )
    );

    // 翻牌之后，罐身（连光雾）才自由落体/淡出——不再在翻牌之前就先把罐子丢掉
    const DISCARD_DELAY = flipDelay + 180;
    canDiscardY.value = withDelay(
      DISCARD_DELAY,
      withTiming(STAGE_H + 120, { duration: 620, easing: Easing.in(Easing.quad) })
    );
    canDiscardRotate.value = withDelay(DISCARD_DELAY, withTiming(9, { duration: 620, easing: Easing.in(Easing.quad) }));
    glowOpacity.value = withDelay(DISCARD_DELAY, withTiming(0, { duration: 300 }));

    // 正面停顿完，牌不是弹一下就完事——是真的从"罐子里刚升出来的小牌"平滑放大、
    // 稳稳地展开成结果这张牌，同时往上挪一点给下面的解读文字腾位置；
    // 只有这个展开动画真正落定，才算仪式结束
    cardScale.value = withDelay(
      EXPAND_START,
      withTiming(1.56, { duration: EXPAND_DUR, easing: EASE_OUT_SOFT }, (finished) => {
        if (finished) runOnJS(onComplete)();
      })
    );
    cardResultY.value = withDelay(
      EXPAND_START,
      withTiming(-42, { duration: EXPAND_DUR, easing: EASE_OUT_SOFT })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { translateY: shakeY.value },
      { rotate: `${shakeRotate.value}deg` },
    ],
  }));
  // 罐身本体在开罐动画全程保持静止；牌升起来之后，不是淡出，而是整体往下自由落体掉出屏幕
  const canDiscardStyle = useAnimatedStyle(() => ({
    opacity: canDiscardOpacity.value,
    transform: [{ translateY: canDiscardY.value }, { rotate: `${canDiscardRotate.value}deg` }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ translateY: glowY.value }, { scale: glowScale.value }],
  }));
  // 盖子（连同拉环）的旋转以自己左边缘为轴，不是绕中心——
  // lidGroup 本身现在就是盖子的大小（不再是整个罐子），所以默认的旋转中心
  // 已经落在盖子自己中心的高度上，X 方向再用平移把轴心挪到左边缘即可，
  // 不需要额外补偿 Y（之前 lidGroup 还是整罐大小时，轴心其实偏到了罐子中部，
  // 这才是"盖子像被甩起来"而不是"左边钉住、右边掀开"的根源）
  const lidGroupStyle = useAnimatedStyle(() => ({
    opacity: lidGroupOpacity.value,
    transform: [
      { translateX: lidGroupX.value },
      { translateY: lidGroupY.value },
      { translateX: -LID_W / 2 },
      { rotate: `${lidGroupRotate.value + lidFallRotate.value}deg` },
      { translateX: LID_W / 2 },
    ],
  }));
  // "扭一下"是单独一层——绕同一个左边缘做一次 skewY 形变，跟"转开"的旋转分开算，
  // 不会互相污染彼此的动画状态
  const lidTwistStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -LID_W / 2 },
      { skewY: `${lidTwist.value}deg` },
      { translateX: LID_W / 2 },
    ],
  }));
  // 拉环自己的旋转以右边缘（铆钉）为轴，不是绕中心——
  // 用"平移到轴心 -> 旋转 -> 平移回去"的写法模拟绕边缘转动；
  // 这一层嵌套在 lidGroup 内部，自动继承 lidGroup 之后的所有变换
  const tabLiftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: TAB_W / 2 },
      { rotate: `${tabLiftRotate.value}deg` },
      { translateX: -TAB_W / 2 },
    ],
  }));
  const cardPositionStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [
      { translateY: cardY.value + cardFloatY.value + cardResultY.value - cardFlipLift.value * 12 },
      { scale: cardScale.value * (1 + cardFlipLift.value * 0.06) },
    ],
  }));
  const cardBackStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${cardRotateY.value}deg` }],
  }));
  const cardFrontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${cardRotateY.value + 180}deg` }],
  }));

  const frontSource = cardId ? getTarotImage(cardId) : undefined;

  return (
    <View style={styles.stage}>
      <GestureDetector gesture={shakeGesture}>
        <Animated.View style={[styles.canGroup, shakeStyle]}>
          {/* 最底层：罐身背面 */}
          <Animated.View style={[styles.discardLayer, canDiscardStyle]}>
            <Image source={backCanSrc} style={styles.canLayer} resizeMode="contain" />
          </Animated.View>

          {/* 塔罗牌——夹在罐身背面和光雾/前景之间 */}
          <Animated.View style={[styles.cardWrap, cardPositionStyle]}>
            <Animated.View style={[styles.cardFace, cardBackStyle]}>
              <View style={styles.cardImageWrapper}>
                <Image source={cardBackImage} style={styles.cardImage} resizeMode="cover" />
              </View>
            </Animated.View>
            <Animated.View style={[styles.cardFace, styles.cardFaceAbsolute, cardFrontStyle]}>
              <View style={styles.cardImageWrapper}>
                {frontSource ? (
                  <Image
                    source={frontSource}
                    style={[styles.cardImage, isReversed && styles.cardImageReversed]}
                    resizeMode="cover"
                  />
                ) : null}
              </View>
            </Animated.View>
          </Animated.View>

          {/* 光雾 + 罐口前景（撕开的毛边罐身）——盖住牌还没升到位的部分 */}
          <Animated.View style={[styles.discardLayer, canDiscardStyle]}>
            <Animated.Image source={glowWispSrc} style={[styles.glowWisp, glowStyle]} resizeMode="contain" />
            {STARS.map((star, i) => (
              <StarSparkle key={i} config={star} progress={starProgress[i]} />
            ))}
            <Image source={frontOpenCanSrc} style={styles.frontOpenCan} resizeMode="contain" />
          </Animated.View>

          {/* 盖子 + 拉环——开罐那一下之后整体飞走 */}
          <Animated.View style={[styles.lidGroup, lidGroupStyle]}>
            <Animated.View style={[styles.lidTwistLayer, lidTwistStyle]}>
              <Image source={lidSrc} style={styles.lid} resizeMode="contain" />
              <Pressable onPress={onPress} hitSlop={14} style={styles.tabHit}>
                <Animated.View style={tabLiftStyle}>
                  <Image source={pulltabSrc} style={styles.tab} resizeMode="contain" />
                </Animated.View>
              </Pressable>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function StarSparkle({ config, progress }: { config: StarConfig; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.25, 0.75, 1], [0, 1, 1, 0]),
      transform: [
        { translateY: interpolate(p, [0, 1], [0, -config.drift]) },
        { scale: interpolate(p, [0, 0.35, 1], [0.4, 1, 1]) },
        { rotate: `${config.rotate}deg` },
      ],
    };
  });
  return (
    <Animated.Image
      source={config.source}
      style={[
        styles.star,
        {
          width: config.size,
          height: config.size,
          left: '50%',
          marginLeft: config.x - config.size / 2,
          bottom: config.bottom,
        },
        style,
      ]}
      resizeMode="contain"
    />
  );
}

const styles = StyleSheet.create({
  // 不裁切——罐子摇晃往下拖、开罐时盖子往上掀、最后罐子往下掉，
  // 这几段动作都可能超出这个框本身的高度，但罐子必须永远完整显示，不能被切掉一部分
  stage: {
    width: '100%',
    height: STAGE_H,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  canGroup: {
    position: 'absolute',
    left: '50%',
    marginLeft: -CAN_W / 2,
    bottom: CAN_BOTTOM,
    width: CAN_W,
    height: BACK_CAN_H,
  },
  // discardLayer 撑满 canGroup 的整个框——里面用绝对定位摆放的子元素才能正确
  // 以 canGroup 的框为参照，不然会相对一个坍缩成 0 大小的容器错位
  discardLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  canLayer: {
    position: 'absolute',
    bottom: 0,
    width: CAN_W,
    height: BACK_CAN_H,
  },
  frontOpenCan: {
    position: 'absolute',
    bottom: 0,
    width: CAN_W,
    height: FRONT_OPEN_H,
  },
  // 罐口那缕独立的"光雾"素材——比罐身宽一些，让光自然地往外晕开
  glowWisp: {
    position: 'absolute',
    left: '50%',
    marginLeft: -GLOW_W / 2,
    bottom: BACK_CAN_H * 0.5,
    width: GLOW_W,
    height: GLOW_H,
  },
  star: {
    position: 'absolute',
  },
  // lidGroup 本身就是盖子的大小和位置（不再是整个罐子）——这样默认的旋转中心
  // 才会落在盖子自己身上，X 方向的平移才能把轴心正确挪到盖子左边缘
  lidGroup: {
    position: 'absolute',
    left: '50%',
    marginLeft: -LID_W / 2,
    bottom: BACK_CAN_H - LID_H * 0.95,
    width: LID_W,
    height: LID_H,
  },
  lid: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LID_W,
    height: LID_H,
  },
  // "扭一下"单独一层，撑满 lidGroup 的框，好让 skewY 有干净的参照
  lidTwistLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  // 拉环上下居中落在盖子这个椭圆盘上——现在相对的是盖子自己的框，不是整罐
  tabHit: {
    position: 'absolute',
    left: LID_W / 2 - TAB_W / 2 + TAB_X_OFFSET,
    top: LID_H / 2 - TAB_H / 2,
  },
  tab: {
    width: TAB_W,
    height: TAB_H,
  },
  // 牌的静止位置——大小全程不变，升起动画只靠 translateY
  cardWrap: {
    position: 'absolute',
    left: '50%',
    marginLeft: -158 / 2,
    bottom: 150,
    width: 158,
    aspectRatio: 0.72,
  },
  cardFace: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    padding: 6,
    backgroundColor: colors.cardFrame,
    backfaceVisibility: 'hidden',
  },
  cardFaceAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  // 圆角裁切交给这层 wrapper 的 overflow: hidden——直接把 borderRadius 加在 Image 上
  // 在部分环境下裁不干净，边角会显得不够圆润
  cardImageWrapper: {
    flex: 1,
    borderRadius: 11,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImageReversed: {
    transform: [{ rotate: '180deg' }],
  },
});
