import type { SharedValue } from 'react-native-reanimated';

import { useJarPhysics } from '../../lib/jarPhysics';
import { getPaperStyle } from '../../lib/paperStyles';
import type { JournalEntry } from '../../lib/types';
import { GlassJar, JAR_BELLY_BOUNDS } from './GlassJar';
import { JarStar } from './JarStar';

const STAR_SIZE_RATIO = 0.16;

type Props = {
  width: number;
  entries: JournalEntry[];
  kick: SharedValue<number>;
  dropInId?: string | null;
  onStarPress: (entry: JournalEntry) => void;
};

// 一个月对应一个罐子：把这个月折进去的星星都摆在罐身范围内，位置交给物理引擎去算
export function JarView({ width, entries, kick, dropInId, onStarPress }: Props) {
  const height = width * (300 / 220);
  const starSize = width * STAR_SIZE_RATIO;

  const bounds = {
    left: JAR_BELLY_BOUNDS.left * width,
    right: JAR_BELLY_BOUNDS.right * width,
    top: JAR_BELLY_BOUNDS.top * height,
    bottom: JAR_BELLY_BOUNDS.bottom * height,
  };

  const bodies = useJarPhysics(entries, starSize, bounds, dropInId, kick);

  return (
    <GlassJar width={width}>
      {entries.map((entry) => {
        const body = bodies.get(entry.id);
        if (!body) return null;
        return (
          <JarStar
            key={entry.id}
            style={getPaperStyle(entry.paper_style)}
            size={starSize}
            x={body.x}
            y={body.y}
            rotation={body.rotation}
            onPress={() => onStarPress(entry)}
          />
        );
      })}
    </GlassJar>
  );
}
