import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';

import type { MoodId } from '../lib/moods';

type Props = {
  id: MoodId;
  size?: number;
};

// 每种心情一个专属的形状 + 颜色 + 表情组合（而不是通用表情符号）：
// 形状本身就带有情绪含义——花朵的绽放感、水滴的低落感、火焰的躁动感……
export function MoodIcon({ id, size = 40 }: Props) {
  const Icon = ICONS[id];
  return <Icon size={size} />;
}

type IconProps = { size: number };

function Great({ size }: IconProps) {
  // 超棒：黄色花朵 + 星星眼 + 大笑
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <Ellipse key={deg} cx="50" cy="26" rx="13" ry="19" fill="#F5CE5C" transform={`rotate(${deg} 50 50)`} />
      ))}
      <Circle cx="50" cy="50" r="17" fill="#FCE8A8" />
      <Polygon points="40,40 42,46 48,48 42,50 40,56 38,50 32,48 38,46" fill="#8A6A2A" />
      <Polygon points="60,40 62,46 68,48 62,50 60,56 58,50 52,48 58,46" fill="#8A6A2A" />
      <Path d="M42,56 Q50,66 58,56" stroke="#8A6A2A" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function Good({ size }: IconProps) {
  // 开心：暖橘色软方块 + 弯弯眼 + 微笑
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x="18" y="18" width="64" height="64" rx="26" fill="#F2B880" />
      <Path d="M36,46 Q40,40 44,46" stroke="#7A4A20" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M56,46 Q60,40 64,46" stroke="#7A4A20" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M40,58 Q50,66 60,58" stroke="#7A4A20" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function Anticipation({ size }: IconProps) {
  // 期待：天蓝色星星 + 亮晶晶的眼睛 + 张嘴惊喜
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Polygon
        points="50,16 61,38 85,41 67,58 72,82 50,70 28,82 33,58 15,41 39,38"
        fill="#8FC6E0"
      />
      <Circle cx="42" cy="53" r="4.5" fill="#204048" />
      <Circle cx="58" cy="53" r="4.5" fill="#204048" />
      <Circle cx="43.5" cy="51" r="1.5" fill="#fff" />
      <Circle cx="59.5" cy="51" r="1.5" fill="#fff" />
      <Ellipse cx="50" cy="64" rx="4" ry="5" fill="#204048" />
    </Svg>
  );
}

function Shy({ size }: IconProps) {
  // 心动：粉色心形 + 心形眼 + 腮红
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M50,80 C22,58 10,40 22,26 C31,15 46,17 50,30 C54,17 69,15 78,26 C90,40 78,58 50,80 Z"
        fill="#F0A8B8"
      />
      <Path d="M40,44 C38,41 33,41 33,45 C33,48 40,53 40,53 C40,53 47,48 47,45 C47,41 42,41 40,44 Z" fill="#8A3348" />
      <Path d="M62,44 C60,41 55,41 55,45 C55,48 62,53 62,53 C62,53 69,48 69,45 C69,41 64,41 62,44 Z" fill="#8A3348" />
      <Circle cx="32" cy="58" r="4" fill="#E88A9E" opacity={0.7} />
      <Circle cx="68" cy="58" r="4" fill="#E88A9E" opacity={0.7} />
      <Path d="M45,63 Q50,67 55,63" stroke="#8A3348" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function Okay({ size }: IconProps) {
  // 一般：灰紫色鹅卵石 + 平静的脸
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M30,50 C29,32 42,20 57,23 C74,26 80,42 75,57 C70,73 53,80 39,73 C26,67 31,60 30,50 Z"
        fill="#C9C2D6"
      />
      <Circle cx="42" cy="50" r="3.5" fill="#5A5468" />
      <Circle cx="60" cy="50" r="3.5" fill="#5A5468" />
      <Line x1="42" y1="62" x2="58" y2="62" stroke="#5A5468" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

function Plain({ size }: IconProps) {
  // 平淡：米白色圆形 + 极简五官
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="32" fill="#E8DFCE" />
      <Circle cx="42" cy="50" r="2.5" fill="#8A7F63" />
      <Circle cx="58" cy="50" r="2.5" fill="#8A7F63" />
      <Line x1="45" y1="61" x2="55" y2="61" stroke="#8A7F63" strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  );
}

function Anxious({ size }: IconProps) {
  // 焦虑：灰蓝色波浪云 + 睁大的眼睛 + 一滴汗
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx="50" cy="60" rx="32" ry="16" fill="#A8BFC7" />
      <Circle cx="34" cy="52" r="15" fill="#A8BFC7" />
      <Circle cx="54" cy="44" r="19" fill="#A8BFC7" />
      <Circle cx="70" cy="54" r="13" fill="#A8BFC7" />
      <Circle cx="42" cy="56" r="5" fill="#3C4A50" />
      <Circle cx="60" cy="56" r="5" fill="#3C4A50" />
      <Path d="M42,68 Q50,64 58,68" stroke="#3C4A50" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Path
        d="M74,30 C74,36 68,36 68,30 C68,26 74,20 74,20 C74,20 80,26 80,30 C80,36 74,36 74,30"
        fill="#8FC6E0"
        opacity={0.9}
      />
    </Svg>
  );
}

