import { StyleSheet, TextInput, View } from 'react-native';

import type { PaperStyle } from '../../lib/paperStyles';
import { colors } from '../../lib/theme';
import { PaperStrip } from './PaperShapes';

// 放大版纸条的长宽比——比选纸时的细长比例矮一些，好留出能写字的宽度
const WRITE_ASPECT = 3.1;

type Props = {
  style: PaperStyle;
  width: number;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
};

// 直接在选好的这张纸上写字，而不是另外弹一个输入框出来
export function PaperCanvas({ style, width, value, onChangeText, placeholder }: Props) {
  const height = width * WRITE_ASPECT;
  return (
    <View style={{ width, height }}>
      <PaperStrip style={style} width={width} height={height} />
      <TextInput
        style={[StyleSheet.absoluteFill, styles.input, { paddingHorizontal: width * 0.16, paddingVertical: height * 0.08 }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(74,68,88,0.4)"
        multiline
        autoFocus
        textAlign="center"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    fontSize: 18,
    lineHeight: 27,
    color: colors.textPrimary,
    textAlignVertical: 'center',
  },
});
