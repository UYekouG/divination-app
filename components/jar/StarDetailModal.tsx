import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { getPaperStyle } from '../../lib/paperStyles';
import { colors, fonts, shadows } from '../../lib/theme';
import type { JournalEntry } from '../../lib/types';
import { ConfirmDialog } from '../ConfirmDialog';
import { PaperStar } from '../paper/PaperShapes';

type Props = {
  entry: JournalEntry | null;
  onClose: () => void;
  onDelete: (id: string) => void;
};

export function StarDetailModal({ entry, onClose, onDelete }: Props) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);

  const close = () => {
    setConfirming(false);
    onClose();
  };

  return (
    <>
      <Modal visible={entry !== null} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close}>
          <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
            {entry ? (
              <>
                <PaperStar style={getPaperStyle(entry.paper_style)} size={56} />
                <Text style={styles.date}>{entry.entry_date}</Text>
                <Text style={styles.content}>{entry.content}</Text>
                <Pressable style={styles.deleteButton} onPress={() => setConfirming(true)} hitSlop={8}>
                  <Text style={styles.deleteText}>{t('common.delete')}</Text>
                </Pressable>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={confirming}
        title={t('common.deleteConfirmTitle')}
        message={t('common.deleteConfirmMessage')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          if (entry) onDelete(entry.id);
          close();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 22,
    padding: 24,
    gap: 12,
    alignItems: 'center',
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  date: {
    fontSize: 13,
    color: colors.textMuted,
  },
  content: {
    fontSize: 21,
    lineHeight: 32,
    fontFamily: fonts.handwritten,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  deleteButton: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  deleteText: {
    fontSize: 14,
    color: colors.error,
  },
});
