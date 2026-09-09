import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { PreparedTurn } from '../../lib/divination';
import type { LanguageCode } from '../../lib/i18n';
import { colors, fonts } from '../../lib/theme';
import { CardSpread } from './CardSpread';
import { MultiCardReveal } from './MultiCardReveal';
import { ScatterShuffle } from './ScatterShuffle';

const CARD_COUNT = 78;

type Phase = 'scatter' | 'spread' | 'revealing';

type Props = {
  positions: { label: string; x: number; y: number }[];
  // 抽牌 + AI 解读的结果；洗牌摊牌期间可能还没就绪，翻牌时会等它
  prepared: PreparedTurn | null;
  language: LanguageCode;
  onRevealEnd: () => void;
};

export function CardShuffleAndPick({ positions, prepared, language, onRevealEnd }: Props) {
  const [phase, setPhase] = useState<Phase>('scatter');
  const [pickedCount, setPickedCount] = useState(0);
  const { t } = useTranslation();
  const cardsNeeded = positions.length;
  const remaining = cardsNeeded - pickedCount;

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
            {cardsNeeded > 1 ? t('shuffle.spreadHintMulti', { count: remaining }) : t('shuffle.spreadHint')}
          </Text>
          <View style={styles.spreadZone}>
            <CardSpread
              count={CARD_COUNT}
              cardsNeeded={cardsNeeded}
              onProgress={setPickedCount}
              onConfirm={() => setPhase('revealing')}
            />
          </View>
        </>
      ) : (
        <View style={styles.revealZone}>
          <MultiCardReveal
            positions={positions}
            cards={prepared?.cards ?? null}
            language={language}
            onRevealEnd={onRevealEnd}
          />
        </View>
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
