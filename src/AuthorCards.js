import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authorFile, guestSelection } from './authorDeck.mjs';

export const CardAccess = createContext(null);

async function request(token, body) {
  const response = await fetch('/api/author-deck', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body), signal: AbortSignal.timeout(20000), redirect: 'error'
  });
  if (!response.ok) throw Object.assign(new Error('Нет доступа к колоде'), { status: response.status });
  return response;
}

// Временные адреса карт существуют только в памяти этой вкладки.
function imageCache() {
  const pending = new Map();
  const ready = new Map();
  let closed = false;
  return {
    load(ticket, room, card, small) {
      const file = card + (small ? '-small' : '');
      if (ready.has(file)) return Promise.resolve(ready.get(file));
      const key = ticket + '/' + file;
      if (!pending.has(key)) {
        const promise = request(ticket, { action: 'image', room, card, small })
          .then(res => res.blob()).then(blob => {
            if (closed) return null;
            if (!ready.has(file)) ready.set(file, URL.createObjectURL(blob));
            return ready.get(file);
          }).finally(() => pending.delete(key));
        pending.set(key, promise);
      }
      return pending.get(key);
    },
    clear() {
      closed = true;
      ready.forEach(url => URL.revokeObjectURL(url));
      ready.clear();
      pending.clear();
    }
  };
}

export function useCardAccess({ user, host, room, guest, active, open, table, publish }) {
  const [session, setSession] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!room || !host || !user) { setSession(null); return; }
    let stopped = false, timer;
    const login = async () => {
      try {
        const res = await request(await user.getIdToken(), { action: 'login', room });
        const data = await res.json();
        if (!stopped) {
          setSession({ ...data, host, room, until: Date.now() + 14 * 60000 });
          timer = setTimeout(login, 9 * 60000);
        }
      } catch (error) {
        if (!stopped) {
          setSession(old => old?.host === host && old.room === room && old.until > Date.now() &&
            ![401, 403].includes(error.status) ? old : { host, room, failed: true });
          timer = setTimeout(login, 30000);
        }
      }
    };
    const resume = () => { clearTimeout(timer); login(); };
    window.addEventListener('online', resume);
    login();
    return () => { stopped = true; clearTimeout(timer); window.removeEventListener('online', resume); };
  }, [room, host, user, attempt]);

  const current = host && host === session?.host && room === session?.room ? session : null;
  const hostTicket = current?.ticket;
  const selection = hostTicket && JSON.stringify(guestSelection(active, open, table));
  const [shareError, setShareError] = useState(false);
  useEffect(() => {
    if (!hostTicket) return;
    let stopped = false, timer;
    const options = JSON.parse(selection);
    const share = async () => {
      try {
        const data = options ? await (await request(hostTicket, { action: 'share', room, ...options })).json() : null;
        if (stopped) return;
        await publish(room, data ? { ...data, ...options } : null);
        if (!stopped) {
          setShareError(false);
          if (options) timer = setTimeout(share, 3 * 60000);
        }
      } catch {
        if (!stopped) {
          setShareError(true);
          timer = setTimeout(share, 10000);
        }
      }
    };
    share();
    return () => { stopped = true; clearTimeout(timer); };
  }, [room, hostTicket, selection, publish]);

  const ticket = host ? hostTicket : guest?.room === room && guest.ticket;
  const connected = !!ticket;
  const cache = useMemo(imageCache, [host, room, connected]);
  useEffect(() => () => cache.clear(), [cache]);
  const thumbnails = guest?.thumbnails === true;
  const drawn = Array.isArray(guest?.drawn) ? guest.drawn.join(',') : '';
  const access = useMemo(() => ticket ? {
    allowed: (src, small) => !!host || authorFile(src) === 'back' ||
      (small && thumbnails) || drawn.split(',').includes(authorFile(src)),
    image: (src, small = false) => cache.load(ticket, room, authorFile(src), small)
  } : null, [cache, ticket, room, host, thumbnails, drawn]);
  return { access, library: current?.library, failed: current?.failed, shareError, retry: () => retry(n => n + 1) };
}

function ProtectedImage({ src, small, ...props }) {
  const access = useContext(CardAccess);
  const [result, setResult] = useState(null);
  const allowed = access?.allowed(src, small);
  useEffect(() => {
    if (!allowed) return;
    let stopped = false, timer, retries = 0;
    const load = () => access.image(src, small)
      .then(url => { if (!stopped && url) setResult({ src, url }); })
      .catch(error => {
        if (stopped) return;
        if (retries++ < 2 && error.status !== 403) timer = setTimeout(load, 1500 * retries);
        else setResult({ src, failed: true });
      });
    load();
    return () => { stopped = true; clearTimeout(timer); };
  }, [src, small, access, allowed]);
  if (!allowed || !result || result.src !== src) return <span className={props.className} aria-label="Загрузка карты" />;
  if (result.failed) return <span className="text-xs">Карта недоступна</span>;
  return <img {...props} src={result.url} alt={props.alt || ''} />;
}

export function CardImage({ src, small = false, ...props }) {
  if (authorFile(src)) return <ProtectedImage {...props} src={src} small={small} />;
  return <img {...props} src={src} alt={props.alt || ''} />;
}
