import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER_EMAIL, resolveProfile, matchesSession } from '../src/cabinetProfile.mjs';

const secondary = 'second@example.test';
const user = (email, uid = 'guest') => ({ uid, email, emailVerified: true, isAnonymous: false });
const active = { name: 'Мастер', until: '2099-12-31' };
const link = { email: secondary, profileUid: 'original' };
const owner = user(OWNER_EMAIL, 'original');
const second = user(secondary);
const read = (accounts = { [OWNER_EMAIL]: active }, binding = link) =>
  async (kind, key) => kind === 'subscribers' ? accounts[key] : key === 'secondary' ? binding : null;

test('Оба подтверждённых входа используют исходные колоды, имя, комнату и управление', async () => {
  for (const login of [owner, second, user(secondary.toUpperCase())]) {
    const profile = await resolveProfile(login, read());
    assert.equal(profile.profileUid, owner.uid);
    assert.equal(profile.login, OWNER_EMAIL);
    assert.equal(profile.name, active.name);
    assert.equal(profile.owner, true);
    assert.equal(matchesSession(login, profile), true);
  }
});

test('Основной вход не зависит от настройки второго адреса', async () => {
  const profile = await resolveProfile(owner, async (kind, id) => {
    assert.equal(kind, 'subscribers');
    assert.equal(id, OWNER_EMAIL);
    return active;
  });
  assert.equal(profile.profileUid, 'original');
});

test('Обычный психолог видит только свой профиль, поля подписки не дают права владельца', async () => {
  const email = 'reader@example.test';
  const p = await resolveProfile(user(email), read({[email]: { ...active, owner: true, profileUid: 'original' }}));
  assert.equal(p.owner, false);
  assert.equal(p.login, email);
  assert.equal(p.profileUid, 'guest');
});

test('Нет доступа при несовпадении почты, неподтверждённом адресе, выходе или смене аккаунта', async () => {
  const p = await resolveProfile(second, read());
  for (const login of [null, { ...second, isAnonymous: true }, { ...second, emailVerified: false },
    { ...owner, emailVerified: false }, user('other@example.test')]) {
    assert.equal(await resolveProfile(login, read()), null);
    assert.equal(matchesSession(login, p), false);
  }
  assert.equal(matchesSession(user(secondary, 'another'), p), false);
});

test('Нет доступа без привязки, с ошибочным идентификатором или при истекшей подписке Gmail', async () => {
  for (const binding of [null, {}, { ...link, profileUid: 'a/b' }, { ...link, profileUid: '' }]) {
    assert.equal(await resolveProfile(second, read(undefined, binding)), null);
  }
  for (const accounts of [{}, { [OWNER_EMAIL]: { until: '2000-01-01' } }]) {
    assert.equal(await resolveProfile(second, read(accounts)), null);
  }
});

test('Отказ в чтении привязки не даёт прав, сбой сети отличим от отказа', async () => {
  const fail = code => async kind => {
    if (kind === 'ownerAccess') throw Object.assign(new Error(code), { code });
    return null;
  };
  assert.equal(await resolveProfile(second, fail('permission-denied')), null);
  await assert.rejects(resolveProfile(second, fail('unavailable')), /unavailable/);
});
