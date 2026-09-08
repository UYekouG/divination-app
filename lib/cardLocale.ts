import type { TarotCard } from './types';

export function localizedCardName(card: TarotCard, language: string): string {
  return language === 'en' ? card.name_en : card.name_zh;
}

export function localizedCardMeaning(card: TarotCard, isReversed: boolean, language: string): string {
  if (language === 'en') {
    return isReversed ? card.reversed_meaning_en : card.upright_meaning_en;
  }
  return isReversed ? card.reversed_meaning_zh : card.upright_meaning_zh;
}
