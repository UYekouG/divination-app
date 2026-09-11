import { createAudioPlayer } from 'expo-audio';

import type { CardSuit } from './cardSuit';

const suitSounds: Record<CardSuit, number> = {
  wands: require('../assets/sounds/wands.wav'),
  cups: require('../assets/sounds/cups.wav'),
  swords: require('../assets/sounds/swords.wav'),
  pentacles: require('../assets/sounds/pentacles.wav'),
  major: require('../assets/sounds/major.wav'),
};

// 翻牌揭晓瞬间播放对应花色的音效；播放器用完即弃，避免占用系统音频资源
export function playSuitSound(suit: CardSuit) {
  try {
    const player = createAudioPlayer(suitSounds[suit]);
    const remove = () => {
      try {
        player.remove();
      } catch {
        // 已经被移除就忽略
      }
    };
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) remove();
    });
    player.play();
  } catch {
    // 音效播放失败不应该打断占卜流程
  }
}
