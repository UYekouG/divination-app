import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PreparedTurn } from '../../lib/divination';
import { colors, fonts } from '../../lib/theme';
import { CardDrawAnimation } from '../CardDrawAnimation';
import { CardSpread } from './CardSpread';
import { ScatterShuffle } from './ScatterShuffle';

const CARD_COUNT = 78;

type Phase = 'scatter' | 'spread' | 'revealing';

type Props = {
  // 抽牌 + AI 解读的结果；洗牌摊牌期间可能还没就绪，翻牌时会等它
  prepared: PreparedTurn | null;
  onRevealEnd: () => void;
};

export function CardShuffleAndPick({ prepared, onRevealEnd }: Props) {
  const [phase, setPhase] = useState<Phase>('scatter');

  return (
    <View style={styles.container}>
      {phase === 'scatter' ? (
        <>
          <Text style={styles.hint}>用手指划一划，把牌洗乱吧</Text>
          <View style={styles.shuffleZone}>
            <ScatterShuffle />
          </View>
          <Pressable style={styles.primaryButton} onPress={() => setPhase('spread')}>
            <Text style={styles.primaryButtonText}>洗好了，开始摊牌</Text>
          </Pressable>
        </>
      ) : phase === 'spread' ? (
        <>
          <Text style={styles.hint}>点一张牌，再点一次确认选择</Text>
          <View style={styles.spreadZone}>
            <CardSpread count={CARD_COUNT} onConfirm={() => setPhase('revealing')} />
          </View>
        </>
      ) : (
        <View style={styles.revealZone}>
          <CardDrawAnimation
            cardId={prepared?.card.id ?? null}
            cardName={prepared?.card.name_zh}
            isReversed={prepared?.isReversed}
            onRevealEnd={onRevealEnd}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  hint: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
  },
  shuffleZone: {
    height: 260,
  },
  spreadZone: {
    height: 200,
  },
  revealZone: {
    width: '60%',
    maxWidth: 220,
    alignSelf: 'center',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
});
