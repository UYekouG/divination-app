import { Image, StyleSheet, Text, View } from 'react-native';

import { getTarotImage } from '../lib/tarotImages';
import { colors, fonts } from '../lib/theme';

type Props = {
  cardId: string;
  cardName: string;
  isReversed?: boolean;
};

export function TarotCardImage({ cardId, cardName, isReversed }: Props) {
  const source = getTarotImage(cardId);

  return (
    <View style={styles.frame}>
      <View style={styles.imageWrapper}>
        {source ? (
          <Image
            source={source}
            style={[styles.image, isReversed && styles.imageReversed]}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>{cardName}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 0.72,
    backgroundColor: colors.cardFrame,
    borderRadius: 20,
    padding: 8,
  },
  imageWrapper: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.imagePlaceholder,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageReversed: {
    transform: [{ rotate: '180deg' }],
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  placeholderText: {
    fontSize: 18,
    fontFamily: fonts.decorative,
    color: colors.primaryDark,
    textAlign: 'center',
  },
});
