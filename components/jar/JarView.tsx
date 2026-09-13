import type { SharedValue } from 'react-native-reanimated';

import { useJarPhysics } from '../../lib/jarPhysics';
import { getPaperStyle } from '../../lib/paperStyles';
import type { JournalEntry } from '../../lib/types';
import { GlassJar, JAR_CIRCLE } from './GlassJar';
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
  const starSize = width * STAR_SIZE_RATIO;

  const circle = {
    cx: JAR_CIRCLE.cx * width,
    cy: JAR_CIRCLE.cy * width,
    r: JAR_CIRCLE.r * width,
  };

  const bodies = useJarPhysics(entries, starSize, circle, dropInId, kick);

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
