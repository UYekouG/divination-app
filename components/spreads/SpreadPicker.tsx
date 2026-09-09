import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  BUILTIN_SPREADS,
  localizedSpreadName,
  resolveSpread,
  type CustomSpread,
  type ResolvedSpread,
  type SelectedSpread,
} from '../../lib/spreads';
import { colors, fonts } from '../../lib/theme';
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
        {BUILTIN_SPREADS.map((spread) => (
          <Pressable
            key={spread.id}
            style={styles.tile}
            onPress={() => openDetail({ kind: 'builtin', id: spread.id })}
          >
            <SpreadPreview positions={spread.positions} width={64} />
            <Text style={styles.tileName} numberOfLines={1}>
              {localizedSpreadName(spread, language)}
            </Text>
            <Text style={styles.tileCount}>{t('spreads.cardCountLabel', { count: spread.positions.length })}</Text>
          </Pressable>
        ))}

        {customSpreads.map((cs) => (
          <Pressable
            key={cs.id}
            style={styles.tile}
            onPress={() => openDetail({ kind: 'custom', name: cs.name, positions: cs.positions })}
          >
            <SpreadPreview positions={cs.positions} width={64} />
            <Text style={styles.tileName} numberOfLines={1}>
              {cs.name}
            </Text>
            <Text style={styles.tileCount}>{t('spreads.cardCountLabel', { count: cs.positions.length })}</Text>
          </Pressable>
        ))}

        <Pressable style={styles.addTile} onPress={onCreateCustom}>
          <Text style={styles.addTileText}>{t('spreads.custom')}</Text>
        </Pressable>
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
    alignItems: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileName: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    maxWidth: '100%',
  },
  tileCount: {
    fontSize: 11,
    color: colors.textMuted,
  },
  addTile: {
    width: 96,
    minHeight: 96,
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
