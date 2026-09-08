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

import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../lib/errors';
import { createJournalEntry, fetchTodayEntries } from '../../lib/journal';
import { getMood, MOODS, type MoodId } from '../../lib/moods';
import { colors, fonts } from '../../lib/theme';
import type { JournalEntry } from '../../lib/types';

export default function JournalScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null);
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.form}>
          <Text style={styles.title}>今天感觉怎么样？</Text>

          <View style={styles.moodRow}>
            {MOODS.map((mood) => (
              <Pressable
                key={mood.id}
                style={[styles.moodButton, selectedMood === mood.id && styles.moodButtonSelected]}
                onPress={() => setSelectedMood(mood.id)}
              >
                <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                <Text style={styles.moodLabel}>{mood.label_zh}</Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            style={styles.textArea}
            placeholder="写点什么…"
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
              <Text style={styles.saveButtonText}>保存</Text>
            )}
          </Pressable>

          <Text style={styles.sectionTitle}>今天的记录</Text>
          {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
          {!isLoading && entries.length === 0 ? (
            <Text style={styles.placeholder}>还没有记录</Text>
          ) : null}
        </View>
      }
      data={entries}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => {
        const mood = getMood(item.mood);
        const time = new Date(item.created_at).toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        return (
          <View style={styles.entryCard}>
            <View style={styles.entryHeader}>
              <Text style={styles.entryMoodEmoji}>{mood?.emoji ?? '❓'}</Text>
              <Text style={styles.entryTime}>{time}</Text>
            </View>
            <Text style={styles.entryContent}>{item.content}</Text>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    justifyContent: 'space-between',
  },
  moodButton: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  moodButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  moodEmoji: {
    fontSize: 28,
  },
  moodLabel: {
    fontSize: 12,
    color: colors.textSecondary,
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
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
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
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  entryMoodEmoji: {
    fontSize: 20,
  },
  entryTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  entryContent: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textPrimary,
    marginTop: 2,
  },
});
