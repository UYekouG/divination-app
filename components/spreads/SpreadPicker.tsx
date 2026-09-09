import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BUILTIN_SPREADS, localizedSpreadName, type CustomSpread, type SelectedSpread } from '../../lib/spreads';
import { colors, fonts } from '../../lib/theme';

type Props = {
  customSpreads: CustomSpread[];
  selected: SelectedSpread;
  onSelect: (spread: SelectedSpread) => void;
  onCreateCustom: () => void;
};

function isSameSpread(a: SelectedSpread, b: SelectedSpread): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'builtin' && b.kind === 'builtin') return a.id === b.id;
  if (a.kind === 'custom' && b.kind === 'custom') return a.name === b.name && a.positions === b.positions;
  return false;
}

export function SpreadPicker({ customSpreads, selected, onSelect, onCreateCustom }: Props) {
  const { t, i18n } = useTranslation();

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {BUILTIN_SPREADS.map((spread) => {
        const option: SelectedSpread = { kind: 'builtin', id: spread.id };
        const isSelected = isSameSpread(option, selected);
        return (
          <Pressable
            key={spread.id}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onSelect(option)}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
              {localizedSpreadName(spread, i18n.language)}
            </Text>
            <Text style={[styles.chipCount, isSelected && styles.chipTextSelected]}>
              {spread.positions.length}
            </Text>
          </Pressable>
        );
      })}

      {customSpreads.map((spread) => {
        const option: SelectedSpread = { kind: 'custom', name: spread.name, positions: spread.positions };
        const isSelected = selected.kind === 'custom' && selected.name === spread.name;
        return (
          <Pressable
            key={spread.id}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onSelect(option)}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]} numberOfLines={1}>
              {spread.name}
            </Text>
            <Text style={[styles.chipCount, isSelected && styles.chipTextSelected]}>
              {spread.positions.length}
            </Text>
          </Pressable>
        );
      })}

      <Pressable style={styles.addChip} onPress={onCreateCustom}>
        <Text style={styles.addChipText}>{t('spreads.custom')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 14,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  chipCount: {
    fontSize: 11,
    color: colors.textMuted,
  },
  chipTextSelected: {
    color: colors.textOnPrimary,
  },
  addChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderStyle: 'dashed',
  },
  addChipText: {
    fontSize: 14,
    color: colors.primaryDark,
  },
});
