import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInUp } from 'react-native-reanimated';

import {
  BUILTIN_SPREADS,
  localizedSpreadName,
  resolveSpread,
  type CustomSpread,
  type ResolvedSpread,
  type SelectedSpread,
} from '../../lib/spreads';
import { colors, fonts, shadows } from '../../lib/theme';
import { SpreadDetailModal } from './SpreadDetailModal';
import { SpreadPreview } from './SpreadPreview';

type Props = {
  customSpreads: CustomSpread[];
  onSelect: (spread: SelectedSpread) => void;
  onCreateCustom: () => void;
};

export function SpreadPicker({ customSpreads, onSelect, onCreateCustom }: Props) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const [detail, setDetail] = useState<{ selected: SelectedSpread; resolved: ResolvedSpread } | null>(null);

  const openDetail = (selected: SelectedSpread) => {
    setDetail({ selected, resolved: resolveSpread(selected, language) });
  };

  return (
    <>
      <View style={styles.grid}>
        {BUILTIN_SPREADS.map((spread, i) => (
          <Animated.View key={spread.id} entering={FadeInUp.duration(360).delay(i * 60)}>
            <Pressable style={styles.tile} onPress={() => openDetail({ kind: 'builtin', id: spread.id })}>
              <SpreadPreview positions={spread.positions} width={64} height={84} />
              <Text style={styles.tileName} numberOfLines={1}>
                {localizedSpreadName(spread, language)}
              </Text>
            </Pressable>
          </Animated.View>
        ))}

        {customSpreads.map((cs, i) => (
          <Animated.View
            key={cs.id}
            entering={FadeInUp.duration(360).delay((BUILTIN_SPREADS.length + i) * 60)}
          >
            <Pressable
              style={styles.tile}
              onPress={() => openDetail({ kind: 'custom', name: cs.name, positions: cs.positions })}
            >
              <SpreadPreview positions={cs.positions} width={64} height={84} />
              <Text style={styles.tileName} numberOfLines={1}>
                {cs.name}
              </Text>
            </Pressable>
          </Animated.View>
        ))}

        <Animated.View
          entering={FadeInUp.duration(360).delay((BUILTIN_SPREADS.length + customSpreads.length) * 60)}
        >
          <Pressable style={styles.addTile} onPress={onCreateCustom}>
            <Text style={styles.addTileText}>{t('spreads.custom')}</Text>
          </Pressable>
        </Animated.View>
      </View>

      <SpreadDetailModal
        spread={detail?.resolved ?? null}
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: 96,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft,
  },
  tileName: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    maxWidth: '100%',
  },
  addTile: {
    width: 96,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderStyle: 'dashed',
    padding: 10,
  },
  addTileText: {
    fontSize: 13,
    color: colors.primaryDark,
    textAlign: 'center',
  },
});
