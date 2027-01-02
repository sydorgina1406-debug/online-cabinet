import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { readCard } from '../server/readCard.mjs';
import { resolveProfile } from '../src/cabinetProfile.mjs';
import { firebaseConfig, appId } from '../src/firebaseConfig.mjs';
import { authorFile, CARD_COUNT } from '../src/authorDeck.mjs';

const database = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/artifacts/${appId}`;
const minute = 60000;

async function psychologist(idToken) {
  // Firebase проверяет токен. Подписку и привязку второго адреса читаем с правами вошедшего.
  const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + firebaseConfig.apiKey, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) return null;
  const account = (await response.json()).users?.[0];
  if (!account?.emailVerified || account.disabled) return null;
  const read = async (group, id) => {
    const doc = await fetch(`${database}/${group}/${encodeURIComponent(id)}`, {
      headers: { Authorization: 'Bearer ' + idToken }, signal: AbortSignal.timeout(8000)
    });
    if (doc.status === 404 || doc.status === 403) return null;
    if (!doc.ok) throw new Error('Subscription check unavailable');
    const { fields } = await doc.json();
    return { until: fields?.until?.stringValue, email: fields?.email?.stringValue, profileUid: fields?.profileUid?.stringValue };
  };
  return resolveProfile({ uid: account.localId, email: account.email, emailVerified: true }, read);
}

function signature(key, message) {
  const signingKey = hkdfSync('sha256', key, '', 'otvet/access/v1', 32);
  return createHmac('sha256', signingKey).update(message).digest();
}

function issue(key, payload) {
  const message = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return message + '.' + signature(key, message).toString('base64url');
}

function verify(key, ticket) {
  if (typeof ticket !== 'string' || ticket.length > 1500) return null;
  const [message, mac, ...extra] = ticket.split('.');
  if (!message || !mac || extra.length) return null;
  const bytes = Buffer.from(mac, 'base64url');
  if (bytes.length !== 32 || !timingSafeEqual(bytes, signature(key, message))) return null;
  const access = JSON.parse(Buffer.from(message, 'base64url'));
  return access.until > Date.now() ? access : null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.method !== 'POST') return res.status(405).end();
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return res.status(401).end();
  let body;
  try { body = req.body; } catch { return res.status(400).end(); }
  const { action, room, card, small, drawn, thumbnails } = body || {};
  if (typeof room !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(room)) return res.status(400).end();
  const key = Buffer.from(process.env.AUTHOR_DECK_KEY || '', 'base64');
  if (key.length !== 32) return res.status(503).end();
  try {
    if (action === 'login') {
      const profile = await psychologist(token);
      if (!profile) return res.status(403).end();
      const ticket = issue(key, { host: true, room, until: Date.now() + 15 * minute });
      let library = null;
      if (profile.owner && process.env.OWNER_LIBRARY) {
        try { library = JSON.parse(process.env.OWNER_LIBRARY.trim().replace(/^'|'$/g, '')); }
        catch { console.warn('Проверьте формат OWNER_LIBRARY'); }
      }
      return res.status(200).json({ ticket, library });
    }
    const access = verify(key, token);
    if (!access || access.room !== room) return res.status(403).end();
    if (action === 'share' && access.host) {
      if (!Array.isArray(drawn) || drawn.length > CARD_COUNT ||
          drawn.some(n => typeof n !== 'string' || !authorFile('otvet/' + n))) {
        return res.status(400).end();
      }
      const until = Math.min(access.until, Date.now() + 5 * minute);
      return res.status(200).json({ ticket: issue(key, { room, until, drawn, thumbnails: thumbnails === true }) });
    }
    if (action !== 'image' || typeof card !== 'string' || !authorFile('otvet/' + card)) return res.status(400).end();
    if (!access.host && card !== 'back' && !access.drawn.includes(card) && !(small === true && access.thumbnails)) {
      return res.status(403).end();
    }
    const image = await readCard(key, card + (small === true ? '-small' : ''));
    res.setHeader('Content-Type', 'image/webp');
    return res.status(200).end(image);
  } catch {
    return res.status(503).end();
  }
}
