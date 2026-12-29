import React, { useState } from 'react';
import { OWNER_LOGIN, passwordError } from './ownerPassword.mjs';

export default function OwnerPasswordForm({ colors, setting = false, onSubmit, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const inputStyle = { color: colors.ink, borderColor: colors.plum + '60' };
  const inputClass = 'w-full text-base rounded-2xl border-2 px-4 py-3 bg-white focus:outline-offset-2';
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const { username, password, confirmation } = form.elements;
    if (setting && password.value !== confirmation.value) {
      setMessage('Пароли не совпадают.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (!await onSubmit(username.value, password.value)) setMessage('Проверьте логин и пароль.');
    } catch (error) {
      setMessage(passwordError(error, setting));
    } finally {
      password.value = '';
      if (confirmation) confirmation.value = '';
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-3 text-left" style={{ color: colors.ink }}>
      <h2 className="text-xl font-black text-center">{setting ? 'Пароль для входа' : 'Вход по паролю'}</h2>
      <label className="block text-sm font-bold">
        <span className="block mb-1">Логин</span>
        <input name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
          required readOnly={setting} defaultValue={setting ? OWNER_LOGIN : ''} style={inputStyle} className={inputClass} />
      </label>
      <label className="block text-sm font-bold">
        <span className="block mb-1">{setting ? 'Новый пароль' : 'Пароль'}</span>
        <input name="password" type="password" autoComplete={setting ? 'new-password' : 'current-password'}
          required minLength={setting ? 6 : undefined} style={inputStyle} className={inputClass} />
      </label>
      {setting && <label className="block text-sm font-bold">
        <span className="block mb-1">Повторите пароль</span>
        <input name="confirmation" type="password" autoComplete="new-password" required style={inputStyle} className={inputClass} />
      </label>}
      {setting && <p className="text-xs leading-relaxed">Подтвердите основной аккаунт во всплывающем окне Google. Для обычного входа достаточно логина и пароля.</p>}
      {message && <p role="alert" className="text-sm font-bold" style={{ color: '#A52B22' }}>{message}</p>}
      <button type="submit" disabled={busy} className="w-full font-black py-4 rounded-2xl text-sm text-white disabled:opacity-60"
        style={{backgroundColor: colors.forest}}>{busy ? 'Проверка…' : (setting ? 'Подтвердить в Google и сохранить' : 'Войти')}</button>
      <button type="button" disabled={busy} className="w-full text-center font-bold text-sm py-2"
        style={{color: colors.plum}} onClick={onCancel}>{setting ? 'Отмена' : 'Назад'}</button>
    </form>
  );
}
