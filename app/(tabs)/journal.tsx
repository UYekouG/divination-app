import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { SkyBackground } from '../../components/decor/SkyBackground';
import { TRAY_BOTTOM_MARGIN, TRAY_HEIGHT } from '../../components/decor/RitualTray';
import { JarMonthCarousel, type MonthSlot } from '../../components/jar/JarMonthCarousel';
import { StarDetailModal } from '../../components/jar/StarDetailModal';
import { PaperCanvas } from '../../components/paper/PaperCanvas';
import { StarMakerAnimation } from '../../components/paper/StarMakerAnimation';
import { TapePicker } from '../../components/paper/TapePicker';
import { useAuth } from '../../contexts/AuthContext';
import { todayDateString } from '../../lib/date';
import { getErrorMessage } from '../../lib/errors';
import { createStar, deleteJournalEntry, fetchStarsForMonth } from '../../lib/journal';
import type { PaperStyle } from '../../lib/paperStyles';
import { colors, fonts } from '../../lib/theme';
import type { JournalEntry } from '../../lib/types';

function monthsBetween(from: Date, to: Date) {
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
}

type WriteStep = 'pick' | 'write' | 'fold';

function resolveMonth(offset: number) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

function monthKey(year: number, month: number) {
  return `${year}-${month}`;
}

// 日期只显示数字，比如 09/26，不带年份/月份这些文字
function monthDigitLabel(year: number, month: number) {
  return `${String(month + 1).padStart(2, '0')}/${String(year).slice(-2)}`;
}

