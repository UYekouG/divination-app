import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { InterpretationReveal } from '../InterpretationReveal';
import type { PreparedTurn } from '../../lib/divination';
import type { LanguageCode } from '../../lib/i18n';
import { colors, fonts } from '../../lib/theme';
import { CardSpread } from './CardSpread';
import { ScatterShuffle } from './ScatterShuffle';
import { SingleCardReveal } from './SingleCardReveal';

const CARD_COUNT = 78;

type Phase = 'scatter' | 'spread' | 'reveal' | 'interpretation';

type Props = {
  positions: { label: string; x: number; y: number }[];
  // 抽牌 + AI 解读的结果；洗牌摊牌期间可能还没就绪，翻牌时会等它
  prepared: PreparedTurn | null;
  language: LanguageCode;
  onRevealEnd: () => void;
};

// 抽牌仪式：一张一张来——摊牌选一张、翻开看花色反馈，再摊牌选下一张，直到这个牌阵需要的牌都抽完
export function CardShuffleAndPick({ positions, prepared, language, onRevealEnd }: Props) {
  const [phase, setPhase] = useState<Phase>('scatter');
  const [roundIndex, setRoundIndex] = useState(0);
  const { t } = useTranslation();
  const cardsNeeded = positions.length;
  const currentPosition = positions[roundIndex];
  const currentPrepared = prepared?.cards[roundIndex] ?? null;

  const handleAdvance = () => {
    if (roundIndex + 1 >= cardsNeeded) {
      setPhase('interpretation');
    } else {
      setRoundIndex((i) => i + 1);
      setPhase('spread');
    }
  };

  return (
    <View style={styles.container}>
      {phase === 'scatter' ? (
        <>
          <Text style={styles.hint}>{t('shuffle.scatterHint')}</Text>
          <ScatterShuffle />
          <Pressable style={styles.primaryButton} onPress={() => setPhase('spread')}>
            <Text style={styles.primaryButtonText}>{t('shuffle.spreadButton')}</Text>
          </Pressable>
        </>
      ) : phase === 'spread' ? (
        <>
          <Text style={styles.hint}>
            {cardsNeeded > 1
              ? t('shuffle.spreadHintForPosition', { label: currentPosition.label })
              : t('shuffle.spreadHint')}
          </Text>
          {cardsNeeded > 1 ? (
            <Text style={styles.progress}>
              {t('shuffle.drawProgress', { current: roundIndex + 1, total: cardsNeeded })}
            </Text>
          ) : null}
          <View style={styles.spreadZone}>
            <CardSpread key={roundIndex} count={CARD_COUNT} cardsNeeded={1} onConfirm={() => setPhase('reveal')} />
          </View>
        </>
      ) : phase === 'reveal' ? (
        <View style={styles.revealZone}>
          <SingleCardReveal
            label={currentPosition.label}
            prepared={currentPrepared}
            language={language}
            onAdvance={handleAdvance}
          />
        </View>
      ) : (
        <InterpretationReveal
          interpretation={prepared?.interpretation ?? ''}
          segments={prepared?.interpretationSegments ?? null}
          onDone={onRevealEnd}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hint: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  progress: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 8,
  },
  spreadZone: {
    flex: 1,
  },
  revealZone: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    marginHorizontal: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
});
