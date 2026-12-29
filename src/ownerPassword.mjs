import { OWNER_EMAIL, matchesSession } from './cabinetProfile.mjs';

export const OWNER_LOGIN = 'yulia';

export const canSetOwnerPassword = (user, profile) =>
  matchesSession(user, profile) && profile.owner && profile.email === OWNER_EMAIL &&
  profile.profileUid === user.uid;

export async function loginOwner(login, password, authenticate, enter) {
  if (String(login).trim().toLowerCase() !== OWNER_LOGIN || !password) return false;
  const { user } = await authenticate(OWNER_EMAIL, password);
  if (!user || user.isAnonymous || !user.emailVerified ||
      user.email?.toLowerCase() !== OWNER_EMAIL) return false;
  return enter(user);
}

export function passwordError(error, setting) {
  switch (error?.code) {
    case 'auth/too-many-requests': return 'Много попыток входа. Попробуйте позже.';
    case 'auth/network-request-failed': return 'Нет связи с сервером. Проверьте интернет.';
    case 'auth/requires-recent-login':
    case 'auth/user-token-expired':
      return 'Для смены пароля нужно заново подтвердить основной аккаунт Google.';
    case 'auth/popup-blocked': return 'Браузер заблокировал окно Google. Разрешите всплывающие окна для кабинета и повторите попытку.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request': return 'Подтверждение в Google не завершено. Пароль не изменён.';
    case 'auth/user-mismatch': return 'Выберите основной аккаунт Google, с которым связан кабинет.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Firebase не принял пароль. Выберите более длинный пароль с буквами и цифрами.';
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/invalid-email':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Проверьте логин и пароль.';
    default: return setting ? 'Не удалось сохранить пароль. Попробуйте ещё раз.' :
      'Не удалось открыть кабинет. Проверьте соединение и повторите вход.';
  }
}