export default function JournalScreen() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { t } = useTranslation();
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const trayClearance = insets.bottom + TRAY_BOTTOM_MARGIN + TRAY_HEIGHT + 16;

  // 最早能翻到哪个月：不早于注册那个月，不然每个用户都能无限往前翻出一堆空罐子
  const registeredAt = session?.user.created_at ? new Date(session.user.created_at) : null;
  const minOffset = registeredAt ? -monthsBetween(registeredAt, new Date()) : null;

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [entriesCache, setEntriesCache] = useState<Record<string, JournalEntry[]>>({});
  const entriesCacheRef = useRef(entriesCache);
  entriesCacheRef.current = entriesCache;

  const [dropInId, setDropInId] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  const [mode, setMode] = useState<'jar' | 'write'>('jar');
  const [writeStep, setWriteStep] = useState<WriteStep>('pick');
  const [pickedStyle, setPickedStyle] = useState<PaperStyle | null>(null);
  const [content, setContent] = useState('');
  const [isSavingStar, setIsSavingStar] = useState(false);

  const slideX = useSharedValue(0);

  const loadMonths = useCallback(
    async (offset: number) => {
      if (!userId) return;
      const offsets = [offset - 1, offset, offset + 1].filter(
        (o) => o <= 0 && (minOffset === null || o >= minOffset)
      );
      const missing = offsets.filter((o) => {
        const { year, month } = resolveMonth(o);
        return !(monthKey(year, month) in entriesCacheRef.current);
      });
      if (missing.length === 0) return;
      try {
        const results = await Promise.all(
          missing.map(async (o) => {
            const { year, month } = resolveMonth(o);
            const data = await fetchStarsForMonth(userId, year, month);
            return { key: monthKey(year, month), data };
          })
        );
        setEntriesCache((prev) => {
          const next = { ...prev };
          results.forEach(({ key, data }) => {
            next[key] = data;
          });
          return next;
        });
      } catch (err) {
        setError(getErrorMessage(err));
      }
    },
    [userId, minOffset]
  );

  useEffect(() => {
    if (!userId) return;
    loadMonths(monthOffset).finally(() => setIsLoading(false));
  }, [userId, monthOffset, loadMonths]);

  const buildSlot = (offset: number): MonthSlot => {
    const { year, month } = resolveMonth(offset);
    const key = monthKey(year, month);
    return {
      key,
      label: monthDigitLabel(year, month),
      entries: entriesCache[key] ?? [],
    };
  };

  const canGoPrev = minOffset === null || monthOffset - 1 >= minOffset;
  const prevSlot = canGoPrev ? buildSlot(monthOffset - 1) : null;
  const currentSlot = buildSlot(monthOffset);
  const nextSlot = monthOffset < 0 ? buildSlot(monthOffset + 1) : null;

  // 罐子和按钮之间原来是一大片空白，用真实的收藏数据填上——
  // 不是随便写一句氛围文案，是这个月/今天真的收了几颗星星
  const monthCount = currentSlot.entries.length;
  const todayCount =
    monthOffset === 0 ? currentSlot.entries.filter((e) => e.entry_date === todayDateString()).length : 0;
  const jarStatusText =
    monthCount === 0
      ? t('journal.status.empty')
      : todayCount > 0
        ? t('journal.status.todayAndMonth', { today: todayCount, month: monthCount })
        : t('journal.status.monthOnly', { month: monthCount });

  const onNavigateMonth = (direction: -1 | 1) => {
    setMonthOffset((o) => {
      const next = Math.min(0, o + direction);
      if (minOffset !== null && next < minOffset) return o;
      return next;
    });
  };

  const openWriteFlow = () => {
    setWriteStep('pick');
    setPickedStyle(null);
    setContent('');
    setMode('write');
    slideX.value = withTiming(-screenWidth, { duration: 320 });
  };

  const closeWriteFlow = () => {
    slideX.value = withTiming(0, { duration: 320 });
    setMode('jar');
  };

  const onPickConfirm = (style: PaperStyle) => {
    setPickedStyle(style);
    setWriteStep('write');
  };

  const onWriteConfirm = () => {
    if (!content.trim()) return;
    setWriteStep('fold');
  };

  const onFoldDone = async () => {
    if (!userId || !pickedStyle) return;
    setIsSavingStar(true);
    setError(null);
    try {
      const entry = await createStar(userId, pickedStyle.id, content.trim());
      const { year, month } = resolveMonth(0);
      const key = monthKey(year, month);
      setEntriesCache((prev) => ({ ...prev, [key]: [...(prev[key] ?? []), entry] }));
      setMonthOffset(0);
      setDropInId(entry.id);
      closeWriteFlow();
      setTimeout(() => setDropInId(null), 1400);
    } catch (err) {
      setError(getErrorMessage(err));
      setWriteStep('write');
    } finally {
      setIsSavingStar(false);
    }
  };

  const onDeleteEntry = async (id: string) => {
    try {
      await deleteJournalEntry(id);
      setEntriesCache((prev) => {
        const next: Record<string, JournalEntry[]> = {};
        for (const key of Object.keys(prev)) {
          next[key] = prev[key].filter((e) => e.id !== id);
        }
        return next;
      });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideX.value }],
  }));

  const showInitialLoading = isLoading && Object.keys(entriesCache).length === 0;

  return (
    <SkyBackground>
      {error ? (
        <View style={styles.errorBanner} pointerEvents="none">
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>{t('journal.title')}</Text>
      </View>
      <View style={styles.viewport}>
        <Animated.View style={[styles.track, { width: screenWidth * 2 }, trackStyle]}>
          <View style={[styles.panel, { width: screenWidth, paddingBottom: trayClearance }]}>
            <View style={styles.topRow}>
              <Text style={styles.monthLabel}>{currentSlot.label}</Text>
              <Pressable onPress={() => router.push('/collection')}>
                <Text style={styles.collectionLink}>{t('timeCapsule.entryLink')}</Text>
              </Pressable>
            </View>

            {showInitialLoading ? (
              <ActivityIndicator color={colors.primary} style={styles.loading} />
            ) : (
              <JarMonthCarousel
                prev={prevSlot}
                current={currentSlot}
                next={nextSlot}
                dropInId={dropInId}
                onNavigate={onNavigateMonth}
                onStarPress={setSelectedEntry}
              />
            )}

            {!showInitialLoading ? (
              <View style={styles.jarStatus}>
                <Text style={styles.jarStatusMain}>{jarStatusText}</Text>
                <Text style={styles.jarStatusSub}>{t('journal.status.subline')}</Text>
              </View>
            ) : null}

            <Pressable style={styles.foldButton} onPress={openWriteFlow}>
              <Text style={styles.foldButtonText}>{t('journal.foldButton')}</Text>
            </Pressable>
          </View>

          <View style={[styles.panel, { width: screenWidth, paddingBottom: trayClearance }]}>
            {mode === 'write' && writeStep === 'pick' ? (
              <>
                <Text style={styles.title}>{t('journal.picker.title')}</Text>
                <TapePicker onConfirm={onPickConfirm} />
                <Pressable style={styles.cancelButton} onPress={closeWriteFlow}>
                  <Text style={styles.cancelText}>{t('common.cancel')}</Text>
                </Pressable>
              </>
            ) : null}

            {mode === 'write' && writeStep === 'write' && pickedStyle ? (
              <View style={styles.writeArea}>
                <Text style={styles.title}>{t('journal.picker.writeTitle')}</Text>
                <PaperCanvas
                  style={pickedStyle}
                  width={Math.min(screenWidth * 0.78, 340)}
                  value={content}
                  onChangeText={setContent}
                  placeholder={t('journal.picker.placeholder')}
                />
                <Pressable
                  style={[styles.primaryButton, !content.trim() && styles.primaryButtonEmpty]}
                  onPress={onWriteConfirm}
                  disabled={!content.trim()}
                >
                  <Text style={[styles.primaryButtonText, !content.trim() && styles.primaryButtonTextEmpty]}>
                    {t('journal.picker.fold')}
                  </Text>
                </Pressable>
                <Pressable style={styles.cancelButton} onPress={() => setWriteStep('pick')}>
                  <Text style={styles.cancelText}>{t('journal.picker.changePaper')}</Text>
                </Pressable>
              </View>
            ) : null}

            {mode === 'write' && writeStep === 'fold' && pickedStyle ? (
              <View style={styles.foldArea}>
                <StarMakerAnimation style={pickedStyle} text={content} onDone={onFoldDone} />
                {isSavingStar ? <ActivityIndicator color={colors.primary} /> : null}
              </View>
            ) : null}
          </View>
        </Animated.View>
      </View>

      <StarDetailModal entry={selectedEntry} onClose={() => setSelectedEntry(null)} onDelete={onDeleteEntry} />
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  pageHeader: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  pageTitle: {
    fontSize: 26,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  viewport: {
    flex: 1,
    overflow: 'hidden',
  },
  track: {
    flex: 1,
    flexDirection: 'row',
  },
  panel: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 10,
    gap: 16,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  monthLabel: {
    fontSize: 34,
    fontFamily: fonts.condensed,
    fontWeight: 'bold',
    letterSpacing: 1,
    color: colors.textPrimary,
  },
  collectionLink: {
    fontSize: 13,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
  },
  loading: {
    marginTop: 60,
  },
  // 罐子和按钮之间不再靠 marginTop:'auto' 撑出一块大空白——
  // 状态信息紧跟在罐子下面，按钮再紧跟在状态信息下面，多出来的空间自然留在整页最下方
  jarStatus: {
    alignItems: 'center',
    gap: 3,
  },
  jarStatusMain: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
  },
  jarStatusSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  foldButton: {
    marginTop: 8,
    backgroundColor: colors.primaryDark,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  foldButtonText: {
    color: colors.textOnPrimary,
    fontSize: 16,
    fontFamily: fonts.decorative,
  },
  title: {
    fontSize: 19,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  writeArea: {
    width: '100%',
    paddingHorizontal: 28,
    gap: 14,
    alignItems: 'center',
  },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  // 还没写字时按钮是"待命"的浅紫，写下内容后才变成实色深紫——
  // 用状态对比给"这一步完成了"一个明确反馈，而不是一直用同一个颜色配一个透明度
  primaryButtonEmpty: {
    backgroundColor: colors.primaryLight,
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: 17,
    fontFamily: fonts.decorative,
  },
  primaryButtonTextEmpty: {
    color: colors.primaryDark,
  },
  cancelButton: {
    paddingVertical: 8,
  },
  cancelText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  foldArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  errorBanner: {
    position: 'absolute',
    top: 110,
    left: 24,
    right: 24,
    zIndex: 10,
    alignItems: 'center',
  },
  error: {
    color: colors.error,
    textAlign: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
});
