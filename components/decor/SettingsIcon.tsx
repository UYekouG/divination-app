import { Image } from 'react-native';

type Props = {
  size?: number;
  color?: string;
};

// 用户提供的线性齿轮图标素材（assets/icons-raw.png 切出），单色线稿 + 透明底，
// 靠 tintColor 跟随传入颜色变化，不再手绘 SVG
export function SettingsIcon({ size = 20, color }: Props) {
  return (
    <Image
      source={require('../../assets/icons/icon-settings.png')}
      style={{ width: size, height: size, tintColor: color }}
      resizeMode="contain"
    />
  );
}
