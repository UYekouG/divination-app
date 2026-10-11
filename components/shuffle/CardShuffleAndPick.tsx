import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';

import { InterpretationReveal } from '../InterpretationReveal';
import { RitualSteps } from '../decor/RitualSteps';
import { TRAY_BOTTOM_MARGIN, TRAY_HEIGHT } from '../decor/RitualTray';
import type { PreparedTurn } from '../../lib/divination';
import { colors, fonts } from '../../lib/theme';
import { CardSpread } from './CardSpread';
import { MultiCardReveal } from './MultiCardReveal';
import { GATHER_TOTAL_MS, ScatterShuffle } from './ScatterShuffle';

const PHASE_STEP = { scatter: 1, spread: 2, flip: 3, interpretation: 3 } as const;

const CARD_COUNT = 78;
const PHASE_FADE_MS = 380;

type Phase = 'scatter' | 'spread' | 'flip' | 'interpretation';

type Props = {
  positions: { label: string; x: number; y: number }[];
  // 抽牌 + AI 解读的结果；洗牌摊牌期间可能还没就绪，翻牌时会等它
  prepared: PreparedTurn | null;
  onRevealEnd: () => void;
};

// 抽牌仪式：摊牌只摊一次，用户依次选出这个牌阵需要的所有牌（背面朝上飞入上方的已抽取牌位），
// 抽完之后统一翻牌、再进入解读。每个阶段切换时都套一层淡入，避免几个阶段之间生硬地互相替换
export function CardShuffleAndPick({ positions, prepared, onRevealEnd }: Props) {
  const [phase, setPhase] = useState<Phase>('scatter');
  // 点"开始摊牌"之后，先把散开的牌拢回一叠，再切到摊牌——摊牌就是从这叠牌里展开的，前后接得上
  const [gathering, setGathering] = useState(false);
  const onStartSpread = () => {
    if (gathering) return;
    setGathering(true);
    setTimeout(() => setPhase('spread'), GATHER_TOTAL_MS + 80);
  };
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const trayClearance = insets.bottom + TRAY_BOTTOM_MARGIN + TRAY_HEIGHT + 12;

  return (
    <View style={styles.container}>
      <View style={styles.stepsRow}>
        <RitualSteps current={PHASE_STEP[phase]} />
      </View>
      {phase === 'scatter' ? (
        <Animated.View key="scatter" entering={FadeIn.duration(PHASE_FADE_MS)} style={styles.fill}>
          <Text style={styles.hint}>{t('shuffle.scatterHint')}</Text>
          <ScatterShuffle gathering={gathering} />
          <Pressable
            style={[styles.primaryButton, { marginBottom: trayClearance }, gathering && styles.buttonBusy]}
            onPress={onStartSpread}
            disabled={gathering}
          >
            <Text style={styles.primaryButtonText}>{t('shuffle.spreadButton')}</Text>
          </Pressable>
        </Animated.View>
      ) : phase === 'spread' ? (
        <Animated.View key="spread" entering={FadeIn.duration(PHASE_FADE_MS)} style={styles.fill}>
          <CardSpread count={CARD_COUNT} positions={positions} onAllPicked={() => setPhase('flip')} />
        </Animated.View>
      ) : phase === 'flip' ? (
        <Animated.View key="flip" entering={FadeIn.duration(PHASE_FADE_MS)} style={styles.fill}>
          <MultiCardReveal positions={positions} prepared={prepared} onDone={() => setPhase('interpretation')} />
        </Animated.View>
      ) : (
        <Animated.View key="interpretation" entering={FadeIn.duration(PHASE_FADE_MS)} style={styles.fill}>
          <InterpretationReveal
            interpretation={prepared?.interpretation ?? ''}
            segments={prepared?.interpretationSegments ?? null}
            onDone={onRevealEnd}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  stepsRow: {
    paddingTop: 6,
    paddingBottom: 4,
  },
  hint: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  primaryButton: {
    backgroundColor: colors.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    marginHorizontal: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  buttonBusy: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
});
