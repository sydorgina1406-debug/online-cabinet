export const AUTHOR_ID = 'platform_otvet';
export const CARD_COUNT = 70;
const prefix = 'otvet/';
export const authorDeck = {
  id: AUTHOR_ID,
  name: 'Ответ, который ты ищешь',
  isPlatformDeck: true,
  backImage: prefix + 'back',
  cards: Array.from({ length: CARD_COUNT }, (_, i) => prefix + String(i + 1).padStart(2, '0'))
};

// В комнату и резервную копию доски идут только идентификаторы изображений.
const files = new Set([authorDeck.backImage, ...authorDeck.cards]);
export const authorFile = src => files.has(src) ? src.slice(prefix.length) : null;
export const isAuthorDeck = item => item?.id === AUTHOR_ID;
export const canEditDeck = item => !isAuthorDeck(item) && !item.isPlatformDeck && !item.isBaseDeck;
export const hiddenInLibrary = (item, hidden) => !isAuthorDeck(item) && hidden.includes(item.id);

export function libraryDecks(personal, ownerDecks, owner) {
  return [authorDeck, ...[...(owner ? ownerDecks : []), ...personal].filter(item => !isAuthorDeck(item))];
}

export function guestSelection(active, open, table) {
  const drawn = [...new Set(table.filter(item => item.type === 'card')
    .map(item => authorFile(item.img)).filter(card => card && card !== 'back'))].sort();
  if (!isAuthorDeck(active) && !drawn.length) return null;
  return { thumbnails: isAuthorDeck(active) && !!open, drawn };
}
