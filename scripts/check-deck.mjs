import { authorDeck, authorFile } from '../src/authorDeck.mjs';
import { readCard } from '../server/readCard.mjs';

// В Production ошибочный ключ должен остановить сборку до замены рабочего сайта.
if (process.env.VERCEL_ENV === 'production' || process.env.AUTHOR_DECK_KEY) {
  const key = Buffer.from(process.env.AUTHOR_DECK_KEY || '', 'base64');
  if (key.length !== 32) throw new Error('В Production не настроен AUTHOR_DECK_KEY');
  for (const src of [authorDeck.backImage, ...authorDeck.cards]) {
    for (const suffix of ['', '-small']) {
      const file = authorFile(src) + suffix;
      const image = await readCard(key, file);
      if (image.toString('ascii', 8, 12) !== 'WEBP') throw new Error('Не удалось проверить ' + file);
    }
  }
  console.log('Проверены 70 карт, рубашка и миниатюры');
}
