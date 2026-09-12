import Svg, { Circle, Path, Polygon } from 'react-native-svg';

// 这一组小图形复用牌背/App 图标同一套月亮+星芒+云朵语言，
// 用来给原本纯色的区域点缀一点氛围，而不是引入一套新的视觉语言

type ShapeProps = {
  size?: number;
  color?: string;
  opacity?: number;
};

export function Sparkle({ size = 24, color = '#B3A0D9', opacity = 1 }: ShapeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={opacity}>
      <Polygon points="12,1 15,9 23,12 15,15 12,23 9,15 1,12 9,9" fill={color} />
    </Svg>
  );
}

export function MoonCrescent({ size = 24, color = '#B3A0D9', opacity = 1 }: ShapeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={opacity}>
      <Path d="M15.5 2.5a10 10 0 1 0 0 19 11.5 11.5 0 0 1 0-19Z" fill={color} />
    </Svg>
  );
}

export function CloudPuff({ size = 24, color = '#B3A0D9', opacity = 1 }: ShapeProps) {
  return (
    <Svg width={size} height={(size * 15) / 24} viewBox="0 0 24 15" opacity={opacity}>
      <Circle cx="6.5" cy="9.5" r="5.5" fill={color} />
      <Circle cx="13" cy="6.5" r="6.5" fill={color} />
      <Circle cx="18.5" cy="10" r="4.5" fill={color} />
    </Svg>
  );
}

export function DiamondDot({ size = 10, color = '#B3A0D9', opacity = 1 }: ShapeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10" opacity={opacity}>
      <Polygon points="5,0 10,5 5,10 0,5" fill={color} />
    </Svg>
  );
}
