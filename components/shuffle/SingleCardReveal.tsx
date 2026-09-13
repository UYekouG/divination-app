import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { localizedCardName } from '../../lib/cardLocale';
import { getCardSuit, suitColors } from '../../lib/cardSuit';
import { colors, fonts } from '../../lib/theme';
import type { TarotCard } from '../../lib/types';
import { CardDrawAnimation } from '../CardDrawAnimation';

// 翻开后停留多久自动进入下一步，给用户留出看清这张牌的时间；期间也可以直接点击提前继续
const AUTO_ADVANCE_MS = 1600;

type PreparedCard = { card: TarotCard; isReversed: boolean };

type Props = {
  label: string;
  prepared: PreparedCard | null;
  language: string;
  onAdvance: () => void;
};

export function SingleCardReveal({ label, prepared, language, onAdvance }: Props) {
  const { t } = useTranslation();
  const flashOpacity = useSharedValue(0);
  const [revealed, setRevealed] = useState(false);
  const advancedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const advance = () => {
    if (advancedRef.current) return;
    advancedRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    onAdvance();
  };

  const handleFlipEnd = () => {
    if (!prepared) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {
      // 触觉反馈在不支持的平台上会拒绝，翻牌流程不该被这个打断
    });
    flashOpacity.value = withSequence(withTiming(0.35, { duration: 90 }), withTiming(0, { duration: 320 }));
    setRevealed(true);
    timerRef.current = setTimeout(advance, AUTO_ADVANCE_MS);
  };

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    backgroundColor: prepared ? suitColors[getCardSuit(prepared.card.id)] : 'transparent',
  }));

  return (
    <Pressable style={styles.container} onPress={revealed ? advance : undefined} disabled={!revealed}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.cardWrap}>
        <CardDrawAnimation
          cardId={prepared?.card.id ?? null}
          cardName={prepared ? localizedCardName(prepared.card, language) : undefined}
          isReversed={prepared?.isReversed}
          onRevealEnd={handleFlipEnd}
        />
        <Animated.View pointerEvents="none" style={[styles.flash, flashStyle]} />
      </View>
      <Text style={[styles.hint, !revealed && styles.hintHidden]}>{t('shuffle.tapToContinue')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 40,
  },
  label: {
    fontSize: 16,
    fontFamily: fonts.decorative,
    color: colors.textSecondary,
  },
  cardWrap: {
    width: 168,
  },
  flash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
  },
  hint: {
    fontSize: 13,
    color: colors.textMuted,
  },
  hintHidden: {
    opacity: 0,
  },
});
