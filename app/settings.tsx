import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { colors, fonts } from '../lib/theme';

export default function SettingsScreen() {
  const { signOut } = useAuth();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← 返回</Text>
      </Pressable>
      <Text style={styles.title}>设置</Text>

      <Pressable style={styles.row} onPress={signOut}>
        <Text style={styles.rowText}>退出登录</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 20,
    backgroundColor: colors.background,
    flexGrow: 1,
  },
  back: {
    fontSize: 15,
    color: colors.primaryDark,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
  },
  rowText: {
    fontSize: 16,
    color: colors.error,
  },
});
