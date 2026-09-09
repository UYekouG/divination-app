import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTranslation } from 'react-i18next';
import { runOnJS } from 'react-native-reanimated';

import { createCustomSpread } from '../../lib/customSpreads';
import { getErrorMessage } from '../../lib/errors';
import type { CustomSpread } from '../../lib/spreads';
import { colors, fonts } from '../../lib/theme';

const MIN_CARDS = 2;
const MAX_CARDS = 8;
const MARKER_SIZE = 40;

type Point = { x: number; y: number };

function defaultLayout(count: number, width: number, height: number): Point[] {
  const margin = MARKER_SIZE;
  const usable = Math.max(width - margin * 2, 1);
  return Array.from({ length: count }, (_, i) => ({
    x: margin + (usable * (i + 0.5)) / count,
    y: height / 2,
  }));
}

function DraggableMarker({
  index,
  point,
  onMove,
}: {
  index: number;
  point: Point;
  onMove: (index: number, dx: number, dy: number) => void;
}) {
  const pan = Gesture.Pan().onChange((e) => {
    'worklet';
    runOnJS(onMove)(index, e.changeX, e.changeY);
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[
          styles.marker,
          { left: point.x - MARKER_SIZE / 2, top: point.y - MARKER_SIZE / 2 },
        ]}
      >
        <Text style={styles.markerText}>{index + 1}</Text>
      </View>
    </GestureDetector>
  );
}

type Props = {
  userId: string;
  onCancel: () => void;
  onSaved: (spread: CustomSpread) => void;
};

export function CustomSpreadBuilder({ userId, onCancel, onSaved }: Props) {
  const { t } = useTranslation();
  const [count, setCount] = useState(3);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [points, setPoints] = useState<Point[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (canvasSize.width === 0 || canvasSize.height === 0) return;
    setPoints(defaultLayout(count, canvasSize.width, canvasSize.height));
    setLabels((prev) => Array.from({ length: count }, (_, i) => prev[i] ?? ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, canvasSize.width, canvasSize.height]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setCanvasSize({ width, height });
  };

  const onMove = (index: number, dx: number, dy: number) => {
    setPoints((prev) => {
      const next = [...prev];
      const p = next[index];
      if (!p) return prev;
      next[index] = {
        x: Math.min(Math.max(p.x + dx, MARKER_SIZE / 2), Math.max(canvasSize.width - MARKER_SIZE / 2, MARKER_SIZE / 2)),
        y: Math.min(Math.max(p.y + dy, MARKER_SIZE / 2), Math.max(canvasSize.height - MARKER_SIZE / 2, MARKER_SIZE / 2)),
      };
      return next;
    });
  };

  const onSave = async () => {
    if (canvasSize.width === 0 || points.length !== count) return;
    setIsSaving(true);
    setError(null);
    try {
      const positions = points.map((p, i) => ({
        label: labels[i]?.trim() || t('spreads.builder.defaultLabel', { n: i + 1 }),
        x: p.x / canvasSize.width,
        y: p.y / canvasSize.height,
      }));
      const spread = await createCustomSpread(userId, name.trim() || t('spreads.builder.defaultName'), positions);
      onSaved(spread);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('spreads.builder.title')}</Text>
      <Text style={styles.hint}>{t('spreads.builder.hint')}</Text>

      <TextInput
        style={styles.nameInput}
        placeholder={t('spreads.builder.namePlaceholder')}
        placeholderTextColor={colors.textMuted}
        value={name}
        onChangeText={setName}
      />

      <View style={styles.countRow}>
        <Text style={styles.countLabel}>{t('spreads.builder.cardCount')}</Text>
        <View style={styles.stepper}>
          <Pressable
            style={styles.stepperButton}
            onPress={() => setCount((c) => Math.max(MIN_CARDS, c - 1))}
            disabled={count <= MIN_CARDS}
          >
            <Text style={styles.stepperButtonText}>−</Text>
          </Pressable>
          <Text style={styles.stepperValue}>{count}</Text>
          <Pressable
            style={styles.stepperButton}
            onPress={() => setCount((c) => Math.min(MAX_CARDS, c + 1))}
            disabled={count >= MAX_CARDS}
          >
            <Text style={styles.stepperButtonText}>+</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.canvas} onLayout={onLayout}>
        {canvasSize.width > 0
          ? points.map((p, i) => <DraggableMarker key={i} index={i} point={p} onMove={onMove} />)
          : null}
      </View>

      <View style={styles.labelList}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={styles.labelRow}>
            <View style={styles.labelBadge}>
              <Text style={styles.labelBadgeText}>{i + 1}</Text>
            </View>
            <TextInput
              style={styles.labelInput}
              placeholder={t('spreads.builder.labelPlaceholder', { n: i + 1 })}
              placeholderTextColor={colors.textMuted}
              value={labels[i] ?? ''}
              onChangeText={(text) =>
                setLabels((prev) => {
                  const next = [...prev];
                  next[i] = text;
                  return next;
                })
              }
            />
          </View>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Pressable style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>{t('spreads.builder.cancel')}</Text>
        </Pressable>
        <Pressable style={styles.saveButton} onPress={onSave} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator color={colors.textOnPrimary} />
          ) : (
            <Text style={styles.saveButtonText}>{t('spreads.builder.save')}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceTint,
  },
  title: {
    fontSize: 19,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
  },
  hint: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: -8,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    fontSize: 18,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
  },
  stepperValue: {
    fontSize: 17,
    fontFamily: fonts.decorative,
    color: colors.textPrimary,
    minWidth: 20,
    textAlign: 'center',
  },
  canvas: {
    height: 200,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  marker: {
    position: 'absolute',
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    borderRadius: MARKER_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: {
    color: colors.textOnPrimary,
    fontSize: 15,
    fontFamily: fonts.decorative,
  },
  labelList: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  labelBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelBadgeText: {
    fontSize: 12,
    color: colors.primaryDark,
    fontFamily: fonts.decorative,
  },
  labelInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelButtonText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  saveButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    fontSize: 15,
    fontFamily: fonts.decorative,
    color: colors.textOnPrimary,
  },
});
