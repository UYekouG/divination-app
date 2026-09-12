import { useMemo } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { computeJarLayout } from '../../lib/jarLayout';
import { getPaperStyle } from '../../lib/paperStyles';
import type { JournalEntry } from '../../lib/types';
import { GlassJar, JAR_BELLY_BOUNDS } from './GlassJar';
import { JarStar } from './JarStar';

const STAR_SIZE_RATIO = 0.15;

type Props = {
  width: number;
  entries: JournalEntry[];
  kick: SharedValue<number>;
  dropInId?: string | null;
  onStarPress: (entry: JournalEntry) => void;
};

// 一个月对应一个罐子：把这个月折进去的星星都摆在罐身范围内
export function JarView({ width, entries, kick, dropInId, onStarPress }: Props) {
  const height = width * (300 / 220);
  const layout = useMemo(() => computeJarLayout(entries.map((e) => e.id)), [entries]);
  const starSize = width * STAR_SIZE_RATIO;

  const bellyLeft = JAR_BELLY_BOUNDS.left * width;
  const bellyRight = JAR_BELLY_BOUNDS.right * width;
  const bellyTop = JAR_BELLY_BOUNDS.top * height;
  const bellyBottom = JAR_BELLY_BOUNDS.bottom * height;

  return (
    <GlassJar width={width}>
      {entries.map((entry) => {
        const placement = layout[entry.id];
        if (!placement) return null;
        const left = bellyLeft + placement.x * (bellyRight - bellyLeft);
        const top = bellyTop + placement.y * (bellyBottom - bellyTop);
        return (
          <JarStar
            key={entry.id}
            style={getPaperStyle(entry.paper_style)}
            size={starSize}
            left={left}
            top={top}
            restRotation={placement.rotation}
            wobbleFactor={placement.wobbleFactor}
            kick={kick}
            dropIn={entry.id === dropInId}
            onPress={() => onStarPress(entry)}
          />
        );
      })}
    </GlassJar>
  );
}