function Tired({ size }: IconProps) {
  // 疲惫：灰紫色下垂形状 + 半闭的眼睛
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M42,20 C56,26 68,40 65,56 C62,74 46,83 33,76 C21,70 20,55 27,44 C31,36 36,27 42,20 Z"
        fill="#A9A0B8"
      />
      <Line x1="36" y1="52" x2="46" y2="52" stroke="#4A4458" strokeWidth={3} strokeLinecap="round" />
      <Line x1="54" y1="52" x2="64" y2="52" stroke="#4A4458" strokeWidth={3} strokeLinecap="round" />
      <Path d="M42,66 Q50,63 58,66" stroke="#4A4458" strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function Sad({ size }: IconProps) {
  // 难过：浅蓝色水滴 + 哭泣的脸
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M50,18 C63,36 75,50 75,63 C75,77 64,87 50,87 C36,87 25,77 25,63 C25,50 37,36 50,18 Z"
        fill="#B8DCE8"
      />
      <Path d="M38,54 Q42,50 46,54" stroke="#2E5A6E" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M54,54 Q58,50 62,54" stroke="#2E5A6E" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M43,70 Q50,64 57,70" stroke="#2E5A6E" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path
        d="M60,58 C60,63 56,63 56,58 C56,55 60,50 60,50 C60,50 64,55 64,58 C64,63 60,63 60,58"
        fill="#7FB8D6"
      />
    </Svg>
  );
}

function Angry({ size }: IconProps) {
  // 烦躁：砖红色火焰 + 皱眉
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        d="M50,14 C56,26 48,30 53,40 C60,34 66,44 61,54 C68,48 72,60 65,70 C58,82 42,82 34,70 C27,60 31,48 38,54 C33,44 39,34 46,40 C41,30 44,26 50,14 Z"
        fill="#C98B7E"
      />
      <Line x1="38" y1="52" x2="46" y2="48" stroke="#5A2A20" strokeWidth={3} strokeLinecap="round" />
      <Line x1="62" y1="52" x2="54" y2="48" stroke="#5A2A20" strokeWidth={3} strokeLinecap="round" />
      <Circle cx="42" cy="58" r="3" fill="#5A2A20" />
      <Circle cx="58" cy="58" r="3" fill="#5A2A20" />
      <Line x1="43" y1="70" x2="57" y2="70" stroke="#5A2A20" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

const ICONS: Record<MoodId, (props: IconProps) => React.JSX.Element> = {
  great: Great,
  good: Good,
  anticipation: Anticipation,
  shy: Shy,
  okay: Okay,
  plain: Plain,
  anxious: Anxious,
  tired: Tired,
  sad: Sad,
  angry: Angry,
};
