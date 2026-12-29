import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER_EMAIL, resolveProfile } from '../src/cabinetProfile.mjs';
import { canSetOwnerPassword, loginOwner, passwordError } from '../src/ownerPassword.mjs';

const user = {uid: 'initial-id', email: OWNER_EMAIL, emailVerified: true, isAnonymous: false};
const ok = {name: 'Owner', until: '2099-12-31'};
const unexpected = () => assert.fail('Unexpected call');
const fake = 'only-for-test';

test('Вход по логину передаёт пароль службе входа, затем проверяет исходный профиль', async () => {
  const profile = await loginOwner(' Yulia ', fake, async (email, value) => {
    assert.equal(email, OWNER_EMAIL);
    assert.equal(value, fake);
    return {user};
  }, u => resolveProfile(u, async () => ok));
  assert.equal(profile.owner, true);
  assert.equal(profile.profileUid, user.uid);
  assert.ok(canSetOwnerPassword(user, profile));
});

test('Ошибки логина и пароля не открывают стол', async () => {
  assert.equal(await loginOwner('unknown', fake, unexpected, unexpected), false);
  assert.equal(await loginOwner('yulia', '', unexpected, unexpected), false);
  await assert.rejects(loginOwner('yulia', fake, async () => {
    throw new Error('Rejected');
  }, unexpected), /Rejected/);
});

test('Доступ запрещён неподтверждённым, анонимным и прочим аккаунтам', async () => {
  for (const other of [null, {...user, emailVerified:false}, {...user, isAnonymous:true},
      {...user, email:'other@example.test'}]) {
    assert.equal(await loginOwner('yulia', fake, async () => ({user: other}), unexpected), false);
  }
  assert.equal(await loginOwner('yulia', fake, async () => ({user}), async () => false), false);
});

test('Изменение пароля доступно только основному входу, без ошибок в тексте формы', async () => {
  const profile = await resolveProfile(user, async () => ok);
  const alias = {...user, uid: 'another-id', email:'another@example.test'};
  assert.equal(canSetOwnerPassword(alias, {...profile, email:alias.email, authUid:alias.uid}), false);
  assert.equal(canSetOwnerPassword(user, {...profile, owner:false}), false);
  assert.equal(canSetOwnerPassword(null, profile), false);
  assert.match(passwordError({code:'auth/requires-recent-login'}, true), /заново/);
  assert.doesNotMatch(passwordError({code:'auth/wrong-password', message:fake}), new RegExp(fake));
});
