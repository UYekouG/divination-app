import { StyleSheet, TextInput, View } from 'react-native';

import type { PaperStyle } from '../../lib/paperStyles';
import { colors, shadows } from '../../lib/theme';
import { PaperStrip } from './PaperShapes';

// 横向长纸带的高度：兼顾输入体验，比真实比例的纸带厚一些
const STRIP_HEIGHT = 56;
// 一句话/一个心愿的长度上限，不做成长段文字输入
const MAX_LENGTH = 24;

type Props = {
  style: PaperStyle;
  width: number;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
};

// 同一种花色每次写字时倾斜角度都一样（不是每次渲染都随机），
// 像"这张纸本来就带着一点随手放下的歪斜"，而不是抖动特效
function tiltForStyle(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ((h % 240) / 10 - 12) / 10; // 大约 -1.2deg ~ 1.2deg
}

// 直接在撕下来的这条纸带上写字，而不是另外弹一个输入框出来——
// 横向长条，一句话、一个心愿的长度就好，不是一段长文字
export function PaperCanvas({ style, width, value, onChangeText, placeholder }: Props) {
  const height = STRIP_HEIGHT;
  const tilt = tiltForStyle(style.id);
  return (
    <View style={[{ width, height, transform: [{ rotate: `${tilt}deg` }] }, shadows.soft]}>
      <PaperStrip style={style} width={width} height={height} />
      <TextInput
        style={[StyleSheet.absoluteFill, styles.input, { paddingHorizontal: width * 0.08 }, webNoOutline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(75,68,92,0.4)"
        maxLength={MAX_LENGTH}
        autoFocus
        textAlign="center"
      />
    </View>
  );
}

// Web 端 TextInput 会渲染成真正的 <textarea>/<input>，聚焦时浏览器会加一圈系统默认的
// focus 描边（颜色跟系统/浏览器有关，常见是醒目的橙色/蓝色）——这一圈不是我们
// 自己画的样式，但看起来很像"表单选中态"，跟"这是一条纸带不是输入框"的诉求正好相反，
// 所以显式关掉它
const webNoOutline = { outlineStyle: 'none' } as unknown as { outlineWidth: number };

const styles = StyleSheet.create({
  input: {
    fontSize: 16,
    color: colors.textPrimary,
    textAlignVertical: 'center',
  },
});
