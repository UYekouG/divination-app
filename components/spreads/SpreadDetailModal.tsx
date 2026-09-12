import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInUp } from 'react-native-reanimated';

import type { ResolvedSpread } from '../../lib/spreads';
import { colors, fonts, shadows } from '../../lib/theme';
import { SpreadPreview } from './SpreadPreview';

type Props = {
  spread: ResolvedSpread | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SpreadDetailModal({ spread, onCancel, onConfirm }: Props) {
  const { t } = useTranslation();

  return (
    <Modal visible={spread !== null} animationType="fade" transparent onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Pressable style={styles.closeButton} onPress={onCancel} hitSlop={8}>
            <Text style={styles.closeButtonText}>✕</Text>
          </Pressable>

          {spread ? (
            <Animated.ScrollView
              key={spread.id}
              entering={FadeInUp.duration(320)}
              contentContainerStyle={styles.content}
            >
              <SpreadPreview positions={spread.positions} width={110} />
              <Text style={styles.name}>{spread.name}</Text>
              <Text style={styles.count}>
                {t('spreads.cardCountLabel', { count: spread.positions.length })}
              </Text>
              <Text style={styles.description}>{spread.description}</Text>

              <Pressable style={styles.confirmButton} onPress={onConfirm}>
                <Text style={styles.confirmButtonText}>{t('spreads.confirm')}</Text>
              </Pressable>
            </Animated.ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingTop: 44,
    paddingBottom: 24,
    paddingHorizontal: 24,
    ...shadows.card,
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  content: {
    alignItems: 'center',
    gap: 10,
  },
  name: {
    fontSize: 20,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginTop: 6,
  },
  count: {
    fontSize: 12,
    color: colors.textMuted,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  confirmButton: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  confirmButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontFamily: fonts.decorative,
  },
});
