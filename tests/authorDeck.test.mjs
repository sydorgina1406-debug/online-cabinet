import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { AUTHOR_ID, authorDeck, authorFile, canEditDeck, hiddenInLibrary, libraryDecks, guestSelection } from '../src/authorDeck.mjs';
import { OWNER_EMAIL } from '../src/cabinetProfile.mjs';
import handler from '../api/author-deck.mjs';

test('Восстановление с пустой библиотекой, избранное и личные колоды', () => {
  const personal = { id: 'my', name: authorDeck.name };
  const old = [{ id: 'old', isPlatformDeck: true }, { id: 'drive', isBaseDeck: true }];
  assert.deepEqual(libraryDecks([], old, false), [authorDeck]);
  assert.deepEqual(libraryDecks([personal], old, true), [authorDeck, ...old, personal]);
  assert.deepEqual(libraryDecks([{ id: AUTHOR_ID }, personal], old, false), [authorDeck, personal]);
  assert.equal(canEditDeck({ id: AUTHOR_ID }), false);
  assert.equal(canEditDeck(authorDeck), false);
  assert.equal(canEditDeck(personal), true);
  assert.equal(hiddenInLibrary(authorDeck, [AUTHOR_ID]), false);
  assert.equal(hiddenInLibrary(personal, [personal.id]), true);
});

test('70 лиц и отдельная рубашка, две зашифрованные версии каждой, без дополнительных файлов', async () => {
  assert.equal(authorDeck.cards.length, 70);
  assert.equal(authorFile(authorDeck.backImage), 'back');
  assert.equal(authorFile(authorDeck.cards[6]), '07');
  assert.equal(authorFile('otvet/07б'), null);
  const names = [authorDeck.backImage, ...authorDeck.cards].flatMap(src => {
    const file = authorFile(src);
    return [file + '.bin', file + '-small.bin'];
  });
  assert.equal(new Set(names).size, 142);
  assert.deepEqual((await readdir('protected/otvet')).sort(), names.sort());
  for (const name of names) {
    const data = await readFile('protected/otvet/' + name);
    assert.ok(data.length > 28);
    assert.notEqual(data.toString('ascii', 0, 4), 'RIFF');
  }
  assert.deepEqual((await readdir('public')).filter(name => ['anibi','portrety','decks.json','otvet'].includes(name)), []);
});

test('Клиент видит рубашку, открытые миниатюры и вытянутые карты, включая смену колоды', () => {
  const table = [{ type: 'card', img: 'otvet/01' }, { type: 'field', img: 'otvet/02' }, { type: 'card', img: 'other' }];
  assert.equal(guestSelection(null, true, []), null);
  assert.deepEqual(guestSelection(authorDeck, false, []), { thumbnails: false, drawn: [] });
  assert.deepEqual(guestSelection(authorDeck, true, table), { thumbnails: true, drawn: ['01'] });
  assert.deepEqual(guestSelection({ id: 'other' }, true, table), { thumbnails: false, drawn: ['01'] });
});

const room = 'room_test';
async function call(action, token, body = {}, method = 'POST') {
  const headers = token ? { authorization: 'Bearer ' + token } : {};
  const res = {
    headers: {}, setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; }, end(data) { this.data = data; }
  };
  await handler({ method, headers, body: { action, room, ...body } }, res);
  assert.match(res.headers['Cache-Control'], /no-store/);
  return res;
}

test('Сервер отклоняет открытый запрос и просроченную подписку, разделяет права, комнату и срок показа', async t => {
  process.env.AUTHOR_DECK_KEY ||= randomBytes(32).toString('base64');
  process.env.OWNER_LIBRARY = JSON.stringify({ archive: 'example' });
  let email = 'reader@example.test', until = '2000-01-01', verified = true;
  t.mock.method(globalThis, 'fetch', async url => url.includes('accounts:lookup')
    ? Response.json({ users: [{ localId: 'user', email, emailVerified: verified }] })
    : Response.json({ fields: { until: { stringValue: until } } }));
  assert.equal((await call('image', null, { card: '01' }, 'GET')).code, 405);
  assert.equal((await call('image')).code, 401);
  assert.equal((await call('login', 'test')).code, 403);
  until = '2099-12-31';
  verified = false;
  assert.equal((await call('login', 'test')).code, 403);
  verified = true;
  const host = (await call('login', 'test')).data;
  assert.equal(host.library, null);
  email = OWNER_EMAIL;
  assert.deepEqual((await call('login', 'test')).data.library, { archive: 'example' });
  const guest = (await call('share', host.ticket, { thumbnails: true, drawn: ['07'] })).data;
  assert.equal((await call('share', guest.ticket, { drawn: ['01'] })).code, 400);
  assert.equal((await call('image', guest.ticket, { card: '01' })).code, 403);
  assert.equal((await call('image', guest.ticket, { card: '07', room: 'room_two' })).code, 403);
  assert.equal((await call('image', 'x' + guest.ticket, { card: '07' })).code, 403);
  assert.equal((await call('image', host.ticket, { card: '../other' })).code, 400);
  if (process.env.CHECK_DECK_FILES === 'yes') {
    for (const src of [...authorDeck.cards, authorDeck.backImage]) {
      const card = authorFile(src);
      for (const small of [true, false]) {
        const res = await call('image', small || card === '07' || card === 'back' ? guest.ticket : host.ticket, { card, small });
        assert.equal(res.code, 200);
        assert.equal(res.data.toString('ascii', 8, 12), 'WEBP');
      }
    }
  }
  const clock = Date.now();
  t.mock.method(Date, 'now', () => clock + 301000);
  assert.equal((await call('image', guest.ticket, { card: '07' })).code, 403);
});
