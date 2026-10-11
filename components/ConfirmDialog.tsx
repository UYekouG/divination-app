import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, shadows } from '../lib/theme';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
};

// react-native-web 的 Alert.alert 在网页端是个空实现，不会弹出任何东西，
// 所以删除确认统一用这个自己实现的弹窗，保证网页预览和真机上表现一致
export function ConfirmDialog({ visible, title, message, cancelLabel, confirmLabel, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Pressable style={styles.cancelButton} onPress={onCancel} hitSlop={8}>
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
            <Pressable style={styles.confirmButton} onPress={onConfirm} hitSlop={8}>
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(75,68,92,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 20,
    padding: 22,
    gap: 10,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  title: {
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 20,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  cancelText: {
    fontSize: 15,
    color: colors.textMuted,
  },
  confirmButton: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.error,
  },
});
