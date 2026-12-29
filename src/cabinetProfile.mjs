export const OWNER_EMAIL = 'sydorgina1406@gmail.com';

const emailOf = user => String(user?.email || '').trim().toLowerCase();
const verified = user => !!user?.uid && !user.isAnonymous && user.emailVerified === true;

export function matchesSession(user, profile) {
  return !!profile && verified(user) && profile.authUid === user.uid && profile.email === emailOf(user);
}

// Право на второй вход хранится отдельно от списка, который редактируют на сайте.
// Оба входа используют исходную подписку, логин для комнаты и путь к личным данным.
export async function resolveProfile(user, read) {
  const email = emailOf(user);
  if (!verified(user) || !email || email.includes('/')) return null;
  let login = email;
  let profileUid = user.uid;
  let subscription = await read('subscribers', email);
  if (!subscription && email !== OWNER_EMAIL) {
    let link;
    try {
      link = await read('ownerAccess', 'secondary');
    } catch (error) {
      if (error.code === 'permission-denied') return null;
      throw error;
    }
    if (link?.email !== email || typeof link.profileUid !== 'string' ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(link.profileUid)) return null;
    login = OWNER_EMAIL;
    profileUid = link.profileUid;
    subscription = await read('subscribers', login);
  }
  const until = Date.parse(String(subscription?.until || '').trim());
  if (!until || Date.now() >= until + 86400000) return null;
  return {
    authUid: user.uid, email, profileUid, login, owner: login === OWNER_EMAIL,
    name: String(subscription.name || '').trim() || 'коллега'
  };
}
