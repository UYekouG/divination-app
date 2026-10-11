import { Image } from 'react-native';

type Props = {
  color: string;
  focused?: boolean;
  size?: number;
};

// 底部托盘三个图标：用户提供的线性图标素材（assets/icons-raw.png 切出），
// 单色线稿 + 透明底，靠 tintColor 跟随选中态变色，不再手绘 SVG
export function SunIcon({ color, size = 24 }: Props) {
  return (
    <Image
      source={require('../../assets/icons/icon-today.png')}
      style={{ width: size, height: size, tintColor: color }}
      resizeMode="contain"
    />
  );
}

export function CardsIcon({ color, size = 24 }: Props) {
  return (
    <Image
      source={require('../../assets/icons/icon-tarot.png')}
      style={{ width: size, height: size, tintColor: color }}
      resizeMode="contain"
    />
  );
}

export function JarIcon({ color, size = 24 }: Props) {
  return (
    <Image
      source={require('../../assets/icons/icon-seal.png')}
      style={{ width: size, height: size, tintColor: color }}
      resizeMode="contain"
    />
  );
}
