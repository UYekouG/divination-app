import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CanVisual, type CanVisualKind } from '../../components/cans/CanVisual';
import { SkyBackground } from '../../components/decor/SkyBackground';
import { useAuth } from '../../contexts/AuthContext';
import { localDateStringFromISO } from '../../lib/date';
import { getErrorMessage } from '../../lib/errors';
import { daysUntil, fetchTimeCans, timeCanStatus } from '../../lib/timeCans';
import { colors, fonts, shadows } from '../../lib/theme';
import type { TimeCan, TimeCanStatus } from '../../lib/types';

// "我的罐藏"：时间罐头首页。Phase 1 只建页面入口和数据读取，
// 视觉 polish（真正的罐头美术、开罐动效）留到后面几个阶段
export default function CollectionScreen() {
  const { session, isLoading: authLoading } = useAuth();
  const userId = session?.user.id;
  const { t } = useTranslation();

  const [cans, setCans] = useState<TimeCan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      setIsLoading(true);
      setError(null);
      fetchTimeCans(userId)
        .then(setCans)
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setIsLoading(false));
    }, [userId])
  );

  const groups: { status: TimeCanStatus; items: TimeCan[] }[] = (['ready', 'sealed', 'opened'] as TimeCanStatus[]).map(
    (status) => ({ status, items: cans.filter((c) => timeCanStatus(c) === status) })
  );

  if (authLoading) return null;
  if (!session) return <Redirect href="/(auth)/sign-in" />;

  return (
    <SkyBackground>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>{t('common.back')}</Text>
          </Pressable>
          <Text style={styles.title}>{t('timeCapsule.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {isLoading ? <ActivityIndicator color={colors.primary} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!isLoading && cans.length === 0 ? <Text style={styles.empty}>{t('timeCapsule.empty')}</Text> : null}

        {!isLoading &&
          groups.map((group) =>
            group.items.length > 0 ? (
              <View key={group.status} style={styles.section}>
                <Text style={styles.sectionTitle}>{t(`timeCapsule.section.${group.status}`)}</Text>
                {group.items.map((can) => (
                  <CanRow key={can.id} can={can} status={group.status} />
                ))}
              </View>
            ) : null
          )}

        <Pressable style={styles.createButton} onPress={() => router.push('/collection/create')}>
          <Text style={styles.createButtonText}>{t('timeCapsule.createButton')}</Text>
        </Pressable>
      </ScrollView>
    </SkyBackground>
  );
}

function CanRow({ can, status }: { can: TimeCan; status: TimeCanStatus }) {
  const { t } = useTranslation();
  const meta =
    status === 'sealed'
      ? t('timeCapsule.daysLeft', { days: daysUntil(can.open_at) })
      : status === 'ready'
        ? t('timeCapsule.readyHint')
        : t('timeCapsule.createdOn', { date: localDateStringFromISO(can.created_at) });
  const contentTypeLabel = t(`timeCapsule.create.contentTypes.${can.content_type}`);

  return (
    <Pressable style={styles.row} onPress={() => router.push(`/collection/${can.id}`)}>
      <CanVisual kind={can.can_style as CanVisualKind} size={52} />
      <View style={styles.rowMain}>
        <Text style={styles.rowLabel}>{can.label}</Text>
        <Text style={styles.rowMeta}>{meta}</Text>
        <Text style={styles.rowSubMeta}>
          {contentTypeLabel} · {t('timeCapsule.openOn', { date: localDateStringFromISO(can.open_at) })}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: {
    fontSize: 15,
    color: colors.primaryDark,
    width: 60,
  },
  headerSpacer: {
    width: 60,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  empty: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 40,
    paddingHorizontal: 20,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: fonts.decorative,
    color: colors.textMuted,
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 12,
    ...shadows.soft,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 16,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  rowMeta: {
    fontSize: 12.5,
    color: colors.textMuted,
  },
  rowSubMeta: {
    fontSize: 11,
    color: colors.textDisabled,
    marginTop: 1,
  },
  createButton: {
    backgroundColor: colors.primaryDark,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  createButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontFamily: fonts.decorative,
  },
});
