import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { CelestialCorner } from '../../components/decor/CelestialCorner';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { MoodIcon } from '../../components/MoodIcon';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/errors';
import { createJournalEntry, deleteJournalEntry, fetchTodayEntries } from '../../lib/journal';
import { getMood, MOODS, type MoodId } from '../../lib/moods';
import { colors, fonts, shadows } from '../../lib/theme';
import type { JournalEntry } from '../../lib/types';

export default function JournalScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { t } = useTranslation();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchTodayEntries(userId);
      setEntries(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  const onSave = async () => {
    if (!userId || !selectedMood || !content.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      const entry = await createJournalEntry(userId, selectedMood, content.trim());
      setEntries((prev) => [entry, ...prev]);
      setSelectedMood(null);
      setContent('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  const canSave = Boolean(selectedMood) && content.trim().length > 0 && !isSaving;

  const onConfirmDelete = async () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    setPendingDeleteId(null);
    try {
      await deleteJournalEntry(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <SkyBackground>
      <CelestialCorner style={styles.decor} />
      <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.form}>
          <Text style={styles.title}>{t('journal.title')}</Text>

          <View style={styles.moodRow}>
            {MOODS.map((mood) => (
              <Pressable
                key={mood.id}
                style={[styles.moodButton, selectedMood === mood.id && styles.moodButtonSelected]}
                onPress={() => setSelectedMood(mood.id)}
              >
                <MoodIcon id={mood.id} size={64} />
              </Pressable>
            ))}
          </View>

          <TextInput
            style={styles.textArea}
            placeholder={t('journal.contentPlaceholder')}
            multiline
            value={content}
            onChangeText={setContent}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
            onPress={onSave}
            disabled={!canSave}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <Text style={styles.saveButtonText}>{t('journal.save')}</Text>
            )}
          </Pressable>

          <Text style={styles.sectionTitle}>{t('journal.todayEntries')}</Text>
          {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
          {!isLoading && entries.length === 0 ? (
            <Text style={styles.placeholder}>{t('journal.noEntries')}</Text>
          ) : null}
        </View>
      }
      data={entries}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => {
        const mood = getMood(item.mood);
        const time = new Date(item.created_at).toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        return (
          <Animated.View entering={FadeInUp.duration(400).delay(Math.min(index, 6) * 60)} style={styles.entryCard}>
            <View style={styles.entryHeader}>
              <View style={styles.entryHeaderLeft}>
                {mood ? <MoodIcon id={mood.id} size={22} /> : null}
                <Text style={styles.entryTime}>{time}</Text>
              </View>
              <Pressable onPress={() => setPendingDeleteId(item.id)} hitSlop={8}>
                <Text style={styles.deleteText}>{t('common.delete')}</Text>
              </Pressable>
            </View>
            <Text style={styles.entryContent}>{item.content}</Text>
          </Animated.View>
        );
      }}
      />

      <ConfirmDialog
        visible={pendingDeleteId !== null}
        title={t('common.deleteConfirmTitle')}
        message={t('common.deleteConfirmMessage')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={onConfirmDelete}
      />
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  decor: {
    position: 'absolute',
    top: 4,
    right: 18,
  },
  content: {
    padding: 24,
    gap: 16,
  },
  form: {
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  moodButton: {
    width: '30%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  moodButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  textArea: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    fontSize: 15,
    color: colors.textPrimary,
    textAlignVertical: 'top',
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    ...shadows.soft,
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveButtonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  sectionTitle: {
    marginTop: 16,
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  placeholder: {
    color: colors.textMuted,
  },
  entryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    gap: 8,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entryTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  deleteText: {
    fontSize: 12,
    color: colors.error,
  },
  entryContent: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textPrimary,
    marginTop: 2,
  },
});
