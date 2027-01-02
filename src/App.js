import React, { useState, useEffect, useRef } from 'react';
import { appId, firebaseConfig } from './firebaseConfig.mjs';
import { authorFile, canEditDeck, hiddenInLibrary, isAuthorDeck, libraryDecks } from './authorDeck.mjs';
import { CardAccess, CardImage, useCardAccess } from './AuthorCards';
import NoteActions from './NoteActions';
import OwnerPasswordForm from './OwnerPasswordForm';
import { canSetOwnerPassword, loginOwner } from './ownerPassword.mjs';
import { OWNER_EMAIL as ПОЧТА_ВЛАДЕЛИЦЫ, resolveProfile, matchesSession } from './cabinetProfile.mjs';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, doc, onSnapshot, setDoc, getDoc, getDocFromServer,
  updateDoc, collection, deleteDoc, addDoc, writeBatch, arrayUnion, getDocs
} from 'firebase/firestore';
import {
  getAuth, signInAnonymously, onAuthStateChanged, onIdTokenChanged, signOut,
  sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink,
  signInWithCredential, linkWithCredential, EmailAuthProvider,
  signInWithEmailAndPassword, updatePassword, GoogleAuthProvider, reauthenticateWithPopup
} from 'firebase/auth';
import {
  getStorage, ref as storageRef, uploadString, getDownloadURL
} from 'firebase/storage';
import {
  Plus, Layers, RotateCw, RotateCcw, Trash2, Maximize2, Minimize2, X, ChevronUp, ChevronDown,
  FolderOpen, LayoutGrid, Move, Cloud, Copy, CheckCircle,
  Users, LogOut, AlertCircle, ExternalLink, Image as ImageIcon,
  Volume2, VolumeX, ArrowUp, ArrowUpToLine, MousePointer2, UserCircle, UserPlus,
  Key, Edit2, Loader2, RefreshCw, Link as LinkIcon, FileJson, MoreHorizontal,
  Eye, Lock, Unlock, Type, Gamepad2, Timer, TimerOff, Undo2, MessageCircle,
  Camera, Crosshair, UploadCloud, Video, HelpCircle, EyeOff, Dices, UserMinus, BookOpen, Mic,
  Bold, Italic, Underline, Strikethrough, List, MonitorPlay, Search, Star
} from 'lucide-react';

const DRIVE_API_KEY = "AIzaSyDXSTiw-Sd2jZve2Yv7bnbVRIAYcPre3N4";

const BOARD_SIZE = 3000;
const MIN_BOARD_SCALE = 0.35;
const MAX_BOARD_SCALE = 1.6;
const clampBoardScale = (value) => Math.min(MAX_BOARD_SCALE, Math.max(MIN_BOARD_SCALE, value));

const MaxIcon = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
  </svg>
);

const ArrowElementIcon = ({ color, rotation = 0, className }) => (
  <svg viewBox="0 0 100 100" className={className} style={{ filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.25))' }}>
    <g transform={`rotate(${rotation}, 50, 50)`}>
      <path d="M 50,10 L 80,85 L 50,70 L 20,85 Z" fill={color} stroke="white" strokeWidth="2" strokeLinejoin="round" />
    </g>
  </svg>
);

const FigureIcon = ({ gender, color, viewMode = 'side', rotation = 0, name = '', isMenu = false, isLaying = false, className }) => {
  const isMale = gender === 'male';
  const safeName = String(name || '').slice(0, 14);
  const rot = ((rotation % 360) + 360) % 360;
  const direction = rot >= 45 && rot < 135 ? 'right' : (rot >= 135 && rot < 225 ? 'front' : (rot >= 225 && rot < 315 ? 'left' : 'back'));
  const hexColor = String(color || '#8B3252').replace('#', '').replace(/[^a-zA-Z0-9]/g, '');
  const bodyGradientId = `figureBody-${hexColor}-${gender}-${viewMode}`;
  const bodySideId = `figureSide-${hexColor}-${gender}-${viewMode}`;
  const headGradientId = `figureHead-${hexColor}-${gender}-${viewMode}`;
  const glossGradientId = `figureGloss-${hexColor}-${gender}-${viewMode}`;
  const shadowStyle = isLaying ? 'drop-shadow(0px 2px 4px rgba(0,0,0,0.35))' : 'drop-shadow(0px 10px 16px rgba(0,0,0,0.28))';
  const renderEyes = (cx1, cy1, cx2, cy2, r = 1.7) => {
    if (isLaying) {
      return (
        <>
          <line x1={cx1 - 3} y1={cy1} x2={cx1 + 3} y2={cy1} stroke="#2D241C" strokeWidth="2" strokeLinecap="round" />
          <line x1={cx2 - 3} y1={cy2} x2={cx2 + 3} y2={cy2} stroke="#2D241C" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    }
    return (
      <>
        <circle cx={cx1} cy={cy1} r={r} fill="#1B1720" />
        <circle cx={cx2} cy={cy2} r={r} fill="#1B1720" />
        <circle cx={cx1 + 0.5} cy={cy1 - 0.5} r="0.45" fill="white" opacity="0.8" />
        <circle cx={cx2 + 0.5} cy={cy2 - 0.5} r="0.45" fill="white" opacity="0.8" />
      </>
    );
  };
  const renderName = (y = 67, maxWidth = '32') => safeName && (
    <text
      x="50" y={y} textAnchor="middle" fontSize="9"
      fontWeight="900" fill="rgba(255,255,255,0.95)" style={{ textShadow: '0px 1px 3px rgba(0,0,0,0.8)' }}
      textLength={safeName.length > 5 ? maxWidth : undefined} lengthAdjust="spacingAndGlyphs"
    >
      {safeName}
    </text>
  );

  if (isMenu) {
    return (
      <svg viewBox="0 0 100 100" className={className} style={{ overflow: 'visible', filter: 'drop-shadow(0px 3px 6px rgba(0,0,0,0.22))' }}>
        <defs>
          <linearGradient id={`${bodyGradientId}-menu`} x1="18%" y1="0%" x2="86%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="35%" stopColor={color} />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
          <radialGradient id={`${headGradientId}-menu`} cx="35%" cy="25%" r="70%">
            <stop offset="0%" stopColor="#F6D0A1" />
            <stop offset="70%" stopColor="#C99454" />
            <stop offset="100%" stopColor="#9B6436" />
          </radialGradient>
        </defs>
        <ellipse cx="50" cy="92" rx="28" ry="6" fill="rgba(0,0,0,0.20)" />
        {isMale ? (
          <path d="M30 43 C30 36 37 33 45 33 L55 33 C63 33 70 36 70 43 L65 87 C64 93 59 95 54 95 L46 95 C41 95 36 93 35 87 Z" fill={`url(#${bodyGradientId}-menu)`} />
        ) : (
          <path d="M50 34 C65 46 77 72 83 94 L17 94 C23 72 35 46 50 34 Z" fill={`url(#${bodyGradientId}-menu)`} />
        )}
        <circle cx="50" cy="24" r="17" fill={`url(#${headGradientId}-menu)`} stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 100 100" className={className} style={{ overflow: 'visible', filter: shadowStyle }}>
      <defs>
        <radialGradient id={headGradientId} cx="34%" cy="25%" r="72%">
          <stop offset="0%" stopColor="#F9D7A9" />
          <stop offset="70%" stopColor="#C99454" />
          <stop offset="100%" stopColor="#8D5B32" />
        </radialGradient>
        <linearGradient id={bodyGradientId} x1="18%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="34%" stopColor={color} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={bodySideId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={glossGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {viewMode === 'top' ? (
        <g>
          <g transform={`rotate(${rot}, 50, 50)`}>
            <ellipse cx="50" cy="56" rx="34" ry="28" fill="rgba(0,0,0,0.13)" />
            {isMale ? (
              <rect x="25" y="31" width="50" height="42" rx="12" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" />
            ) : (
              <path d="M50 20 C68 31 80 48 79 68 C61 76 39 76 21 68 C20 48 32 31 50 20 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" />
            )}
            <circle cx="50" cy="48" r="15" fill={`url(#${headGradientId})`} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
            {direction !== 'back' && (
              <>
                <path d="M50 50 L48 55 L52 55 Z" fill="#9B6436" opacity="0.65" />
                {renderEyes(45, 49, 55, 49, 1.45)}
              </>
            )}
            {direction === 'back' && <path d="M36 48 C41 36 59 36 64 48 L61 43 C55 39 45 39 39 43 Z" fill="#7A4D2B" opacity="0.72" />}
          </g>
          {renderName(85, '35')}
        </g>
      ) : (
        <g>
          <ellipse cx="50" cy="89" rx="31" ry="7" fill="rgba(0,0,0,0.20)" />
          {direction === 'left' || direction === 'right' ? (
            <>
              <g transform={direction === 'left' ? 'translate(100 0) scale(-1 1)' : undefined}>
                {isMale ? (
                  <>
                    <rect x="47" y="36" width="8" height="11" rx="3" fill={`url(#${headGradientId})`} opacity="0.95" />
                    <path d="M39 47 C39 40 46 37 54 38 C63 40 68 50 66 64 L62 86 C61 92 56 94 50 94 L42 94 C39 80 38 58 39 47 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
                    <path d="M54 39 C62 42 67 51 66 64 L62 87 C61 91 58 93 54 94 C56 73 56 55 54 39 Z" fill={`url(#${bodySideId})`} opacity="0.66" />
                    <path d="M42 49 C46 43 51 41 55 42 L50 88 C46 89 43 87 42 83 Z" fill={`url(#${glossGradientId})`} opacity="0.28" />
                  </>
                ) : (
                  <>
                    <path d="M50 34 C62 48 70 70 73 90 L32 90 C36 68 41 47 50 34 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
                    <path d="M53 37 C63 51 70 72 73 90 L59 90 C58 69 56 50 53 37 Z" fill={`url(#${bodySideId})`} opacity="0.62" />
                    <path d="M47 39 C42 53 38 72 36 87" stroke="white" strokeWidth="4" strokeOpacity="0.22" strokeLinecap="round" />
                  </>
                )}
                <ellipse cx="50" cy="25" rx="14.5" ry="16" fill={`url(#${headGradientId})`} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
                <path d="M61 25 L68 29 L61 32 Z" fill="#C99454" stroke="rgba(255,255,255,0.35)" strokeWidth="0.7" />
                <path d="M49 27 L47 32" stroke="#9B6436" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
                {!isLaying && <circle cx="56" cy="24" r="1.8" fill="#1B1720" />}
                {isLaying && <line x1="53" y1="24" x2="59" y2="24" stroke="#2D241C" strokeWidth="2" strokeLinecap="round" />}
              </g>
              {renderName(67, '28')}
            </>
          ) : direction === 'front' ? (
            <g>
              {isMale ? (
                <>
                  <rect x="46" y="36" width="8" height="12" rx="3" fill={`url(#${headGradientId})`} opacity="0.95" />
                  <path d="M28 49 C30 41 38 38 46 38 L54 38 C62 38 70 41 72 49 L66 86 C65 92 59 94 54 94 L46 94 C41 94 35 92 34 86 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
                  <path d="M57 39 C65 40 71 44 72 50 L66 86 C65 90 61 93 56 94 C59 73 60 55 57 39 Z" fill={`url(#${bodySideId})`} opacity="0.54" />
                  <path d="M37 49 C42 43 49 41 55 42 L50 86 C46 90 40 88 38 83 Z" fill={`url(#${glossGradientId})`} opacity="0.28" />
                </>
              ) : (
                <>
                  <path d="M50 33 C63 45 74 68 80 90 L20 90 C26 68 37 45 50 33 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
                  <path d="M52 35 C65 48 75 70 80 90 L58 90 C57 68 55 50 52 35 Z" fill={`url(#${bodySideId})`} opacity="0.62" />
                  <path d="M47 38 C39 51 32 72 28 87" stroke="white" strokeWidth="4" strokeOpacity="0.22" strokeLinecap="round" />
                </>
              )}
              <ellipse cx="50" cy="25" rx="16.5" ry="15.5" fill={`url(#${headGradientId})`} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
              <path d="M50 27 L47 33 L53 33 Z" fill="#9B6436" opacity="0.62" />
              {renderEyes(44, 25, 56, 25)}
              {renderName(67, '32')}
            </g>
          ) : (
            <g>
              {isMale ? (
                <>
                  <rect x="46" y="36" width="8" height="12" rx="3" fill={`url(#${headGradientId})`} opacity="0.70" />
                  <path d="M28 49 C30 41 38 38 46 38 L54 38 C62 38 70 41 72 49 L66 86 C65 92 59 94 54 94 L46 94 C41 94 35 92 34 86 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
                  <path d="M50 38 L50 89" stroke="rgba(0,0,0,0.18)" strokeWidth="2" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <path d="M50 33 C63 45 74 68 80 90 L20 90 C26 68 37 45 50 33 Z" fill={`url(#${bodyGradientId})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" />
                  <path d="M50 38 C49 55 49 72 50 88" stroke="rgba(0,0,0,0.18)" strokeWidth="2" strokeLinecap="round" />
                </>
              )}
              <ellipse cx="50" cy="25" rx="16.5" ry="15.5" fill={`url(#${headGradientId})`} stroke="rgba(255,255,255,0.75)" strokeWidth="2" />
              <path d="M36 25 C39 13 61 13 64 25 L63 20 C58 16 42 16 37 20 Z" fill="#7A4D2B" opacity="0.82" />
              <path d="M38 26 C42 30 58 30 62 26" stroke="#7A4D2B" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
              {renderName(67, '32')}
            </g>
          )}
        </g>
      )}
    </svg>
  );
};

const loadOwnerDecks = async (archive) => {
  try {
    const res = await fetch(archive + '/decks.json');
    if (!res.ok) return [];
    const decksConfig = await res.json();
    return decksConfig.map(deck => {
      const base = deck.folder ? `${archive}/${deck.folder}` : archive;
      return {
        id: `platform_${deck.id}`,
        name: deck.name,
        isPlatformDeck: true,
        backImage: `${base}/${deck.back}`,
        cards: deck.cards.map(card => `${base}/${encodeURIComponent(card)}`)
      };
    });
  } catch (e) {
    console.error('Ошибка загрузки личного архива:', e);
    return [];
  }
};

const COLORS = {
  plum: '#8B3252',
  forest: '#2D4A3E',
  terra: '#D26027',
  ink: '#1C1020',
  haze: '#F2EFF5'
};

const TABLE_BACKGROUNDS = [
  { id: 'milky', name: 'Молочный', type: 'css', value: 'none', bgSize: 'auto', bgColor: '#FDFAF6', opacity: 1 },
  { id: 'forest', name: 'Зеленый', type: 'css', value: 'none', bgSize: 'auto', bgColor: '#2D4A3E', opacity: 1 },
  { id: 'plum', name: 'Сливовый', type: 'css', value: 'none', bgSize: 'auto', bgColor: '#8B3252', opacity: 1 },
  { id: 'purple', name: 'Фиолетовый', type: 'css', value: 'none', bgSize: 'auto', bgColor: '#4A148C', opacity: 1 },
  { id: 'terra', name: 'Терракотовый', type: 'css', value: 'none', bgSize: 'auto', bgColor: '#D26027', opacity: 1 }
];

if (typeof window !== 'undefined' && !document.getElementById('tailwind-script')) {
  const configScript = document.createElement('script');
  configScript.innerHTML = `window.tailwind = { theme: { extend: { colors: { plum: '${COLORS.plum}', forest: '${COLORS.forest}', terra: '${COLORS.terra}', haze: '${COLORS.haze}', ink: '${COLORS.ink}' }}}}`;
  document.head.appendChild(configScript);
  const tailwindScript = document.createElement('script');
  tailwindScript.id = 'tailwind-script';
  tailwindScript.src = 'https://cdn.tailwindcss.com';
  document.head.appendChild(tailwindScript);
}
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const LAST_ROOM_STORAGE_KEY = 'makLastRoomV1';
const ACTIVE_ROOM_SESSION_KEY = 'makActiveRoomSessionV1';
const LAST_CLIENT_ROOM_STORAGE_KEY = 'makLastClientRoomV1';
const ACTIVE_CLIENT_ROOM_SESSION_KEY = 'makActiveClientRoomSessionV1';
const BOARD_BACKUP_PREFIX = 'makBoardBackupV1_';
const LAST_ROOM_TTL_MS = 2 * 60 * 60 * 1000;
// Локальная копия стола живёт в браузере недолго: старше этого срока она стирается сама.
const BOARD_BACKUP_TTL_MS = 12 * 60 * 60 * 1000;
// Конец сессии: служебный документ _meta в комнате отмечает, когда психолог последний раз был в ней.
const META_ОБНОВЛЯЕМ_РАЗ_В_МС = 5 * 60 * 1000;
const КОМНАТА_ЗАБЫТА_ЧЕРЕЗ_МС = 12 * 60 * 60 * 1000;
const ДОКУМЕНТОВ_В_ПАЧКЕ = 400;
// Постоянный адрес кабинета: он собирается из логина психолога, поэтому ссылка
// для клиента не меняется от входа к входу и её можно отправить заранее.
// У Юлии комната осталась от прежнего входа «yulia», чтобы отправленные клиентам ссылки не сломались.
const СТАРЫЕ_КОМНАТЫ = { 'sydorgina1406@gmail.com': 'yulia' };
const идКомнатыПсихолога = (логин) => {
  const имя = СТАРЫЕ_КОМНАТЫ[String(логин || '').toLowerCase()] || логин;
  const чистый = String(имя || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  if (чистый) return `room_${чистый.slice(0, 24)}`;
  let хэш = 0;
  const строка = String(логин || 'master');
  for (let i = 0; i < строка.length; i++) хэш = (хэш * 31 + строка.charCodeAt(i)) % 1000000007;
  return `room_${хэш.toString(36)}`;
};

// Вход психолога по ссылке из письма: почту запоминаем, пока человек ходит в почту за письмом.
const PSY_EMAIL_STORAGE_KEY = 'makPsyEmailForSignInV1';
// Метка «эта почта уже есть на другом устройстве»: тогда ссылку не привязываем к
// анонимному пользователю, а входим прямо в существующий аккаунт.
const PSY_EXISTING_ACCOUNT_KEY = 'makPsyExistingAccountV1';
// Время последнего письма, которое система выслала сама (автоповтор): чаще раза в минуту не шлём.
const PSY_AUTO_MAIL_AT_KEY = 'makPsyAutoMailAtV1';
const АВТОПИСЬМО_НЕ_ЧАЩЕ_МС = 60 * 1000;
let входПоСсылкеЗапущен = false;
const текстОшибкиВхода = (e) => {
  switch (e && e.code) {
    case 'auth/invalid-action-code': return 'Ссылка недействительна или уже использована. Запросите новую.';
    case 'auth/expired-action-code': return 'Срок действия ссылки закончился. Запросите новую.';
    case 'auth/invalid-email': return 'Почта указана неверно или не совпадает с той, на которую пришла ссылка.';
    case 'auth/network-request-failed': return 'Нет связи с интернетом. Проверьте сеть и попробуйте ещё раз.';
    case 'auth/too-many-requests': return 'Слишком много попыток. Подождите немного и попробуйте снова.';
    case 'auth/quota-exceeded': return 'Сегодня отправлено слишком много писем. Попробуйте завтра или напишите Юлии.';
    case 'auth/user-disabled': return 'Этот аккаунт отключён. Напишите Юлии.';
    case 'auth/operation-not-allowed': return 'Вход по ссылке пока не включён. Напишите Юлии.';
    case 'auth/unauthorized-continue-uri':
    case 'auth/invalid-continue-uri': return 'Адрес сайта не добавлен в список разрешённых. Напишите Юлии.';
    default: return 'Не получилось войти по ссылке. Запросите новую или напишите Юлии.';
  }
};

const readJsonStorage = (key, fallback = null) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
};

const writeJsonStorage = (key, value) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
};

const getBoardBackupKey = (id, uid) => `${BOARD_BACKUP_PREFIX}${uid}_${id}`;
// Локальная копия стола: читаем, а если она старше срока — стираем и считаем, что её нет.
const readBoardBackup = (id, uid) => {
  if (!uid) return null;
  const копия = readJsonStorage(getBoardBackupKey(id, uid));
  if ((копия?.updatedAt && Date.now() - копия.updatedAt > BOARD_BACKUP_TTL_MS)) {
    try { window.localStorage.removeItem(getBoardBackupKey(id, uid)); } catch (e) {}
    return null;
  }
  return копия;
};
const myCursorColor = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
// При старте приложения стираем из браузера все локальные копии стола старше срока (без метки времени — тоже).
const очиститьСтарыеКопииСтола = () => {
  try {
    const ключи = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(BOARD_BACKUP_PREFIX)) ключи.push(k);
    }
    ключи.forEach(k => {
      const копия = readJsonStorage(k);
      if (!копия?.updatedAt || Date.now() - копия.updatedAt > BOARD_BACKUP_TTL_MS) window.localStorage.removeItem(k);
    });
  } catch (e) {}
};
// Всё, что лежит в облаке про одну комнату. Пути те же, что и у стола: публичная комната
// public/data/room_<roomId> (roomId уже начинается с room_ — так и оставлено), курсоры
// public/data/room_<roomId>_cursors и личные заметки психолога users/<uid>/private_room_notes/<roomId>/items.
// users/<uid>/saved_notes, saved_decks и список подписчиков сюда не входят.
const publishCardAccess = (room, data) => {
  const ref = doc(db, 'artifacts', appId, 'public', 'data', `room_${room}`, '_author_access');
  return data ? setDoc(ref, data) : deleteDoc(ref);
};
const публичнаяКомната = (идКомнаты) => collection(db, 'artifacts', appId, 'public', 'data', `room_${идКомнаты}`);
const личныеЗаметкиКомнаты = (uid, идКомнаты) => collection(db, 'artifacts', appId, 'users', uid, 'private_room_notes', идКомнаты, 'items');
// Забытая комната: психолог не был в ней дольше 12 часов (или отметки нет вовсе), а на столе или в
// личных заметках что-то осталось. Пустую комнату не трогаем, чтобы не показывать лишних сообщений.
const комнатаЗабыта = async (идКомнаты, uid) => {
  const мета = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${идКомнаты}`, '_meta'));
  if (мета.exists() && Date.now() - (Number(мета.data().lastActiveAt) || 0) <= КОМНАТА_ЗАБЫТА_ЧЕРЕЗ_МС) return false;
  const стол = await getDocs(публичнаяКомната(идКомнаты));
  if (стол.docs.some(d => d.id !== '_meta' && d.id !== '_settings')) return true;
  const личные = await getDocs(личныеЗаметкиКомнаты(uid, идКомнаты));
  return !личные.empty;
};
// Очистка комнаты: стол, фигурки, записки, служебные документы, курсоры и личные заметки психолога.
// Из _settings остаются только настройки кабинета (название, ссылка на звонок, фон, вид фигурок).
const очиститьКомнату = async (идКомнаты, uid) => {
  if (!идКомнаты || !uid) throw new Error('Не указана комната');
  const refs = [];
  const стол = await getDocs(публичнаяКомната(идКомнаты));
  let настройки = null;
  стол.docs.forEach(d => {
    if (d.id === '_settings') { настройки = d; return; }
    if (d.id === '_meta') return; // отметку не удаляем, а обновляем ниже: свежая сессия не должна считаться забытой
    refs.push(d.ref);
  });
  const курсоры = await getDocs(collection(db, 'artifacts', appId, 'public', 'data', `room_${идКомнаты}_cursors`));
  курсоры.docs.forEach(d => refs.push(d.ref));
  const личные = await getDocs(личныеЗаметкиКомнаты(uid, идКомнаты));
  личные.docs.forEach(d => refs.push(d.ref));
  if (настройки) {
    const данные = настройки.data() || {};
    const остаются = {};
    ['platformName', 'externalCallLink', 'tableBg', 'figureViewMode'].forEach(k => { if (данные[k] !== undefined) остаются[k] = данные[k]; });
    await setDoc(настройки.ref, { ...остаются, isVideoCallReady: false });
  }
  for (let i = 0; i < refs.length; i += ДОКУМЕНТОВ_В_ПАЧКЕ) {
    const пачка = writeBatch(db);
    refs.slice(i, i + ДОКУМЕНТОВ_В_ПАЧКЕ).forEach(r => пачка.delete(r));
    await пачка.commit();
  }
  // сразу ставим свежую отметку, иначе обновление страницы в ближайшие минуты сочло бы комнату забытой
  await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${идКомнаты}`, '_meta'), { lastActiveAt: Date.now() });
  try { window.localStorage.removeItem(getBoardBackupKey(идКомнаты, uid)); } catch (e) {}
};
const extractDriveFileId = (url) => {
  if (!url) return null;
  let m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)\//);
  if (m) return m[1];
  m = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  m = url.match(/\/d\/([a-zA-Z0-9_-]+)\//);
  if (m) return m[1];
  return null;
};
const convertDriveLink = (url) => {
  if (!url || url.trim() === '') return null;
  url = url.trim();
  if (!url.includes('drive.google.com') && !url.includes('docs.google.com')) return url;
  const id = extractDriveFileId(url);
  if (!id) return url;
  return `https://lh3.googleusercontent.com/d/${id}=w1000`;
};
const extractDriveFolderId = (url) => {
  if (!url) return null;
  let m = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  return null;
};
const getDriveThumbnailUrl = (fileId) => `https://lh3.googleusercontent.com/d/${fileId}=w1000`;
// Мелкая версия картинки для сеток и списков: Google Диск отдаёт любой размер
// по тому же адресу, поэтому в библиотеке не нужно тянуть полноразмерные файлы.
// Карта на столе: 700 px хватает даже при увеличении, а файл весит ~200 КБ вместо 1,6 МБ.
// В полноэкранном просмотре («Увеличить») по-прежнему грузится оригинал.
const ШИРИНА_КАРТЫ_НА_СТОЛЕ = 700;
const getSmallImageUrl = (url, width = 300) => {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('lh3.googleusercontent.com')) return url;
  return url.replace(/=w\d+(-h\d+)?$/, `=w${width}`);
};
const normalizeCardNumber = (value) => String(value || '').replace(/^0+(?=\d)/, '');
const getFileStem = (name = '') => String(name).replace(/\.[^/.]+$/, '').trim();
const getNumberedCardNumber = (name) => {
  const match = getFileStem(name).match(/^(\d+)$/);
  return match ? normalizeCardNumber(match[1]) : null;
};
const getNumberedBackNumber = (name) => {
  const match = getFileStem(name).match(/^(\d+)-1$/);
  return match ? normalizeCardNumber(match[1]) : null;
};
const isCommonBackFileName = (name = '') => String(name).toLowerCase().includes('рубашка');
const isDeckBoxFileName = (name = '') => String(name).toLowerCase().includes('коробк');
const sortByFileName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric: true, sensitivity: 'base' });
const buildDeckImages = (files) => {
  const sortedFiles = [...files].sort(sortByFileName);
  const hasNumberedBacks = sortedFiles.some(file => getNumberedBackNumber(file.name));
  let backImage = null;
  let boxImage = null;
  const cards = [];
  const cardBacks = [];
  if (hasNumberedBacks) {
    const backsByNumber = new Map();
    const numberedCards = [];
    const otherCards = [];
    for (const file of sortedFiles) {
      if (isDeckBoxFileName(file.name)) {
        boxImage = file.url;
        continue;
      }
      if (isCommonBackFileName(file.name)) {
        backImage = file.url;
        continue;
      }
      const backNumber = getNumberedBackNumber(file.name);
      if (backNumber) {
        backsByNumber.set(backNumber, file.url);
        continue;
      }
      const cardNumber = getNumberedCardNumber(file.name);
      if (cardNumber) numberedCards.push({ ...file, cardNumber });
      else otherCards.push(file);
    }
    numberedCards
      .sort((a, b) => Number(a.cardNumber) - Number(b.cardNumber) || sortByFileName(a, b))
      .forEach(file => {
        cards.push(file.url);
        cardBacks.push(backsByNumber.get(file.cardNumber) || null);
      });
    otherCards.forEach(file => {
      cards.push(file.url);
      cardBacks.push(null);
    });
  } else {
    for (const file of sortedFiles) {
      if (isCommonBackFileName(file.name)) backImage = file.url;
      else cards.push(file.url);
    }
  }
  return {
    cards,
    backImage,
    boxImage,
    cardBacks: cardBacks.some(Boolean) ? cardBacks : []
  };
};
const buildDeckFromFiles = (files, deckData = {}) => ({
  ...deckData,
  ...buildDeckImages(files.map(file => ({
    name: file.name,
    url: file.url || getDriveThumbnailUrl(file.id)
  })))
});
const getDeckCardBackImage = (deck, cardImg, cardIndex = -1) => {
  const cardBacks = Array.isArray(deck?.cardBacks) ? deck.cardBacks : [];
  const index = cardIndex >= 0 ? cardIndex : (deck?.cards || []).indexOf(cardImg);
  return cardBacks[index] || deck?.backImage || null;
};
const imagePreloadCache = new Map();
const preloadImage = (src, timeout = 5000) => {
  if (!src || typeof window === 'undefined') return Promise.resolve(null);
  if (imagePreloadCache.has(src)) return imagePreloadCache.get(src);
  const promise = new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), timeout);
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
  imagePreloadCache.set(src, promise);
  return promise;
};
const getImageDimensionsFast = async (src) => {
  const img = await preloadImage(src, 900);
  return img ? { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height } : null;
};
const preloadDeckImages = (deck, limit = 40) => {
  if (!deck || isAuthorDeck(deck) || typeof window === 'undefined') return;
  const urls = new Set();
  // Предзагружаем мелкие версии — именно они показываются в библиотеке,
  // поэтому колода открывается заметно быстрее.
  if (deck.boxImage) urls.add(getSmallImageUrl(deck.boxImage, 200));
  if (deck.backImage) urls.add(getSmallImageUrl(deck.backImage, 300));
  (deck.cards || []).slice(0, limit).forEach((img, idx) => {
    if (img) urls.add(getSmallImageUrl(img, 300));
    const backImg = getDeckCardBackImage(deck, img, idx);
    if (backImg) urls.add(getSmallImageUrl(backImg, 300));
  });
  Array.from(urls).forEach((src, idx) => {
    setTimeout(() => preloadImage(src), idx * 60);
  });
};
const loadDriveFolderFiles = async (folderId, apiKey, imagesOnly = true) => {
  const mimeFilter = imagesOnly ? "mimeType contains 'image/' and " : "";
  const q = `'${folderId}' in parents and ${mimeFilter}trashed = false`;
  const files = [];
  let pageToken = '';
  do {
    const params = new URLSearchParams({
      q,
      fields: 'nextPageToken,files(id,name,mimeType)',
      key: apiKey,
      orderBy: 'name',
      pageSize: '1000',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true'
    });
    if (pageToken) params.set('pageToken', pageToken);
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
    if (!res.ok) throw new Error(`Drive API error: ${res.status}`);
    const data = await res.json();
    files.push(...(data.files || []));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return files.sort(sortByFileName);
};
const loadBaseDecks = async (folderId) => {
  try {
    const allItems = await loadDriveFolderFiles(folderId, DRIVE_API_KEY, false);
    const folders = allItems.filter(f => f.mimeType === 'application/vnd.google-apps.folder');
    const images = allItems.filter(f => f.mimeType.includes('image/'));
    const loadedDecks = [];
    if (folders.length > 0) {
      for (const folder of folders) {
        const files = await loadDriveFolderFiles(folder.id, DRIVE_API_KEY);
        const deck = buildDeckFromFiles(files, { id: folder.id, name: folder.name, isBaseDeck: true });
        if (deck.cards.length > 0) {
          loadedDecks.push(deck);
        }
      }
    } else if (images.length > 0) {
      const deck = buildDeckFromFiles(images, { id: folderId, name: "Базовая колода", isBaseDeck: true });
      if (deck.cards.length > 0) {
        loadedDecks.push(deck);
      }
    }
    return loadedDecks;
  } catch (error) {
    return [];
  }
};
let globalAudioCtx = null;
const playSound = (type, isMuted) => {
  if (isMuted) return;
  if (typeof window !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
    return;
  }
  try {
    if (!globalAudioCtx) globalAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (globalAudioCtx.state === 'suspended') globalAudioCtx.resume();
    const osc = globalAudioCtx.createOscillator();
    const gain = globalAudioCtx.createGain();
    osc.connect(gain); gain.connect(globalAudioCtx.destination);
    if (type === 'drop') {
      osc.frequency.setValueAtTime(200, globalAudioCtx.currentTime);
      gain.gain.setValueAtTime(0.1, globalAudioCtx.currentTime);
      osc.start(); osc.stop(globalAudioCtx.currentTime + 0.1);
    } else if (type === 'flip') {
      osc.frequency.setValueAtTime(400, globalAudioCtx.currentTime);
      gain.gain.setValueAtTime(0.05, globalAudioCtx.currentTime);
      osc.start(); osc.stop(globalAudioCtx.currentTime + 0.05);
    } else if (type === 'dice') {
      osc.frequency.setValueAtTime(150, globalAudioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, globalAudioCtx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, globalAudioCtx.currentTime);
      osc.start(); osc.stop(globalAudioCtx.currentTime + 0.2);
    }
  } catch (e) {}
};
const compressImage = (base64Str, maxWidth = 800, maxHeight = 800) => {
  if (base64Str.startsWith('http')) return Promise.resolve(base64Str);
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width; let height = img.height;
      if (width > height) {
        if (width > maxWidth) { height *= maxWidth / width; width = maxWidth; }
      } else {
        if (height > maxHeight) { width *= maxHeight / height; height = maxHeight; }
      }
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => resolve(base64Str);
  });
};
const uploadImageToStorage = async (base64Str, path) => {
  if (base64Str.startsWith('http')) return base64Str;
  const imgRef = storageRef(storage, path);
  await uploadString(imgRef, base64Str, 'data_url');
  return await getDownloadURL(imgRef);
};
const copyToClipboard = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    console.warn('Clipboard API failed, trying fallback', e);
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'absolute';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    el.setSelectionRange(0, 99999);
    document.execCommand('copy');
    document.body.removeChild(el);
    return true;
  } catch (e) {
    console.error('Fallback clipboard failed', e);
    return false;
  }
};
const loadStoredDeckIds = (key) => {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch (e) {
    return [];
  }
};
const saveStoredDeckIds = (key, ids) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch (e) {
    console.warn('Не удалось сохранить настройки колод', e);
  }
};
const renderDiceFace = (value, dotColor) => {
  const dots = {
    1: ['col-start-2 row-start-2'],
    2: ['col-start-1 row-start-1', 'col-start-3 row-start-3'],
    3: ['col-start-1 row-start-1', 'col-start-2 row-start-2', 'col-start-3 row-start-3'],
    4: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
    5: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-2 row-start-2', 'col-start-1 row-start-3', 'col-start-3 row-start-3'],
    6: ['col-start-1 row-start-1', 'col-start-3 row-start-1', 'col-start-1 row-start-2', 'col-start-3 row-start-2', 'col-start-1 row-start-3', 'col-start-3 row-start-3']
  };
  return (
    <div className="grid grid-cols-3 grid-rows-3 gap-1 w-full h-full p-2 md:p-3">
      {dots[value]?.map((pos, i) => (
        <div key={i} className={`rounded-full shadow-sm w-full h-full ${pos}`} style={{ backgroundColor: dotColor }}></div>
      ))}
    </div>
  );
};
// ===== Страница «Подписчики» (только для владелицы платформы) =====
const этоВладелица = (u, профиль) => matchesSession(u, профиль) && профиль.owner;
const два = (n) => String(n).padStart(2, '0');
// Дата ГГГГ-ММ-ДД по локальному времени браузера (без toISOString, чтобы не съезжал день).
const датаВСтроку = (d) => `${d.getFullYear()}-${два(d.getMonth() + 1)}-${два(d.getDate())}`;
const сегодняСтрокой = () => датаВСтроку(new Date());
const разобратьДату = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  const г = +m[1], мес = +m[2], д = +m[3];
  if (мес < 1 || мес > 12 || д < 1 || д > new Date(г, мес, 0).getDate()) return null;
  return { г, мес, д };
};
// + N месяцев с учётом конца месяца: 31 января + 1 месяц = 28/29 февраля.
const прибавитьМесяцы = (s, n) => {
  const р = разобратьДату(s);
  if (!р) return null;
  const всего = (р.мес - 1) + n;
  const г = р.г + Math.floor(всего / 12);
  const мес = ((всего % 12) + 12) % 12; // 0..11
  const последний = new Date(г, мес + 1, 0).getDate();
  return `${г}-${два(мес + 1)}-${два(Math.min(р.д, последний))}`;
};
const прибавитьДни = (s, n) => {
  const р = разобратьДату(s);
  if (!р) return null;
  return датаВСтроку(new Date(р.г, р.мес - 1, р.д + n));
};
// Сколько дней от «сегодня» до даты (отрицательное — уже прошло). Через UTC, чтобы не мешал переход на летнее время.
const днейДо = (s, сегодня) => {
  const а = разобратьДату(s), б = разобратьДату(сегодня);
  if (!а || !б) return null;
  return Math.round((Date.UTC(а.г, а.мес - 1, а.д) - Date.UTC(б.г, б.мес - 1, б.д)) / 86400000);
};
const датаДляЭкрана = (s) => { const р = разобратьДату(s); return р ? `${два(р.д)}.${два(р.мес)}.${р.г}` : '—'; };
const словоДней = (n) => { const a = Math.abs(n) % 100, b = a % 10; return (a > 10 && a < 20) ? 'дней' : b === 1 ? 'день' : (b >= 2 && b <= 4) ? 'дня' : 'дней'; };
const СРОКИ_ПОДПИСКИ = [
  { id: '1', подпись: '1 месяц', мес: 1 }, { id: '3', подпись: '3 месяца', мес: 3 },
  { id: '6', подпись: '6 месяцев', мес: 6 }, { id: '12', подпись: 'Год', мес: 12 }, { id: 'своя', подпись: 'Своя дата', мес: 0 }
];
function ОкноПодписчиков({ профиль, onClose, notify, askConfirm, askPrompt, ошибкаТекст }) {
  const [список, setСписок] = useState(null); // null = ещё грузится
  const [ошибкаЧтения, setОшибкаЧтения] = useState('');
  const [занято, setЗанято] = useState(false);
  const [почта, setПочта] = useState('');
  const [имя, setИмя] = useState('');
  const [срок, setСрок] = useState('1');
  const [своя, setСвоя] = useState('');
  useEffect(() => {
    if (!этоВладелица(auth.currentUser, профиль)) return undefined;
    const отписка = onSnapshot(collection(db, 'artifacts', appId, 'subscribers'),
      (s) => { setОшибкаЧтения(''); setСписок(s.docs.map(d => ({ почта: d.id, имя: String(d.data().name || ''), до: String(d.data().until || '') }))); },
      (e) => { setСписок([]); setОшибкаЧтения('Не удалось получить список: ' + ошибкаТекст(e)); });
    return () => отписка();
  }, []);
  const сегодня = сегодняСтрокой();
  const отсортирован = (список || []).slice().sort((a, b) => (a.до < b.до ? -1 : a.до > b.до ? 1 : a.почта.localeCompare(b.почта)));
  const записать = async (действие, успех) => {
    if (!этоВладелица(auth.currentUser, профиль)) { notify('Эта страница только для владелицы платформы.'); return; }
    setЗанято(true);
    try { await действие(); if (успех) notify(успех); }
    catch (e) { notify('Не удалось сохранить: ' + ошибкаТекст(e), 7000); }
    finally { setЗанято(false); }
  };
  const продлить = (п, мес) => {
    const текущая = разобратьДату(п.до) ? п.до : сегодня;
    const основа = текущая > сегодня ? текущая : сегодня;
    const новая = прибавитьМесяцы(основа, мес);
    return записать(() => updateDoc(doc(db, 'artifacts', appId, 'subscribers', п.почта), { until: новая }), `Продлено до ${датаДляЭкрана(новая)} ✓`);
  };
  const отключить = async (п) => {
    const себя = п.почта === ПОЧТА_ВЛАДЕЛИЦЫ;
    const ок = await askConfirm(`Отключить ${п.почта}? Доступ закроется, потом можно продлить.` + (себя ? ' ВНИМАНИЕ: это ваша собственная почта — вы потеряете вход в кабинет.' : ''));
    if (!ок) return;
    // позавчера, а не вчера: платформа пускает ещё сутки, а часовой пояс мог бы оставить лишние часы
    return записать(() => updateDoc(doc(db, 'artifacts', appId, 'subscribers', п.почта), { until: прибавитьДни(сегодня, -2) }), 'Доступ отключён ✓');
  };
  const удалить = async (п) => {
    const себя = п.почта === ПОЧТА_ВЛАДЕЛИЦЫ;
    const ок = await askConfirm(`Удалить ${п.почта} из списка насовсем?` + (себя ? ' ВНИМАНИЕ: это ваша собственная почта — вы потеряете вход в кабинет.' : ''));
    if (!ок) return;
    return записать(() => deleteDoc(doc(db, 'artifacts', appId, 'subscribers', п.почта)), 'Удалено из списка ✓');
  };
  // Перенос записи на другую почту: новый документ (те же name и until) и удаление старого — одной пачкой.
  const изменитьПочту = async (п) => {
    if (!этоВладелица(auth.currentUser, профиль)) { notify('Эта страница только для владелицы платформы.'); return; }
    if (п.почта === ПОЧТА_ВЛАДЕЛИЦЫ) { notify('Почту владелицы менять нельзя: вы потеряете доступ к этой странице.'); return; }
    const ввод = await askPrompt(`Новая почта для ${п.почта}:`, п.почта, 'имя@сайт.ру');
    if (ввод === null) return;
    const новая = String(ввод).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(новая)) { notify('Проверьте почту: она должна выглядеть как имя@сайт.ру'); return; }
    if (новая === п.почта) { notify('Почта не изменилась.'); return; }
    setЗанято(true);
    try {
      const уже = await getDoc(doc(db, 'artifacts', appId, 'subscribers', новая));
      if (уже.exists()) {
        const заменить = await askConfirm(`${новая} уже в списке (до ${датаДляЭкрана(String((уже.data() || {}).until || ''))}). Заменить эту запись данными от ${п.почта}? Старая запись ${п.почта} будет удалена.`);
        if (!заменить) return;
      }
      const пачка = writeBatch(db);
      пачка.set(doc(db, 'artifacts', appId, 'subscribers', новая), { name: п.имя, until: п.до });
      пачка.delete(doc(db, 'artifacts', appId, 'subscribers', п.почта));
      await пачка.commit();
      notify(`Почта изменена на ${новая} ✓`);
    } catch (e) { notify('Не удалось сохранить: ' + ошибкаТекст(e), 7000); }
    finally { setЗанято(false); }
  };
  const добавить = async () => {
    if (!этоВладелица(auth.currentUser, профиль)) { notify('Эта страница только для владелицы платформы.'); return; }
    const п = почта.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(п)) { notify('Проверьте почту: она должна выглядеть как имя@сайт.ру'); return; }
    let до;
    if (срок === 'своя') {
      if (!разобратьДату(своя)) { notify('Выберите дату окончания.'); return; }
      до = своя;
    } else {
      до = прибавитьМесяцы(сегодня, СРОКИ_ПОДПИСКИ.find(с => с.id === срок).мес);
    }
    setЗанято(true);
    try {
      const был = await getDoc(doc(db, 'artifacts', appId, 'subscribers', п));
      if (был.exists()) {
        const д = был.data() || {};
        const заменить = await askConfirm(`${п} уже в списке (до ${датаДляЭкрана(String(д.until || ''))}). Заменить имя и срок на новые?`);
        if (!заменить) return;
      }
      await setDoc(doc(db, 'artifacts', appId, 'subscribers', п), { name: имя.trim(), until: до });
      notify(`Добавлено: ${п}, до ${датаДляЭкрана(до)} ✓`);
      setПочта(''); setИмя('');
    } catch (e) { notify('Не удалось сохранить: ' + ошибкаТекст(e), 7000); }
    finally { setЗанято(false); }
  };
  const кнопка = 'px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-colors hover:bg-black/5 disabled:opacity-40';
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
      <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-3xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar">
        <button onClick={onClose} className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 transition-colors" title="Закрыть">
          <X size={24} style={{ color: COLORS.ink }} />
        </button>
        <h2 className="text-xl md:text-2xl font-black uppercase mb-1 pr-12" style={{ color: COLORS.ink }}>Подписчики</h2>
        <p className="text-xs mb-5" style={{ color: `${COLORS.ink}99` }}>Кто может входить в кабинет по ссылке из письма. Платформа пускает ещё сутки после даты окончания.</p>
        <div className="mb-6 p-4 rounded-2xl border" style={{ borderColor: `${COLORS.ink}12`, backgroundColor: COLORS.haze }}>
          <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3 opacity-60">Добавить подписчика</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
            <input value={почта} onChange={e => setПочта(e.target.value)} placeholder="Почта" type="email" className="px-3 py-2 rounded-xl border outline-none text-sm" style={{ borderColor: `${COLORS.ink}20` }} />
            <input value={имя} onChange={e => setИмя(e.target.value)} placeholder="Имя" className="px-3 py-2 rounded-xl border outline-none text-sm" style={{ borderColor: `${COLORS.ink}20` }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={срок} onChange={e => setСрок(e.target.value)} className="px-3 py-2 rounded-xl border outline-none text-sm bg-white" style={{ borderColor: `${COLORS.ink}20` }}>
              {СРОКИ_ПОДПИСКИ.map(с => <option key={с.id} value={с.id}>{с.подпись}</option>)}
            </select>
            {срок === 'своя' && <input type="date" value={своя} onChange={e => setСвоя(e.target.value)} className="px-3 py-2 rounded-xl border outline-none text-sm bg-white" style={{ borderColor: `${COLORS.ink}20` }} />}
            <button onClick={добавить} disabled={занято} className="px-4 py-2 rounded-xl text-white text-[11px] font-black uppercase tracking-wider disabled:opacity-40" style={{ backgroundColor: COLORS.plum }}>Добавить</button>
          </div>
        </div>
        {ошибкаЧтения && <div className="mb-4 text-sm font-bold" style={{ color: COLORS.terra }}>{ошибкаЧтения}</div>}
        {список === null && <div className="text-sm opacity-60 flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Загружаю список...</div>}
        {список !== null && !ошибкаЧтения && отсортирован.length === 0 && <div className="text-sm opacity-60">Список пока пуст.</div>}
        <div className="flex flex-col gap-2">
          {отсортирован.map(п => {
            const дни = днейДо(п.до, сегодня);
            const кончилась = дни !== null && дни < 0;
            const скоро = дни !== null && дни <= 7;
            const цвет = (дни === null || кончилась) ? '#B3261E' : скоро ? COLORS.terra : COLORS.forest;
            const текст = дни === null ? 'срок не указан' : кончилась ? `закончилась ${-дни} ${словоДней(дни)} назад` : дни === 0 ? 'последний день' : `осталось ${дни} ${словоДней(дни)}`;
            return (
              <div key={п.почта} className="p-3 rounded-2xl border flex flex-col md:flex-row md:items-center gap-2 md:gap-3" style={{ borderColor: `${COLORS.ink}12` }}>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold truncate" style={{ color: COLORS.ink }}>{п.имя || 'без имени'}</div>
                  <div className="text-xs truncate opacity-70">{п.почта}</div>
                  <div className="text-xs font-bold mt-0.5" style={{ color: цвет }}>до {датаДляЭкрана(п.до)} · {текст}</div>
                </div>
                {п.почта === ПОЧТА_ВЛАДЕЛИЦЫ && профиль.email !== ПОЧТА_ВЛАДЕЛИЦЫ ? (
                  <span className="text-xs font-bold">Основной вход владелицы</span>
                ) : <div className="flex flex-wrap gap-1.5">
                  <button disabled={занято} onClick={() => продлить(п, 1)} className={кнопка} style={{ color: COLORS.forest, borderColor: `${COLORS.forest}40` }}>+1 месяц</button>
                  <button disabled={занято} onClick={() => продлить(п, 3)} className={кнопка} style={{ color: COLORS.forest, borderColor: `${COLORS.forest}40` }}>+3 месяца</button>
                  <button disabled={занято} onClick={() => отключить(п)} className={кнопка} style={{ color: COLORS.terra, borderColor: `${COLORS.terra}40` }}>Отключить</button>
                  {п.почта !== ПОЧТА_ВЛАДЕЛИЦЫ && <button disabled={занято} onClick={() => изменитьПочту(п)} className={кнопка} style={{ color: COLORS.plum, borderColor: `${COLORS.plum}40` }}>Изменить почту</button>}
                  <button disabled={занято} onClick={() => удалить(п)} className={кнопка} style={{ color: '#B3261E', borderColor: '#B3261E40' }}>Удалить</button>
                </div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function UndoTimer({ expiresAt }) {
  const [sec, setSec] = useState(10);
  useEffect(() => {
    const id = setInterval(() => {
      const left = Math.ceil((expiresAt - Date.now()) / 1000);
      setSec(Math.max(0, left));
    }, 200);
    return () => clearInterval(id);
  }, [expiresAt]);
  return <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: 400 }}>{sec}с</span>;
}
export default function App() {
  const [user, setUser] = useState(null);
  const [профиль, setПрофиль] = useState(null);
  // Идентификатор входа остаётся у Firebase. Личные данные привязаны к кабинету.
  const profileUid = matchesSession(user, профиль) ? профиль.profileUid : null;
  const [roomId, setRoomId] = useState('');
  const [свояСсылка, setСвояСсылка] = useState(false);
  const [менюОткрыто, setМенюОткрыто] = useState(false);
  const менюРеф = useRef(null);
  // Закрываем меню кликом мимо, без невидимой подложки: подложка перекрывала
  // саму кнопку, и меню нельзя было закрыть повторным нажатием.
  useEffect(() => {
    if (!менюОткрыто) return;
    const мимо = (e) => { if (менюРеф.current && !менюРеф.current.contains(e.target)) setМенюОткрыто(false); };
    document.addEventListener('mousedown', мимо);
    return () => document.removeEventListener('mousedown', мимо);
  }, [менюОткрыто]);
  const [логинПсихолога, setЛогинПсихолога] = useState('');
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isSubscribersOpen, setIsSubscribersOpen] = useState(false);
  const roomIdRef = useRef('');
  const [inRoom, setInRoom] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isClientMode, setIsClientMode] = useState(false);
  // Смена пользователя в другой вкладке не должна оставлять открытым прежний стол.
  useEffect(() => {
    if (профиль && !profileUid && !isClientMode) window.location.reload();
  }, [профиль, profileUid, isClientMode]);
  const [isMuted, setIsMuted] = useState(false);
  const [isLaserMode, setIsLaserMode] = useState(false);
  const [isCheckingKey, setIsCheckingKey] = useState(false);
  const [appLoading, setAppLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const [platformName, setPlatformName] = useState("ОНЛАЙН КАБИНЕТ");
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pcRef = useRef(null);
  const processedCandidates = useRef(new Set());
  const callSnapshotUnsubRef = useRef(null);
  const callConnectTimeoutRef = useRef(null);
  const audioFallbackTimeoutRef = useRef(null);
  const [isVideoActive, setIsVideoActive] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isSessionCheckOpen, setIsSessionCheckOpen] = useState(false);
  const [sessionCheckResults, setSessionCheckResults] = useState([]);
  const [isRunningSessionCheck, setIsRunningSessionCheck] = useState(false);
  const [hasLocalBoardBackup, setHasLocalBoardBackup] = useState(false);
  const [isVideoCallReady, setIsVideoCallReady] = useState(false);
  const [externalCallLink, setExternalCallLink] = useState('');
  const [callStatus, setCallStatus] = useState('');
  const [callMediaMode, setCallMediaMode] = useState('video');
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState(() => typeof window !== 'undefined' ? (window.localStorage.getItem('makVideoDeviceId') || '') : '');
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState(() => typeof window !== 'undefined' ? (window.localStorage.getItem('makAudioDeviceId') || '') : '');
  const [isLoadingMediaDevices, setIsLoadingMediaDevices] = useState(false);
  const videoDragRef = useRef({ isDragging: false, startX: 0, startY: 0, initialX: 0, initialY: 0 });
  const videoResizeRef = useRef({ isResizing: false, startX: 0, startY: 0, startW: 320, startH: 420 });
  const videoPinchRef = useRef({ isPinching: false, distance: 0, startW: 320, startH: 420, initialX: 0, initialY: 0, anchorX: 0.5, anchorY: 0.5 });
  const [videoPos, setVideoPos] = useState({ x: 20, y: 20 });
  const [videoDim, setVideoDim] = useState({ w: 320, h: 420 });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setVideoPos({
        x: Math.max(20, window.innerWidth - 340),
        y: Math.max(20, window.innerHeight - 440)
      });
    }
  }, []);
  const getVideoTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt((dx * dx) + (dy * dy));
  };
  const handleVideoPointerDown = (e) => {
    if (e.touches && e.touches.length >= 2) {
      e.preventDefault();
      e.stopPropagation();
      const distance = getVideoTouchDistance(e.touches);
      const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      videoPinchRef.current = {
        isPinching: true,
        distance,
        startW: videoDim.w,
        startH: videoDim.h,
        initialX: videoPos.x,
        initialY: videoPos.y,
        anchorX: (centerX - videoPos.x) / Math.max(1, videoDim.w),
        anchorY: (centerY - videoPos.y) / Math.max(1, videoDim.h)
      };
      videoDragRef.current.isDragging = false;
      videoResizeRef.current.isResizing = false;
      return;
    }
    videoDragRef.current.isDragging = true;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    videoDragRef.current.startX = cx;
    videoDragRef.current.startY = cy;
    videoDragRef.current.initialX = videoPos.x;
    videoDragRef.current.initialY = videoPos.y;
  };
  const handleVideoResizePointerDown = (e) => {
    e.stopPropagation();
    videoResizeRef.current.isResizing = true;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    videoResizeRef.current.startX = cx;
    videoResizeRef.current.startY = cy;
    videoResizeRef.current.startW = videoDim.w;
    videoResizeRef.current.startH = videoDim.h;
  };
  useEffect(() => {
    const handleMove = (e) => {
      if (videoPinchRef.current.isPinching && e.touches && e.touches.length >= 2) {
        e.preventDefault();
        const distance = getVideoTouchDistance(e.touches);
        const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const start = videoPinchRef.current;
        const minW = 110;
        const minH = 140;
        const maxW = typeof window !== 'undefined' ? Math.max(180, window.innerWidth - 16) : 520;
        const maxH = typeof window !== 'undefined' ? Math.max(220, window.innerHeight - 16) : 680;
        const rawScale = distance / Math.max(1, start.distance);
        const minScale = Math.max(minW / start.startW, minH / start.startH);
        const maxScale = Math.min(maxW / start.startW, maxH / start.startH);
        const scale = Math.min(maxScale, Math.max(minScale, rawScale));
        const nextW = start.startW * scale;
        const nextH = start.startH * scale;
        const maxX = typeof window !== 'undefined' ? Math.max(8, window.innerWidth - nextW - 8) : 8;
        const maxY = typeof window !== 'undefined' ? Math.max(8, window.innerHeight - nextH - 8) : 8;
        setVideoDim({ w: nextW, h: nextH });
        setVideoPos({
          x: Math.min(maxX, Math.max(8, centerX - (start.anchorX * nextW))),
          y: Math.min(maxY, Math.max(8, centerY - (start.anchorY * nextH)))
        });
        return;
      }
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      if (videoDragRef.current.isDragging) {
        const dx = cx - videoDragRef.current.startX;
        const dy = cy - videoDragRef.current.startY;
        setVideoPos({
          x: videoDragRef.current.initialX + dx,
          y: videoDragRef.current.initialY + dy
        });
      } else if (videoResizeRef.current.isResizing) {
        const dx = cx - videoResizeRef.current.startX;
        const dy = cy - videoResizeRef.current.startY;
        setVideoDim({
          w: Math.max(80, videoResizeRef.current.startW + dx),
          h: Math.max(110, videoResizeRef.current.startH + dy)
        });
      }
    };
    const handleUp = () => { 
      videoDragRef.current.isDragging = false; 
      videoResizeRef.current.isResizing = false;
      videoPinchRef.current.isPinching = false;
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleUp);
    window.addEventListener('touchcancel', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
      window.removeEventListener('touchcancel', handleUp);
    };
  }, [videoPos, videoDim]);
  const [isDicePanelOpen, setIsDicePanelOpen] = useState(false);
  const [isFiguresPanelOpen, setIsFiguresPanelOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);
  const [savedNotes, setSavedNotes] = useState([]);
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteTitleInput, setNoteTitleInput] = useState('');
  const [isUploadingNoteImage, setIsUploadingNoteImage] = useState(false);
  const notebookEditorRef = useRef(null);
  const [figureColor, setFigureColor] = useState('#8B3252');
  const [figureName, setFigureName] = useState('');
  const [figureViewMode, setFigureViewMode] = useState('side');
  const [emailInput, setEmailInput] = useState('');
  const [clientNameInput, setClientNameInput] = useState('');
  const [userName, setUserName] = useState('');
  const [showKeyPrompt, setShowKeyPrompt] = useState(false);
  const [passwordLogin, setPasswordLogin] = useState(false);
  const [passwordSettings, setPasswordSettings] = useState(false);
  const [письмоОтправленоНа, setПисьмоОтправленоНа] = useState('');
  const [ссылкаВхода, setСсылкаВхода] = useState(''); // ссылка из письма, ждёт подтверждения почты
  const [cardsOnTable, setCardsOnTable] = useState([]);
  const [localDecks, setLocalDecks] = useState([]);
  const [cloudDecks, setCloudDecks] = useState([]);
  const [baseDecks, setBaseDecks] = useState([]);
  const [archiveDecks, setArchiveDecks] = useState([]);
  const [guestAccess, setGuestAccess] = useState(null);
  const [isBaseDecksLoading, setIsBaseDecksLoading] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState(null);
  const [activeDeckData, setActiveDeckData] = useState(null);
  // Считаем прогруженные карты открытой колоды, чтобы показывать «готово 12 из 70»
  // вместо бесконечного ожидания без единой цифры.
  const [loadedDeckCards, setLoadedDeckCards] = useState(0);
  const отметитьКартуЗагруженной = () => setLoadedDeckCards(n => n + 1);
  const [dice, setDice] = useState({ value: 1, timestamp: 0 });
  const [visualDice, setVisualDice] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);
  const prevDiceTime = useRef(0);
  const [diceType, setDiceType] = useState(6);
  const [diceD10, setDiceD10] = useState({ value: 1, timestamp: 0 });
  const [visualDiceD10, setVisualDiceD10] = useState(1);
  const [isAnimatingD10, setIsAnimatingD10] = useState(false);
  const prevDiceTimeD10 = useRef(0);
  const [diceD12, setDiceD12] = useState({ value: 1, timestamp: 0 });
  const [visualDiceD12, setVisualDiceD12] = useState(1);
  const [isAnimatingD12, setIsAnimatingD12] = useState(false);
  const prevDiceTimeD12 = useRef(0);
  const [cursors, setCursors] = useState({});
  const lastCursorSync = useRef(0);
  const lastCursorPos = useRef({ x: null, y: null });
  const scrollContainerRef = useRef(null);
  const boardRef = useRef(null);
  const boardPinchRef = useRef(null);
  const [boardScale, setBoardScale] = useState(1);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isLibraryFullscreen, setIsLibraryFullscreen] = useState(false);
  const [isLibraryDeckFlipped, setIsLibraryDeckFlipped] = useState(false);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const [tableBg, setTableBg] = useState(TABLE_BACKGROUNDS[0]);
  const [previewCard, setPreviewCard] = useState(null);
  const [notification, setNotification] = useState("");
  const [isNamingDeck, setIsNamingDeck] = useState(false);
  const [tempDeckName, setTempDeckName] = useState("");
  const [pendingFiles, setPendingFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [activeTab, setActiveTab] = useState('cloud');
  const [favoriteDeckIds, setFavoriteDeckIds] = useState(() => loadStoredDeckIds('makFavoriteDecksV1'));
  const [hiddenDeckIds, setHiddenDeckIds] = useState(() => loadStoredDeckIds('makHiddenDecksV1'));
  const [deckSearch, setDeckSearch] = useState('');
  const [showHiddenDecks, setShowHiddenDecks] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [isBrowserOnline, setIsBrowserOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine);
  const [sessionTimer, setSessionTimer] = useState(null);
  const [timerDisplay, setTimerDisplay] = useState('');
  const [timerIsWarning, setTimerIsWarning] = useState(false);
  const timerIntervalRef = useRef(null);
  const [undoStack, setUndoStack] = useState(null);
  const [customDialog, setCustomDialog] = useState(null);
  const usedImages = new Set(cardsOnTable.filter(c => c.type === 'card').map(c => c.img));
  useEffect(() => { setLoadedDeckCards(0); }, [activeDeckData?.name, isLibraryDeckFlipped]);
  const notifyTimeoutRef = useRef(null);
  const notify = (text, time = 4000) => {
    setNotification(text);
    if (notifyTimeoutRef.current) clearTimeout(notifyTimeoutRef.current);
    notifyTimeoutRef.current = setTimeout(() => setNotification(""), time);
  };
  const isPageSecure = typeof window === 'undefined' || window.isSecureContext || window.location.protocol === 'https:' || window.location.hostname === 'localhost';
  const clientPanelMessage = isClientMode
    ? (!roomId
      ? 'Комната не найдена. Попросите психолога прислать ссылку ещё раз.'
      : !isBrowserOnline
        ? 'Нет интернета. Изменения могут не синхронизироваться.'
        : (!user || !isDbConnected)
          ? 'Подключаюсь к общему столу...'
          : !isPageSecure
            ? 'Откройте защищённую ссылку https, чтобы связь работала стабильно.'
            : '')
    : '';
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateOnlineStatus = () => setIsBrowserOnline(typeof navigator === 'undefined' ? true : navigator.onLine);
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);
  const getBoardTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt((dx * dx) + (dy * dy));
  };
  const getBoardTouchCenter = (touches) => ({
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2
  });
  const handleBoardTouchStart = (e) => {
    if (!e.touches || e.touches.length < 2) return;
    if (e.target.closest?.('[data-draggable-element="true"]')) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    e.preventDefault();
    e.stopPropagation();
    const distance = getBoardTouchDistance(e.touches);
    const center = getBoardTouchCenter(e.touches);
    const rect = container.getBoundingClientRect();
    boardPinchRef.current = {
      distance,
      scale: boardScale,
      centerX: center.x - rect.left,
      centerY: center.y - rect.top,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop
    };
  };
  const handleBoardTouchMove = (e) => {
    if (!e.touches || e.touches.length < 2 || !boardPinchRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    e.preventDefault();
    e.stopPropagation();
    const distance = getBoardTouchDistance(e.touches);
    const start = boardPinchRef.current;
    const nextScale = clampBoardScale(start.scale * (distance / Math.max(1, start.distance)));
    const logicalX = (start.scrollLeft + start.centerX) / Math.max(0.01, start.scale);
    const logicalY = (start.scrollTop + start.centerY) / Math.max(0.01, start.scale);
    setBoardScale(nextScale);
    requestAnimationFrame(() => {
      container.scrollLeft = (logicalX * nextScale) - start.centerX;
      container.scrollTop = (logicalY * nextScale) - start.centerY;
    });
  };
  const handleBoardTouchEnd = (e) => {
    if (!e.touches || e.touches.length < 2) boardPinchRef.current = null;
  };
  const askPrompt = (title, defaultValue = '', placeholder = '') => {
    return new Promise((resolve) => {
      setCustomDialog({
        type: 'prompt',
        title,
        defaultValue,
        placeholder,
        onOk: (val) => resolve(val),
        onCancel: () => resolve(null)
      });
    });
  };
  const askConfirm = (title) => {
    return new Promise((resolve) => {
      setCustomDialog({
        type: 'confirm',
        title,
        onOk: () => resolve(true),
        onCancel: () => resolve(false)
      });
    });
  };
  const rtcConfig = {
    iceServers: [
      {
        urls: [
          'stun:stun.l.google.com:19302',
          'stun:stun1.l.google.com:19302',
          'stun:stun2.l.google.com:19302',
          'stun:stun3.l.google.com:19302',
          'stun:stun4.l.google.com:19302'
        ]
      },
      {
        urls: [
          'turn:openrelay.metered.ca:80',
          'turn:openrelay.metered.ca:443',
          'turn:openrelay.metered.ca:80?transport=tcp',
          'turn:openrelay.metered.ca:443?transport=tcp',
          'turns:openrelay.metered.ca:443?transport=tcp'
        ],
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ],
    iceCandidatePoolSize: 10,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require'
  };
  const mediaConstraints = {
    video: {
      width: { ideal: 640, max: 960 },
      height: { ideal: 360, max: 540 },
      frameRate: { ideal: 20, max: 24 },
      facingMode: 'user'
    },
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  };
  const getMediaErrorText = (err) => {
    if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') return 'доступ к камере или микрофону запрещён в браузере';
    if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') return 'камера или микрофон не найдены';
    if (err?.name === 'NotReadableError' || err?.name === 'TrackStartError') return 'камера или микрофон заняты другой программой';
    if (err?.name === 'OverconstrainedError' || err?.name === 'ConstraintNotSatisfiedError') return 'выбранная камера не поддерживает нужные параметры';
    if (err?.name === 'SecurityError') return 'браузер заблокировал камеру из-за настроек безопасности';
    return err?.message || 'неизвестная ошибка камеры';
  };
  const getFriendlyErrorText = (err, fallback = 'неизвестная ошибка') => {
    const message = String(err?.message || '');
    const code = String(err?.code || '');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'похоже, пропал интернет. Проверьте подключение и повторите действие';
    if (code.includes('permission-denied') || message.includes('Missing or insufficient permissions')) return 'нет доступа к данным. Перезайдите в кабинет и попробуйте снова';
    if (code.includes('unavailable') || message.includes('unavailable')) return 'сервер временно недоступен. Подождите минуту и повторите действие';
    if (message.includes('Failed to fetch') || message.includes('NetworkError')) return 'браузер не смог соединиться с сервером. Проверьте интернет или блокировщики';
    if (message.includes('quota') || code.includes('resource-exhausted')) return 'превышен лимит хранения. Удалите лишние данные или попробуйте позже';
    return message || fallback;
  };
  const buildMediaConstraints = (mode = callMediaMode) => ({
    video: mode === 'audio' ? false : {
      ...mediaConstraints.video,
      ...(selectedVideoDeviceId ? { deviceId: { exact: selectedVideoDeviceId } } : {})
    },
    audio: {
      ...mediaConstraints.audio,
      ...(selectedAudioDeviceId ? { deviceId: { exact: selectedAudioDeviceId } } : {})
    }
  });
  const getDefaultMediaConstraints = (mode = callMediaMode) => ({
    video: mode === 'audio' ? false : mediaConstraints.video,
    audio: mediaConstraints.audio
  });
  const attachVideoStream = (videoEl, stream, shouldMute = false) => {
    if (!videoEl || !stream) return;
    videoEl.srcObject = stream;
    videoEl.muted = shouldMute;
    videoEl.playsInline = true;
    videoEl.play().catch(err => console.warn('video play err', err));
  };
  const cleanupLocalStream = (stream) => {
    stream?.getTracks?.().forEach(track => track.stop());
  };
  const isPeerConnected = (pc) => {
    if (!pc) return false;
    return pc.connectionState === 'connected' || pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed';
  };
  const clearCallConnectTimeout = () => {
    if (callConnectTimeoutRef.current) {
      clearTimeout(callConnectTimeoutRef.current);
      callConnectTimeoutRef.current = null;
    }
  };
  const clearAudioFallbackTimeout = () => {
    if (audioFallbackTimeoutRef.current) {
      clearTimeout(audioFallbackTimeoutRef.current);
      audioFallbackTimeoutRef.current = null;
    }
  };
  const scheduleAudioFallback = (pc, modeToUse = callMediaMode) => {
    if (isClientMode || modeToUse === 'audio' || audioFallbackTimeoutRef.current) return;
    setCallStatus('Видео не соединилось. Переключаю на «Только микрофон»...');
    notify('Видео не соединилось. Перезапускаю связь в режиме «Только микрофон». Клиенту нужно будет нажать «Подключиться к аудио».', 9000);
    audioFallbackTimeoutRef.current = setTimeout(async () => {
      audioFallbackTimeoutRef.current = null;
      if (pcRef.current !== pc || isPeerConnected(pc)) return;
      await endNativeCall({ keepAudioMode: true });
      setTimeout(() => startNativeCall('audio'), 400);
    }, 1600);
  };
  const scheduleConnectionWatch = (pc, modeToUse, label) => {
    clearCallConnectTimeout();
    callConnectTimeoutRef.current = setTimeout(() => {
      if (pcRef.current !== pc || pc.connectionState === 'closed' || isPeerConnected(pc)) return;
      console.warn(`[${label}] connection timeout`, pc.connectionState, pc.iceConnectionState);
      if (!isClientMode && modeToUse !== 'audio') {
        scheduleAudioFallback(pc, modeToUse);
        return;
      }
      const message = modeToUse === 'audio'
        ? 'Аудио не соединилось. Используйте внешнюю связь, а стол оставьте открытым.'
        : 'Видео не соединилось. Попросите психолога включить «Только микрофон» или используйте внешнюю связь.';
      setCallStatus(message);
      notify(message, 9000);
    }, 22000);
  };
  const refreshMediaDevices = async (requestAccess = false, mode = callMediaMode) => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      notify("Браузер не поддерживает выбор камеры");
      return;
    }
    let tempStream = null;
    setIsLoadingMediaDevices(true);
    try {
      if (requestAccess) {
        try {
          tempStream = await navigator.mediaDevices.getUserMedia(mode === 'audio' ? { video: false, audio: true } : { video: true, audio: true });
        } catch (err) {
          if (mode !== 'audio') {
            tempStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true }).catch(() => null);
          }
          if (!tempStream) throw err;
        }
      }
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter(device => device.kind === 'videoinput');
      const microphones = devices.filter(device => device.kind === 'audioinput');
      setVideoDevices(cameras);
      setAudioDevices(microphones);
      if (selectedVideoDeviceId && !cameras.some(device => device.deviceId === selectedVideoDeviceId)) {
        setSelectedVideoDeviceId('');
      }
      if (selectedAudioDeviceId && !microphones.some(device => device.deviceId === selectedAudioDeviceId)) {
        setSelectedAudioDeviceId('');
      }
      if (requestAccess) notify(mode === 'audio' ? "Микрофоны обновлены ✓" : "Камеры и микрофоны обновлены ✓");
    } catch (err) {
      notify("Не удалось получить список устройств: " + getMediaErrorText(err), 8000);
    } finally {
      cleanupLocalStream(tempStream);
      setIsLoadingMediaDevices(false);
    }
  };
  const getPreferredMediaStream = async (mode = callMediaMode) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('браузер не поддерживает видеосвязь');
    }
    try {
      return await navigator.mediaDevices.getUserMedia(buildMediaConstraints(mode));
    } catch (err) {
      if (selectedVideoDeviceId || selectedAudioDeviceId) {
        notify(mode === 'audio' ? "Выбранный микрофон не открылся, пробую микрофон по умолчанию..." : "Выбранная камера или микрофон не открылись, пробую устройство по умолчанию...", 6000);
        return await navigator.mediaDevices.getUserMedia(getDefaultMediaConstraints(mode));
      }
      throw err;
    }
  };
  const runSessionCheck = async () => {
    setIsSessionCheckOpen(true);
    setIsRunningSessionCheck(true);
    setSessionCheckResults([]);
    const results = [];
    const pushResult = (item) => {
      results.push(item);
      setSessionCheckResults([...results]);
    };
    const modeLabel = callMediaMode === 'audio' ? 'микрофон' : 'камера и микрофон';
    
    pushResult({
      id: 'room',
      title: 'Комната сессии',
      status: roomId ? 'ok' : 'error',
      details: roomId ? `Комната найдена: ${roomId}` : 'Комната не создана. Войдите как психолог или откройте ссылку клиента.'
    });
    pushResult({
      id: 'server',
      title: 'Синхронизация',
      status: user && isDbConnected ? 'ok' : 'warn',
      details: user && isDbConnected ? 'Связь с базой активна, стол должен синхронизироваться.' : 'База ещё не подключилась. Если это не проходит, обновите страницу.'
    });
    const isSecure = typeof window !== 'undefined' && (window.isSecureContext || window.location.protocol === 'https:' || window.location.hostname === 'localhost');
    pushResult({
      id: 'secure',
      title: 'Доступ браузера',
      status: isSecure ? 'ok' : 'error',
      details: isSecure ? 'Страница открыта безопасно, камера и микрофон могут работать.' : 'Камера и микрофон работают только на https-странице.'
    });
    
    let stream = null;
    if (!navigator.mediaDevices?.getUserMedia) {
      pushResult({
        id: 'media',
        title: 'Камера и микрофон',
        status: 'error',
        details: 'Этот браузер не поддерживает встроенную связь. Лучше открыть в Chrome, Edge или Safari.'
      });
    } else {
      try {
        stream = await navigator.mediaDevices.getUserMedia(buildMediaConstraints(callMediaMode));
        const videoOk = callMediaMode === 'audio' || stream.getVideoTracks().length > 0;
        const audioOk = stream.getAudioTracks().length > 0;
        pushResult({
          id: 'media',
          title: 'Камера и микрофон',
          status: videoOk && audioOk ? 'ok' : 'warn',
          details: videoOk && audioOk ? `${modeLabel} работают. Можно запускать связь.` : `Проверьте ${modeLabel}: браузер не выдал все нужные устройства.`
        });
        refreshMediaDevices(false, callMediaMode);
      } catch (err) {
        pushResult({
          id: 'media',
          title: 'Камера и микрофон',
          status: 'error',
          details: `${getMediaErrorText(err)}. Закройте Zoom/Telegram/браузерные вкладки с камерой и разрешите доступ в адресной строке. Если видео не запускается, выберите «Только микрофон». Если не работает и микрофон, продолжайте работу на платформе, а голос включите во внешнем звонке.`
        });
      } finally {
        cleanupLocalStream(stream);
      }
    }
    
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 2;
      canvas.height = 2;
      canvas.getContext('2d').fillRect(0, 0, 2, 2);
      canvas.toDataURL('image/png');
      const canDownload = 'download' in document.createElement('a');
      pushResult({
        id: 'screenshot',
        title: 'Скриншоты',
        status: canDownload ? 'ok' : 'warn',
        details: canDownload ? 'Снимки стола должны скачиваться на устройство.' : 'Браузер может не скачать файл автоматически. Если не получится, откройте платформу в Chrome или Edge.'
      });
    } catch (err) {
      pushResult({
        id: 'screenshot',
        title: 'Скриншоты',
        status: 'error',
        details: 'Браузер блокирует создание снимка. Обновите страницу и повторите проверку.'
      });
    }
    
    const backup = roomId ? readBoardBackup(roomId, profileUid) : null;
    pushResult({
      id: 'backup',
      title: 'Резервная копия стола',
      status: backup?.elements?.length ? 'ok' : 'warn',
      details: backup?.elements?.length ? `Есть локальная копия: ${backup.elements.length} объектов.` : 'Копия появится автоматически, когда на столе будут карты или фигурки.'
    });
    setIsRunningSessionCheck(false);
    notify("Проверка завершена");
  };
  const updateConnectionStatus = (pc, label, modeToUse = callMediaMode) => {
    const connectionState = pc.connectionState;
    const iceState = pc.iceConnectionState;
    console.log(`[${label}] connectionState:`, connectionState, 'ice:', iceState);
    if (connectionState === 'connected' || iceState === 'connected' || iceState === 'completed') {
      clearCallConnectTimeout();
      clearAudioFallbackTimeout();
      setCallStatus('');
    } else if (connectionState === 'connecting' || iceState === 'checking') {
      setCallStatus('Соединение...');
    } else if (connectionState === 'disconnected' || iceState === 'disconnected') {
      setCallStatus('Пытаюсь восстановить связь...');
    } else if (connectionState === 'failed' || iceState === 'failed') {
      if (!isClientMode && modeToUse !== 'audio') {
        scheduleAudioFallback(pc, modeToUse);
      } else {
        const message = modeToUse === 'audio'
          ? 'Аудио не восстановилось. Используйте внешнюю связь, стол продолжит работать.'
          : 'Видео не восстановилось. Перейдите на «Только микрофон» или внешнюю связь.';
        setCallStatus(message);
        notify(message, 9000);
      }
    } else if (connectionState === 'closed') {
      clearCallConnectTimeout();
      setCallStatus('');
    }
  };
  async function startNativeCall(mode = callMediaMode) {
    const modeToUse = mode === 'audio' ? 'audio' : 'video';
    let stream = null;
    try {
      setCallMediaMode(modeToUse);
      setIsVideoActive(true);
      setCallStatus('Подготовка...');
      processedCandidates.current.clear();
      await new Promise(resolve => setTimeout(resolve, 100));
      setCallStatus(modeToUse === 'audio' ? 'Доступ к микрофону...' : 'Доступ к камере...');
      stream = await getPreferredMediaStream(modeToUse);
      localStreamRef.current = stream;
      refreshMediaDevices(false, modeToUse);
      attachVideoStream(localVideoRef.current, stream, true);
      const pc = new RTCPeerConnection(rtcConfig);
      pcRef.current = pc;
      // ВАЖНО: сначала добавляем треки, потом всё остальное
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
      pc.ontrack = (event) => {
        console.log('[PSY] ontrack получен:', event.streams);
        remoteStreamRef.current = event.streams[0] || null;
        attachVideoStream(remoteVideoRef.current, event.streams[0]);
        clearCallConnectTimeout();
        clearAudioFallbackTimeout();
        setCallStatus('');
      };
      pc.onconnectionstatechange = () => updateConnectionStatus(pc, 'PSY', modeToUse);
      pc.oniceconnectionstatechange = () => updateConnectionStatus(pc, 'PSY', modeToUse);
      pc.onicecandidateerror = (event) => {
        console.warn('[PSY] ICE candidate error:', event);
        if (pc.connectionState !== 'connected') setCallStatus('Проверяю соединение...');
      };
      const callDoc = doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_webrtc');
      // Чистим документ перед стартом
      await setDoc(callDoc, { offerCandidates: [], answerCandidates: [], createdAt: Date.now() });
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          console.log('[PSY] отправляю ICE кандидата');
          updateDoc(callDoc, { offerCandidates: arrayUnion(event.candidate.toJSON()) }).catch(e => console.error('ice send err', e));
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await updateDoc(callDoc, { offer: { type: offer.type, sdp: offer.sdp } });
      // Только после создания offer оповещаем клиента
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { isVideoCallReady: true, callMediaMode: modeToUse }, { merge: true });
      setCallStatus('Ожидание клиента...');
      if (callSnapshotUnsubRef.current) callSnapshotUnsubRef.current();
      let answerSet = false;
      callSnapshotUnsubRef.current = onSnapshot(callDoc, async (snap) => {
        const data = snap.data();
        if (!data) return;
        // Принимаем answer один раз
        if (data.answer && !answerSet && pc.signalingState !== 'closed') {
          try {
            console.log('[PSY] получен answer, ставлю remoteDescription');
            await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
            answerSet = true;
            scheduleConnectionWatch(pc, modeToUse, 'PSY');
          } catch(e) { 
            console.error("[PSY] setRemoteDescription error", e); 
          }
        }
        // ICE-кандидаты от клиента — обрабатываем только после установки remoteDescription
        if (pc.remoteDescription && data.answerCandidates) {
          for (const c of data.answerCandidates) {
            const candKey = JSON.stringify(c);
            if (!processedCandidates.current.has(candKey)) {
              processedCandidates.current.add(candKey);
              try {
                await pc.addIceCandidate(new RTCIceCandidate(c));
                console.log('[PSY] добавил answer кандидата');
              } catch(e) {
                console.warn('[PSY] addIceCandidate err', e);
              }
            }
          }
        }
      });
    } catch (err) {
      cleanupLocalStream(stream);
      if (localStreamRef.current === stream) localStreamRef.current = null;
      clearCallConnectTimeout();
      clearAudioFallbackTimeout();
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      setCallStatus('');
      setIsVideoActive(false);
      notify(`Ошибка связи: ${getMediaErrorText(err)}. Попробуйте «Только микрофон». Если не получится, используйте внешний звонок, а стол оставьте открытым.`, 10000);
      console.error("WebRTC Error:", err);
    }
  }
  async function joinNativeCall() {
    const modeToUse = callMediaMode === 'audio' ? 'audio' : 'video';
    let stream = null;
    try {
      setIsVideoActive(true);
      setCallStatus('Подготовка...');
      processedCandidates.current.clear();
      await new Promise(resolve => setTimeout(resolve, 100));
      setCallStatus(modeToUse === 'audio' ? 'Доступ к микрофону...' : 'Доступ к камере...');
      stream = await getPreferredMediaStream(modeToUse);
      localStreamRef.current = stream;
      refreshMediaDevices(false, modeToUse);
      attachVideoStream(localVideoRef.current, stream, true);
      const pc = new RTCPeerConnection(rtcConfig);
      pcRef.current = pc;
      // ВАЖНО: сначала добавляем треки
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
      pc.ontrack = (event) => {
        console.log('[CLIENT] ontrack получен:', event.streams);
        remoteStreamRef.current = event.streams[0] || null;
        attachVideoStream(remoteVideoRef.current, event.streams[0]);
        clearCallConnectTimeout();
        setCallStatus('');
      };
      pc.onconnectionstatechange = () => updateConnectionStatus(pc, 'CLIENT', modeToUse);
      pc.oniceconnectionstatechange = () => updateConnectionStatus(pc, 'CLIENT', modeToUse);
      pc.onicecandidateerror = (event) => {
        console.warn('[CLIENT] ICE candidate error:', event);
        if (pc.connectionState !== 'connected') setCallStatus('Проверяю соединение...');
      };
      const callDoc = doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_webrtc');
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          console.log('[CLIENT] отправляю ICE кандидата');
          updateDoc(callDoc, { answerCandidates: arrayUnion(event.candidate.toJSON()) }).catch(e => console.error('ice send err', e));
        }
      };
      // Ждём offer от психолога (если ещё не появился — ждём через onSnapshot)
      setCallStatus('Ожидание сигнала от психолога...');
      let offerHandled = false;
      if (callSnapshotUnsubRef.current) callSnapshotUnsubRef.current();
      callSnapshotUnsubRef.current = onSnapshot(callDoc, async (snap) => {
        const data = snap.data();
        if (!data) return;
        // Обрабатываем offer один раз
        if (data.offer && !offerHandled && pc.signalingState === 'stable') {
          offerHandled = true;
          try {
            console.log('[CLIENT] получен offer, ставлю remoteDescription');
            setCallStatus('Соединение...');
            await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await updateDoc(callDoc, { answer: { type: answer.type, sdp: answer.sdp } });
            scheduleConnectionWatch(pc, modeToUse, 'CLIENT');
            console.log('[CLIENT] answer отправлен');
          } catch(e) {
            console.error('[CLIENT] обработка offer ошибка:', e);
            offerHandled = false;
          }
        }
        // ICE-кандидаты от психолога
        if (pc.remoteDescription && data.offerCandidates) {
          for (const c of data.offerCandidates) {
            const candKey = JSON.stringify(c);
            if (!processedCandidates.current.has(candKey)) {
              processedCandidates.current.add(candKey);
              try {
                await pc.addIceCandidate(new RTCIceCandidate(c));
                console.log('[CLIENT] добавил offer кандидата');
              } catch(e) {
                console.warn('[CLIENT] addIceCandidate err', e);
              }
            }
          }
        }
      });
    } catch (err) {
      cleanupLocalStream(stream);
      if (localStreamRef.current === stream) localStreamRef.current = null;
      clearCallConnectTimeout();
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      setCallStatus('');
      setIsVideoActive(false);
      notify(`Ошибка связи: ${getMediaErrorText(err)}. Попросите психолога переключить звонок на «Только микрофон». Если не получится, созвонитесь отдельно, а стол оставьте открытым.`, 10000);
      console.error("WebRTC Error:", err);
    }
  }
  async function endNativeCall(options = {}) {
    const { keepAudioMode = false } = options;
    clearCallConnectTimeout();
    clearAudioFallbackTimeout();
    if (callSnapshotUnsubRef.current) {
      callSnapshotUnsubRef.current();
      callSnapshotUnsubRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    cleanupLocalStream(localStreamRef.current);
    localStreamRef.current = null;
    cleanupLocalStream(remoteStreamRef.current);
    remoteStreamRef.current = null;
    if (localVideoRef.current?.srcObject) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current?.srcObject) {
      remoteVideoRef.current.srcObject = null;
    }
    setIsVideoActive(false);
    setCallStatus('');
    if (!isClientMode) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { isVideoCallReady: false, callMediaMode: keepAudioMode ? 'audio' : 'video' }, { merge: true });
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_webrtc'));
    }
  }
  useEffect(() => {
    if (isVideoActive && isClientMode && roomId) {
      const callDoc = doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_webrtc');
      const unsub = onSnapshot(callDoc, (docSnap) => {
        if (!docSnap.exists() && isVideoActive) {
          endNativeCall();
          notify(callMediaMode === 'audio' ? 'Видео перезапускается в режиме аудио' : 'Психолог завершил звонок', 5000);
        }
      });
      return () => unsub();
    }
  }, [isVideoActive, isClientMode, roomId, callMediaMode]);
  useEffect(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (!sessionTimer?.running) {
      setTimerDisplay('');
      setTimerIsWarning(false);
      return;
    }
    const tick = () => {
      const elapsed = Date.now() - sessionTimer.startedAt;
      const remaining = sessionTimer.duration - elapsed;
      if (remaining <= 0) {
        setTimerDisplay('00:00');
        setTimerIsWarning(true);
        clearInterval(timerIntervalRef.current);
        return;
      }
      const m = Math.floor(remaining / 60000);
      const s = Math.floor((remaining % 60000) / 1000);
      setTimerDisplay(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
      setTimerIsWarning(remaining < 5 * 60 * 1000);
    };
    tick();
    timerIntervalRef.current = setInterval(tick, 1000);
    return () => clearInterval(timerIntervalRef.current);
  }, [sessionTimer]);
  const startTimer = async (minutes = 90) => {
    const data = { startedAt: Date.now(), duration: minutes * 60 * 1000, running: true };
    setSessionTimer(data);
    if (isDbConnected && roomId) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_timer_state'), data);
    }
    notify(`Таймер запущен: ${minutes} минут ⏱`);
  };
  const stopTimer = async () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setSessionTimer(null);
    setTimerDisplay('');
    setTimerIsWarning(false);
    if (isDbConnected && roomId) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_timer_state'));
    }
  };
  useEffect(() => {
    if (dice.timestamp > prevDiceTime.current) {
      if (prevDiceTime.current !== 0) {
        playSound('dice', isMuted);
        setIsAnimating(true);
        const interval = setInterval(() => setVisualDice(Math.floor(Math.random() * 6) + 1), 80);
        const timeout = setTimeout(() => {
          clearInterval(interval);
          setVisualDice(dice.value);
          setIsAnimating(false);
        }, 600);
        prevDiceTime.current = dice.timestamp;
        return () => { clearInterval(interval); clearTimeout(timeout); };
      } else {
        setVisualDice(dice.value);
        prevDiceTime.current = dice.timestamp;
      }
    }
  }, [dice.timestamp, dice.value, isMuted]);
  useEffect(() => {
    if (diceD10.timestamp > prevDiceTimeD10.current) {
      if (prevDiceTimeD10.current !== 0) {
        playSound('dice', isMuted);
        setIsAnimatingD10(true);
        const interval = setInterval(() => setVisualDiceD10(Math.floor(Math.random() * 10) + 1), 80);
        const timeout = setTimeout(() => {
          clearInterval(interval);
          setVisualDiceD10(diceD10.value);
          setIsAnimatingD10(false);
        }, 600);
        prevDiceTimeD10.current = diceD10.timestamp;
        return () => { clearInterval(interval); clearTimeout(timeout); };
      } else {
        setVisualDiceD10(diceD10.value);
        prevDiceTimeD10.current = diceD10.timestamp;
      }
    }
  }, [diceD10.timestamp, diceD10.value, isMuted]);
  useEffect(() => {
    if (diceD12.timestamp > prevDiceTimeD12.current) {
      if (prevDiceTimeD12.current !== 0) {
        playSound('dice', isMuted);
        setIsAnimatingD12(true);
        const interval = setInterval(() => setVisualDiceD12(Math.floor(Math.random() * 12) + 1), 80);
        const timeout = setTimeout(() => {
          clearInterval(interval);
          setVisualDiceD12(diceD12.value);
          setIsAnimatingD12(false);
        }, 600);
        prevDiceTimeD12.current = diceD12.timestamp;
        return () => { clearInterval(interval); clearTimeout(timeout); };
      } else {
        setVisualDiceD12(diceD12.value);
        prevDiceTimeD12.current = diceD12.timestamp;
      }
    }
  }, [diceD12.timestamp, diceD12.value, isMuted]);
  useEffect(() => {
    const init = async () => {
      очиститьСтарыеКопииСтола();
      // Сначала ждём, пока Firebase достанет сохранённого пользователя: иначе
      // signInAnonymously подменил бы вошедшего по почте на нового анонимного.
      await new Promise((resolve) => { const off = onAuthStateChanged(auth, () => { off(); resolve(); }); });
      const hrefВхода = isSignInWithEmailLink(auth, window.location.href) ? window.location.href : '';
      if (hrefВхода) {
        // одноразовый код не должен оставаться в адресной строке
        try { window.history.replaceState(null, '', window.location.origin + window.location.pathname); } catch (e) {}
      } else if (!auth.currentUser) {
        try { await signInAnonymously(auth); } catch (e) {}
      }
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (u) setIsDbConnected(true);
        setAppLoading(false);
        // Письмо открыли в другой вкладке: вход состоялся там, а здесь экран «Письмо отправлено» ждёт.
        // Firebase сообщает о смене пользователя и этой вкладке — входим сразу, без обновления страницы.
        if (u && !u.isAnonymous && u.email && письмоОтправленоРеф.current) {
          продолжитьВходРеф.current(u).then(вошёл => { if (вошёл) setПисьмоОтправленоНа(''); }).catch(() => {
            notify('Не удалось проверить подписку. Проверьте интернет и обновите страницу.', 6000);
          });
        }
      });
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) {
        setRoomId(roomParam);
        roomIdRef.current = roomParam;
        setIsClientMode(true);
        window._isClientMode = true;
        const lastClientRoom = readJsonStorage(LAST_CLIENT_ROOM_STORAGE_KEY);
        const activeClientRoomInTab = (() => {
          try { return window.sessionStorage.getItem(ACTIVE_CLIENT_ROOM_SESSION_KEY); } catch (e) { return ''; }
        })();
        const canRestoreClient = lastClientRoom?.id === roomParam && activeClientRoomInTab === roomParam && lastClientRoom?.updatedAt && (Date.now() - lastClientRoom.updatedAt < LAST_ROOM_TTL_MS);
        if (canRestoreClient && lastClientRoom.userName) {
          setClientNameInput(lastClientRoom.userName);
          setUserName(lastClientRoom.userName);
          setIsAuthorized(true);
          setInRoom(true);
        } else if (lastClientRoom?.id === roomParam && lastClientRoom?.updatedAt && (Date.now() - lastClientRoom.updatedAt < LAST_ROOM_TTL_MS) && lastClientRoom.userName) {
          setClientNameInput(lastClientRoom.userName);
        }
      } else {
        const lastClientRoom = readJsonStorage(LAST_CLIENT_ROOM_STORAGE_KEY);
        const activeClientRoomInTab = (() => {
          try { return window.sessionStorage.getItem(ACTIVE_CLIENT_ROOM_SESSION_KEY); } catch (e) { return ''; }
        })();
        const canRestoreClient = lastClientRoom?.id && activeClientRoomInTab === lastClientRoom.id && lastClientRoom?.updatedAt && (Date.now() - lastClientRoom.updatedAt < LAST_ROOM_TTL_MS);
        if (canRestoreClient) {
          setRoomId(lastClientRoom.id);
          roomIdRef.current = lastClientRoom.id;
          setIsClientMode(true);
          window._isClientMode = true;
          if (lastClientRoom.userName) {
            setClientNameInput(lastClientRoom.userName);
            setUserName(lastClientRoom.userName);
            setIsAuthorized(true);
            setInRoom(true);
          }
        }
        if (!canRestoreClient && !hrefВхода) войтиСохранённымПсихологом();
      }
      if (hrefВхода && !входПоСсылкеЗапущен) {
        входПоСсылкеЗапущен = true;
        setShowKeyPrompt(true);
        let почта = '';
        try { почта = window.localStorage.getItem(PSY_EMAIL_STORAGE_KEY) || ''; } catch (e) {}
        if (почта) {
          завершитьВходПоСсылке(почта, hrefВхода);
        } else {
          // ссылку открыли в другом браузере — почты тут нет, спросим ещё раз
          setСсылкаВхода(hrefВхода);
          notify('Введите почту, на которую пришла ссылка, чтобы завершить вход.', 7000);
        }
      }
    };
    init();
  }, []);
  useEffect(() => {
    if (typeof window !== 'undefined') window.localStorage.setItem('makVideoDeviceId', selectedVideoDeviceId || '');
  }, [selectedVideoDeviceId]);
  useEffect(() => {
    if (typeof window !== 'undefined') window.localStorage.setItem('makAudioDeviceId', selectedAudioDeviceId || '');
  }, [selectedAudioDeviceId]);
  useEffect(() => {
    if (!roomId || isClientMode || !profileUid) return;
    writeJsonStorage(`${LAST_ROOM_STORAGE_KEY}_${profileUid}`, {
      id: roomId,
      updatedAt: Date.now(),
      userName,
      custom: свояСсылка
    });
    try {
      window.sessionStorage.setItem(ACTIVE_ROOM_SESSION_KEY, roomId);
    } catch (e) {}
  }, [roomId, isClientMode, userName, profileUid, свояСсылка]);
  useEffect(() => {
    if (!roomId || !isClientMode || !isAuthorized || !userName) return;
    writeJsonStorage(LAST_CLIENT_ROOM_STORAGE_KEY, {
      id: roomId,
      updatedAt: Date.now(),
      userName
    });
    try {
      window.sessionStorage.setItem(ACTIVE_CLIENT_ROOM_SESSION_KEY, roomId);
    } catch (e) {}
  }, [roomId, isClientMode, isAuthorized, userName]);
  useEffect(() => {
    if (!roomId || !isAuthorized || isClientMode || !profileUid) return;
    const elementsToBackup = cardsOnTable.filter(c => !c.id?.startsWith('_'));
    const backup = readBoardBackup(roomId, profileUid);
    setHasLocalBoardBackup(Boolean(backup?.elements?.length));
    if (elementsToBackup.length === 0) return;
    writeJsonStorage(getBoardBackupKey(roomId, profileUid), {
      roomId,
      elements: elementsToBackup,
      tableBg,
      activeDeckData,
      updatedAt: Date.now()
    });
    setHasLocalBoardBackup(true);
  }, [roomId, isAuthorized, isClientMode, cardsOnTable, tableBg, activeDeckData, profileUid]);
  useEffect(() => {
    if (isVideoModalOpen) refreshMediaDevices(false, callMediaMode);
  }, [isVideoModalOpen, callMediaMode]);
  useEffect(() => {
    saveStoredDeckIds('makFavoriteDecksV1', favoriteDeckIds);
  }, [favoriteDeckIds]);
  useEffect(() => {
    saveStoredDeckIds('makHiddenDecksV1', hiddenDeckIds);
  }, [hiddenDeckIds]);
  const publicRoomCollectionRef = (targetRoomId = roomId) => collection(db, 'artifacts', appId, 'public', 'data', `room_${targetRoomId}`);
  const publicRoomDocRef = (targetRoomId, elementId) => doc(db, 'artifacts', appId, 'public', 'data', `room_${targetRoomId}`, elementId);
  const privateRoomNotesCollectionRef = (targetRoomId = roomId) => collection(db, 'artifacts', appId, 'users', profileUid, 'private_room_notes', targetRoomId, 'items');
  const privateRoomNoteDocRef = (targetRoomId, elementId) => doc(db, 'artifacts', appId, 'users', profileUid, 'private_room_notes', targetRoomId, 'items', elementId);
  const isPrivateElement = (element) => element?.type === 'private-text';
  const getElementDocRef = (targetRoomId, element) => {
    if (!isPrivateElement(element)) return publicRoomDocRef(targetRoomId, element.id);
    if (!profileUid || !matchesSession(auth.currentUser, профиль)) {
      throw new Error('Войдите в кабинет для работы с личной заметкой.');
    }
    return privateRoomNoteDocRef(targetRoomId, element.id);
  };
  const writeElementToRoom = (targetRoomId, element) => setDoc(getElementDocRef(targetRoomId, element), element);
  const updateElementOnTable = (element, updates) => updateDoc(getElementDocRef(roomId, element), updates).catch(e => notify("Ошибка сохранения объекта: " + getFriendlyErrorText(e)));
  const deleteElementFromRoom = (targetRoomId, element) => deleteDoc(getElementDocRef(targetRoomId, element));
  const ownerLibrary = !isClientMode && этоВладелица(user, профиль);
  const deckSession = useCardAccess({
    user, host: isClientMode ? null : profileUid, room: inRoom && isAuthorized ? roomId : null,
    guest: isClientMode ? guestAccess : null, active: activeDeckData, open: isLibraryDeckFlipped,
    table: cardsOnTable, publish: publishCardAccess
  });
  const archive = ownerLibrary && deckSession.library?.archive;
  const drive = ownerLibrary && deckSession.library?.drive;
  useEffect(() => {
    let stopped = false;
    setArchiveDecks([]);
    setBaseDecks([]);
    setIsBaseDecksLoading(!!drive);
    if (archive) loadOwnerDecks(archive).then(decks => { if (!stopped) setArchiveDecks(decks); });
    if (drive) loadBaseDecks(drive).then(decks => {
      if (!stopped) {
        setBaseDecks(decks);
        setIsBaseDecksLoading(false);
      }
    });
    return () => { stopped = true; };
  }, [archive, drive]);
  useEffect(() => {
    if (!profileUid || !isDbConnected || isClientMode) {
      setCloudDecks([]);
      setSavedNotes([]);
      return;
    }
    const unsubDecks = onSnapshot(collection(db, 'artifacts', appId, 'users', profileUid, 'saved_decks'), (s) => {
      setCloudDecks(s.docs.map(d => ({ ...d.data(), id: d.id })));
    });
    const unsubNotes = onSnapshot(collection(db, 'artifacts', appId, 'users', profileUid, 'saved_notes'), (s) => {
      setSavedNotes(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt - a.createdAt));
    });
    return () => { unsubDecks(); unsubNotes(); };
  }, [profileUid, isDbConnected, isClientMode]);
  // пока колода выбирается и пишется в комнату, «пустой» снимок комнаты не должен её сбрасывать
  const идётЗаписьКолоды = useRef(false);
  useEffect(() => {
    if (!user || !isAuthorized || !roomId) return;
    let publicElements = [];
    let privateElements = [];
    const mergeElements = () => setCardsOnTable([...publicElements, ...privateElements]);
    const tUnsub = onSnapshot(publicRoomCollectionRef(roomId), (snap) => {
      const cards = [];
      let roomAccess = null;
      let естьТаймер = false;
      let естьКолода = false;
      snap.docs.forEach(d => {
        const data = d.data();
        if (d.id === '_dice_state') setDice({ value: data.value, timestamp: data.timestamp });
        else if (d.id === '_dice_d10_state') setDiceD10({ value: data.value, timestamp: data.timestamp });
        else if (d.id === '_dice_d12_state') setDiceD12({ value: data.value, timestamp: data.timestamp });
        else if (d.id === '_dice_type') setDiceType(data.type || 6);
        else if (d.id === '_settings') {
          if (data.platformName) setPlatformName(data.platformName);
          if (data.tableBg && typeof data.tableBg === 'object') setTableBg(data.tableBg);
          if (data.figureViewMode) setFigureViewMode(data.figureViewMode);
          if (data.isVideoCallReady !== undefined) setIsVideoCallReady(data.isVideoCallReady);
          if (data.callMediaMode) setCallMediaMode(data.callMediaMode === 'audio' ? 'audio' : 'video');
          if (data.externalCallLink !== undefined) setExternalCallLink(data.externalCallLink);
        }
        else if (d.id === '_library_state') {
          const libraryData = data;
          if (libraryData.isOpen !== undefined && !window._isClientMode) setIsLibraryOpen(libraryData.isOpen);
          if (libraryData.isFullscreen !== undefined && !window._isClientMode) setIsLibraryFullscreen(libraryData.isFullscreen);
          if (libraryData.isFlipped !== undefined) setIsLibraryDeckFlipped(libraryData.isFlipped);
        }
        else if (d.id === '_author_access') roomAccess = { ...data, room: roomId };
        else if (d.id === '_active_deck') { естьКолода = true; setActiveDeckData(data); }
        else if (d.id === '_timer_state') { естьТаймер = true; setSessionTimer(data); }
        else if (!d.id.startsWith('_')) {
          if (data.type === 'private-text') {
            if (!isClientMode && profileUid) {
              setDoc(privateRoomNoteDocRef(roomId, d.id), { ...data, id: d.id, type: 'private-text' })
                .then(() => deleteDoc(publicRoomDocRef(roomId, d.id)))
                .catch(() => {});
            }
          } else {
            cards.push({ id: d.id, ...data });
          }
        }
      });
      // таймер и колода убраны (например, «Завершить сессию») — убираем и у себя
      if (isClientMode) setGuestAccess(roomAccess);
      if (!естьТаймер) setSessionTimer(null);
      if (!естьКолода && !идётЗаписьКолоды.current) setActiveDeckData(null);
      publicElements = cards;
      mergeElements();
    });
    const pUnsub = !isClientMode && profileUid
      ? onSnapshot(privateRoomNotesCollectionRef(roomId), (snap) => {
          privateElements = snap.docs.map(d => ({ id: d.id, ...d.data(), type: 'private-text' }));
          mergeElements();
        })
      : () => {};
    const cUnsub = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', `room_${roomId}_cursors`), (s) => {
      const cur = {}; const now = Date.now();
      s.docs.forEach(d => { if (d.id !== user.uid && now - d.data().timestamp < 10000) cur[d.id] = d.data(); });
      setCursors(cur);
    });
    return () => { tUnsub(); pUnsub(); cUnsub(); };
  }, [user, profileUid, isAuthorized, roomId, isDbConnected, isClientMode]);
  const handleMouseMove = (e) => {
    if (!isAuthorized || !isDbConnected || !user || !roomId) return;
    const now = Date.now();
    // Раньше положение курсора уходило в базу каждые 0,1 сек всё время, пока
    // движется мышь — за одну сессию это десятки тысяч записей. Теперь часто
    // пишем только при включённой указке, а в обычном режиме — редко, и лишь
    // когда курсор действительно сместился.
    const интервал = isLaserMode ? 150 : 700;
    if (now - lastCursorSync.current < интервал) return;
    const board = boardRef.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) / Math.max(0.01, boardScale);
    const y = (clientY - rect.top) / Math.max(0.01, boardScale);
    const прошлый = lastCursorPos.current;
    const порог = isLaserMode ? 3 : 12;
    if (прошлый.x !== null && Math.abs(x - прошлый.x) < порог && Math.abs(y - прошлый.y) < порог) return;
    lastCursorSync.current = now;
    lastCursorPos.current = { x, y };
    setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}_cursors`, user.uid), {
      x, y, color: myCursorColor, timestamp: now, name: userName, isLaser: isLaserMode
    }).catch(() => {});
  };
  const editPlatformName = async () => {
    const newName = await askPrompt("Название вашего кабинета:", platformName);
    if (newName && newName.trim() !== "") {
      const val = newName.trim();
      setPlatformName(val);
      if (isDbConnected && user && roomId) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { platformName: val }, { merge: true });
      }
    }
  };
  const editExternalCallLink = async () => {
    const newLink = await askPrompt("Ссылка на видеозвонок (Zoom, Телемост, MAX, VK-звонки):", externalCallLink, "https://...");
    if (newLink === null) return;
    const val = newLink.trim();
    setExternalCallLink(val);
    if (isDbConnected && user && roomId) {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { externalCallLink: val }, { merge: true });
    }
    notify(val ? "Ссылка на звонок сохранена ✓" : "Ссылка на звонок убрана");
  };
  const updateGlobalFigureView = async (mode) => {
    if (!isDbConnected || !roomId) return;
    setFigureViewMode(mode);
    await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { figureViewMode: mode }, { merge: true });
  };
  const syncLibraryUI = async (updates) => {
    if (isClientMode || !isDbConnected || !roomId) return;
    await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_library_state'), updates, { merge: true });
  };
  const toggleLibrary = () => {
    const newState = !isLibraryOpen;
    setIsLibraryOpen(newState);
    syncLibraryUI({ isOpen: newState });
  };
  const toggleFullscreen = () => {
    const newState = !isLibraryFullscreen;
    setIsLibraryFullscreen(newState);
    syncLibraryUI({ isFullscreen: newState });
  };
  const toggleDeckFlip = () => {
    const newState = !isLibraryDeckFlipped;
    setIsLibraryDeckFlipped(newState);
    syncLibraryUI({ isFlipped: newState });
  };
  const selectDeck = async (deck) => {
    if (isClientMode) return;
    if (isAuthorDeck(deck) && !deckSession.access) {
      deckSession.retry();
      notify("Проверяю доступ к авторской колоде. Попробуйте ещё раз через несколько секунд.");
      return;
    }
    идётЗаписьКолоды.current = true;
    setIsLibraryDeckFlipped(false);
    setSelectedDeckId(deck.id);
    setActiveDeckData(deck);
    preloadDeckImages(deck);
    const currentRoomId = roomIdRef.current || roomId;
    if (!currentRoomId) {
      идётЗаписьКолоды.current = false;
      notify("Ошибка: сессия не найдена. Перезайдите.");
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.set(publicRoomDocRef(currentRoomId, '_active_deck'), {
        id: deck.id,
        name: deck.name,
        cards: deck.cards || [],
        backImage: deck.backImage || null,
        boxImage: deck.boxImage || null,
        cardBacks: deck.cardBacks || []
      });
      batch.set(publicRoomDocRef(currentRoomId, '_library_state'), { isFlipped: false }, { merge: true });
      await batch.commit();
      notify(`Колода "${deck.name}" активирована ✓`);
    } catch(e) {
      notify("Ошибка синхронизации: " + e.message);
    } finally {
      идётЗаписьКолоды.current = false;
    }
  };
  // Общий вход в кабинет психолога (по ссылке из письма).
  const enterRoomAsPsy = (name, логин, uid) => {
    let своиКабинет = true;
    if (!roomId) {
      const прежний = readJsonStorage(LAST_ROOM_STORAGE_KEY);
      const сохранённый = readJsonStorage(`${LAST_ROOM_STORAGE_KEY}_${uid}`)
        || (прежний?.userName === name + ' (Мастер)' ? прежний : null);
      const постоянная = идКомнатыПсихолога(логин || name);
      // если психолог сам сменил ссылку, уважаем его выбор
      const выбранная = (сохранённый?.id && сохранённый?.custom) ? сохранённый.id : постоянная;
      setСвояСсылка(Boolean(сохранённый?.custom && сохранённый.id === выбранная));
      setRoomId(выбранная);
      roomIdRef.current = выбранная;
    } else {
      своиКабинет = false;
      roomIdRef.current = roomId;
    }
    setЛогинПсихолога(логин || name);
    setUserName(name + " (Мастер)");
    setIsClientMode(false); window._isClientMode = false; setIsAuthorized(true); setInRoom(true); setShowKeyPrompt(false);
    notify(своиКабинет ? `Привет, ${name}! Ваш кабинет на месте, загружаю колоды...` : `Привет, ${name}! Загружаю колоды...`);
  };
  const прочитатьДоступ = async (раздел, ключ) => {
    const снимок = await getDocFromServer(doc(db, 'artifacts', appId, раздел, ключ));
    return снимок.exists() ? снимок.data() : null;
  };
  // Единая точка входа психолога после того, как в Firebase появился пользователь с почтой:
  // подписка -> кабинет (или отказ). Вызывается из автовхода, из входа по ссылке и из слушателя смены
  // пользователя; повторные и одновременные вызовы получают тот же результат и кабинет не открывают дважды.
  const входПсихолога = useRef({ состояние: 'нет', обещание: null, почта: '', uid: '' });
  const письмоОтправленоРеф = useRef('');
  письмоОтправленоРеф.current = письмоОтправленоНа;
  const продолжитьВходРеф = useRef(null);
  const продолжитьВходПсихолога = (u) => {
    const в = входПсихолога.current;
    const почтаU = String(u?.email || '').toLowerCase();
    // «уже вошли» и «вход идёт» относятся к конкретной почте и пользователю; другая почта — входим заново
    const тотЖе = в.почта === почтаU && в.uid === u.uid;
    if (тотЖе && в.состояние === 'вошёл') return Promise.resolve(true);
    if (тотЖе && в.состояние === 'идёт') return в.обещание;
    const попытка = { состояние: 'идёт', обещание: null, почта: почтаU, uid: u.uid };
    входПсихолога.current = попытка;
    попытка.обещание = (async () => {
      try {
        const доступ = await resolveProfile(u, прочитатьДоступ);
        const текущий = auth.currentUser;
        if (входПсихолога.current !== попытка || текущий?.uid !== попытка.uid ||
            текущий?.email?.toLowerCase() !== почтаU) return false;
        if (!доступ || !matchesSession(текущий, доступ)) {
          попытка.состояние = 'нет';
          await отказатьБезПодписки();
          return false;
        }
        setПрофиль(доступ);
        enterRoomAsPsy(доступ.name, доступ.login, доступ.profileUid);
        попытка.состояние = 'вошёл';
        return true;
      } catch (e) {
        попытка.состояние = 'нет';
        throw e;
      }
    })();
    return попытка.обещание;
  };
  продолжитьВходРеф.current = продолжитьВходПсихолога;
  const входПоПаролю = (логин, пароль) => loginOwner(логин, пароль,
    (почта, значение) => signInWithEmailAndPassword(auth, почта, значение),
    async u => {
      if (auth.currentUser?.uid !== u.uid) return false;
      setUser(u);
      setIsDbConnected(true);
      const открыт = await продолжитьВходПсихолога(u);
      if (открыт) {
        setPasswordLogin(false);
        setСсылкаВхода('');
        setПисьмоОтправленоНа('');
      }
      return открыт;
    });
  const сохранитьПароль = async (_, пароль) => {
    const текущий = auth.currentUser;
    if (!canSetOwnerPassword(текущий, профиль)) throw new Error('Требуется основной вход');
    const google = new GoogleAuthProvider();
    google.setCustomParameters({ login_hint: ПОЧТА_ВЛАДЕЛИЦЫ });
    const подтверждение = await reauthenticateWithPopup(текущий, google);
    if (подтверждение.user.uid !== текущий.uid || !canSetOwnerPassword(auth.currentUser, профиль)) {
      throw Object.assign(new Error('Нужен основной аккаунт'), { code: 'auth/user-mismatch' });
    }
    await updatePassword(текущий, пароль);
    setPasswordSettings(false);
    notify('Пароль для входа сохранён', 5000);
    return true;
  };
  // Пока виден экран «Письмо отправлено»: письмо могли открыть в другой вкладке и привязать почту к тому же
  // анонимному пользователю (uid не меняется, onAuthStateChanged молчит). Поэтому слушаем смену токена,
  // раз в 3 секунды обновляем пользователя с сервера и проверяем сразу при возврате на вкладку.
  useEffect(() => {
    if (!письмоОтправленоНа || isClientMode) return;
    let занят = false;
    let снято = false;
    const проверить = async () => {
      if (занят || снято) return;
      занят = true;
      try {
        if (auth.currentUser && auth.currentUser.isAnonymous) {
          try { await auth.currentUser.reload(); } catch (e) {}
        }
        const u = auth.currentUser;
        if (!снято && u && !u.isAnonymous && u.email) {
          const вошёл = await продолжитьВходРеф.current(u);
          if (вошёл && !снято) setПисьмоОтправленоНа('');
        }
      } catch (e) {
        // сеть моргнула — тихо, следующая проверка через 3 секунды
      } finally {
        занят = false;
      }
    };
    const отписатьТокен = onIdTokenChanged(auth, (u) => { if (u && !u.isAnonymous && u.email) проверить(); });
    const таймер = setInterval(проверить, 3000);
    const приВозврате = () => { if (document.visibilityState !== 'hidden') проверить(); };
    window.addEventListener('focus', приВозврате);
    document.addEventListener('visibilitychange', приВозврате);
    return () => {
      снято = true;
      clearInterval(таймер);
      отписатьТокен();
      window.removeEventListener('focus', приВозврате);
      document.removeEventListener('visibilitychange', приВозврате);
    };
  }, [письмоОтправленоНа, isClientMode]);
  // Нет подписки: выходим из почтового аккаунта и возвращаем анонимный вход, чтобы приложение не осталось без пользователя.
  const отказатьБезПодписки = async () => {
    try { await signOut(auth); } catch (e) {}
    try { await signInAnonymously(auth); } catch (e) {}
    notify('Подписка не найдена или закончилась. Напишите Юлии.', 7000);
  };
  // Проверка подписки у уже вошедшего по почте (после перезагрузки страницы). Тихо, если вошедшего нет.
  const войтиСохранённымПсихологом = async () => {
    const u = auth.currentUser;
    if (!u || u.isAnonymous || !u.email) return;
    try {
      await продолжитьВходПсихолога(u);
    } catch (e) {
      notify('Не удалось проверить подписку. Проверьте интернет и войдите по ссылке ещё раз.', 6000);
    }
  };
  // Шаг 1: отправить письмо со ссылкой. Ссылка ведёт на главную страницу сайта БЕЗ ?room, иначе человек окажется в режиме клиента.
  const отправитьПисьмоСоСсылкой = async (почта) => {
    try {
      await sendSignInLinkToEmail(auth, почта, {
        url: window.location.origin + window.location.pathname,
        handleCodeInApp: true
      });
      try { window.localStorage.setItem(PSY_EMAIL_STORAGE_KEY, почта); } catch (e) {}
      setПисьмоОтправленоНа(почта);
      return true;
    } catch (e) {
      notify(текстОшибкиВхода(e), 6000);
      return false;
    }
  };
  const прислатьСсылкуДляВхода = async () => {
    const почта = emailInput.trim().toLowerCase();
    if (!почта || !почта.includes('@')) return notify('Введите вашу почту');
    setIsCheckingKey(true);
    await отправитьПисьмоСоСсылкой(почта);
    setIsCheckingKey(false);
  };
  // Ссылку, на которой уже пробовали войти (и не вышло), автоматически заменяем новым письмом лишь один раз.
  const ссылкаСАвтоповтором = useRef('');
  // Шаг 2: человек открыл ссылку из письма. Привязываем почту к уже существующему анонимному
  // пользователю (uid и накопленные данные сохраняются) либо входим в аккаунт, который уже есть.
  const завершитьВходПоСсылке = async (почтаВвод, ссылка) => {
    const почта = String(почтаВвод || '').trim().toLowerCase();
    if (!почта) return notify('Введите почту, на которую пришла ссылка');
    setIsCheckingKey(true);
    let вошли = false;
    let ошибка = null;
    try {
      let готовыйАккаунт = '';
      try { готовыйАккаунт = window.localStorage.getItem(PSY_EXISTING_ACCOUNT_KEY) || ''; } catch (e) {}
      const текущий = auth.currentUser;
      if (текущий && текущий.isAnonymous && готовыйАккаунт !== почта) {
        try {
          await linkWithCredential(текущий, EmailAuthProvider.credentialWithLink(почта, ссылка));
        } catch (e) {
          if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') {
            // эта почта уже есть на другом устройстве — входим в тот аккаунт
            try {
              await signInWithCredential(auth, e.credential || EmailAuthProvider.credentialWithLink(почта, ссылка));
            } catch (e2) {
              // одноразовый код мог уже израсходоваться: пометим почту, следующая ссылка пойдёт сразу во вход
              try { window.localStorage.setItem(PSY_EXISTING_ACCOUNT_KEY, почта); } catch (e3) {}
              throw e2;
            }
          } else {
            throw e;
          }
        }
      } else {
        await signInWithEmailLink(auth, почта, ссылка);
      }
    } catch (e) {
      ошибка = e;
    }
    // Что бы ни случилось выше, судим по факту: если Firebase уже держит нашего пользователя с почтой
    // (вход мог пройти, а ошибка прийти позже или из другой вкладки), продолжаем вход, а не пугаем ошибкой.
    const вошедший = auth.currentUser;
    const почтаВошедшего = (вошедший?.email || '').toLowerCase();
    if (вошедший && !вошедший.isAnonymous && почтаВошедшего && (!ошибка || почтаВошедшего === почта)) {
      setUser(вошедший); setIsDbConnected(true);
      try { window.localStorage.removeItem(PSY_EMAIL_STORAGE_KEY); window.localStorage.removeItem(PSY_EXISTING_ACCOUNT_KEY); } catch (e) {}
      setСсылкаВхода('');
      try {
        вошли = await продолжитьВходПсихолога(вошедший);
      } catch (e) {
        notify('Не удалось проверить подписку. Проверьте интернет и попробуйте снова.', 7000);
      }
    } else if (ошибка) {
      const код = String(ошибка.code || '');
      const ссылкаИспользована = код === 'auth/credential-already-in-use' || код === 'auth/email-already-in-use' || код === 'auth/invalid-action-code';
      if (ссылкаИспользована) {
        let последнее = Number(ссылкаСАвтоповтором.время) || 0;
        try { последнее = Math.max(последнее, Number(window.sessionStorage.getItem(PSY_AUTO_MAIL_AT_KEY)) || 0); } catch (e) {}
        const можноСлать = ссылкаСАвтоповтором.current !== ссылка && Date.now() - последнее > АВТОПИСЬМО_НЕ_ЧАЩЕ_МС;
        setСсылкаВхода('');
        if (можноСлать) {
          // ссылка уже использована, а войти не удалось: сами высылаем новое письмо (раз на эту ссылку и не чаще раза в минуту)
          ссылкаСАвтоповтором.current = ссылка;
          ссылкаСАвтоповтором.время = Date.now();
          try { window.sessionStorage.setItem(PSY_AUTO_MAIL_AT_KEY, String(Date.now())); } catch (e) {}
          if (await отправитьПисьмоСоСсылкой(почта)) {
            notify('Эта ссылка уже использована. Мы отправили новое письмо — откройте его, вход сработает сразу.', 9000);
          }
        } else {
          notify('Эта ссылка уже использована. Письмо мы уже отправляли — откройте самое новое', 9000);
        }
      } else {
        notify(код.startsWith('auth/') ? текстОшибкиВхода(ошибка) : 'Не удалось проверить подписку. Проверьте интернет и попробуйте снова.', 7000);
      }
      // если пользователя не осталось, вернём анонимный вход, чтобы клиентский режим и кабинет работали
      if (!auth.currentUser) { try { await signInAnonymously(auth); } catch (e2) {} }
    } else {
      // вошли без ошибки, но пользователя с почтой нет — редкий случай, просто просим повторить
      notify('Не удалось войти. Запросите новую ссылку.', 6000);
    }
    setIsCheckingKey(false);
    return вошли;
  };
  const handleClientLogin = () => {
    if (!clientNameInput.trim()) return notify("Укажите ваше имя");
    const clientName = clientNameInput.trim();
    setUserName(clientName);
    writeJsonStorage(LAST_CLIENT_ROOM_STORAGE_KEY, {
      id: roomId,
      updatedAt: Date.now(),
      userName: clientName
    });
    try {
      window.sessionStorage.setItem(ACTIVE_CLIENT_ROOM_SESSION_KEY, roomId);
    } catch (e) {}
    setIsAuthorized(true);
    setInRoom(true);
    window._isClientMode = true;
  };
  const buildRoomLink = (targetRoomId = roomId) => `${window.location.origin}${window.location.pathname}?room=${targetRoomId}`;
  const сменитьСсылкуКабинета = async () => {
    const ок = await askConfirm("Сделать новую ссылку на кабинет? Старая перестанет вести к вам — новую нужно будет отправить клиенту. Карты со стола останутся в прежнем кабинете, здесь стол будет чистым.");
    if (!ок) return;
    const новая = `session_${Math.random().toString(36).substr(2, 6)}`;
    setСвояСсылка(true);
    setRoomId(новая);
    roomIdRef.current = новая;
    writeJsonStorage(`${LAST_ROOM_STORAGE_KEY}_${profileUid}`, { id: новая, updatedAt: Date.now(), userName, custom: true });
    notify("Новая ссылка готова. Отправьте её клиенту кнопкой «Ссылка».");
  };
  const вернутьПостояннуюСсылку = () => {
    const постоянная = идКомнатыПсихолога(логинПсихолога || userName);
    setСвояСсылка(false);
    setRoomId(постоянная);
    roomIdRef.current = постоянная;
    writeJsonStorage(`${LAST_ROOM_STORAGE_KEY}_${profileUid}`, { id: постоянная, updatedAt: Date.now(), userName, custom: false });
    notify("Вернула вашу постоянную ссылку.");
  };
  const shareLinkToClient = async () => {
    const url = buildRoomLink(roomId);
    const success = await copyToClipboard(url);
    if (success !== false) {
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
      notify('Постоянная ссылка скопирована!');
    } else {
      notify('Не удалось скопировать. Скопируйте ссылку вручную из адресной строки.');
    }
  };
  const restoreLocalBoardBackup = async () => {
    if (!roomId || !user) return notify("Сначала войдите в сессию");
    const backup = readBoardBackup(roomId, profileUid);
    if (!backup?.elements?.length) return notify("Локальная копия стола не найдена");
    const date = backup.updatedAt ? new Date(backup.updatedAt).toLocaleString('ru-RU') : 'без даты';
    const ok = await askConfirm(`Восстановить локальную копию стола от ${date}? Текущий стол будет очищен.`);
    if (!ok) return;
    notify("Восстанавливаю стол из локальной копии...");
    try {
      const batch = writeBatch(db);
      const currentElements = cardsOnTable.filter(c => !c.id.startsWith('_'));
      currentElements.forEach(el => {
        batch.delete(getElementDocRef(roomId, el));
      });
      backup.elements.forEach(el => {
        const newId = `elem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
        const nextEl = { ...el, id: newId };
        batch.set(getElementDocRef(roomId, nextEl), nextEl);
      });
      if (backup.tableBg) {
        batch.set(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { tableBg: backup.tableBg }, { merge: true });
      }
      if (backup.activeDeckData) {
        batch.set(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_active_deck'), backup.activeDeckData, { merge: true });
      }
      await batch.commit();
      notify("Локальная копия восстановлена ✓");
      if (isLibraryOpen) toggleLibrary();
    } catch (e) {
      notify("Не удалось восстановить копию: " + getFriendlyErrorText(e));
    }
  };
  // Завершить сессию: стол, заметки, записки и служебные документы комнаты удаляются у всех.
  const завершитьСессию = async () => {
    if (isClientMode || !roomId || !profileUid) return;
    const ок = await askConfirm("Завершить сессию? Стол, заметки и записки будут очищены у вас и у клиента. Это нельзя отменить.");
    if (!ок) return;
    if (undoStack?.timeoutId) clearTimeout(undoStack.timeoutId);
    setUndoStack(null);
    notify("Очищаю стол...");
    try {
      await очиститьКомнату(roomId, profileUid);
      setHasLocalBoardBackup(false);
      notify("Сессия завершена, стол очищен");
    } catch (e) {
      notify("Не удалось завершить сессию: " + getFriendlyErrorText(e));
    }
  };
  // Пока психолог в своей комнате, раз в 5 минут отмечаем это в служебном документе _meta.
  // При входе в свою комнату: если отметка старше 12 часов (или её нет, а на столе что-то осталось) —
  // это забытая сессия, очищаем её без вопросов. Обновление страницы посреди сессии комнату не трогает:
  // отметка свежая.
  const забытаяКомнатаПроверена = useRef('');
  useEffect(() => {
    if (!inRoom || isClientMode || !isAuthorized || !roomId || !profileUid || !isDbConnected) return;
    // только своя комната: постоянная (из логина) или временная ссылка, сделанная самим психологом
    const своя = свояСсылка || roomId === идКомнатыПсихолога(логинПсихолога);
    if (!своя) return;
    const uid = profileUid;
    const метаДок = doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_meta');
    let отменено = false;
    const отметиться = () => { if (!отменено) setDoc(метаДок, { lastActiveAt: Date.now() }).catch(() => {}); };
    (async () => {
      if (забытаяКомнатаПроверена.current !== roomId) {
        try {
          if (await комнатаЗабыта(roomId, uid)) {
            await очиститьКомнату(roomId, uid);
            setHasLocalBoardBackup(false);
            if (!отменено) notify("Прошлая сессия очищена");
          }
          забытаяКомнатаПроверена.current = roomId;
        } catch (e) {
          // не очистилось (например, нет сети): не отмечаемся и не считаем проверку сделанной — следующая попытка повторит
          if (!отменено) notify("Не удалось очистить прошлую сессию, попробуйте обновить страницу", 7000);
          return;
        }
      }
      отметиться();
    })();
    const таймер = setInterval(отметиться, META_ОБНОВЛЯЕМ_РАЗ_В_МС);
    return () => { отменено = true; clearInterval(таймер); };
  }, [inRoom, isClientMode, isAuthorized, roomId, profileUid, isDbConnected, свояСсылка, логинПсихолога]);
  const handleNoteImageUpload = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setIsUploadingNoteImage(true);
    notify("Загрузка картинки...", 4000);
    try {
      const data = await new Promise(r => { const rd = new FileReader(); rd.onload = ev => r(ev.target.result); rd.readAsDataURL(f); });
      const comp = await compressImage(data, 800, 800);
      const url = await uploadImageToStorage(comp, `notes_images/${user?.uid || 'anon'}/${Date.now()}.jpg`);
      if (notebookEditorRef.current) {
        notebookEditorRef.current.focus();
        document.execCommand('insertImage', false, url);
      }
      notify("Картинка добавлена!");
    } catch (err) {
      notify("Ошибка загрузки: " + err.message);
    } finally {
      setIsUploadingNoteImage(false);
      e.target.value = '';
    }
  };
  const handleNotebookPaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') || '';
    document.execCommand('insertText', false, text);
  };
  const takeScreenshot = async () => {
    if (!boardRef.current) return;
    const elements = cardsOnTable.filter(c => !c.id.startsWith('_'));
    if (elements.length === 0) {
      return notify("Стол пуст, нечего сохранять");
    }
    notify("Создаю скриншот, подождите...", 8000);
    try {
      const PADDING = 60;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      elements.forEach(el => {
        const x = el.x || 0;
        const y = el.y || 0;
        const w = el.width || 160;
        const h = el.height || 240;
        const cx = x + w / 2;
        const cy = y + h / 2;
        const half = Math.sqrt(w * w + h * h) / 2;
        minX = Math.min(minX, cx - half);
        minY = Math.min(minY, cy - half);
        maxX = Math.max(maxX, cx + half);
        maxY = Math.max(maxY, cy + half);
      });
      minX = Math.max(0, minX - PADDING);
      minY = Math.max(0, minY - PADDING);
      maxX += PADDING;
      maxY += PADDING;
      const W = Math.ceil(maxX - minX);
      const H = Math.ceil(maxY - minY);
      
      const SCALE = 2;
      const canvas = document.createElement('canvas');
      canvas.width = W * SCALE;
      canvas.height = H * SCALE;
      const ctx = canvas.getContext('2d');
      ctx.scale(SCALE, SCALE);
      
      ctx.fillStyle = tableBg?.bgColor || '#FDFAF6';
      ctx.fillRect(0, 0, W, H);
      
      const loadImageSafe = async (url) => {
        if (!url) return null;
        const IMAGE_TIMEOUT_MS = 15000; // карты с Диска иногда грузятся долго, особенно при слабом интернете
        const extractDriveImageId = (src) => {
          const byQuery = String(src).match(/[?&]id=([a-zA-Z0-9_-]+)/);
          if (byQuery) return byQuery[1];
          const byPath = String(src).match(/\/d\/([a-zA-Z0-9_-]+)/);
          return byPath ? byPath[1] : null;
        };
        const isExportSafe = (img) => {
          try {
            const testCanvas = document.createElement('canvas');
            testCanvas.width = 1;
            testCanvas.height = 1;
            const testCtx = testCanvas.getContext('2d');
            testCtx.drawImage(img, 0, 0, 1, 1);
            testCanvas.toDataURL('image/png');
            return true;
          } catch (e) {
            return false;
          }
        };
        
        const tryLoad = (src) => new Promise((resolve, reject) => {
          const img = new Image();
          let done = false;
          const timer = setTimeout(() => {
            if (done) return;
            done = true;
            reject(new Error('Image load timeout'));
          }, IMAGE_TIMEOUT_MS);
          img.crossOrigin = 'anonymous';
          img.referrerPolicy = 'no-referrer';
          img.onload = () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve(img);
          };
          img.onerror = () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            reject(new Error('Load failed'));
          };
          img.src = src;
        });
        if (authorFile(url)) {
          try { return await tryLoad(await deckSession.access.image(url)); }
          catch { return null; }
        }
        const driveImageId = extractDriveImageId(url);
        const directDriveUrl = driveImageId ? `https://lh3.googleusercontent.com/d/${driveImageId}=w1000` : null;
        const proxies = [
          directDriveUrl,
          url,
          `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(url)}`,
          `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
          `https://corsproxy.io/?${encodeURIComponent(url)}`
        ].filter((src, index, arr) => src && arr.indexOf(src) === index);
        for (const proxyUrl of proxies) {
          try {
            const img = await tryLoad(proxyUrl);
            if (img && img.naturalWidth > 0 && isExportSafe(img)) return img;
          } catch (e) {
            // Переходим к следующему прокси
          }
        }
        
        // Последний fallback: получение base64 через JSON
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
          const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, { signal: controller.signal });
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            if (data && data.contents) {
              return await new Promise((resolve) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.referrerPolicy = 'no-referrer';
                img.onload = () => resolve(isExportSafe(img) ? img : null);
                img.onerror = () => resolve(null);
                img.src = data.contents;
              });
            }
          }
        } catch (e) {}
        return null;
      };
      
      const roundRectPath = (cx, cy, cw, ch, r) => {
        ctx.beginPath();
        ctx.moveTo(cx + r, cy);
        ctx.arcTo(cx + cw, cy, cx + cw, cy + ch, r);
        ctx.arcTo(cx + cw, cy + ch, cx, cy + ch, r);
        ctx.arcTo(cx, cy + ch, cx, cy, r);
        ctx.arcTo(cx, cy, cx + cw, cy, r);
        ctx.closePath();
      };
      
      const sorted = [...elements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
      
      const imageCache = {};
      const sources = new Set();
      sorted.forEach(el => {
        if (el.type === 'card') {
          const visibleSrc = el.isFlipped ? el.backImg : el.img;
          if (visibleSrc) sources.add(visibleSrc);
        } else if (el.type === 'field' && el.img) {
          sources.add(el.img);
        }
      });
      await Promise.all(Array.from(sources).map(async src => {
        imageCache[src] = await loadImageSafe(src);
      }));
      
      for (const el of sorted) {
        const x = (el.x || 0) - minX;
        const y = (el.y || 0) - minY;
        const ew = el.width || 160;
        const eh = el.height || 240;
        
        const rot = el.type === 'figure' ? 0 : (el.rotation || 0);
        ctx.save();
        ctx.translate(x + ew / 2, y + eh / 2);
        ctx.rotate(rot * Math.PI / 180);
        ctx.translate(-ew / 2, -eh / 2);
        try {
          if (el.type === 'card') {
            const imgSrc = el.isFlipped ? el.backImg : el.img;
            const img = imgSrc ? imageCache[imgSrc] : null;
            ctx.save();
            roundRectPath(0, 0, ew, eh, 14);
            ctx.fillStyle = el.isFlipped ? '#2D4A3E' : 'white';
            ctx.fill();
            ctx.clip();
            if (img && img.naturalWidth > 0) {
              const imgR = img.naturalWidth / img.naturalHeight;
              const boxR = ew / eh;
              let dw, dh, dx, dy;
              if (imgR > boxR) {
                dw = ew; dh = ew / imgR; dx = 0; dy = (eh - dh) / 2;
              } else {
                dh = eh; dw = eh * imgR; dx = (ew - dw) / 2; dy = 0;
              }
              ctx.drawImage(img, dx, dy, dw, dh);
            } else {
              const grad = ctx.createLinearGradient(0, 0, ew, eh);
              grad.addColorStop(0, el.isFlipped ? '#2D4A3E' : '#E2E8F0');
              grad.addColorStop(1, el.isFlipped ? '#1C1020' : '#CBD5E1');
              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, ew, eh);
              ctx.fillStyle = el.isFlipped ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
              ctx.font = 'bold 11px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(el.isFlipped ? 'MAK SPACE' : 'Недоступно', ew / 2, eh / 2);
            }
            ctx.restore();
            roundRectPath(0, 0, ew, eh, 14);
            ctx.strokeStyle = 'rgba(0,0,0,0.08)';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (el.type === 'field') {
            const img = el.img ? imageCache[el.img] : null;
            if (img && img.naturalWidth > 0) {
              const imgR = img.naturalWidth / img.naturalHeight;
              const boxR = ew / eh;
              let dw, dh, dx, dy;
              if (imgR > boxR) {
                dw = ew; dh = ew / imgR; dx = 0; dy = (eh - dh) / 2;
              } else {
                dh = eh; dw = eh * imgR; dx = (ew - dw) / 2; dy = 0;
              }
              ctx.drawImage(img, dx, dy, dw, dh);
            }
          } else if (el.type === 'token') {
            ctx.beginPath();
            ctx.arc(ew / 2, eh / 2, ew / 2 - 1, 0, Math.PI * 2);
            ctx.fillStyle = el.color || '#8B3252';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.85)';
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (el.type === 'arrow') {
            const sx = ew / 100;
            const sy = eh / 100;
            ctx.fillStyle = el.color || '#8B3252';
            ctx.beginPath();
            ctx.moveTo(50 * sx, 10 * sy);
            ctx.lineTo(80 * sx, 85 * sy);
            ctx.lineTo(50 * sx, 70 * sy);
            ctx.lineTo(20 * sx, 85 * sy);
            ctx.closePath();
            ctx.fill();
          } else if (el.type === 'figure') {
            const color = el.color || '#8B3252';
            const isMale = el.gender === 'male';
            if (figureViewMode === 'top') {
              const fRot = el.rotation || 0;
              ctx.save();
              ctx.translate(ew / 2, eh / 2);
              ctx.rotate(fRot * Math.PI / 180);
              ctx.translate(-ew / 2, -eh / 2);
              ctx.fillStyle = 'rgba(0,0,0,0.15)';
              ctx.beginPath(); ctx.arc(ew * 0.5, eh * 0.5, ew * 0.3, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = color;
              if (isMale) {
                roundRectPath(ew * 0.25, eh * 0.3, ew * 0.5, eh * 0.4, 6);
                ctx.fill();
              } else {
                ctx.beginPath(); ctx.arc(ew * 0.5, eh * 0.5, ew * 0.28, 0, Math.PI * 2); ctx.fill();
              }
              
              ctx.fillStyle = '#C99454';
              ctx.beginPath(); ctx.arc(ew * 0.5, eh * 0.5, ew * 0.14, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(0,0,0,0.1)';
              ctx.lineWidth = 1;
              ctx.stroke();
              ctx.fillStyle = '#222';
              ctx.beginPath(); ctx.arc(ew * 0.45, eh * 0.52, 1.8, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(ew * 0.55, eh * 0.52, 1.8, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
              if (el.name) {
                ctx.font = `900 10px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.strokeStyle = 'rgba(0,0,0,0.8)';
                ctx.lineWidth = 2;
                ctx.strokeText(String(el.name), ew / 2, eh * 0.85);
                ctx.fillStyle = 'white';
                ctx.fillText(String(el.name), ew / 2, eh * 0.85);
              }
            } else {
              const rotAngle = ((el.rotation % 360) + 360) % 360;
              let dir = 'up';
              if (rotAngle >= 45 && rotAngle < 135) dir = 'right';
              else if (rotAngle >= 135 && rotAngle <= 225) dir = 'down';
              else if (rotAngle > 225 && rotAngle < 315) dir = 'left';
              if (dir === 'left' || dir === 'right') {
                ctx.save();
                if (dir === 'left') {
                  ctx.translate(ew, 0);
                  ctx.scale(-1, 1);
                }
                
                ctx.fillStyle = 'rgba(0,0,0,0.2)';
                ctx.beginPath();
                ctx.ellipse(ew * 0.5, eh * 0.85, ew * 0.25, eh * 0.08, 0, 0, 2 * Math.PI);
                ctx.fill();
                
                ctx.fillStyle = color;
                if (isMale) {
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.39, eh * 0.47);
                  ctx.bezierCurveTo(ew * 0.39, eh * 0.40, ew * 0.46, eh * 0.37, ew * 0.54, eh * 0.38);
                  ctx.bezierCurveTo(ew * 0.63, eh * 0.40, ew * 0.68, eh * 0.50, ew * 0.66, eh * 0.64);
                  ctx.lineTo(ew * 0.63, eh * 0.86);
                  ctx.bezierCurveTo(ew * 0.62, eh * 0.92, ew * 0.57, eh * 0.94, ew * 0.51, eh * 0.94);
                  ctx.lineTo(ew * 0.42, eh * 0.94);
                  ctx.bezierCurveTo(ew * 0.39, eh * 0.80, ew * 0.38, eh * 0.58, ew * 0.39, eh * 0.47);
                  ctx.closePath();
                  ctx.fill();
                } else {
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.5, eh * 0.35);
                  ctx.lineTo(ew * 0.7, eh * 0.85);
                  ctx.lineTo(ew * 0.3, eh * 0.85);
                  ctx.closePath();
                  ctx.fill();
                }
                
                ctx.fillStyle = '#C99454';
                if (isMale) {
                  roundRectPath(ew * 0.47, eh * 0.36, ew * 0.08, eh * 0.11, 3);
                  ctx.fill();
                }
                ctx.beginPath();
                ctx.arc(ew * 0.5, eh * 0.24, ew * 0.14, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.fillStyle = '#B3783A';
                ctx.beginPath();
                ctx.moveTo(ew * 0.62, eh * 0.23);
                ctx.lineTo(ew * 0.68, eh * 0.26);
                ctx.lineTo(ew * 0.62, eh * 0.28);
                ctx.closePath();
                ctx.fill();
                
                if (el.isLaying) {
                  ctx.strokeStyle = '#333';
                  ctx.lineWidth = 1.5;
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.53, eh * 0.22);
                  ctx.lineTo(ew * 0.59, eh * 0.22);
                  ctx.stroke();
                } else {
                  ctx.fillStyle = '#222';
                  ctx.beginPath();
                  ctx.arc(ew * 0.56, eh * 0.22, 1.8, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              } else if (dir === 'down') {
                ctx.fillStyle = color;
                if (isMale) {
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.28, eh * 0.49);
                  ctx.bezierCurveTo(ew * 0.30, eh * 0.41, ew * 0.38, eh * 0.38, ew * 0.46, eh * 0.38);
                  ctx.lineTo(ew * 0.54, eh * 0.38);
                  ctx.bezierCurveTo(ew * 0.62, eh * 0.38, ew * 0.70, eh * 0.41, ew * 0.72, eh * 0.49);
                  ctx.lineTo(ew * 0.66, eh * 0.86);
                  ctx.bezierCurveTo(ew * 0.65, eh * 0.92, ew * 0.59, eh * 0.94, ew * 0.54, eh * 0.94);
                  ctx.lineTo(ew * 0.46, eh * 0.94);
                  ctx.bezierCurveTo(ew * 0.41, eh * 0.94, ew * 0.35, eh * 0.92, ew * 0.34, eh * 0.86);
                  ctx.closePath();
                  ctx.fill();
                } else {
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.5, eh * 0.35);
                  ctx.lineTo(ew * 0.75, eh * 0.85);
                  ctx.lineTo(ew * 0.25, eh * 0.85);
                  ctx.closePath();
                  ctx.fill();
                }
                
                ctx.fillStyle = '#C99454';
                if (isMale) {
                  roundRectPath(ew * 0.46, eh * 0.36, ew * 0.08, eh * 0.12, 3);
                  ctx.fill();
                }
                ctx.beginPath();
                ctx.arc(ew * 0.5, eh * 0.24, ew * 0.14, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.fillStyle = '#A67C52';
                ctx.beginPath();
                ctx.moveTo(ew * 0.5, eh * 0.26);
                ctx.lineTo(ew * 0.47, eh * 0.30);
                ctx.lineTo(ew * 0.53, eh * 0.30);
                ctx.closePath();
                ctx.fill();
                
                if (el.isLaying) {
                  ctx.strokeStyle = '#333';
                  ctx.lineWidth = 1.5;
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.41, eh * 0.24);
                  ctx.lineTo(ew * 0.47, eh * 0.24);
                  ctx.moveTo(ew * 0.53, eh * 0.24);
                  ctx.lineTo(ew * 0.59, eh * 0.24);
                  ctx.stroke();
                } else {
                  ctx.fillStyle = '#222';
                  ctx.beginPath();
                  ctx.arc(ew * 0.44, eh * 0.24, 1.5, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.beginPath();
                  ctx.arc(ew * 0.56, eh * 0.24, 1.5, 0, Math.PI * 2);
                  ctx.fill();
                }
              } else {
                ctx.fillStyle = color;
                if (isMale) {
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.28, eh * 0.49);
                  ctx.bezierCurveTo(ew * 0.30, eh * 0.41, ew * 0.38, eh * 0.38, ew * 0.46, eh * 0.38);
                  ctx.lineTo(ew * 0.54, eh * 0.38);
                  ctx.bezierCurveTo(ew * 0.62, eh * 0.38, ew * 0.70, eh * 0.41, ew * 0.72, eh * 0.49);
                  ctx.lineTo(ew * 0.66, eh * 0.86);
                  ctx.bezierCurveTo(ew * 0.65, eh * 0.92, ew * 0.59, eh * 0.94, ew * 0.54, eh * 0.94);
                  ctx.lineTo(ew * 0.46, eh * 0.94);
                  ctx.bezierCurveTo(ew * 0.41, eh * 0.94, ew * 0.35, eh * 0.92, ew * 0.34, eh * 0.86);
                  ctx.closePath();
                  ctx.fill();
                } else {
                  ctx.beginPath();
                  ctx.moveTo(ew * 0.5, eh * 0.35);
                  ctx.lineTo(ew * 0.75, eh * 0.85);
                  ctx.lineTo(ew * 0.25, eh * 0.85);
                  ctx.closePath();
                  ctx.fill();
                }
                
                ctx.fillStyle = '#C99454';
                if (isMale) {
                  roundRectPath(ew * 0.46, eh * 0.36, ew * 0.08, eh * 0.12, 3);
                  ctx.fill();
                }
                ctx.beginPath();
                ctx.arc(ew * 0.5, eh * 0.24, ew * 0.14, 0, Math.PI * 2);
                ctx.fill();
              }
              if (el.name) {
                const fs = dir === 'left' || dir === 'right' ? 7 : 10;
                ctx.font = `900 ${fs}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.strokeStyle = 'rgba(0,0,0,0.8)';
                ctx.lineWidth = 2;
                ctx.strokeText(String(el.name), ew / 2, eh * 0.65);
                ctx.fillStyle = 'white';
                ctx.fillText(String(el.name), ew / 2, eh * 0.65);
              }
            }
          } else if (el.type === 'text' || el.type === 'private-text') {
            const isPrivate = el.type === 'private-text';
            ctx.fillStyle = isPrivate ? 'rgba(243, 232, 255, 0.95)' : 'rgba(254, 249, 195, 0.95)';
            roundRectPath(0, 0, ew, eh, 14);
            ctx.fill();
            ctx.strokeStyle = isPrivate ? 'rgba(216, 180, 254, 1)' : 'rgba(253, 224, 71, 1)';
            ctx.lineWidth = 1;
            ctx.stroke();
            const tmp = document.createElement('div');
            tmp.innerHTML = el.text || '';
            const text = (tmp.textContent || tmp.innerText || '').trim();
            if (text) {
              ctx.fillStyle = isPrivate ? '#5B21B6' : '#713F12';
              ctx.font = '12px sans-serif';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'top';
              const lines = [];
              const paras = text.split('\n');
              const maxW = ew - 20;
              for (const para of paras) {
                if (!para) { lines.push(''); continue; }
                const words = para.split(/\s+/);
                let line = '';
                for (const word of words) {
                  const test = line ? line + ' ' + word : word;
                  if (ctx.measureText(test).width > maxW && line) {
                    lines.push(line);
                    line = word;
                  } else {
                    line = test;
                  }
                }
                if (line) lines.push(line);
              }
              const lineHeight = 16;
              const maxLines = Math.floor((eh - 16) / lineHeight);
              let ty = 8;
              for (const l of lines.slice(0, maxLines)) {
                ctx.fillText(l, 10, ty);
                ty += lineHeight;
              }
              if (lines.length > maxLines) ctx.fillText('...', 10, ty);
            }
          }
        } catch (drawErr) {
          console.warn('Element draw error:', drawErr);
        }
        ctx.restore();
      }
      let dataUrl;
      try {
        dataUrl = canvas.toDataURL('image/png');
      } catch (exportErr) {
        console.warn('Screenshot export blocked by image source:', exportErr);
        throw new Error('браузер заблокировал одну из картинок. Попробуйте повторить после обновления страницы');
      }
      const link = document.createElement('a');
      const dateStr = new Date().toLocaleDateString('ru-RU').replace(/\./g, '-');
      link.download = `Сессия_${dateStr}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify("Скриншот сохранен! ✓");
    } catch (e) {
      console.error('Screenshot error:', e);
      notify("Ошибка скриншота: " + getFriendlyErrorText(e, 'не получилось создать снимок'));
    }
  };
  const addElement = async (type, data) => {
    if (!isAuthorized || !roomId) return;
    playSound('drop', isMuted);
    const id = `elem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const maxZ = cardsOnTable.reduce((m, c) => Math.max(m, c.zIndex || 0), 0);
    const isField = type === 'field';
    let width = isField ? 800 : (type === 'figure' ? 80 : (type === 'arrow' ? 60 : (type === 'token' ? 45 : (type === 'text' || type === 'private-text' ? 200 : 160))));
    let height = isField ? 600 : (type === 'figure' ? 80 : (type === 'arrow' ? 60 : (type === 'token' ? 45 : (type === 'text' || type === 'private-text' ? 100 : 240))));
    if (type === 'card' && data.img && !authorFile(data.img)) {
      preloadImage(data.img);
      preloadImage(data.backImg);
      try {
        const dims = await getImageDimensionsFast(data.img);
        if (dims && dims.w > dims.h) { width = 240; height = 160; }
      } catch (e) {}
    }
    let spawnX = 200;
    let spawnY = 150;
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const visibleLeft = container.scrollLeft / Math.max(0.01, boardScale);
      const visibleTop = container.scrollTop / Math.max(0.01, boardScale);
      const visibleWidth = container.clientWidth / Math.max(0.01, boardScale);
      const visibleHeight = container.clientHeight / Math.max(0.01, boardScale);
      if (isField) {
        spawnX = visibleLeft + 50;
        spawnY = visibleTop + 50;
      } else {
        spawnX = visibleLeft + (visibleWidth / 2) - (width / 2) + (Math.random() * 40 - 20);
        spawnY = visibleTop + (visibleHeight / 2) - (height / 2) + (Math.random() * 40 - 20);
      }
    }
    const elem = {
      id, type, ...data,
      x: spawnX, y: spawnY,
      width, height,
      rotation: (type === 'figure' || type === 'arrow') ? 180 : 0,
      isFlipped: type !== 'token' && type !== 'text' && type !== 'private-text' && type !== 'figure' && type !== 'arrow' && !isField,
      zIndex: isField ? 0 : maxZ + 1,
      isLocked: false
    };
    await writeElementToRoom(roomId, elem);
  };
  const clearTable = async () => {
    const unlocked = cardsOnTable.filter(c => !c.isLocked);
    if (unlocked.length === 0) return notify("Нет незакреплённых объектов на столе");
    if (undoStack?.timeoutId) clearTimeout(undoStack.timeoutId);
    const timeoutId = setTimeout(async () => {
      try {
        const batch = writeBatch(db);
        unlocked.forEach(card => {
          batch.delete(getElementDocRef(roomId, card));
        });
        await batch.commit();
      } catch (e) {}
      setUndoStack(null);
    }, 10000);
    setUndoStack({ cards: unlocked, expiresAt: Date.now() + 10000, timeoutId });
  };
  // Удаление одного объекта тоже даёт десять секунд на отмену: случайно убранная
  // карта возвращается кнопкой «Отмена» или Ctrl+Z, как и очистка всего стола.
  const удалитьСОтменой = (элемент) => {
    if (!элемент) return;
    if (undoStack?.timeoutId) {
      clearTimeout(undoStack.timeoutId);
      const прежние = undoStack.cards || [];
      const timeoutIdОбщий = setTimeout(async () => {
        try {
          const batch = writeBatch(db);
          [...прежние, элемент].forEach(об => batch.delete(getElementDocRef(roomId, об)));
          await batch.commit();
        } catch (e) {}
        setUndoStack(null);
      }, 10000);
      setUndoStack({ cards: [...прежние, элемент], expiresAt: Date.now() + 10000, timeoutId: timeoutIdОбщий });
      return;
    }
    const timeoutId = setTimeout(async () => {
      try { await deleteElementFromRoom(roomId, элемент); } catch (e) {}
      setUndoStack(null);
    }, 10000);
    setUndoStack({ cards: [элемент], expiresAt: Date.now() + 10000, timeoutId });
  };
  const undoClear = () => {
    if (!undoStack) return;
    clearTimeout(undoStack.timeoutId);
    setUndoStack(null);
    notify("Восстановлено ✓");
  };
  // Горячие клавиши: Esc закрывает открытое, Ctrl+Z возвращает удалённые карты,
  // пробел переворачивает верхнюю карту на столе.
  useEffect(() => {
    const наКлавишу = (e) => {
      const цель = e.target;
      const вводитТекст = Boolean(цель && (цель.tagName === 'INPUT' || цель.tagName === 'TEXTAREA' || цель.isContentEditable));
      if (e.key === 'Escape') {
        if (previewCard) { setPreviewCard(null); return; }
        if (customDialog) { customDialog.onCancel?.(); setCustomDialog(null); return; }
        if (isLibraryFullscreen) { setIsLibraryFullscreen(false); return; }
        if (isLaserMode) { setIsLaserMode(false); return; }
        return;
      }
      if (вводитТекст || customDialog) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я')) {
        if (undoStack) { e.preventDefault(); undoClear(); }
        return;
      }
      if (e.code === 'Space') {
        const карты = cardsOnTable.filter(c => c.type === 'card' && !c.isLocked);
        if (карты.length === 0) return;
        e.preventDefault();
        const верхняя = карты.reduce((a, b) => ((b.zIndex || 0) >= (a.zIndex || 0) ? b : a));
        playSound('flip', isMuted);
        updateElementOnTable(верхняя, { isFlipped: !верхняя.isFlipped });
      }
    };
    window.addEventListener('keydown', наКлавишу);
    return () => window.removeEventListener('keydown', наКлавишу);
  });
  const confirmUpload = async () => {
    if (pendingFiles.length === 0) return;
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const deckId = `deck_${Date.now()}`;
      const uploadedFiles = [];
      const total = pendingFiles.length;
      for (let i = 0; i < pendingFiles.length; i++) {
        const file = pendingFiles[i];
        setUploadProgress(Math.round((i / total) * 100));
        const data = await new Promise(r => {
          const rd = new FileReader();
          rd.onload = (e) => r(e.target.result);
          rd.readAsDataURL(file);
        });
        const compressed = await compressImage(data, 800, 800);
        const isDeckMeta = isCommonBackFileName(file.name) || isDeckBoxFileName(file.name) || !!getNumberedBackNumber(file.name);
        const path = `decks/${user.uid}/${deckId}/${isDeckMeta ? `deck_meta_${i}` : `card_${i}`}.jpg`;
        const url = await uploadImageToStorage(compressed, path);
        uploadedFiles.push({ name: file.name, url });
      }
      setUploadProgress(100);
      const newDeck = { name: tempDeckName || "Колода", ...buildDeckImages(uploadedFiles), createdAt: Date.now() };
      if (isDbConnected && user && !isClientMode) {
        await addDoc(collection(db, 'artifacts', appId, 'users', profileUid, 'saved_decks'), newDeck);
        notify("Колода сохранена в Облако ✓");
      } else {
        setLocalDecks(p => [...p, { ...newDeck, id: Date.now().toString() }]);
        notify("Добавлено локально");
      }
    } catch (err) {
      notify("Ошибка загрузки: " + err.message);
    } finally {
      setIsNamingDeck(false);
      setIsUploading(false);
      setUploadProgress(0);
      setTempDeckName("");
      setPendingFiles([]);
      setActiveTab('cloud');
    }
  };
  const addDeckByLinks = async () => {
    const input = await askPrompt("Вставьте ссылку на папку Google Диска (или несколько ссылок на файлы):");
    if (!input || !input.trim()) return;
    const folderId = extractDriveFolderId(input.trim());
    if (folderId) {
      const name = await askPrompt("Имя колоды:");
      if (!name) return;
      notify("Загружаю список файлов из папки...");
      try {
        const files = await loadDriveFolderFiles(folderId, DRIVE_API_KEY);
        if (files.length === 0) return notify("В папке нет изображений.");
        const deckImages = buildDeckImages(files.map(file => ({ name: file.name, url: getDriveThumbnailUrl(file.id) })));
        if (deckImages.cards.length === 0) return notify("Карты не найдены.");
        const newDeck = { name, ...deckImages, createdAt: Date.now() };
        if (isDbConnected && user && !isClientMode) {
          await addDoc(collection(db, 'artifacts', appId, 'users', profileUid, 'saved_decks'), newDeck);
          notify(`Колода "${name}": ${deckImages.cards.length} карт ✓`);
          setActiveTab('cloud');
        } else {
          setLocalDecks(p => [...p, { ...newDeck, id: Date.now().toString() }]);
        }
      } catch (e) {
        notify("Ошибка загрузки папки: " + e.message);
      }
    } else {
      const name = await askPrompt("Имя колоды:");
      if (!name) return;
      const linkArray = input.split(/[\n\r,\s]+/).map(l => l.trim()).filter(l => l.length > 10).map(l => convertDriveLink(l)).filter(Boolean);
      if (linkArray.length === 0) return notify("Не найдено ни одной ссылки");
      const newDeck = { name, cards: linkArray, backImage: null, createdAt: Date.now() };
      if (isDbConnected && user && !isClientMode) {
        await addDoc(collection(db, 'artifacts', appId, 'users', profileUid, 'saved_decks'), newDeck);
        notify(`Колода "${name}" сохранена: ${linkArray.length} карт ✓`);
        setActiveTab('cloud');
      } else {
        setLocalDecks(p => [...p, { ...newDeck, id: Date.now().toString() }]);
      }
    }
  };
  const toggleDeckFavorite = (item) => {
    const isFavorite = favoriteDeckIds.includes(item.id);
    setFavoriteDeckIds(prev => isFavorite ? prev.filter(id => id !== item.id) : [item.id, ...prev]);
    if (!isFavorite && hiddenInLibrary(item, hiddenDeckIds)) {
      setHiddenDeckIds(prev => prev.filter(id => id !== item.id));
    }
    notify(isFavorite ? "Убрано из избранного" : "Колода закреплена в избранном ✓");
  };
  const toggleDeckHidden = (item) => {
    if (isAuthorDeck(item)) return;
    const isHidden = hiddenInLibrary(item, hiddenDeckIds);
    if (isHidden) {
      setHiddenDeckIds(prev => prev.filter(id => id !== item.id));
      notify("Колода снова видна ✓");
    } else {
      setHiddenDeckIds(prev => [item.id, ...prev]);
      setFavoriteDeckIds(prev => prev.filter(id => id !== item.id));
      notify("Колода скрыта. Ее можно вернуть через «Показать скрытые»");
    }
  };
  const matchesDeckSearch = (item) => {
    const query = deckSearch.trim().toLowerCase();
    if (!query) return true;
    const source = isAuthorDeck(item) ? 'платформа база авторская колода' : item.isPlatformDeck ? 'архив' : item.isBaseDeck ? 'google drive облако' : 'мои личные';
    return `${item.name || ''} ${source}`.toLowerCase().includes(query);
  };
  const decks = libraryDecks(cloudDecks, [...baseDecks, ...archiveDecks], ownerLibrary);
  const allLibraryDecks = [...decks, ...localDecks];
  const currentLibraryDecks = activeTab === 'local' ? localDecks : decks;
  const favoriteDecks = favoriteDeckIds
    .map(id => allLibraryDecks.find(deck => deck.id === id))
    .filter(Boolean)
    .filter(item => matchesDeckSearch(item))
    .filter(item => showHiddenDecks || !hiddenInLibrary(item, hiddenDeckIds));
  const visibleLibraryDecks = currentLibraryDecks
    .filter(item => !favoriteDeckIds.includes(item.id))
    .filter(item => matchesDeckSearch(item))
    .filter(item => showHiddenDecks || !hiddenInLibrary(item, hiddenDeckIds));
  const hiddenDecksCount = currentLibraryDecks.filter(item => hiddenInLibrary(item, hiddenDeckIds)).length;
  const renderDeckItem = (item, area = 'list') => {
    const isFavorite = favoriteDeckIds.includes(item.id);
    const isHidden = hiddenInLibrary(item, hiddenDeckIds);
    const author = isAuthorDeck(item);
    const isLocalOnlyDeck = localDecks.some(deck => deck.id === item.id);
    return (
      <div key={`${area}_${item.id}`} className={`group flex items-center gap-3 p-3 rounded-2xl transition-all relative border flex-shrink-0 ${selectedDeckId === item.id ? 'bg-white shadow-sm border-white' : 'border-transparent hover:bg-black/5'} ${isHidden ? 'opacity-50' : ''}`}>
        <button onClick={() => selectDeck(item)} className="flex-1 flex items-center gap-3 text-left overflow-hidden hover:opacity-70">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center overflow-hidden border flex-shrink-0 shadow-sm" style={{ borderColor: `${COLORS.ink}10` }}>
            {(item.boxImage || item.backImage) ? <CardImage small src={getSmallImageUrl(item.boxImage || item.backImage, 200)} loading="lazy" decoding="async" className="w-full h-full object-contain" alt="" /> : <FolderOpen size={16} color={`${COLORS.ink}4D`} />}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className={`text-[10px] font-bold uppercase ${author ? 'leading-snug' : 'truncate'}`} style={{ color: COLORS.ink }}>{item.name}</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {isFavorite && <span className="text-[7px] font-black uppercase tracking-widest flex items-center gap-1" style={{ color: COLORS.terra }}><Star size={8} fill={COLORS.terra} /> Избранное</span>}
              {isHidden && <span className="text-[7px] font-black uppercase tracking-widest" style={{ color: `${COLORS.ink}50` }}>Скрыта</span>}
              {author && <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: COLORS.forest }} title="Встроенная колода из 70 карт">Авторская колода</span>}
              {!author && item.isPlatformDeck && <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: COLORS.forest }}>Личный архив</span>}
              {item.isBaseDeck && <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: `${COLORS.ink}50` }}>Google Drive</span>}
            </div>
          </div>
        </button>
        <div className="flex gap-1 transition-opacity opacity-100 md:opacity-0 md:group-hover:opacity-100">
          <button onClick={() => toggleDeckFavorite(item)} className="p-2 rounded-xl transition-colors hover:bg-black/5" style={{ color: isFavorite ? COLORS.terra : `${COLORS.ink}70` }} title={isFavorite ? "Убрать из избранного" : "Закрепить в избранном"}>
            <Star size={15} fill={isFavorite ? COLORS.terra : 'none'} />
          </button>
          {!author && <button onClick={() => toggleDeckHidden(item)} className="p-2 rounded-xl transition-colors hover:bg-black/5" style={{ color: isHidden ? COLORS.forest : `${COLORS.ink}70` }} title={isHidden ? "Показать колоду" : "Скрыть колоду"}>
            {isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>}
          {canEditDeck(item) && (
            <>
              <button onClick={async () => {
                const newName = await askPrompt("Новое имя колоды:", item.name);
                if (!newName || !newName.trim()) return;
                const trimmed = newName.trim();
                if (isLocalOnlyDeck) {
                  setLocalDecks(p => p.map(d => d.id === item.id ? { ...d, name: trimmed } : d));
                  notify("Имя обновлено ✓");
                } else {
                  try {
                    await updateDoc(doc(db, 'artifacts', appId, 'users', profileUid, 'saved_decks', item.id), { name: trimmed });
                    notify("Имя обновлено ✓");
                  } catch (e) {
                    notify("Ошибка: " + e.message);
                  }
                }
              }} className="p-2 rounded-xl transition-colors hover:bg-black/5" style={{ color: COLORS.plum }} title="Переименовать">
                <Edit2 size={15} />
              </button>
              <button onClick={async () => {
                if (!canEditDeck(item)) return;
                const ok = await askConfirm("Удалить колоду?");
                if (ok) {
                  if (isLocalOnlyDeck) setLocalDecks(p => p.filter(d => d.id !== item.id));
                  else await deleteDoc(doc(db, 'artifacts', appId, 'users', profileUid, 'saved_decks', item.id));
                  setFavoriteDeckIds(prev => prev.filter(id => id !== item.id));
                  setHiddenDeckIds(prev => prev.filter(id => id !== item.id));
                  notify("Удалено");
                }
              }} className="p-2 rounded-xl transition-colors hover:bg-black/5" style={{ color: COLORS.terra }} title="Удалить">
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };
  if (appLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center text-white gap-4" style={{ backgroundColor: COLORS.ink }}>
      <Loader2 size={40} className="animate-spin text-plum" />
      Загрузка кабинета...
    </div>
  );
  if (!inRoom || (!isClientMode && !profileUid)) return (
    <div className="min-h-screen flex items-center justify-center p-4 font-sans relative overflow-hidden" style={{ backgroundColor: COLORS.ink, color: COLORS.haze }}>
      {customDialog && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-black mb-4 text-center" style={{ color: COLORS.ink }}>{customDialog.title}</h3>
            {customDialog.type === 'prompt' && (
              <input autoFocus defaultValue={customDialog.defaultValue || ''} placeholder={customDialog.placeholder || ''} id="dialog-input" className="w-full px-4 py-3 rounded-xl border-2 mb-6 outline-none font-bold text-center" style={{ borderColor: COLORS.haze }} onKeyDown={(e) => e.key === 'Enter' && (customDialog.onOk(e.target.value), setCustomDialog(null))} />
            )}
            <div className="flex gap-3">
              <button onClick={() => { customDialog.onCancel(); setCustomDialog(null); }} className="flex-1 py-3 font-bold rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors">Отмена</button>
              <button onClick={() => { const val = customDialog.type === 'prompt' ? document.getElementById('dialog-input').value : true; customDialog.onOk(val); setCustomDialog(null); }} className="flex-1 py-3 font-bold rounded-xl text-white transition-colors" style={{ backgroundColor: COLORS.plum }}>Ок</button>
            </div>
          </div>
        </div>
      )}
      <div className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[60vw] h-[60vw] rounded-full blur-[120px]" style={{ backgroundColor: COLORS.plum }}></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[120px]" style={{ backgroundColor: COLORS.forest }}></div>
      </div>
      
      <div className="max-w-md w-full bg-white rounded-[3rem] shadow-2xl p-10 space-y-8 relative z-10 text-center pb-12">
        <div className="relative" style={{ color: COLORS.ink }}>
          <div className="relative w-32 h-32 mx-auto mb-6 flex items-center justify-center">
            <div className="absolute top-2 left-4 w-16 h-24 rounded-xl transform -rotate-12 border-[3px] shadow-inner" style={{ backgroundColor: COLORS.haze, borderColor: `${COLORS.ink}10` }}></div>
            <div className="absolute top-0 right-4 w-16 h-24 rounded-xl transform rotate-6 border-[3px] border-white shadow-md" style={{ backgroundColor: `${COLORS.terra}4D` }}></div>
            <div className="absolute -top-2 left-8 w-16 h-24 rounded-xl transform -rotate-3 border-[3px] border-white shadow-lg flex items-center justify-center z-10" style={{ backgroundColor: COLORS.plum }}>
              <div className="w-8 h-12 border-2 border-white/40 rounded-lg"></div>
            </div>
          </div>
          <h1 className="text-3xl font-black uppercase italic mb-2 leading-none">ОНЛАЙН КАБИНЕТ</h1>
          <p className="font-bold text-[10px] tracking-[0.3em] uppercase" style={{ color: COLORS.forest }}>Платформа для сессий</p>
        </div>
        
        <div className="space-y-4">
          {!isClientMode ? (
            passwordLogin && !ссылкаВхода && !письмоОтправленоНа ? (
              <OwnerPasswordForm colors={COLORS} onSubmit={входПоПаролю} onCancel={() => setPasswordLogin(false)} />
            ) : !showKeyPrompt ? (
              <div className="flex flex-col gap-4">
                <button onClick={() => setShowKeyPrompt(true)} style={{ backgroundColor: COLORS.plum, color: 'white', border: 'none' }} className="w-full font-black py-5 rounded-2xl text-xs uppercase tracking-widest shadow-lg flex flex-col items-center gap-2 transition-all hover:opacity-90">
                  <Key size={24} /> ВОЙТИ КАК ПСИХОЛОГ
                </button>
                <button type="button" onClick={() => setPasswordLogin(true)}
                  className="w-full font-bold text-sm py-3 rounded-2xl border"
                  style={{ color: COLORS.forest, borderColor: COLORS.forest + '60' }}>Войти по паролю</button>
              </div>
            ) : (
              <div className="space-y-3">
                {письмоОтправленоНа ? (
                  <div className="space-y-3">
                    <p className="text-sm font-bold leading-relaxed" style={{ color: COLORS.ink }}>Письмо отправлено на {письмоОтправленоНа}. Проверьте входящие и папку «Спам», откройте ссылку из письма — и вы окажетесь в кабинете.</p>
                    <button onClick={() => setПисьмоОтправленоНа('')} className="w-full py-2 text-[10px] font-bold uppercase tracking-widest" style={{ color: COLORS.plum }}>Отправить ещё раз или на другую почту</button>
                  </div>
                ) : (
                  <>
                    {ссылкаВхода && <p className="text-sm font-bold leading-relaxed" style={{ color: COLORS.ink }}>Подтвердите почту, на которую пришла ссылка.</p>}
                    <input type="email" value={emailInput} onChange={e => setEmailInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !isCheckingKey && (ссылкаВхода ? завершитьВходПоСсылке(emailInput, ссылкаВхода) : прислатьСсылкуДляВхода())} placeholder="Ваша почта" autoComplete="email" className="w-full px-6 py-3.5 rounded-2xl border-2 outline-none font-bold text-center text-base" style={{ borderColor: COLORS.plum, color: COLORS.plum, backgroundColor: `${COLORS.plum}10` }} />
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => { setShowKeyPrompt(false); setСсылкаВхода(''); if (!auth.currentUser) signInAnonymously(auth).catch(() => {}); }} className="flex-1 py-3 text-[10px] font-bold uppercase tracking-widest" style={{ color: `${COLORS.ink}80` }}>Назад</button>
                      <button onClick={() => ссылкаВхода ? завершитьВходПоСсылке(emailInput, ссылкаВхода) : прислатьСсылкуДляВхода()} disabled={isCheckingKey} style={{ backgroundColor: COLORS.forest, color: 'white', border: 'none' }} className="flex-[2] font-black py-3 rounded-2xl text-[10px] uppercase tracking-widest shadow-md disabled:opacity-50">
                        {isCheckingKey ? <span className="flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin" /> Проверка...</span> : (ссылкаВхода ? "Войти" : "Прислать ссылку для входа")}
                      </button>
                    </div>
                    {!ссылкаВхода && <button type="button" onClick={() => setPasswordLogin(true)}
                      disabled={isCheckingKey} className="w-full text-sm font-bold py-2"
                      style={{color: COLORS.plum}}>Войти по паролю</button>}
                  </>
                )}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <p className="font-bold text-[10px] uppercase text-center mb-4" style={{ color: COLORS.ink }}>Представьтесь, чтобы зайти за стол:</p>
              <input type="text" value={clientNameInput} onChange={e => setClientNameInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleClientLogin()} placeholder="Ваше имя (можно без фамилии)" className="w-full px-6 py-3.5 rounded-2xl border-2 outline-none font-bold text-center text-base" style={{ borderColor: COLORS.forest, color: COLORS.forest, backgroundColor: `${COLORS.forest}10` }} />
              <button onClick={handleClientLogin} style={{ backgroundColor: COLORS.forest, color: 'white', border: 'none' }} className="w-full font-black py-4 rounded-2xl text-[10px] uppercase tracking-widest shadow-md transition-all hover:opacity-90 mt-2">Войти в кабинет</button>
              {roomId && (
                <button onClick={() => { setIsClientMode(false); window._isClientMode = false; setShowKeyPrompt(true); }} className="w-full py-3 text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all hover:bg-black/5" style={{ color: COLORS.plum }}>
                  Я психолог, войти в эту же сессию
                </button>
              )}
            </div>
          )}
        </div>
        <div className="mt-8 pt-6 border-t-2 border-dashed flex flex-col items-center gap-4" style={{ borderColor: `${COLORS.ink}15` }}>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-center" style={{ color: `${COLORS.ink}60` }}>
            Нужна помощь или есть вопросы по платформе?
          </span>
          <div className="flex flex-col gap-3 w-full">
            <a href="https://t.me/psyplat" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2.5 w-full py-4 rounded-[1rem] text-[11px] font-black uppercase tracking-[0.15em] transition-all hover:scale-[1.02] shadow-sm border border-transparent hover:border-plum/20" style={{ backgroundColor: '#FDF7F9', color: COLORS.plum }}>
               <MessageCircle size={16} strokeWidth={2.5} /> TELEGRAM-КАНАЛ
            </a>
            <a href="https://max.ru/join/kmLoxZy4ssavrneuneZhry22HKbI5hbe11kPGlQUXUg" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2.5 w-full py-4 rounded-[1rem] text-[11px] font-black uppercase tracking-[0.15em] transition-all hover:scale-[1.02] shadow-sm border border-transparent hover:border-forest/20" style={{ backgroundColor: '#F5FAF8', color: COLORS.forest }}>
               <MaxIcon size={16} color={COLORS.forest} /> СВЯЗЬ (МАКС)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <CardAccess.Provider value={deckSession.access}>
    <div className="flex flex-col h-screen overflow-hidden font-sans select-none relative" style={{ backgroundColor: COLORS.haze }}>
      {notification && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[600] text-white px-8 py-3 rounded-full shadow-2xl text-sm font-bold flex items-center gap-2 border" style={{ backgroundColor: COLORS.ink, borderColor: `${COLORS.plum}33` }}>
          <CheckCircle size={16} color={COLORS.terra} /> {notification}
        </div>
      )}
      {isNotebookOpen && !isClientMode && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-2xl w-full shadow-2xl relative max-h-[90vh] flex flex-col">
            <button onClick={() => { setIsNotebookOpen(false); setIsCreatingNote(false); setEditingNoteId(null); setNoteTitleInput(''); }} className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 transition-colors">
              <X size={24} style={{ color: COLORS.ink }} />
            </button>
            <h2 className="text-xl md:text-2xl font-black uppercase mb-6 flex items-center gap-3" style={{ color: COLORS.ink }}>
              <BookOpen size={24} className="text-blue-600" /> Мои Техники
            </h2>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-4">
              {!isCreatingNote ? (
                <>
                  <button onClick={() => { setIsCreatingNote(true); setEditingNoteId(null); setNoteTitleInput(''); setTimeout(() => { if (notebookEditorRef.current) notebookEditorRef.current.innerHTML = ''; }, 50); }} className="w-full py-4 rounded-2xl border-2 border-dashed flex items-center justify-center gap-2 hover:bg-black/5 transition-all" style={{ borderColor: `${COLORS.plum}4D`, color: COLORS.plum }}>
                    <Plus size={20} /> <span className="font-black uppercase text-[10px] tracking-widest">Добавить технику / скрипт</span>
                  </button>
                  {savedNotes.length === 0 && (
                    <p className="text-center text-sm font-medium opacity-50 mt-4">У вас пока нет сохраненных техник.</p>
                  )}
                  {savedNotes.map(note => (
                    <div key={note.id} className="p-4 rounded-2xl border flex flex-col gap-3 shadow-sm bg-gray-50 hover:bg-white transition-colors" style={{ borderColor: `${COLORS.ink}10` }}>
                      <div className="flex justify-between items-start gap-4">
                        <h3 className="font-bold text-sm" style={{ color: COLORS.ink }}>{note.title}</h3>
                        <div className="flex gap-1">
                          <button onClick={() => {
                            setNoteTitleInput(note.title);
                            setEditingNoteId(note.id);
                            setIsCreatingNote(true);
                            setTimeout(() => {
                              if (notebookEditorRef.current) {
                                notebookEditorRef.current.innerHTML = note.text;
                              }
                            }, 50);
                          }} className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors" title="Редактировать">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={async () => {
                            if (await askConfirm('Удалить технику?')) {
                              await deleteDoc(doc(db, 'artifacts', appId, 'users', profileUid, 'saved_notes', note.id));
                            }
                          }} className="text-gray-400 hover:text-terra hover:bg-terra/10 p-1.5 rounded-lg transition-colors" title="Удалить">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 whitespace-pre-wrap rich-text max-h-[150px] overflow-hidden" dangerouslySetInnerHTML={{ __html: note.text }}></div>
                      <button onClick={() => {
                        addElement('private-text', { text: note.text });
                        setIsNotebookOpen(false);
                        notify("Техника добавлена на стол!");
                      }} className="py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-white transition-all hover:opacity-90 flex items-center justify-center gap-2 mt-2 shadow-sm" style={{ backgroundColor: COLORS.plum }}>
                        <Type size={14} /> Выложить на стол (Секретно)
                      </button>
                    </div>
                  ))}
                </>
              ) : (
                <div className="flex flex-col mb-4">
                  <input autoFocus type="text" value={noteTitleInput} onChange={e => setNoteTitleInput(e.target.value)} placeholder="Название (напр: Работа с травмой)" className="w-full px-4 py-3 rounded-xl border-2 border-b-0 rounded-b-none outline-none font-bold text-sm shadow-inner" style={{ borderColor: COLORS.haze, color: COLORS.ink }} />
                  
                  <div className="flex gap-2 items-center bg-gray-100 px-3 py-2 border-2 border-b-0 border-t-0 flex-wrap" style={{ borderColor: COLORS.haze }}>
                    <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('bold', false, null); }} className="p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-700" title="Жирный"><Bold size={14} strokeWidth={3} /></button>
                    <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('italic', false, null); }} className="p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-700" title="Курсив"><Italic size={14} /></button>
                    <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('underline', false, null); }} className="p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-700" title="Подчеркнутый"><Underline size={14} /></button>
                    <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('strikeThrough', false, null); }} className="p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-700" title="Зачеркнутый"><Strikethrough size={14} /></button>
                    <div className="w-px h-4 bg-gray-300 mx-1"></div>
                    <button onMouseDown={(e) => { e.preventDefault(); document.execCommand('insertUnorderedList', false, null); }} className="p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-700" title="Список"><List size={14} /></button>
                    <div className="w-px h-4 bg-gray-300 mx-1"></div>
                    <label className="p-1.5 rounded hover:bg-gray-200 transition-colors text-gray-700 cursor-pointer flex items-center justify-center relative" title="Вставить картинку">
                      {isUploadingNoteImage ? <Loader2 size={14} className="animate-spin text-plum" /> : <ImageIcon size={14} />}
                      <input type="file" accept="image/*" className="hidden" onChange={handleNoteImageUpload} disabled={isUploadingNoteImage} />
                    </label>
                  </div>
                  
                  <div
                    ref={notebookEditorRef}
                    contentEditable={true}
                    onPaste={handleNotebookPaste}
                    className="rich-text w-full px-4 py-3 rounded-b-xl border-2 outline-none text-sm custom-scrollbar min-h-[200px] shadow-inner leading-relaxed bg-white"
                    style={{ borderColor: COLORS.haze, color: COLORS.ink }}
                    data-placeholder="Текст техники, алгоритм или вопросы... Выделите текст и используйте кнопки сверху 👆"
                  />
                  
                  <div className="flex gap-3 mt-4">
                    <button onClick={() => { setIsCreatingNote(false); setEditingNoteId(null); }} className="flex-1 py-3 font-bold rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors text-xs uppercase tracking-widest text-gray-600">Отмена</button>
                    <button onClick={async () => {
                      const finalHtml = notebookEditorRef.current ? notebookEditorRef.current.innerHTML : '';
                      if (!noteTitleInput.trim() || !finalHtml.trim()) return notify("Заполните все поля");
                      try {
                        if (editingNoteId) {
                          await updateDoc(doc(db, 'artifacts', appId, 'users', profileUid, 'saved_notes', editingNoteId), {
                            title: noteTitleInput.trim(),
                            text: finalHtml.trim()
                          });
                          notify("Техника обновлена!");
                        } else {
                          await addDoc(collection(db, 'artifacts', appId, 'users', profileUid, 'saved_notes'), {
                            title: noteTitleInput.trim(),
                            text: finalHtml.trim(),
                            createdAt: Date.now()
                          });
                          notify("Техника сохранена!");
                        }
                        setIsCreatingNote(false);
                        setEditingNoteId(null);
                        setNoteTitleInput('');
                      } catch (e) {
                        notify("Ошибка: " + e.message);
                      }
                    }} className="flex-[2] py-3 text-white font-black rounded-xl text-[10px] uppercase tracking-widest shadow-md transition-all hover:scale-105" style={{ backgroundColor: COLORS.forest }}>Сохранить</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {customDialog && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-black mb-4 text-center" style={{ color: COLORS.ink }}>{customDialog.title}</h3>
            {customDialog.type === 'prompt' && (
              <input autoFocus defaultValue={customDialog.defaultValue || ''} placeholder={customDialog.placeholder || ''} id="dialog-input" className="w-full px-4 py-3 rounded-xl border-2 mb-6 outline-none font-bold text-center" style={{ borderColor: COLORS.haze }} onKeyDown={(e) => e.key === 'Enter' && (customDialog.onOk(e.target.value), setCustomDialog(null))} />
            )}
            <div className="flex gap-3">
              <button onClick={() => { customDialog.onCancel(); setCustomDialog(null); }} className="flex-1 py-3 font-bold rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors">Отмена</button>
              <button onClick={() => { const val = customDialog.type === 'prompt' ? document.getElementById('dialog-input').value : true; customDialog.onOk(val); setCustomDialog(null); }} className="flex-1 py-3 font-bold rounded-xl text-white transition-colors" style={{ backgroundColor: COLORS.plum }}>Ок</button>
            </div>
          </div>
        </div>
      )}
      {isSessionCheckOpen && (
        <div className="fixed inset-0 z-[320] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }} onClick={() => !isRunningSessionCheck && setIsSessionCheckOpen(false)}>
          <div className="bg-white rounded-[2rem] max-w-xl w-full shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <button onClick={() => setIsSessionCheckOpen(false)} disabled={isRunningSessionCheck} className="absolute top-3 right-3 z-20 w-12 h-12 rounded-2xl bg-white shadow-md border flex items-center justify-center hover:bg-black/5 transition-colors disabled:opacity-30" style={{ borderColor: `${COLORS.ink}12` }} title="Вернуться на стол">
              <X size={26} style={{ color: COLORS.ink }} />
            </button>
            <div className="p-6 md:p-8 pb-4 overflow-y-auto custom-scrollbar">
              <h2 className="text-xl font-black uppercase mb-2 pr-12 flex items-center gap-3" style={{ color: COLORS.ink }}>
                <AlertCircle size={22} className="text-plum" /> Проверка перед сессией
              </h2>
              <p className="text-sm leading-relaxed mb-5" style={{ color: `${COLORS.ink}99` }}>
                Быстрая проверка камеры, микрофона, синхронизации, скриншотов и резервной копии стола.
              </p>
              <div className="flex flex-col gap-3">
                {sessionCheckResults.length === 0 && (
                  <div className="p-4 rounded-2xl text-sm font-bold text-center" style={{ backgroundColor: `${COLORS.ink}08`, color: `${COLORS.ink}70` }}>
                    Нажмите «Проверить ещё раз», чтобы запустить диагностику.
                  </div>
                )}
                {sessionCheckResults.map(item => {
                  const isOk = item.status === 'ok';
                  const isError = item.status === 'error';
                  return (
                    <div key={item.id} className="p-4 rounded-2xl border flex items-start gap-3" style={{ backgroundColor: isOk ? '#F0FDF4' : (isError ? '#FEF2F2' : '#FFFBEB'), borderColor: isOk ? '#BBF7D0' : (isError ? '#FECACA' : '#FDE68A') }}>
                      <div className="mt-0.5">
                        {isOk ? <CheckCircle size={18} className="text-green-600" /> : <AlertCircle size={18} className={isError ? 'text-red-600' : 'text-yellow-600'} />}
                      </div>
                      <div>
                        <div className="font-black text-sm" style={{ color: COLORS.ink }}>{item.title}</div>
                        <div className="text-xs leading-relaxed mt-1" style={{ color: `${COLORS.ink}AA` }}>{item.details}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="sticky bottom-0 bg-white p-4 md:p-6 border-t flex flex-col sm:flex-row gap-3 shadow-[0_-10px_30px_rgba(0,0,0,0.06)]" style={{ borderColor: `${COLORS.ink}10` }}>
              <button onClick={() => setIsSessionCheckOpen(false)} disabled={isRunningSessionCheck} className="flex-1 py-4 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors text-xs font-black uppercase tracking-widest disabled:opacity-30" style={{ color: `${COLORS.ink}AA` }}>
                Вернуться на стол
              </button>
              <button onClick={runSessionCheck} disabled={isRunningSessionCheck} className="flex-[2] py-4 rounded-xl text-white text-xs font-black uppercase tracking-widest shadow-md transition-all hover:scale-[1.02] disabled:opacity-60 flex items-center justify-center gap-2" style={{ backgroundColor: COLORS.forest }}>
                {isRunningSessionCheck ? <><Loader2 size={16} className="animate-spin" /> Проверяю...</> : <><RefreshCw size={16} /> Проверить ещё раз</>}
              </button>
            </div>
          </div>
        </div>
      )}
      {isHelpOpen && isClientMode && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }} onClick={() => setIsHelpOpen(false)}>
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar" onClick={e => e.stopPropagation()}>
            <button onClick={() => setIsHelpOpen(false)} className="absolute top-5 right-5 p-2 rounded-full hover:bg-black/5 transition-colors">
              <X size={22} style={{ color: COLORS.ink }} />
            </button>
            <h2 className="text-xl font-black uppercase mb-2 text-center" style={{ color: COLORS.ink }}>Инструкция для клиента</h2>
            <p className="text-sm text-center mb-6 leading-relaxed" style={{ color: `${COLORS.ink}99` }}>
              Коротко: вы работаете за общим столом с психологом. Всё, что вы двигаете на столе, психолог видит сразу.
            </p>
            <div className="space-y-3 text-sm leading-relaxed">
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <UserCircle size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.forest }} />
                <div><b>Как войти:</b> откройте ссылку от психолога, введите имя и нажмите <b>«Войти в кабинет»</b>. Регистрация не нужна.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <Move size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.plum }} />
                <div><b>Как двигать карту:</b> нажмите на карту или фигурку и перетащите её по столу. Если объект не двигается, он может быть закреплён психологом.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <Maximize2 size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.plum }} />
                <div><b>Как увеличить:</b> разведите два пальца по пустому месту стола, чтобы приблизить или отдалить весь расклад. Если сделать это прямо на карте, изменится размер этой карты.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <Layers size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.forest }} />
                <div><b>Где панель:</b> на телефоне верхняя панель открыта сразу. Её можно свернуть или открыть стрелкой справа сверху. Нижняя панель <b>«Выбор карты»</b> появляется, когда психолог открыл колоду.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <Video size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.forest }} />
                <div><b>Как подключиться к связи:</b> если психолог добавил ссылку на звонок, в верхней панели появится зелёная кнопка <b>«Видеозвонок»</b> — она откроет встречу в Zoom, Телемосте, MAX или другом сервисе, который выбрал психолог.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <Key size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.plum }} />
                <div><b>Если работаете за компьютером:</b> клавиша <b>Пробел</b> переворачивает верхнюю карту на столе, <b>Esc</b> закрывает открытое окно.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border bg-gray-50" style={{ borderColor: `${COLORS.ink}10` }}>
                <Trash2 size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.terra }} />
                <div><b>Что остаётся после встречи:</b> ничего. Когда психолог завершит сессию, стол и заметки удаляются, на платформе ничего не остаётся.</div>
              </div>
              <div className="flex gap-3 p-3 rounded-2xl border" style={{ backgroundColor: `${COLORS.terra}10`, borderColor: `${COLORS.terra}25` }}>
                <AlertCircle size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.terra }} />
                <div><b>Если связь пропала:</b> не закрывайте стол. Обновите страницу и войдите по той же ссылке — карты и заметки сохранятся. Видеозвонок идёт во внешнем сервисе отдельно от стола, поэтому переподключайтесь к нему через ту же кнопку «Видеозвонок» или напрямую в Zoom/Телемосте.</div>
              </div>
            </div>
          </div>
        </div>
      )}
      {isHelpOpen && !isClientMode && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }} onClick={() => setIsHelpOpen(false)}>
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-5xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar" onClick={e => e.stopPropagation()}>
            <button onClick={() => setIsHelpOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 transition-colors">
              <X size={24} style={{ color: COLORS.ink }} />
            </button>
            <h2 className="text-2xl font-black uppercase mb-8 text-center" style={{ color: COLORS.ink }}>Полное руководство</h2>
            
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 shadow-sm">
              <h4 className="font-black text-red-700 text-sm flex items-center gap-2 uppercase tracking-wide"><MonitorPlay size={18}/> Важный порядок действий (Работа с клиентом)</h4>
              <p className="text-sm text-red-800 mt-2 leading-relaxed">
                Видеозвонок в кабинете идёт через внешний сервис (Zoom, Телемост, MAX, VK-звонки) — это надёжнее, чем встроенная связь. <b>Порядок действий</b>:
              </p>
              <ol className="list-decimal list-inside text-sm text-red-800 mt-2 font-bold space-y-2">
                <li><b>Один раз нажмите «Добавить звонок»</b> в верхней панели и вставьте свою постоянную ссылку на видеозвонок (Zoom, Телемост, MAX и т.п.).</li>
                <li>Ссылка сохраняется в комнате — при следующих сессиях вставлять её заново не нужно, только меняйте, если она поменялась.</li>
                <li><b>Отправляйте клиенту одну ссылку на платформу</b> — кнопка «Видеозвонок» появится у него сама, как только вы добавили ссылку.</li>
                <li>На телефоне верхняя панель открывается сразу. Если она мешает, её можно свернуть стрелкой <ChevronUp size={14} className="inline text-red-700"/> справа вверху.</li>
              </ol>
              <div className="mt-3 p-2 bg-white/50 rounded-lg text-xs font-bold flex gap-2">
                 <AlertCircle size={16} className="shrink-0 text-red-600" />
                 <span>Хотя платформа поддерживает смартфоны, мы настоятельно рекомендуем использовать ПК или планшет для комфортной работы психолога.</span>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><Users size={16}/> Клиент и Доступ</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-3">
                  <p><b>Психолог</b> входит по ссылке, которую присылают на почту. <b>Клиент</b> заходит только по вашей ссылке и вводит своё имя.</p>
                  <p>Нажмите <UserPlus size={14} className="inline text-plum"/> <b>«ССЫЛКА»</b> на верхней панели. Это ваш постоянный адрес кабинета — он <b>не меняется от входа к входу</b>, поэтому ссылку можно отправить клиенту заранее, хоть за неделю до встречи.</p>
                  <p>Если нужно отсечь прошлого клиента (например, после разовой консультации), в меню <b>«Ещё»</b> есть <b>«Новая ссылка для клиента»</b>: старая перестанет вести к вам. Вернуться к постоянной можно там же.</p>
                  <p>Клиент переходит по ссылке, вводит своё имя и попадает за ваш стол. <b>Регистрация не нужна.</b> Если психолог открыл эту же ссылку, он нажимает <b>«Я психолог»</b>, вводит почту и входит по ссылке из письма.</p>
                  <p><b>Права клиента:</b> тянуть карты (если колода открыта), двигать их, писать в желтых заметках, бросать игровые кубики.</p>
                  <p className="text-terra"><b>Клиент НЕ может:</b> видеть фиолетовые заметки, открывать библиотеку и менять колоды, удалять всё со стола, видеть лазерную указку (если она выключена у мастера).</p>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><Users size={16}/> Групповые и Трансформационные игры</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-3">
                  <p>Для групповых игр в платформу встроена система <b>приватности карт</b>:</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>Когда участник (клиент) нажимает <b><Eye size={14} className="inline text-forest" /> Подсмотреть</b> на ничьей закрытой карте, она <b>закрепляется за ним</b>.</li>
                    <li>Под картой появляется его имя (например, <UserCircle size={12} className="inline" /> Анна).</li>
                    <li><b>Важно:</b> Никто другой из участников больше не сможет ни подсмотреть, ни перевернуть эту карту.</li>
                    <li>Вы (Психолог) имеете полный контроль: вы в любой момент можете подсмотреть или перевернуть любую карту любого участника, а также отвязать владельца.</li>
                  </ul>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><LayoutGrid size={16}/> Панель инструментов</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-3">
                  <div className="flex items-start gap-2"><AlertCircle size={16} className="text-forest mt-0.5 shrink-0"/> <div><b>Проверка перед сессией:</b> Проверяет комнату, синхронизацию, камеру/микрофон, скриншоты и локальную копию стола. Если что-то не работает, показывает понятную причину.</div></div>
                  <div className="flex items-start gap-2"><Crosshair size={16} className="text-red-500 mt-0.5 shrink-0"/> <div><b>Лазерная указка:</b> Обычная мышка скрыта от клиента. Указка включает красную точку, которую видят все (удобно показывать детали).</div></div>
                  <div className="flex items-start gap-2"><Camera size={16} className="text-gray-500 mt-0.5 shrink-0"/> <div><b>Скриншот:</b> Делает качественный снимок всего рабочего стола и скачивает на ваше устройство.</div></div>
                  <div className="flex items-start gap-2"><Trash2 size={16} className="text-terra mt-0.5 shrink-0"/> <div><b>Завершить сессию</b> (меню «Ещё»): после сессии нажмите «Завершить сессию»: стол и заметки удаляются, на платформе ничего не остаётся. Если забыли, платформа сама очистит прошлую сессию при вашем следующем входе, когда пройдёт больше 12 часов. Сохранённых сессий и черновиков нет: всё живёт только на время встречи.</div></div>
                  <div className="flex items-start gap-2"><LayoutGrid size={16} className="text-forest mt-0.5 shrink-0"/> <div><b>Настройки Поля:</b> Изменение фона стола (нейро-текстуры) или загрузка своего игрового поля (картинки, на которую можно класть карты).</div></div>
                  <div className="flex items-start gap-2"><Trash2 size={16} className="text-terra mt-0.5 shrink-0"/> <div><b>Очистить стол:</b> Удаляет все незакрепленные объекты. Внизу появится кнопка отмены (действует 10 секунд). Так же работает удаление одной карты: убрали случайно — внизу появится «Отмена», или нажмите Ctrl+Z.</div></div>
                  <div className="flex items-start gap-2"><Timer size={16} className="text-plum mt-0.5 shrink-0"/> <div><b>Таймер:</b> Устанавливает общее время (60/90 мин). Синхронизирован с клиентом.</div></div>
                  <div className="flex items-start gap-2"><Video size={16} className="text-forest mt-0.5 shrink-0"/> <div><b>Ссылка на звонок:</b> нажмите кнопку и вставьте свою постоянную ссылку на Zoom, Телемост, MAX или VK-звонки. Она сохранится в комнате, и клиент увидит у себя кнопку «Видеозвонок», которая откроет эту встречу.</div></div>
                  <div className="flex items-start gap-2"><Volume2 size={16} className="text-gray-500 mt-0.5 shrink-0"/> <div><b>Звуки:</b> Кнопка громкости включает или отключает звуки действий и кубиков.</div></div>
                  <div className="flex items-start gap-2"><MoreHorizontal size={16} className="text-plum mt-0.5 shrink-0"/> <div><b>Ещё:</b> здесь собрано то, что нужно реже — проверка перед сессией, снимок стола, оформление стола, смена ссылки, «Завершить сессию» и эта инструкция. Все пункты подписаны словами, искать значок не нужно. На узком экране часть кнопок с панели прячется именно сюда.</div></div>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><Type size={16}/> Работа с заметками</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-3">
                  <p>Нажмите <b>три точки на самой заметке</b>, чтобы открыть её меню. Психолог может выбрать «Удалить заметку». Остальные предметы останутся на столе. На отмену есть 10 секунд.</p>
                  <div className="flex items-start gap-3 bg-yellow-50 p-3 rounded-xl border border-yellow-100">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-terra shrink-0"><Type size={16} /></div>
                    <div><b>Желтая (Общая):</b> Видят оба. И вы, и клиент можете печатать в ней текст одновременно.</div>
                  </div>
                  <div className="flex items-start gap-3 bg-purple-50 p-3 rounded-xl border border-purple-100">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-purple-600 relative shrink-0"><Type size={16} /><EyeOff size={8} className="absolute bottom-1 right-1" /></div>
                    <div><b className="text-purple-900">Фиолетовая (Секретная):</b> <b>Видите только вы</b>. Она хранится отдельно в личной области психолога и не попадает в общий стол клиента.</div>
                  </div>
                  <div className="flex items-start gap-3 bg-blue-50 p-3 rounded-xl border border-blue-100">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-blue-600 shrink-0"><BookOpen size={16} /></div>
                    <div><b className="text-blue-900">Мои Техники:</b> Записная книжка Психолога. Запишите в неё свои скрипты до сессии. В один клик текст из неё выкладывается на стол в виде Секретной заметки!</div>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><Layers size={16}/> Плавающие панели</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-3">
                  <div className="flex items-start gap-3 bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-emerald-700 shrink-0"><FigureIcon gender="male" color={COLORS.forest} isMenu={true} className="w-[18px] h-[18px] opacity-80" /></div>
                    <div><b className="text-emerald-800">Фигурки для расстановок:</b> Кнопка с фигуркой вверху открывает панель. Вы можете выбирать цвет, указывать имя, добавлять объёмные фигурки и стрелки. Есть переключатель вида (Сбоку/Сверху).</div>
                  </div>
                  <div className="flex items-start gap-3 bg-blue-50 p-3 rounded-xl border border-blue-100">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-blue-700 shrink-0"><Dices size={18} /></div>
                    <div><b className="text-blue-800">Игровые кубики и фишки:</b> Кнопка с кубиками открывает панель. Доступны цветные маркеры и кубики (d6, d10 и d12). Бросать кубик может и клиент.</div>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><MousePointer2 size={16}/> Действия с объектами</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2">
                  <p className="mb-2">Наведите курсор на любую карту или фигурку на столе, чтобы появилось меню:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs"><RefreshCw size={14} className="text-gray-500" /> Перевернуть (лицо/рубашка)</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs"><Eye size={14} className="text-forest" /> Подсмотреть (только если закрыта)</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs"><Maximize2 size={14} className="text-gray-500" /> Увеличить объект</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs"><RotateCw size={14} className="text-gray-500" /> Повернуть</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs"><ArrowUpToLine size={14} className="text-gray-500" /> На передний план</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs"><Lock size={14} className="text-gray-500" /> Закрепить (от сдвигов)</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs sm:col-span-2"><EyeOff size={14} className="text-gray-500" /> Уложить/Разбудить (сон/смерть для фигур)</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs sm:col-span-2"><UserMinus size={14} className="text-terra" /> Уронить/поднять фигурку в расстановке</div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-lg border text-xs sm:col-span-2"><ArrowUp size={14} className="text-plum" /> У фигурок есть желтый указатель взгляда: потяните его вокруг фигурки, и фигурка развернётся лицом, боком или спиной.</div>
                  </div>
                  <p className="mt-3 text-xs bg-gray-50 p-3 rounded-lg flex flex-col gap-2">
                    <span><Move size={14} className="inline text-plum"/> Чтобы <b>изменить размер</b>, потяните за правый нижний угол.</span>
                    <span><Maximize2 size={14} className="inline text-plum"/> На телефоне <b>пустое место стола</b> масштабирует весь рабочий стол двумя пальцами, а жест двумя пальцами <b>на карте</b> меняет размер самой карты.</span>
                    <span><RotateCw size={14} className="inline text-plum"/> Чтобы <b>свободно направить взгляд фигурки</b>, потяните желтый указатель вокруг неё. Для карт используйте кнопки Влево/Вправо в меню.</span>
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><Key size={16}/> Горячие клавиши</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-2">
                  <div className="flex items-center gap-3 bg-white p-2 rounded-lg border text-xs">
                    <kbd className="px-2 py-1 rounded-md bg-gray-100 border font-bold shrink-0">Esc</kbd>
                    <span>Закрывает окно, которое сейчас открыто: просмотр карты, диалог, полноэкранную библиотеку. Выключает лазерную указку.</span>
                  </div>
                  <div className="flex items-center gap-3 bg-white p-2 rounded-lg border text-xs">
                    <kbd className="px-2 py-1 rounded-md bg-gray-100 border font-bold shrink-0">Ctrl + Z</kbd>
                    <span>Возвращает карты, убранные корзиной — то же, что кнопка «Отмена» внизу. Работает те же 10 секунд.</span>
                  </div>
                  <div className="flex items-center gap-3 bg-white p-2 rounded-lg border text-xs">
                    <kbd className="px-2 py-1 rounded-md bg-gray-100 border font-bold shrink-0">Пробел</kbd>
                    <span>Переворачивает верхнюю карту на столе — ту, что легла последней.</span>
                  </div>
                  <p className="text-xs text-gray-500">Пока вы печатаете в заметке или в поле ввода, клавиши не срабатывают — можно спокойно ставить пробелы.</p>
                </div>
              </div>
              <div className="space-y-4 lg:col-span-2">
                <h3 className="text-[12px] font-bold uppercase tracking-widest flex items-center gap-2 bg-gray-100 p-2 rounded-lg" style={{ color: COLORS.ink }}><FolderOpen size={16}/> Библиотека Мастера</h3>
                <div className="text-sm text-gray-700 leading-relaxed px-2 space-y-3">
                  <p>Вызывается длинной кнопкой <b>«Библиотека Мастера»</b> в самом низу экрана.</p>
                  <ul className="space-y-1 list-disc list-inside grid grid-cols-1 md:grid-cols-2">
                    <li>Во вкладке <b>КАРТЫ</b> находятся авторская колода «Ответ, который ты ищешь» и ваши личные колоды. Подключённые вами колоды видны только вам.</li>
                    <li>В авторской колоде 70 карт. Она работает без Google Диска. Её можно закрепить в избранном. Скрыть, переименовать или удалить её нельзя.</li>
                    <li><b>ЗАГРУЗКА КОЛОД:</b> здесь только кнопка «Вставить ссылку на папку с картами» и памятка. Сама колода после добавления появляется во вкладке <b>КАРТЫ</b>, а не здесь — так и задумано, эта вкладка остаётся пустой.</li>
                  </ul>
                  <div className="bg-plum/10 p-3 rounded-lg border border-plum/20 mt-2">
                    <p className="font-bold text-plum mb-1">Как вытаскивать карты?</p>
                    <p className="text-xs">Выберите колоду в левом списке. Нажмите <b>«Наугад»</b> (вытащит случайную рубашкой вверх) или нажмите кнопку <b>«Открыть колоду»</b> справа вверху, чтобы увидеть все изображения и выбрать конкретную.</p>
                    <p className="text-xs mt-2"><b>На телефоне:</b> после выбора колоды панель становится компактной горизонтальной лентой карт. Чтобы сменить колоду, нажмите кнопку разворота справа сверху.</p>
                    <p className="text-xs mt-2"><b>Сколько ещё ждать:</b> под названием открытой колоды идёт счётчик <b>«Загружено 12 из 70»</b>. Когда все карты готовы, он меняется на «70 карт готовы».</p>
                    <p className="text-xs mt-2">В библиотеке карты показываются уменьшенными — так колода открывается в разы быстрее. На стол карта всегда ложится в полном размере.</p>
                  </div>
                  <div className="bg-forest/10 p-3 rounded-lg border border-forest/20">
                    <p className="font-bold text-forest mb-1">Как быстро находить нужные колоды?</p>
                    <ul className="text-xs space-y-1 list-disc list-inside">
                      <li><Search size={12} className="inline" /> <b>Поиск по колодам:</b> введите часть названия, чтобы быстро отфильтровать список.</li>
                      <li><Star size={12} className="inline text-terra" /> <b>Избранные:</b> нажмите звёздочку у часто используемой колоды, и она закрепится сверху.</li>
                      <li><EyeOff size={12} className="inline" /> <b>Скрыть лишние:</b> нажмите глаз у колоды. Вернуть её можно кнопкой <b>«Показать скрытые»</b>.</li>
                    </ul>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <p className="font-bold text-blue-900 mb-1">Колоды с Google Диска</p>
                    <ul className="text-xs space-y-1 list-disc list-inside">
                      <li>На Google Диске откройте папку с картами: правая кнопка → <b>«Поделиться»</b> → в разделе доступа <b>«Все, у кого есть ссылка»</b> → <b>«Копировать ссылку»</b>. Без открытого доступа платформа карты не заберёт.</li>
                      <li>Во вкладке <b>ЗАГРУЗКА КОЛОД</b> нажмите <b>«Вставить ссылку на папку с картами»</b>, вставьте ссылку и придумайте название колоды. Готовая колода появится во вкладке <b>КАРТЫ</b>.</li>
                      <li>Вместо папки можно вставить сразу несколько ссылок на отдельные файлы — через пробел или с новой строки.</li>
                      <li><b>Названия файлов могут быть любыми.</b> Карты встанут по порядку названий, причём 2 идёт раньше 10, а не после.</li>
                      <li>Рубашка колоды — файл с названием <b>«Рубашка»</b>. Если такого файла нет, рубашка будет зелёной.</li>
                      <li><b>Своя рубашка у каждой карты</b> (например, двусторонние карты): назовите карты числами <b>1</b>, <b>2</b>, <b>3</b>, а их обороты — <b>1-1</b>, <b>2-1</b>, <b>3-1</b>.</li>
                      <li>Внимание: как только в папке появляется хоть один файл вида <b>N-1</b>, колода переходит в этот режим. Тогда все карты нужно называть числами — файлы с другими названиями окажутся в конце колоды и без рубашки.</li>
                      <li>Колоды больше 100 карт подтягиваются целиком — папка читается по частям.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {isVideoActive && (
        <div
           onMouseDown={handleVideoPointerDown}
           onTouchStart={handleVideoPointerDown}
           className="fixed z-[200] bg-ink rounded-[1.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 cursor-move"
           style={{ left: videoPos.x, top: videoPos.y, width: videoDim.w, height: videoDim.h, touchAction: 'none' }}
        >
          <div className="absolute top-2 right-2 z-[60]">
             <button
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
                onClick={endNativeCall}
                className="bg-red-500/80 p-1.5 rounded-full text-white hover:bg-red-600 transition-colors pointer-events-auto shadow-md"
             >
                <X size={14} />
             </button>
          </div>
          <div className="flex-1 bg-black relative pointer-events-none">
             {callStatus && (
               <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/90 z-40 text-center px-4">
                  <Loader2 className="animate-spin text-plum mb-3" size={24} />
                  <span className="text-white text-[9px] font-black tracking-widest uppercase opacity-80">{callStatus}</span>
               </div>
             )}
             {callMediaMode === 'audio' ? (
               <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-white text-center px-6" style={{ background: `linear-gradient(135deg, ${COLORS.forest}, ${COLORS.ink})` }}>
                 <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />
                 <div className="w-16 h-16 rounded-full flex items-center justify-center border border-white/20 bg-white/10 shadow-lg">
                   <Mic size={30} />
                 </div>
                 <div className="text-[10px] font-black uppercase tracking-widest opacity-90">Аудиозвонок</div>
                 <div className="text-[9px] font-bold opacity-60">Камера выключена, работает только микрофон</div>
               </div>
             ) : (
               <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
             )}
           </div>
           {callMediaMode !== 'audio' && (
             <div className="absolute bottom-2 left-2 w-[30%] h-[30%] min-w-[30px] min-h-[40px] bg-gray-800 rounded-lg overflow-hidden shadow-xl border border-white/20 z-50 pointer-events-none">
                <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100" />
             </div>
           )}
          <div
             onMouseDown={handleVideoResizePointerDown}
             onTouchStart={handleVideoResizePointerDown}
             className="absolute bottom-0 right-0 w-12 h-12 cursor-nwse-resize z-[70] flex items-end justify-end p-2 text-white/50 hover:text-white"
          >
            <Maximize2 size={18} className="rotate-90 pointer-events-none drop-shadow-md" />
          </div>
        </div>
      )}
      {isVideoModalOpen && !isClientMode && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-sm w-full shadow-2xl relative">
            <button onClick={() => setIsVideoModalOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 transition-colors">
              <X size={20} style={{ color: COLORS.ink }} />
            </button>
            <h2 className="text-xl font-black uppercase mb-4 text-center" style={{ color: COLORS.ink }}>Связь</h2>
            <p className="text-[10px] text-center mb-6 font-medium leading-relaxed" style={{ color: `${COLORS.ink}99` }}>
              Создайте приватную комнату для встроенного звонка. Можно включить видео или оставить только микрофон.
            </p>
            <div className="flex p-1 rounded-2xl mb-4 bg-black/5">
              <button onClick={() => setCallMediaMode('video')} className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all ${callMediaMode === 'video' ? 'bg-white shadow-sm text-forest' : 'text-ink/60 hover:opacity-70'}`}>
                <Video size={13} /> Видео
              </button>
              <button onClick={() => setCallMediaMode('audio')} className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all ${callMediaMode === 'audio' ? 'bg-white shadow-sm text-forest' : 'text-ink/60 hover:opacity-70'}`}>
                <Mic size={13} /> Только микрофон
              </button>
            </div>
            <div className="rounded-2xl p-3 mb-4 border text-[10px]" style={{ backgroundColor: `${COLORS.forest}08`, borderColor: `${COLORS.forest}20` }}>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="font-black uppercase tracking-widest" style={{ color: COLORS.forest }}>{callMediaMode === 'audio' ? 'Микрофон' : 'Камера и микрофон'}</div>
                <button onClick={() => refreshMediaDevices(true, callMediaMode)} disabled={isLoadingMediaDevices} className="px-3 py-1.5 rounded-xl font-black uppercase tracking-widest text-[8px] transition-all hover:opacity-80 disabled:opacity-50 flex items-center gap-1" style={{ backgroundColor: COLORS.forest, color: 'white' }}>
                  {isLoadingMediaDevices ? <Loader2 size={11} className="animate-spin" /> : <RefreshCw size={11} />}
                  Обновить
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {callMediaMode !== 'audio' && (
                  <select value={selectedVideoDeviceId} onChange={e => setSelectedVideoDeviceId(e.target.value)} className="w-full px-3 py-2 rounded-xl border outline-none font-bold bg-white" style={{ borderColor: `${COLORS.ink}12`, color: COLORS.ink }}>
                    <option value="">Камера по умолчанию</option>
                    {videoDevices.map((device, index) => (
                      <option key={device.deviceId || index} value={device.deviceId}>{device.label || `Камера ${index + 1}`}</option>
                    ))}
                  </select>
                )}
                <select value={selectedAudioDeviceId} onChange={e => setSelectedAudioDeviceId(e.target.value)} className="w-full px-3 py-2 rounded-xl border outline-none font-bold bg-white" style={{ borderColor: `${COLORS.ink}12`, color: COLORS.ink }}>
                  <option value="">Микрофон по умолчанию</option>
                  {audioDevices.map((device, index) => (
                    <option key={device.deviceId || index} value={device.deviceId}>{device.label || `Микрофон ${index + 1}`}</option>
                  ))}
                </select>
              </div>
              <p className="mt-2 leading-relaxed font-medium" style={{ color: `${COLORS.ink}80` }}>
                {callMediaMode === 'audio' ? 'В этом режиме камера не включается: нужен только микрофон.' : 'Если внешней вебкамеры нет в списке, нажмите «Обновить» и разрешите доступ к камере в браузере.'}
              </p>
            </div>
            <div className="rounded-2xl p-3 mb-4 border text-[10px] leading-relaxed" style={{ backgroundColor: `${COLORS.terra}10`, borderColor: `${COLORS.terra}25`, color: COLORS.ink }}>
              <div className="font-black uppercase tracking-widest mb-1 flex items-center gap-1.5" style={{ color: COLORS.terra }}>
                <AlertCircle size={13} /> Резервный план связи
              </div>
              <div>Если видео не соединится, платформа попробует переключить звонок на <b>«Только микрофон»</b>. Если микрофон тоже не работает, созвонитесь через телефон, MAX, Telegram или Zoom: стол, карты и заметки продолжат синхронизироваться здесь.</div>
            </div>
            <button onClick={runSessionCheck} className="w-full py-3 mb-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all hover:bg-black/5 flex items-center justify-center gap-2 border" style={{ color: COLORS.forest, borderColor: `${COLORS.forest}25`, backgroundColor: `${COLORS.forest}08` }}>
              <AlertCircle size={14} /> Проверить связь перед запуском
            </button>
            <button onClick={async () => {
                setIsVideoModalOpen(false);
                startNativeCall(callMediaMode);
                notify(callMediaMode === 'audio' ? "Аудиосвязь запущена!" : "Встроенная видеосвязь запущена!");
              }}
              className="w-full py-4 rounded-xl text-white font-black uppercase tracking-widest shadow-md transition-all hover:scale-[1.02] flex items-center justify-center gap-2" style={{ backgroundColor: COLORS.forest }}>
              {callMediaMode === 'audio' ? <Mic size={18} /> : <Video size={18} />} {callMediaMode === 'audio' ? 'Запустить аудиозвонок' : 'Запустить звонок'}
            </button>
            <div className="flex gap-3 mt-3">
              {isVideoCallReady && (
                <button onClick={async () => { endNativeCall(); setIsVideoModalOpen(false); notify("Связь удалена"); }} className="w-full py-3 font-bold rounded-xl text-[10px] uppercase tracking-widest transition-colors hover:opacity-80" style={{ backgroundColor: `${COLORS.terra}20`, color: COLORS.terra }}>Завершить звонок (Удалить)</button>
              )}
            </div>
          </div>
        </div>
      )}
      
      {passwordSettings && !isClientMode && canSetOwnerPassword(user, профиль) && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: COLORS.ink + 'CC' }}>
          <div role="dialog" aria-modal="true" aria-label="Пароль для входа" className="bg-white rounded-3xl p-6 max-w-sm w-full max-h-[92vh] overflow-y-auto">
            <OwnerPasswordForm colors={COLORS} setting onSubmit={сохранитьПароль} onCancel={() => setPasswordSettings(false)} />
          </div>
        </div>
      )}
      {isSubscribersOpen && !isClientMode && этоВладелица(user, профиль) && (
        <ОкноПодписчиков профиль={профиль} onClose={() => setIsSubscribersOpen(false)} notify={notify} askConfirm={askConfirm} askPrompt={askPrompt} ошибкаТекст={getFriendlyErrorText} />
      )}
      {isFieldModalOpen && !isClientMode && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-2xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar">
            <button onClick={() => setIsFieldModalOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-black/5 transition-colors">
              <X size={24} style={{ color: COLORS.ink }} />
            </button>
            <h2 className="text-xl md:text-2xl font-black uppercase mb-6" style={{ color: COLORS.ink }}>Оформление стола</h2>
            <div className="mb-8">
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3 opacity-50 flex items-center gap-2">
                <LayoutGrid size={14} /> Фон всего пространства (Нейро-дизайн)
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                {TABLE_BACKGROUNDS.map(bg => (
                  <button key={bg.id} onClick={async () => {
                    setTableBg(bg);
                    if (isDbConnected && roomId) {
                      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { tableBg: bg }, { merge: true });
                    }
                  }} className={`relative h-20 md:h-24 rounded-2xl overflow-hidden border-4 transition-all hover:scale-105 ${tableBg?.id === bg.id ? 'shadow-lg' : 'border-transparent shadow-sm'}`} style={{ backgroundColor: bg.bgColor, borderColor: tableBg?.id === bg.id ? COLORS.plum : 'transparent' }}>
                    <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: bg.blendMode ? bg.bgColor : 'transparent', backgroundImage: bg.value === 'none' ? 'none' : (bg.type === 'css' ? bg.value : `url('${bg.value}')`), backgroundSize: bg.bgSize, backgroundPosition: 'center', opacity: bg.opacity, backgroundRepeat: bg.repeat || 'repeat', backgroundBlendMode: bg.blendMode || 'normal' }}></div>
                    <div className="absolute inset-0 flex items-end p-2 md:p-3 bg-gradient-to-t from-black/50 to-transparent">
                      <span className="text-white text-[9px] md:text-[10px] font-bold leading-tight drop-shadow-md">{bg.name}</span>
                    </div>
                  </button>
                ))}
                <label className="relative h-20 md:h-24 rounded-2xl overflow-hidden border-2 border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer transition-all hover:bg-black/5" style={{ borderColor: `${COLORS.plum}4D`, color: COLORS.plum }}>
                  <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                    const f = e.target.files[0]; if (!f) return;
                    setIsUploadingBg(true); notify("Загружаю фон...", 4000);
                    try {
                      const data = await new Promise(r => { const rd = new FileReader(); rd.onload = ev => r(ev.target.result); rd.readAsDataURL(f); });
                      let comp = await compressImage(data, 1920, 1920);
                      const url = await uploadImageToStorage(comp, `backgrounds/${user.uid}/${Date.now()}.jpg`);
                      const customBg = { id: 'custom', name: 'Свой фон', type: 'image', value: url, bgSize: 'cover', bgColor: COLORS.haze, opacity: 1, repeat: 'no-repeat', blendMode: 'normal' };
                      setTableBg(customBg);
                      if (isDbConnected && roomId) await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_settings'), { tableBg: customBg }, { merge: true });
                      notify("Фон установлен! ✓");
                    } catch(err) { notify("Ошибка: " + err.message); } finally { setIsUploadingBg(false); e.target.value = ''; }
                  }} />
                  {isUploadingBg ? <Loader2 size={20} className="animate-spin" /> : <ImageIcon size={20} />}
                  <span className="text-[9px] md:text-[10px] font-black uppercase text-center leading-tight">Свой<br/>Фон</span>
            </label>
              </div>
            </div>
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3 opacity-50 flex items-center gap-2">
                <ImageIcon size={14} /> Отдельное игровое поле (Как объект)
              </h3>
              <p className="text-[10px] font-medium mb-4 leading-relaxed" style={{ color: COLORS.ink }}>Используйте это, если нужно загрузить конкретную карту игры как перемещаемый объект на столе (она сохранит свои пропорции и на нее можно будет класть карты).</p>
              <label className="w-full py-4 rounded-2xl cursor-pointer transition-all hover:opacity-80 flex flex-col items-center justify-center gap-2 shadow-md" style={{ backgroundColor: COLORS.forest, color: 'white' }}>
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const f = e.target.files[0];
                  if (!f) return;
                  setIsFieldModalOpen(false);
                  notify("Сжимаю изображение...", 5000);
                  try {
                    const data = await new Promise(r => { const rd = new FileReader(); rd.onload = (ev) => r(ev.target.result); rd.readAsDataURL(f); });
                    let comp = await compressImage(data, 1200, 1200);
                    if (comp.length > 900000) comp = await compressImage(data, 900, 900);
                    if (comp.length > 900000) comp = await compressImage(data, 700, 700);
                    const sizeKB = Math.round(comp.length / 1024);
                    if (comp.length > 900000) return notify(`Файл слишком большой (${sizeKB}KB). Попробуйте другое изображение.`);
                    notify(`Размещаю поле на столе (${sizeKB}KB)...`, 4000);
                    await addElement('field', { img: comp });
                    notify("Игровое поле появилось на столе! ✓");
                  } catch (err) { notify("Ошибка: " + err.message); } finally { e.target.value = ''; }
                }} />
                <ImageIcon size={24} />
                <span className="text-[10px] font-black uppercase tracking-widest">Загрузить поле для игры</span>
              </label>
            </div>
          </div>
        </div>
      )}
      <header className={`flex flex-col md:flex-row items-center justify-between px-4 md:px-8 bg-white/90 backdrop-blur-md border-b z-30 shadow-sm relative transition-all duration-300 ${isMobileMenuOpen ? 'pb-8 pt-3 gap-2' : 'py-3'}`} style={{ borderColor: `${COLORS.ink}10` }}>
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md" style={{ backgroundImage: `linear-gradient(to bottom right, ${COLORS.plum}, ${COLORS.forest})` }}>
              <Layers size={20} />
            </div>
            <div>
              <h1 className="text-xs md:text-sm font-black leading-none uppercase flex items-center gap-2" style={{ color: COLORS.ink }}>
                {platformName}
                {!isClientMode && (
                  <button onClick={editPlatformName} className="transition-colors hover:opacity-70" style={{ color: COLORS.plum }}>
                    <Edit2 size={12} />
                  </button>
                )}
              </h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[8px] md:text-[9px] font-bold tracking-widest uppercase flex items-center gap-1" style={{ color: COLORS.plum }}>
                  ВЫ: {userName}{свояСсылка && !isClientMode && <span className="opacity-60"> · временная ссылка</span>}
                </span>
                {clientPanelMessage && (
                  <span className="text-[8px] md:text-[9px] font-black uppercase flex items-center gap-1 px-2 py-1 rounded-full" style={{ color: COLORS.terra, backgroundColor: `${COLORS.terra}12` }}>
                    <AlertCircle size={10} /> {clientPanelMessage}
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden flex items-center justify-center p-2 rounded-xl bg-gray-50 border border-gray-100 shadow-sm transition-all active:scale-95"
            style={{ color: COLORS.plum }}
          >
            {isMobileMenuOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
        
        <div className={`w-full md:w-auto flex items-center gap-2 flex-wrap justify-center md:justify-end transition-all duration-300 overflow-hidden ${isMobileMenuOpen ? 'max-h-[800px] opacity-100 mt-2' : 'max-h-0 opacity-0 md:max-h-[800px] md:opacity-100 md:mt-0'}`}>
          <div className="flex bg-black/5 p-1 rounded-2xl shadow-inner border border-ink/5 gap-1 mr-1">
             <button onClick={() => setIsFiguresPanelOpen(!isFiguresPanelOpen)} className={`p-2 rounded-xl transition-all flex items-center justify-center ${isFiguresPanelOpen ? 'bg-white shadow-sm text-plum' : 'hover:bg-white text-ink/70'}`} title="Открыть фигурки и стрелки">
                <FigureIcon gender="male" color={isFiguresPanelOpen ? COLORS.plum : 'currentColor'} isMenu={true} className="w-[18px] h-[18px] opacity-80" />
             </button>
             <button onClick={() => setIsDicePanelOpen(!isDicePanelOpen)} className={`p-2 rounded-xl transition-all flex items-center justify-center ${isDicePanelOpen ? 'bg-white shadow-sm text-forest' : 'hover:bg-white text-ink/70'}`} title="Открыть кубики и фишки">
                <Dices size={18} />
             </button>
          </div>
          {!isClientMode ? (
            <button onClick={editExternalCallLink} className="flex items-center gap-2 px-3 py-2.5 rounded-[1rem] text-[10px] font-black uppercase tracking-widest shadow-sm border transition-all hover:scale-105" style={{ backgroundColor: externalCallLink ? COLORS.forest : 'white', color: externalCallLink ? 'white' : COLORS.forest, borderColor: `${COLORS.forest}30` }} title={externalCallLink ? "Изменить ссылку на видеозвонок" : "Добавить ссылку на видеозвонок (Zoom, Телемост, MAX)"}>
              <Video size={16} /> {externalCallLink ? "Ссылка на звонок" : "Добавить звонок"}
            </button>
          ) : (
            externalCallLink && (
              <a href={externalCallLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2.5 rounded-[1rem] text-[10px] font-black text-white shadow-[0_0_15px_rgba(45,74,62,0.4)] transition-all hover:scale-105 uppercase" style={{ backgroundColor: COLORS.forest }}>
                <Video size={14} /> Видеозвонок
              </a>
            )
          )}
          {!isClientMode && (
            <button onClick={runSessionCheck} className="hidden 2xl:flex p-2.5 rounded-[1rem] transition-all hover:bg-black/5 shadow-sm border items-center justify-center" style={{ backgroundColor: 'white', color: COLORS.forest, borderColor: `${COLORS.forest}25` }} title="Проверка перед сессией">
              <AlertCircle size={18} />
            </button>
          )}
          {timerDisplay ? (
            <div className="flex items-center gap-1.5">
              <div className="px-4 py-2 rounded-2xl font-black text-sm tabular-nums tracking-widest flex items-center gap-2 border transition-all" style={{ backgroundColor: timerIsWarning ? '#FEE2E2' : `${COLORS.plum}12`, color: timerIsWarning ? '#DC2626' : COLORS.plum, borderColor: timerIsWarning ? '#FCA5A5' : `${COLORS.plum}30` }}>
                <Timer size={14} />{timerDisplay}
              </div>
              {!isClientMode && (
                <button onClick={stopTimer} className="p-2 rounded-2xl hover:bg-black/5 transition-colors" style={{ color: COLORS.terra }} title="Остановить таймер">
                  <TimerOff size={15} />
                </button>
              )}
            </div>
          ) : (
            !isClientMode && (
              <div className="flex items-center gap-1 bg-white/50 p-1 rounded-2xl border shadow-sm" style={{ borderColor: `${COLORS.plum}30`, backgroundColor: `${COLORS.plum}10` }}>
                <Timer size={14} className="ml-1" style={{ color: COLORS.plum }} />
                <button onClick={() => startTimer(60)} className="px-2 py-1 rounded-xl text-[10px] font-black hover:opacity-70 transition-all" style={{ color: COLORS.plum, backgroundColor: 'white' }} title="Таймер 60 мин">60</button>
                <button onClick={() => startTimer(90)} className="px-2 py-1 rounded-xl text-[10px] font-black hover:opacity-70 transition-all" style={{ color: COLORS.plum, backgroundColor: 'white' }} title="Таймер 90 мин">90</button>
              </div>
            )
          )}
          
          <button onClick={() => setIsMuted(!isMuted)} className="p-2.5 rounded-[1rem] transition-all hover:bg-black/5" style={{ color: COLORS.ink }}>
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          
          {!isClientMode && (
          <button onClick={shareLinkToClient} className="px-3 md:px-4 py-2.5 rounded-[1rem] text-[10px] font-black border flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-105 min-w-[40px]" style={{ backgroundColor: copyFeedback ? COLORS.forest : 'white', borderColor: copyFeedback ? COLORS.forest : `${COLORS.plum}30`, color: copyFeedback ? 'white' : COLORS.plum }} title="Постоянная ссылка для психолога и клиента">
            {copyFeedback ? <CheckCircle size={14} /> : <UserPlus size={14} />}
              <span className="ml-1 text-[9px] md:text-[10px] whitespace-nowrap">{copyFeedback ? "СКОПИРОВАНО" : "ССЫЛКА"}</span>
            </button>
          )}
          {!isClientMode && (
            <div className="flex bg-black/5 p-1 rounded-[1rem] gap-1 shadow-inner border border-ink/5">
              <button onClick={() => setIsLaserMode(!isLaserMode)} className={`p-2 rounded-xl transition-all ${isLaserMode ? 'bg-white shadow-sm text-red-500' : 'hover:bg-white text-ink/70'}`} title={isLaserMode ? "Отключить указку" : "Лазерная указка (клиент видит точку)"}>
                <Crosshair size={16} />
              </button>
              <button onClick={takeScreenshot} className="hidden 2xl:flex p-2 rounded-xl transition-all hover:bg-white text-ink/70 items-center justify-center" title="Скриншот стола">
                <Camera size={16} />
              </button>
            </div>
          )}
          
          {!isClientMode && (
            <>
              <button onClick={() => setIsNotebookOpen(true)} className="relative p-2.5 rounded-[1rem] transition-all hover:scale-105 shadow-sm border" style={{ backgroundColor: '#E0F2FE', color: '#2563EB', borderColor: '#BFDBFE' }} title="Мои Техники (Записная книжка)">
                <BookOpen size={18} />
              </button>
              <button onClick={() => addElement('private-text', { text: "" })} className="relative p-2.5 rounded-[1rem] transition-all hover:scale-105 shadow-sm border" style={{ backgroundColor: '#F3E8FF', color: '#9333EA', borderColor: '#D8B4FE' }} title="Скрытая заметка (не видна клиенту)">
                <Type size={18} />
                <EyeOff size={10} className="absolute bottom-1 right-1 opacity-70" />
              </button>
              <button onClick={() => addElement('text', { text: "" })} className="p-2.5 rounded-[1rem] transition-all hover:scale-105 shadow-sm border" style={{ backgroundColor: '#FFF9C4', color: COLORS.terra, borderColor: '#FDE047' }} title="Добавить публичную заметку">
                <Type size={18} />
              </button>
              <button onClick={() => setIsFieldModalOpen(true)} className="hidden 2xl:flex px-3 py-2.5 rounded-[1rem] border transition-all hover:bg-black/5 hover:scale-105 items-center gap-2" style={{ backgroundColor: 'white', color: COLORS.forest, borderColor: `${COLORS.forest}20` }} title="Настройки стола и поля">
                <LayoutGrid size={14} />
                <span className="hidden lg:inline text-[10px] font-black uppercase tracking-widest">ПОЛЕ</span>
              </button>
              <button onClick={clearTable} className="p-2.5 rounded-[1rem] transition-all hover:bg-black/5" style={{ color: COLORS.terra }} title="Очистить стол">
                <Trash2 size={18} />
              </button>
            </>
          )}
          <button onClick={() => setIsHelpOpen(true)} className="hidden 2xl:flex px-3 py-2.5 rounded-[1rem] border transition-all hover:bg-black/5 hover:scale-105 items-center gap-2 shadow-sm" style={{ backgroundColor: 'white', color: COLORS.plum, borderColor: `${COLORS.plum}30` }} title="Инструкция">
            <HelpCircle size={14} />
            <span className="hidden lg:inline text-[10px] font-black uppercase tracking-widest">ИНСТРУКЦИЯ</span>
          </button>
          {!isClientMode && (
            <div className="relative" ref={менюРеф}>
              <button onClick={() => setМенюОткрыто(v => !v)} className="px-3 py-2.5 rounded-[1rem] border transition-all hover:bg-black/5 flex items-center gap-2 shadow-sm" style={{ backgroundColor: менюОткрыто ? `${COLORS.plum}10` : 'white', color: COLORS.plum, borderColor: `${COLORS.plum}30` }} title="Ещё">
                <MoreHorizontal size={16} />
                <span className="hidden lg:inline text-[10px] font-black uppercase tracking-widest">ЕЩЁ</span>
              </button>
              {менюОткрыто && (
                <>
                  <div className="fixed right-4 top-[76px] w-72 rounded-2xl border bg-white shadow-2xl z-[200] p-2 flex flex-col gap-0.5" style={{ borderColor: `${COLORS.ink}12` }}>
                    <button onClick={() => { setМенюОткрыто(false); runSessionCheck(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                      <AlertCircle size={16} style={{ color: COLORS.forest }} />
                      <span className="text-[11px] font-bold" style={{ color: COLORS.ink }}>Проверка перед сессией</span>
                    </button>
                    <button onClick={() => { setМенюОткрыто(false); takeScreenshot(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                      <Camera size={16} style={{ color: `${COLORS.ink}90` }} />
                      <span className="text-[11px] font-bold" style={{ color: COLORS.ink }}>Снимок стола</span>
                    </button>
                    <button onClick={() => { setМенюОткрыто(false); setIsFieldModalOpen(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                      <LayoutGrid size={16} style={{ color: COLORS.forest }} />
                      <span className="text-[11px] font-bold" style={{ color: COLORS.ink }}>Оформление стола</span>
                    </button>
                    {этоВладелица(user, профиль) && (
                      <button onClick={() => { setМенюОткрыто(false); setIsSubscribersOpen(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                        <Users size={16} style={{ color: COLORS.plum }} />
                        <span className="text-[11px] font-bold" style={{ color: COLORS.ink }}>Подписчики</span>
                      </button>
                    )}
                    {canSetOwnerPassword(user, профиль) && (
                      <button onClick={() => { setМенюОткрыто(false); setPasswordSettings(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                        <Key size={16} style={{ color: COLORS.forest }} />
                        <span className="text-[11px] font-bold" style={{color: COLORS.ink}}>Пароль для входа</span>
                      </button>
                    )}
                    <div className="h-px my-1" style={{ backgroundColor: `${COLORS.ink}10` }} />
                    <button onClick={() => { setМенюОткрыто(false); сменитьСсылкуКабинета(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                      <LinkIcon size={16} style={{ color: COLORS.plum }} />
                      <span className="text-[11px] font-bold leading-tight" style={{ color: COLORS.ink }}>Новая ссылка для клиента<br /><span className="font-medium opacity-60">старая перестанет работать</span></span>
                    </button>
                    {свояСсылка && (
                      <button onClick={() => { setМенюОткрыто(false); вернутьПостояннуюСсылку(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                        <RefreshCw size={16} style={{ color: COLORS.plum }} />
                        <span className="text-[11px] font-bold" style={{ color: COLORS.ink }}>Вернуть постоянную ссылку</span>
                      </button>
                    )}
                    <div className="h-px my-1" style={{ backgroundColor: `${COLORS.ink}10` }} />
                    {hasLocalBoardBackup && (
                      <button onClick={() => { setМенюОткрыто(false); restoreLocalBoardBackup(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                        <UploadCloud size={16} style={{ color: COLORS.forest }} />
                        <span className="text-[11px] font-bold leading-tight" style={{ color: COLORS.ink }}>Восстановить копию стола<br /><span className="font-medium opacity-60">из этого браузера, если стол пропал</span></span>
                      </button>
                    )}
                    <button onClick={() => { setМенюОткрыто(false); завершитьСессию(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                      <Trash2 size={16} style={{ color: COLORS.terra }} />
                      <span className="text-[11px] font-bold leading-tight" style={{ color: COLORS.ink }}>Завершить сессию<br /><span className="font-medium opacity-60">стол и заметки будут удалены</span></span>
                    </button>
                    <div className="h-px my-1" style={{ backgroundColor: `${COLORS.ink}10` }} />
                    <button onClick={() => { setМенюОткрыто(false); setIsHelpOpen(true); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors hover:bg-black/5">
                      <HelpCircle size={16} style={{ color: COLORS.plum }} />
                      <span className="text-[11px] font-bold" style={{ color: COLORS.ink }}>Инструкция</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
          <button onClick={async () => { try { if (auth.currentUser && !auth.currentUser.isAnonymous) await signOut(auth); } catch (e) {} window.location.reload(); }} className="p-2.5 rounded-[1rem] transition-all hover:bg-black/5" style={{ color: `${COLORS.ink}80` }} title="Выйти">
            <LogOut size={18} />
          </button>
        </div>
        <div 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-16 h-3 bg-white border border-t-0 rounded-b-lg flex items-center justify-center cursor-pointer shadow-sm md:hidden z-40 hover:bg-gray-50"
          style={{ borderColor: `${COLORS.ink}10` }}
        >
          <div className="w-5 h-1 rounded-full bg-gray-300" />
        </div>
      </header>
      <main className="flex-1 relative flex flex-col overflow-hidden pt-28 md:pt-24">
        
        {isDicePanelOpen && (
          <div className="absolute top-4 right-4 md:right-8 z-40 flex flex-col items-center gap-2 md:gap-3 bg-white/90 backdrop-blur-xl p-4 md:p-5 rounded-[1.5rem] md:rounded-[2.5rem] shadow-[0_10px_40px_rgb(0,0,0,0.15)] border border-white transition-all pointer-events-auto" style={{ animation: 'popup 0.2s ease-out' }}>
            <button onClick={() => setIsDicePanelOpen(false)} className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-terra hover:bg-gray-100 rounded-full transition-colors">
              <X size={14} />
            </button>
            <div className="flex gap-1.5 md:gap-2 p-1.5 md:p-2 rounded-[1rem] md:rounded-2xl border border-white mt-2" style={{ backgroundColor: `${COLORS.ink}10` }}>
              {['#8B3252', '#2D4A3E', '#C4714A', '#4A90E2', '#E2A94A'].map(color => (
                <button key={color} onClick={() => addElement('token', { color })} className="w-5 h-5 md:w-6 md:h-6 rounded-full shadow-md border border-white/50 hover:scale-125 transition-transform" style={{ backgroundColor: color }} />
              ))}
            </div>
            <div className="flex p-0.5 rounded-lg md:rounded-xl" style={{ backgroundColor: `${COLORS.ink}15` }}>
              {[6, 10, 12].map(type => (
                <button key={type} onClick={async () => {
                  setDiceType(type);
                  await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_dice_type'), { type }, { merge: true });
                }} className="px-2 py-1 md:px-3 md:py-1.5 rounded-[0.5rem] text-[9px] md:text-[10px] font-black transition-all" style={{ backgroundColor: diceType === type ? 'white' : 'transparent', color: diceType === type ? COLORS.plum : `${COLORS.ink}60`, boxShadow: diceType === type ? '0 1px 4px rgba(0,0,0,0.1)' : 'none' }}>
                  d{type}
                </button>
              ))}
            </div>
            {diceType === 6 ? (
              <div className={`w-12 h-12 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-md flex items-center justify-center border transition-all ${isAnimating ? 'animate-bounce scale-110' : ''}`} style={{ borderColor: `${COLORS.plum}20` }}>
                {renderDiceFace(visualDice, COLORS.plum)}
              </div>
            ) : diceType === 10 ? (
              <div className={`w-12 h-12 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-md flex items-center justify-center border transition-all ${isAnimatingD10 ? 'animate-bounce scale-110' : ''}`} style={{ borderColor: `${COLORS.forest}30` }}>
                <span className="font-black text-2xl md:text-3xl" style={{ color: COLORS.forest }}>{visualDiceD10}</span>
              </div>
            ) : (
              <div className={`w-12 h-12 md:w-16 md:h-16 bg-white rounded-xl md:rounded-2xl shadow-md flex items-center justify-center border transition-all ${isAnimatingD12 ? 'animate-bounce scale-110' : ''}`} style={{ borderColor: `${COLORS.terra}30` }}>
                <span className="font-black text-2xl md:text-3xl" style={{ color: COLORS.terra }}>{visualDiceD12}</span>
              </div>
            )}
            <button onClick={async () => {
              if (diceType === 6) {
                if (isAnimating) return;
                const array = new Uint32Array(1);
                window.crypto.getRandomValues(array);
                const v = (array[0] % 6) + 1;
                await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_dice_state'), { value: v, timestamp: Date.now() });
              } else if (diceType === 10) {
                if (isAnimatingD10) return;
                const array = new Uint32Array(1);
                window.crypto.getRandomValues(array);
                const v = (array[0] % 10) + 1;
                await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_dice_d10_state'), { value: v, timestamp: Date.now() });
              } else if (diceType === 12) {
                if (isAnimatingD12) return;
                const array = new Uint32Array(1);
                window.crypto.getRandomValues(array);
                const v = (array[0] % 12) + 1;
                await setDoc(doc(db, 'artifacts', appId, 'public', 'data', `room_${roomId}`, '_dice_d12_state'), { value: v, timestamp: Date.now() });
              }
            }} disabled={diceType === 6 ? isAnimating : diceType === 10 ? isAnimatingD10 : isAnimatingD12} style={{ backgroundColor: COLORS.forest, color: 'white', border: 'none' }} className="w-full py-2 rounded-xl text-[10px] font-black uppercase shadow-md hover:scale-105 transition-all disabled:opacity-50">
              Бросить
            </button>
          </div>
        )}
        {isFiguresPanelOpen && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex flex-wrap md:flex-nowrap items-center justify-center gap-2 md:gap-4 bg-white/95 backdrop-blur-xl px-5 py-3 rounded-2xl md:rounded-full shadow-[0_10px_40px_rgb(0,0,0,0.15)] border border-white transition-all pointer-events-auto w-[95%] md:w-max" style={{ animation: 'popup 0.2s ease-out' }}>
            
            <div className="flex bg-[#F3F4F6] p-1 rounded-full">
              <button onClick={() => updateGlobalFigureView('side')} className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${figureViewMode === 'side' ? 'bg-white shadow-sm text-plum' : 'text-gray-500'}`}>Сбоку</button>
              <button onClick={() => updateGlobalFigureView('top')} className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${figureViewMode === 'top' ? 'bg-white shadow-sm text-plum' : 'text-gray-500'}`}>Сверху</button>
            </div>
            <div className="w-[1px] h-6 bg-gray-200 hidden md:block"></div>
            <input type="text" value={figureName} onChange={e => setFigureName(e.target.value)} placeholder="Имя" maxLength={12} className="w-20 md:w-24 px-3 py-1.5 rounded-full border-2 text-[10px] font-bold outline-none text-center transition-colors focus:border-plum/30" style={{ borderColor: '#F3F4F6', color: COLORS.ink }} />
            <div className="w-[1px] h-6 bg-gray-200 hidden md:block"></div>
            <div className="flex gap-1.5 p-1.5 rounded-full bg-[#F3F4F6]">
              {['#8B3252', '#2D4A3E', '#C4714A', '#4A90E2', '#E2A94A', '#8E44AD', '#34495E', '#D35400'].map(color => (
                <button key={color} onClick={() => setFigureColor(color)} className={`w-5 h-5 rounded-full shadow-sm border-2 hover:scale-110 transition-transform ${figureColor === color ? 'border-white scale-110' : 'border-transparent'}`} style={{ backgroundColor: color }} />
              ))}
            </div>
            <div className="w-[1px] h-6 bg-gray-200 hidden md:block"></div>
            <div className="flex gap-1.5">
              <button onClick={() => { addElement('figure', { gender: 'male', color: figureColor, name: figureName }); setFigureName(''); }} className="px-4 py-2 bg-white rounded-full border border-gray-100 hover:border-plum/30 flex items-center gap-2 transition-all shadow-sm hover:scale-105">
                <FigureIcon gender="male" color={figureColor} isMenu={true} className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase text-gray-600 hidden lg:block">Муж</span>
              </button>
              <button onClick={() => { addElement('figure', { gender: 'female', color: figureColor, name: figureName }); setFigureName(''); }} className="px-4 py-2 bg-white rounded-full border border-gray-100 hover:border-plum/30 flex items-center gap-2 transition-all shadow-sm hover:scale-105">
                <FigureIcon gender="female" color={figureColor} isMenu={true} className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase text-gray-600 hidden lg:block">Жен</span>
              </button>
              <button onClick={() => addElement('arrow', { color: figureColor })} className="px-4 py-2 bg-white rounded-full border border-gray-100 hover:border-plum/30 flex items-center gap-2 transition-all shadow-sm hover:scale-105">
                <ArrowElementIcon color={figureColor} className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase text-gray-600 hidden lg:block">Стрелка</span>
              </button>
            </div>
            <button onClick={() => setIsFiguresPanelOpen(false)} className="ml-1 p-2 text-gray-400 hover:text-terra hover:bg-gray-100 rounded-full transition-colors">
              <X size={16} />
            </button>
          </div>
        )}
        {Math.abs(boardScale - 1) > 0.02 && (
          <button
            onClick={() => setBoardScale(1)}
            className="absolute top-4 left-4 z-40 px-3 py-2 rounded-2xl text-[9px] font-black uppercase tracking-widest shadow-md border bg-white/90 backdrop-blur-xl transition-all hover:scale-105"
            style={{ color: COLORS.plum, borderColor: `${COLORS.plum}25` }}
            title="Сбросить масштаб стола"
          >
            Стол {Math.round(boardScale * 100)}%
          </button>
        )}
        <div
          ref={scrollContainerRef}
          className="absolute inset-0 overflow-auto custom-scrollbar transition-colors duration-500"
          style={{ backgroundColor: tableBg.bgColor, touchAction: 'pan-x pan-y' }}
          onTouchStart={handleBoardTouchStart}
          onTouchMove={handleBoardTouchMove}
          onTouchEnd={handleBoardTouchEnd}
          onTouchCancel={handleBoardTouchEnd}
        >
          <div style={{ width: BOARD_SIZE * boardScale, height: BOARD_SIZE * boardScale }}>
            <div
              ref={boardRef}
              className="relative bg-transparent"
              style={{ width: BOARD_SIZE, height: BOARD_SIZE, transform: `scale(${boardScale})`, transformOrigin: 'top left' }}
              onMouseMove={handleMouseMove}
              onTouchMove={handleMouseMove}
            >
            <div className="absolute inset-0 pointer-events-none transition-opacity duration-500" style={{ backgroundColor: tableBg.blendMode ? tableBg.bgColor : 'transparent', backgroundImage: tableBg.value === 'none' ? 'none' : (tableBg.type === 'css' ? tableBg.value : `url('${tableBg.value}')`), backgroundSize: tableBg.bgSize, backgroundPosition: 'center', backgroundRepeat: tableBg.repeat || 'repeat', backgroundBlendMode: tableBg.blendMode || 'normal', opacity: tableBg.opacity }}></div>
            
            {cardsOnTable
              .filter(elem => !undoStack?.cards.some(c => c.id === elem.id))
              .filter(elem => !(isClientMode && elem.type === 'private-text'))
              .map((elem) => (
                <DraggableElement key={elem.id} element={elem} globalFigureView={figureViewMode} isClientMode={isClientMode} isMuted={isMuted} isLaserMode={isLaserMode} playSound={playSound} maxZIndex={Math.max(0, ...cardsOnTable.map(c => c.zIndex || 0))} onUpdate={(d) => updateElementOnTable(elem, d)} onRemove={() => удалитьСОтменой(elem)} onPreview={() => elem.type === 'card' && setPreviewCard(elem)} currentUser={user} currentUserName={userName} onNotify={notify} boardRef={boardRef} boardScale={boardScale} />
              ))}
            
            {Object.entries(cursors).map(([id, cur]) => {
              const isMasterCursor = cur.name?.includes('(Мастер)');
              if (isClientMode && isMasterCursor && !cur.isLaser) return null;
              if (cur.isLaser) {
                return (
                  <div key={id} className="absolute pointer-events-none z-[2000] transition-all duration-150 ease-out" style={{ left: cur.x, top: cur.y, transform: 'translate(-50%, -50%)' }}>
                    <div className="w-4 h-4 rounded-full bg-red-500/80 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)] border-2 border-white/50" />
                    <span className="absolute top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-white px-1.5 py-0.5 rounded shadow-md bg-red-500/80 whitespace-nowrap">{cur.name || 'Гость'}</span>
                  </div>
                );
              }
              return (
                <div key={id} className="absolute pointer-events-none z-[2000] flex flex-col items-center transition-all duration-150 ease-out" style={{ left: cur.x, top: cur.y }}>
                  <MousePointer2 size={24} fill={cur.color} color="white" strokeWidth={2} className="drop-shadow-md -rotate-12 transform -translate-x-2 -translate-y-2" />
                  <span className="text-[9px] font-bold text-white px-1.5 py-0.5 rounded mt-1 shadow-md" style={{ backgroundColor: cur.color }}>{cur.name || 'Гость'}</span>
                </div>
              );
            })}
            </div>
          </div>
        </div>
        {undoStack && (
          <div className="fixed z-[110] flex items-center gap-3 px-5 py-3 rounded-3xl shadow-[0_10px_40px_rgb(0,0,0,0.2)] border" style={{ bottom: isLibraryOpen ? '320px' : '80px', left: '50%', transform: 'translateX(-50%)', backgroundColor: COLORS.ink, borderColor: `${COLORS.terra}40`, transition: 'bottom 0.4s ease' }}>
            <Undo2 size={16} color={COLORS.terra} />
            <span className="text-white text-sm font-bold whitespace-nowrap">{undoStack.cards.length} {undoStack.cards.length === 1 ? 'объект' : 'объектов'} удалено</span>
            <button onClick={undoClear} className="px-4 py-1.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:opacity-80 transition-all" style={{ backgroundColor: COLORS.plum, color: 'white' }}>ОТМЕНА</button>
            <UndoTimer expiresAt={undoStack.expiresAt} />
          </div>
        )}
        <div className={`fixed bottom-0 left-0 right-0 z-50 transition-transform duration-700 pointer-events-none ${isLibraryOpen ? 'translate-y-0' : 'translate-y-[calc(100%-48px)]'}`}>
          <div className={`bg-white/90 backdrop-blur-2xl rounded-t-[3rem] shadow-[0_-10px_50px_rgba(0,0,0,0.1)] border-t border-white flex flex-col transition-all duration-500 pointer-events-auto ${isLibraryFullscreen ? 'h-[95vh]' : (activeDeckData ? 'h-[46vh] md:h-80' : 'h-[75vh] md:h-80')}`}>
            
            <div className="relative w-full flex justify-center py-2 h-12">
              <button onClick={toggleLibrary} className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-black/5 transition-colors rounded-t-[3rem]">
                <div className="w-12 h-1.5 bg-ink/10 rounded-full mb-1"></div>
                <span className="text-[10px] font-black uppercase tracking-widest leading-none text-plum flex items-center gap-2">
                  <Layers size={14} /> {isClientMode ? "Выбор карты" : "Библиотека Мастера"}
                </span>
              </button>
              {isLibraryOpen && (
                <button onClick={toggleFullscreen} className="absolute right-8 top-1/2 -translate-y-1/2 p-2 rounded-full transition-colors hover:bg-black/5" style={{ color: COLORS.ink }}>
                  <Maximize2 size={18} />
                </button>
              )}
            </div>
            
            <div className="flex flex-1 flex-col md:flex-row p-3 md:p-8 pt-0 gap-3 md:gap-8 min-h-0 overflow-hidden">
              {!isClientMode && (
                <div className={`w-full md:w-72 border-b md:border-b-0 md:border-r pb-3 md:pb-0 pr-0 md:pr-6 md:h-auto flex-shrink-0 overflow-y-auto custom-scrollbar flex flex-col gap-3 min-h-0 ${activeDeckData && !isLibraryFullscreen ? 'hidden md:flex' : 'flex-1 md:flex-none'}`} style={{ borderColor: `${COLORS.ink}10` }}>
                  <div className="flex p-1 rounded-xl mb-1 flex-shrink-0 bg-black/5">
                    <button onClick={() => setActiveTab('cloud')} className={`flex-1 py-2 px-1 text-[8.5px] font-black rounded-lg transition-all whitespace-nowrap ${activeTab === 'cloud' ? 'bg-white shadow-sm text-plum' : 'hover:opacity-70 text-ink/60'}`}>КАРТЫ</button>
                    <button onClick={() => setActiveTab('local')} className={`flex-1 py-2 px-1 text-[8.5px] font-black rounded-lg transition-all whitespace-nowrap ${activeTab === 'local' ? 'bg-white shadow-sm text-plum' : 'hover:opacity-70 text-ink/60'}`}>ЗАГРУЗКА КОЛОД</button>
                  </div>

                  {activeTab === 'local' && (
                    <div className="flex flex-col gap-3 flex-shrink-0">
                      <div className="rounded-2xl p-3 text-[9px] leading-relaxed" style={{ backgroundColor: `${COLORS.forest}12`, color: COLORS.forest, border: `1px solid ${COLORS.forest}25` }}>
                        <div className="font-black uppercase tracking-widest mb-2 flex items-center gap-1"><FolderOpen size={11} /> Как добавить колоду с Google Диска:</div>
                        <div className="space-y-1 font-medium" style={{ color: `${COLORS.ink}99` }}>
                          <div>1. Откройте папку с картами на Google Диске</div>
                          <div>2. Правая кнопка → <b>"Поделиться"</b></div>
                          <div>3. В разделе доступа выберите <b>"Все, у кого есть ссылка"</b></div>
                          <div>4. Нажмите <b>"Копировать ссылку"</b> и вставьте ниже</div>
                          <div>5. Названия файлов любые — карты встанут по порядку названий.</div>
                          <div>6. <b>Рубашка колоды</b> — файл с названием "Рубашка". Без него рубашка будет зелёной.</div>
                          <div>7. <b>Своя рубашка у каждой карты:</b> карты — числами 1, 2, 3, обороты — 1-1, 2-1, 3-1. Тогда все карты нужно называть числами.</div>
                          <div>8. Готовая колода появится во вкладке <b>КАРТЫ</b>.</div>
                        </div>
                      </div>
                      <button onClick={addDeckByLinks} className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-[10px] font-black transition-all uppercase hover:opacity-80 shadow-sm" style={{ backgroundColor: COLORS.forest, color: 'white', border: 'none' }}>
                        <LinkIcon size={16} /> Вставить ссылку на папку с картами
                      </button>
                    </div>
                  )}
                  {deckSession.failed && <button onClick={deckSession.retry} className="text-xs text-left p-2" style={{ color: COLORS.plum }}>Не удалось открыть встроенную колоду. Повторить проверку</button>}
                  {deckSession.shareError && <p className="text-xs p-2" style={{ color: COLORS.plum }}>Восстанавливаю показ карт клиенту…</p>}
                  {activeTab === 'cloud' && isBaseDecksLoading && <div className="flex justify-center py-4 flex-shrink-0"><Loader2 size={20} className="animate-spin" style={{ color: COLORS.plum }} /></div>}
                  
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <div className="flex items-center gap-2 rounded-2xl px-3 py-2 border bg-white/70" style={{ borderColor: `${COLORS.ink}10` }}>
                        <Search size={14} style={{ color: `${COLORS.ink}66` }} />
                        <input
                          value={deckSearch}
                          onChange={e => setDeckSearch(e.target.value)}
                          placeholder="Поиск по колодам"
                          className="min-w-0 flex-1 bg-transparent outline-none text-[10px] font-bold"
                          style={{ color: COLORS.ink }}
                        />
                        {deckSearch && (
                          <button onClick={() => setDeckSearch('')} className="p-1 rounded-lg hover:bg-black/5" title="Очистить поиск">
                            <X size={12} />
                          </button>
                        )}
                      </div>
                      <button onClick={() => setShowHiddenDecks(v => !v)} className="flex items-center justify-center gap-2 rounded-2xl px-3 py-2 text-[9px] font-black uppercase tracking-widest transition-colors hover:bg-black/5" style={{ color: showHiddenDecks ? COLORS.forest : `${COLORS.ink}70`, backgroundColor: showHiddenDecks ? `${COLORS.forest}10` : 'transparent' }}>
                        {showHiddenDecks ? <Eye size={13} /> : <EyeOff size={13} />}
                        {showHiddenDecks ? "Скрытые показаны" : "Показать скрытые"}
                        {hiddenDecksCount > 0 && <span className="px-1.5 py-0.5 rounded-full text-[8px] text-white" style={{ backgroundColor: COLORS.terra }}>{hiddenDecksCount}</span>}
                      </button>
                    </div>
                  {favoriteDecks.length > 0 && (
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <div className="text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5" style={{ color: COLORS.terra }}>
                        <Star size={12} fill={COLORS.terra} /> Избранные колоды
                      </div>
                      {favoriteDecks.map(item => renderDeckItem(item, 'favorite'))}
                    </div>
                  )}
                  {favoriteDecks.length > 0 && (
                    <div className="text-[9px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: `${COLORS.ink}60` }}>Все колоды</div>
                  )}
                  {visibleLibraryDecks.map(item => renderDeckItem(item))}
                  {visibleLibraryDecks.length === 0 && favoriteDecks.length === 0 && !isBaseDecksLoading && (
                    <div className="text-[9px] text-center font-bold py-5 px-3 rounded-2xl flex-shrink-0" style={{ color: `${COLORS.ink}55`, backgroundColor: `${COLORS.ink}06` }}>
                      {deckSearch ? "По этому запросу колод не найдено" : activeTab === 'cloud' ? "Колод пока нет" : activeTab === 'local' ? "Здесь вы подключаете свои колоды. Нажмите «Вставить ссылку на папку с картами» — готовая колода появится во вкладке КАРТЫ." : showHiddenDecks ? "В этой вкладке пока нет колод" : "Нет видимых колод. Включите «Показать скрытые», если вы их скрывали."}
                    </div>
                  )}
                </div>
              )}
              
              <div className={`flex-1 flex flex-col overflow-hidden ${!activeDeckData && !isClientMode ? 'hidden md:flex' : ''}`}>
                {activeDeckData ? (
                  <>
                    <div className="flex justify-between items-center mb-2 md:mb-3 flex-shrink-0 gap-2">
                      <div className="min-w-0">
                        <span className="block text-[11px] md:text-sm font-black uppercase truncate" style={{ color: `${COLORS.ink}B3` }}>{activeDeckData.name}</span>
                        {(activeDeckData.cards?.length > 0) && (
                          <span className="block text-[8px] md:text-[9px] font-bold uppercase tracking-widest" style={{ color: `${COLORS.ink}60` }}>
                            {loadedDeckCards >= activeDeckData.cards.length
                              ? `${activeDeckData.cards.length} карт готовы`
                              : `Загружено ${Math.min(loadedDeckCards, activeDeckData.cards.length)} из ${activeDeckData.cards.length}`}
                          </span>
                        )}
                        {!isClientMode && !isLibraryFullscreen && (
                          <span className="md:hidden text-[8px] font-bold uppercase tracking-widest" style={{ color: `${COLORS.ink}60` }}>Разверните панель, чтобы сменить колоду</span>
                        )}
                      </div>
                      {!isClientMode && (
                        <button onClick={toggleDeckFlip} style={{ backgroundColor: COLORS.plum, color: 'white', border: 'none' }} className="px-3 md:px-4 py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest shadow-md hover:scale-105 transition-all shrink-0">
                          {isLibraryDeckFlipped ? "Скрыть карты" : "Открыть колоду"}
                        </button>
                      )}
                    </div>
                    <div className="flex-1 overflow-x-auto overflow-y-hidden md:overflow-y-auto md:overflow-x-hidden custom-scrollbar flex flex-nowrap md:flex-wrap gap-3 md:gap-4 content-start pb-4 md:pb-8 pr-2">
                      <button onClick={() => {
                        const availableCards = activeDeckData.cards.filter(img => !usedImages.has(img));
                        if (availableCards.length === 0) return notify("В колоде больше нет свободных карт!");
                        
                        const array = new Uint32Array(1);
                        window.crypto.getRandomValues(array);
                        const randomIndex = array[0] % availableCards.length;
                        const randomCard = availableCards[randomIndex];
                        addElement('card', { img: randomCard, backImg: getDeckCardBackImage(activeDeckData, randomCard) });
                        if (isLibraryFullscreen) toggleLibrary();
                      }} className="flex-shrink-0 w-20 h-28 md:w-28 md:h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 hover:scale-105 transition-all shadow-sm" style={{ borderColor: `${COLORS.plum}4D`, backgroundColor: `${COLORS.plum}10`, color: COLORS.plum }}>
                        <Plus size={28} /><span className="text-[9px] font-black uppercase">Наугад</span>
                      </button>
                      
                      {activeDeckData.cards.map((img, idx) => {
                        const isUsed = usedImages.has(img);
                        const cardBackImage = getDeckCardBackImage(activeDeckData, img, idx);
                        return (
                          <button key={idx} onClick={() => {
                            if (isUsed) return notify("Эта карта уже лежит на столе!");
                            addElement('card', { img, backImg: cardBackImage });
                            if (isLibraryFullscreen) toggleLibrary();
                          }} className={`relative flex-shrink-0 h-28 md:h-40 rounded-2xl group transition-all flex items-center justify-center ${isUsed ? 'opacity-40 cursor-not-allowed grayscale' : 'shadow-sm hover:shadow-lg hover:scale-105'}`}>
                            {isLibraryDeckFlipped
                              ? <CardImage small src={getSmallImageUrl(img, 300)} loading="lazy" decoding="async" onLoad={отметитьКартуЗагруженной} onError={отметитьКартуЗагруженной} className="h-full w-auto min-w-[4.5rem] md:min-w-[6rem] object-contain rounded-2xl bg-white shadow-sm" alt={`Карта ${idx + 1}`} />
                              : <div className="h-full w-20 md:w-28 flex items-center justify-center rounded-2xl overflow-hidden relative shadow-sm border border-white/20" style={{ backgroundImage: `linear-gradient(to bottom right, ${COLORS.forest}, ${COLORS.ink})` }}>
                                {cardBackImage ? <CardImage small src={getSmallImageUrl(cardBackImage, 300)} loading="lazy" decoding="async" onLoad={отметитьКартуЗагруженной} onError={отметитьКартуЗагруженной} className="w-full h-full object-cover absolute inset-0 pointer-events-none" alt="Рубашка" /> : <Layers size={40} className="text-white opacity-30" />}
                              </div>}
                            <div className="absolute top-2 left-2 text-white text-[10px] font-black px-2 py-0.5 rounded-md z-10 pointer-events-none backdrop-blur-md bg-black/40 border border-white/20 shadow-sm">{idx + 1}</div>
                            {isUsed && (
                              <div className="absolute inset-0 bg-black/30 rounded-2xl flex items-center justify-center pointer-events-none">
                                <CheckCircle size={32} className="text-white drop-shadow-md" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center font-bold uppercase tracking-widest leading-none text-center px-4" style={{ color: `${COLORS.ink}33` }}>
                    {isClientMode ? "Мастер еще не выбрал колоду" : "Выберите колоду слева"}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      {isNamingDeck && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center backdrop-blur-sm p-4" style={{ backgroundColor: `${COLORS.ink}CC` }}>
          <div className="bg-white rounded-[3rem] p-10 max-w-sm w-full shadow-2xl border-4" style={{ borderColor: COLORS.haze }}>
            <h3 className="text-xl font-black mb-2 uppercase italic" style={{ color: COLORS.ink }}>ИМЯ КОЛОДЫ</h3>
            <p className="text-[10px] mb-6 font-medium" style={{ color: `${COLORS.ink}66` }}>Выбрано файлов: {pendingFiles.length}. "1-1" станет рубашкой карты "1"; файл с "рубашка" останется общей обложкой.</p>
            <input autoFocus value={tempDeckName} onChange={e => setTempDeckName(e.target.value)} onKeyDown={e => e.key === 'Enter' && confirmUpload()} placeholder="Напр: Эмоции" className="w-full px-6 py-4 rounded-2xl border-2 mb-8 outline-none font-bold text-base" style={{ borderColor: COLORS.haze, color: COLORS.ink }} />
            {isUploading && (
              <div className="mb-6">
                <div className="flex justify-between text-[10px] font-bold mb-2" style={{ color: `${COLORS.ink}66` }}>
                  <span>Загрузка в облако...</span><span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${COLORS.ink}10` }}>
                  <div className="h-full rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%`, backgroundColor: COLORS.plum }} />
                </div>
              </div>
            )}
            <div className="flex gap-4">
              <button onClick={() => { setIsNamingDeck(false); setPendingFiles([]); }} disabled={isUploading} className="flex-1 font-bold uppercase text-xs hover:opacity-70 transition-colors disabled:opacity-30" style={{ color: `${COLORS.ink}66` }}>Отмена</button>
              <button onClick={confirmUpload} disabled={isUploading} style={{ backgroundColor: COLORS.plum, color: 'white', border: 'none' }} className="flex-[2] py-4 rounded-2xl font-black shadow-lg uppercase text-xs disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-2">
                {isUploading ? <><Loader2 size={14} className="animate-spin" /> Загрузка {uploadProgress}%</> : "Готово"}
              </button>
            </div>
          </div>
        </div>
      )}
      {previewCard && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center backdrop-blur-md p-4" style={{ backgroundColor: `${COLORS.ink}F2` }} onClick={() => setPreviewCard(null)}>
          <div className="absolute top-6 left-1/2 -translate-x-1/2 text-white font-black tracking-widest uppercase bg-black/50 px-6 py-2 rounded-full backdrop-blur-md text-xs text-center w-[90%] md:w-auto">
            {previewCard.isFlipped ? "Эту карту сейчас видите только вы" : "Эта карта открыта для всех"}
          </div>
          <button className="absolute top-6 right-6 text-white p-2 rounded-full transition-all hover:opacity-70" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <X size={40} />
          </button>
          <CardImage src={previewCard.img} decoding="async" className="max-h-[85vh] max-w-[90vw] h-auto w-auto rounded-2xl shadow-2xl bg-white object-contain" style={{ animation: 'scaleIn 0.2s ease-out' }} alt="Карта" />
        </div>
      )}
      <style>{`
        .backface-hidden { backface-visibility: hidden; }
        .custom-scrollbar::-webkit-scrollbar { height: 8px; width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(139, 50, 82, 0.2); border-radius: 10px; }
        
        .rich-text b, .rich-text strong { font-weight: 900; color: inherit; }
        .rich-text i, .rich-text em { font-style: italic; }
        .rich-text u { text-decoration: underline; text-underline-offset: 2px; }
        .rich-text strike, .rich-text s { text-decoration: line-through; opacity: 0.7; }
        .rich-text ul { list-style-type: disc; padding-left: 1.5rem; margin-top: 0.25rem; margin-bottom: 0.25rem; }
        .rich-text li { margin-bottom: 0.25rem; }
        .rich-text:empty:before { content: attr(data-placeholder); color: rgba(0,0,0,0.3); font-weight: bold; pointer-events: none; }
        .rich-text img { max-width: 100%; max-height: 300px; object-fit: contain; border-radius: 8px; margin-top: 0.5rem; margin-bottom: 0.5rem; display: block; }
        
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
        @keyframes timerPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes popup { from { opacity: 0; transform: translateY(-10px) scale(0.95) translateX(-50%); } to { opacity: 1; transform: translateY(0) scale(1) translateX(-50%); } }
      `}</style>
    </div>
    </CardAccess.Provider>
  );
}
function DraggableElement({ element, onUpdate, onRemove, onPreview, maxZIndex, playSound, isMuted, isClientMode, currentUser, currentUserName, onNotify, boardRef, boardScale = 1, globalFigureView, isLaserMode }) {
  const elementRef = useRef(null);
  const contentEditableRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const startPos = useRef({ x: 0, y: 0 });
  const initialMousePos = useRef({ x: 0, y: 0 });
  const startDim = useRef({ w: 0, h: 0 });
  const hasMoved = useRef(false);
  const clickTimestamp = useRef(0);
  const pinchState = useRef(null);
  const textSaveTimeout = useRef(null);
  const pendingText = useRef(null);
  // Пока элемент двигают, тянут или крутят, его положение живёт здесь — на своём
  // экране он идёт за рукой мгновенно, а в базу уходит не чаще пяти раз в секунду.
  // Раньше каждое движение мыши было отдельной записью в Firestore.
  const [localGeom, setLocalGeom] = useState(null);
  const pendingGeom = useRef(null);
  const lastGeomWrite = useRef(0);
  const geomWriteTimer = useRef(null);
  const geomResetTimer = useRef(null);
  const geom = localGeom ? { ...element, ...localGeom } : element;
  const geomRef = useRef(geom);
  geomRef.current = geom;
  const flushGeom = () => {
    if (geomWriteTimer.current) { clearTimeout(geomWriteTimer.current); geomWriteTimer.current = null; }
    if (!pendingGeom.current) return;
    const данные = pendingGeom.current;
    pendingGeom.current = null;
    lastGeomWrite.current = Date.now();
    Promise.resolve(onUpdate(данные)).catch(() => {});
  };
  const pushGeom = (updates) => {
    setLocalGeom(prev => ({ ...(prev || {}), ...updates }));
    pendingGeom.current = { ...(pendingGeom.current || {}), ...updates };
    if (geomResetTimer.current) { clearTimeout(geomResetTimer.current); geomResetTimer.current = null; }
    const прошло = Date.now() - lastGeomWrite.current;
    if (прошло >= 200) { flushGeom(); return; }
    if (!geomWriteTimer.current) geomWriteTimer.current = setTimeout(flushGeom, 200 - прошло);
  };
  const finishGeom = () => {
    flushGeom();
    if (geomResetTimer.current) clearTimeout(geomResetTimer.current);
    geomResetTimer.current = setTimeout(() => setLocalGeom(null), 500);
  };
  useEffect(() => () => {
    if (geomWriteTimer.current) clearTimeout(geomWriteTimer.current);
    if (geomResetTimer.current) clearTimeout(geomResetTimer.current);
  }, []);
  const COLORS = { plum: '#8B3252', forest: '#2D4A3E', terra: '#C44D29', ink: '#1C1020', haze: '#F2EFF5' };
  const isField = element.type === 'field';
  const isText = element.type === 'text' || element.type === 'private-text';
  const isPrivate = element.type === 'private-text';
  const isLocked = element.isLocked;
  // При уменьшении стола оставляем место и для касания, и для перетаскивания.
  const noteButtonSize = Math.max(32, Math.min(geom.width * 0.46, 34 / boardScale));
  const getTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt((dx * dx) + (dy * dy));
  };
  const getMinSize = () => {
    if (isText) return 150;
    if (element.type === 'token') return 25;
    if (element.type === 'arrow') return 30;
    return 80;
  };
  const getBoardPoint = (e) => {
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = boardRef.current?.getBoundingClientRect();
    const scale = Math.max(0.01, boardScale);
    return {
      clientX: cx,
      clientY: cy,
      x: rect ? (cx - rect.left) / scale : cx / scale,
      y: rect ? (cy - rect.top) / scale : cy / scale
    };
  };
  const startPinchResize = (e) => {
    if (!e.touches || e.touches.length < 2) return false;
    if (isLocked) return true;
    if (isField && isClientMode) return true;
    if (isLaserMode && !isClientMode) return true;
    e.preventDefault();
    e.stopPropagation();
    const distance = getTouchDistance(e.touches);
    if (!distance) return true;
    pinchState.current = {
      distance,
      width: geom.width,
      height: geom.height || geom.width,
      ratio: geom.width / Math.max(1, geom.height || geom.width)
    };
    hasMoved.current = true;
    setIsDragging(false);
    setIsRotating(false);
    setIsResizing(true);
    if (!isField) onUpdate({ zIndex: maxZIndex + 1 });
    return true;
  };
  const handleDragStart = (e) => {
    if (startPinchResize(e)) return;
    if (isResizing || isRotating) return;
    if (isLocked) return;
    if (isField && isClientMode) return;
    if (isText && e.target.closest?.('[contenteditable="true"]')) return;
    if (isLaserMode && !isClientMode) return;
    const point = getBoardPoint(e);
    setIsDragging(true); hasMoved.current = false; clickTimestamp.current = Date.now();
    initialMousePos.current = { x: point.clientX, y: point.clientY };
    startPos.current = { x: point.x - (geom.x || 0), y: point.y - (geom.y || 0) };
    if (!isField) onUpdate({ zIndex: maxZIndex + 1 });
  };
  const handleResizeStart = (e) => {
    e.stopPropagation();
    if (startPinchResize(e)) return;
    if (isLocked) return;
    if (isField && isClientMode) return;
    if (isLaserMode && !isClientMode) return;
    const point = getBoardPoint(e);
    setIsResizing(true); startPos.current = { x: point.x, y: point.y }; startDim.current = { w: geom.width, h: geom.height };
  };
  const handleRotateStart = (e) => {
    e.stopPropagation();
    if (isLocked) return;
    if (isField && isClientMode) return;
    if (isLaserMode && !isClientMode) return;
    setIsRotating(true);
    if (!isField) onUpdate({ zIndex: maxZIndex + 1 });
    if (!boardRef.current) return;
    const boardRect = boardRef.current.getBoundingClientRect();
    const point = getBoardPoint(e);
    const centerX = boardRect.left + ((geom.x || 0) + geom.width / 2) * boardScale;
    const centerY = boardRect.top + ((geom.y || 0) + geom.height / 2) * boardScale;
    const angleRad = Math.atan2(point.clientY - centerY, point.clientX - centerX);
    let angleDeg = angleRad * (180 / Math.PI) + 90;
    if (angleDeg < 0) angleDeg += 360;
    onUpdate({ rotation: Math.round(angleDeg) });
  };
  const handleTextInput = () => {
    if (contentEditableRef.current) {
      pendingText.current = contentEditableRef.current.innerHTML;
      if (textSaveTimeout.current) clearTimeout(textSaveTimeout.current);
      textSaveTimeout.current = setTimeout(() => {
        if (pendingText.current !== null) {
          Promise.resolve(onUpdate({ text: pendingText.current })).catch(() => {});
          pendingText.current = null;
        }
      }, 700);
    }
  };
  const flushTextInput = () => {
    if (!contentEditableRef.current) return;
    if (textSaveTimeout.current) clearTimeout(textSaveTimeout.current);
    pendingText.current = null;
    onUpdate({ text: contentEditableRef.current.innerHTML });
  };
  const handleTextPaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') || '';
    document.execCommand('insertText', false, text);
    handleTextInput();
  };
  useEffect(() => {
    return () => {
      if (textSaveTimeout.current) clearTimeout(textSaveTimeout.current);
    };
  }, []);
  useEffect(() => {
    if (isText && contentEditableRef.current && document.activeElement !== contentEditableRef.current) {
      if (contentEditableRef.current.innerHTML !== (element.text || '')) {
        contentEditableRef.current.innerHTML = String(element.text || '');
      }
    }
  }, [element.text, isText]);
  useEffect(() => {
    const move = (e) => {
      if (isLocked) return;
      if (isLaserMode && !isClientMode) return;
      if (e.touches && e.touches.length >= 2 && pinchState.current) {
        e.preventDefault();
        const distance = getTouchDistance(e.touches);
        const scale = distance / Math.max(1, pinchState.current.distance);
        const minSize = getMinSize();
        const nextWidth = Math.max(minSize, pinchState.current.width * scale);
        if (isText) {
          pushGeom({ width: nextWidth });
        } else {
          pushGeom({ width: nextWidth, height: nextWidth / Math.max(0.1, pinchState.current.ratio) });
        }
        return;
      }
      const point = getBoardPoint(e);
      const cx = point.clientX;
      const cy = point.clientY;
      if (isDragging) {
        if (Math.sqrt(Math.pow(cx - initialMousePos.current.x, 2) + Math.pow(cy - initialMousePos.current.y, 2)) > 5) hasMoved.current = true;
        pushGeom({ x: Math.max(0, point.x - startPos.current.x), y: Math.max(0, point.y - startPos.current.y) });
      } else if (isResizing) {
        const dx = point.x - startPos.current.x;
        if (isText) {
          const nw = Math.max(150, startDim.current.w + dx);
          pushGeom({ width: nw });
        } else {
          const ratio = startDim.current.w / startDim.current.h;
          const nw = Math.max(element.type === 'token' ? 25 : (element.type === 'arrow' ? 30 : 80), startDim.current.w + dx);
          pushGeom({ width: nw, height: nw / ratio });
        }
      } else if (isRotating) {
        if (!boardRef.current) return;
        const boardRect = boardRef.current.getBoundingClientRect();
        const текущий = geomRef.current;
        const centerX = boardRect.left + ((текущий.x || 0) + текущий.width / 2) * boardScale;
        const centerY = boardRect.top + ((текущий.y || 0) + текущий.height / 2) * boardScale;
        
        const angleRad = Math.atan2(cy - centerY, cx - centerX);
        let angleDeg = angleRad * (180 / Math.PI) + 90;
        if (angleDeg < 0) angleDeg += 360;
        
        pushGeom({ rotation: Math.round(angleDeg) });
      }
    };
    const end = () => {
      finishGeom();
      if (pinchState.current) {
        pinchState.current = null;
        playSound('drop', isMuted);
      }
      if (isDragging) {
        setIsDragging(false);
        if (hasMoved.current) playSound('drop', isMuted);
        if (!hasMoved.current && (Date.now() - clickTimestamp.current < 250) && element.type !== 'token' && element.type !== 'figure' && element.type !== 'arrow' && !isField && !isText) {
          playSound('flip', isMuted); onUpdate({ isFlipped: !element.isFlipped });
        }
      }
      setIsResizing(false);
      setIsRotating(false);
    };
    if (isDragging || isResizing || isRotating) {
      window.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
      window.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
    }
    return () => {
      window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', end);
      window.removeEventListener('touchmove', move); window.removeEventListener('touchend', end); window.removeEventListener('touchcancel', end);
    };
  }, [isDragging, isResizing, isRotating, element, onUpdate, playSound, isMuted, isLocked, isText, isLaserMode, isClientMode, boardRef, boardScale]);
  const canDrag = !isLocked && !(isField && isClientMode) && !(isLaserMode && !isClientMode);
  const isFigureOrArrow = element.type === 'figure' || element.type === 'arrow';
  const appliedRotation = isFigureOrArrow ? 0 : geom.rotation;
  let dragClasses = '';
  if (isDragging || isRotating) {
    dragClasses = isFigureOrArrow ? 'scale-105' : 'scale-105 shadow-2xl';
  } else {
    dragClasses = isField || isFigureOrArrow ? '' : 'shadow-[0_8px_30px_rgb(0,0,0,0.12)]';
  }
  const baseClasses = `w-full h-full relative ${canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'} transition-transform`;
  const typeClasses = isText ? `rounded-2xl backdrop-blur-md border flex flex-col overflow-hidden ${isPrivate ? 'bg-purple-100/90 border-purple-300' : 'bg-yellow-100/90 border-yellow-300'}` : (isField || isFigureOrArrow ? '' : 'rounded-[1rem]');
  const figureRotation = ((geom.rotation || 0) % 360 + 360) % 360;
  return (
    <div
      ref={elementRef}
      data-draggable-element="true"
      className={`absolute group ${canDrag ? 'touch-none' : ''} ${(isDragging || isRotating) ? 'z-[1000]' : ''}`}
      style={{
        left: Math.max(0, geom.x || 0), top: Math.max(0, geom.y || 0),
        width: geom.width, height: isText ? 'auto' : geom.height,
        zIndex: isField ? 0 : (element.zIndex || 1),
        transform: `rotate(${appliedRotation || 0}deg)`,
        transition: (isDragging || isResizing || isRotating) ? 'none' : 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
      }}
    >
      {element.type === 'arrow' && canDrag && (
        <div
          onMouseDown={handleRotateStart}
          onTouchStart={handleRotateStart}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-crosshair z-[-1]"
          style={{ width: geom.width + 60, height: geom.height + 60 }}
          title="Нажмите на круг, чтобы повернуть"
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map(angle => (
            <div key={angle} className="absolute w-full h-full pointer-events-none" style={{ transform: `rotate(${angle}deg)` }}>
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-plum rounded-full shadow-md" />
            </div>
          ))}
        </div>
      )}
      {element.type === 'figure' && canDrag && !(isLaserMode && !isClientMode) && (
        <div
          className="absolute top-1/2 left-1/2 z-30 pointer-events-none"
          style={{
            width: geom.width + 74,
            height: geom.height + 74,
            transform: `translate(-50%, -50%) rotate(${figureRotation}deg)`
          }}
        >
          <button
            onMouseDown={handleRotateStart}
            onTouchStart={handleRotateStart}
            className="absolute left-1/2 -top-3 -translate-x-1/2 w-8 h-8 rounded-full bg-yellow-300 text-ink border-2 border-white shadow-lg flex items-center justify-center pointer-events-auto active:scale-95"
            title="Потяните, чтобы направить взгляд"
          >
            <ArrowUp size={15} />
          </button>
        </div>
      )}
      {!(isLaserMode && !isClientMode) && (
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all bg-white/80 backdrop-blur-xl rounded-full px-2 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.12)] z-20 border border-white">
          {!isField && <button onClick={(e) => { e.stopPropagation(); onUpdate({ zIndex: maxZIndex + 1 }); }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 hover:bg-black/5 text-ink/70" title="На передний план"><ArrowUpToLine size={16} /></button>}
          
          {element.type === 'figure' && (
            <button onClick={(e) => { e.stopPropagation(); onUpdate({ isLaying: !element.isLaying }); }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 hover:bg-black/5 text-ink/70" title={element.isLaying ? "Открыть глаза / Поднять фигурку" : "Закрыть глаза (сон/смерть)"}>
              {element.isLaying ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
          )}
          {element.type === 'figure' && (
            <button onClick={(e) => { e.stopPropagation(); onUpdate({ isFallen: !element.isFallen }); }} className={`w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 ${element.isFallen ? 'bg-terra/10 text-terra' : 'hover:bg-black/5 text-ink/70'}`} title={element.isFallen ? "Поднять фигурку" : "Уронить на пол"}>
              <UserMinus size={16} />
            </button>
          )}
          {element.type === 'card' && element.isFlipped && (
            <button onClick={(e) => {
              e.stopPropagation();
              if (!element.owner) {
                if (isClientMode) {
                   onUpdate({ owner: currentUser?.uid, ownerName: currentUserName || 'Игрок' });
                   onNotify("Карта закреплена за вами. Только вы и Психолог можете её видеть и переворачивать.");
                }
                onPreview();
              } else if (element.owner === currentUser?.uid || !isClientMode) {
                onPreview();
              } else {
                onNotify(`Эта карта принадлежит: ${element.ownerName}. Подсматривать нельзя! 🤫`);
              }
            }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 bg-forest/10 text-forest" title={!element.owner ? "Взять себе и подсмотреть" : (element.owner === currentUser?.uid ? "Подсмотреть свою карту" : "Подсмотреть (только для владельца и Психолога)")}>
              <Eye size={16} />
            </button>
          )}
          
          {element.type === 'card' && (
            <button onClick={(e) => {
              e.stopPropagation();
              if (element.owner && element.owner !== currentUser?.uid && isClientMode) {
                onNotify(`Только ${element.ownerName} или Психолог могут перевернуть карту`); return;
              }
              playSound('flip', isMuted); onUpdate({ isFlipped: !element.isFlipped });
            }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 hover:bg-black/5 text-ink/70" title="Перевернуть">
              <RefreshCw size={16} />
            </button>
          )}
          
          {(isField || (element.type === 'card' && element.isFlipped)) && (
            <button onClick={(e) => { e.stopPropagation(); onPreview(); }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 hover:bg-black/5 text-ink/70" title="Увеличить"><Maximize2 size={16} /></button>
          )}
          
          {(!isClientMode || !isField) && !isFigureOrArrow && (
            <div className="flex bg-gray-100 rounded-full p-0.5 shadow-inner border border-gray-200/50 ml-1">
              <button onClick={(e) => { e.stopPropagation(); onUpdate({ rotation: (geom.rotation - 90 + 360) % 360 }); }} className="w-7 h-7 flex items-center justify-center rounded-full transition-all hover:bg-white text-ink/70 shadow-sm" title={`Повернуть влево (90°)`}>
                <RotateCcw size={14} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); onUpdate({ rotation: (geom.rotation + 90) % 360 }); }} className="w-7 h-7 flex items-center justify-center rounded-full transition-all hover:bg-white text-ink/70 shadow-sm" title={`Повернуть вправо (90°)`}>
                <RotateCw size={14} />
              </button>
            </div>
          )}
          {!isClientMode && !isField && (
            <button onClick={(e) => { e.stopPropagation(); onUpdate({ isLocked: !isLocked }); }} className={`w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 ${isLocked ? 'bg-terra/10 text-terra' : 'hover:bg-black/5 text-ink/70'}`} title={isLocked ? "Открепить" : "Закрепить"}>
              {isLocked ? <Lock size={16} /> : <Unlock size={16} />}
            </button>
          )}
          {!isClientMode && element.owner && (
            <button onClick={(e) => {
              e.stopPropagation();
              onUpdate({ owner: null, ownerName: null });
              onNotify("Сброшена привязка карты к игроку");
            }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 hover:bg-black/5 text-ink/70" title="Отвязать владельца">
              <UserMinus size={16} />
            </button>
          )}
          {!isClientMode && (
            <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="w-8 h-8 flex items-center justify-center rounded-full transition-all hover:scale-110 hover:bg-terra/10 text-terra" title="Удалить"><Trash2 size={16} /></button>
          )}
        </div>
      )}
      {(!isClientMode && isField && !(isLaserMode && !isClientMode)) && (
        <div className="absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all z-20" style={{ left: 'calc(100% + 12px)' }}>
          <button onClick={(e) => { e.stopPropagation(); onUpdate({ isLocked: !isLocked }); }} className="p-3 rounded-full transition-colors hover:opacity-80 shadow-xl border bg-white/90 backdrop-blur-md" style={{ color: isLocked ? COLORS.terra : `${COLORS.ink}80`, borderColor: isLocked ? COLORS.terra : `${COLORS.ink}20` }} title={isLocked ? "Открепить поле" : "Закрепить поле"}>
            {isLocked ? <Lock size={20} /> : <Unlock size={20} />}
          </button>
        </div>
      )}
      <div
        className={`${baseClasses} ${dragClasses} ${typeClasses}`}
        style={{ 
          perspective: isField ? 'none' : '1000px', 
          height: isText ? 'auto' : '100%',
          transform: element.isFallen ? 'rotate(90deg)' : 'none',
          transition: (isDragging || isResizing || isRotating) ? 'none' : 'all 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}
      >
        {isText ? (
          <>
            <div 
              onMouseDown={handleDragStart} 
              onTouchStart={handleDragStart} 
              className={`w-full flex items-center justify-between pl-1 pr-0.5 flex-shrink-0 cursor-grab active:cursor-grabbing border-b ${isPrivate ? 'bg-purple-200/50 border-purple-300/50 text-purple-700' : 'bg-yellow-200/50 border-yellow-300/50 text-yellow-800'}`}
            >
              <div className="flex flex-wrap gap-0.5 items-center">
                <button onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); document.execCommand('bold', false, null); handleTextInput(); }} className={`p-1 rounded transition-colors ${isPrivate ? 'hover:bg-purple-300/50' : 'hover:bg-yellow-300/50'}`} title="Жирный"><Bold size={12} strokeWidth={3} /></button>
                <button onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); document.execCommand('italic', false, null); handleTextInput(); }} className={`p-1 rounded transition-colors ${isPrivate ? 'hover:bg-purple-300/50' : 'hover:bg-yellow-300/50'}`} title="Курсив"><Italic size={12} /></button>
                <button onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); document.execCommand('underline', false, null); handleTextInput(); }} className={`p-1 rounded transition-colors ${isPrivate ? 'hover:bg-purple-300/50' : 'hover:bg-yellow-300/50'}`} title="Подчеркнутый"><Underline size={12} /></button>
                <button onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); document.execCommand('strikeThrough', false, null); handleTextInput(); }} className={`p-1 rounded transition-colors ${isPrivate ? 'hover:bg-purple-300/50' : 'hover:bg-yellow-300/50'}`} title="Зачеркнутый"><Strikethrough size={12} /></button>
                <button onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); document.execCommand('insertUnorderedList', false, null); handleTextInput(); }} className={`p-1 rounded transition-colors ${isPrivate ? 'hover:bg-purple-300/50' : 'hover:bg-yellow-300/50'}`} title="Список"><List size={12} /></button>
              </div>
              <NoteActions
                size={noteButtonSize} isPrivate={isPrivate} isLocked={isLocked}
                disabled={isLaserMode && !isClientMode}
                onRaise={() => onUpdate({ zIndex: maxZIndex + 1 })}
                onRotate={angle => onUpdate({ rotation: (geom.rotation + angle + 360) % 360 })}
                onLock={isClientMode ? null : () => onUpdate({ isLocked: !isLocked })}
                onRemove={isClientMode ? null : onRemove}
              />
            </div>
            <div 
              ref={contentEditableRef}
              contentEditable={true}
              suppressContentEditableWarning={true}
              onInput={handleTextInput}
              onPaste={handleTextPaste}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onBlur={flushTextInput}
              className="rich-text flex-1 w-full p-4 bg-transparent outline-none text-[13px] text-gray-800 leading-relaxed min-h-[60px] max-h-[65vh] overflow-y-auto custom-scrollbar"
              data-placeholder="Заметка..."
            />
          </>
        ) : element.type === 'token' ? (
          <div className="w-full h-full rounded-full shadow-inner border-2 border-white/80" style={{ backgroundColor: element.color }} onMouseDown={handleDragStart} onTouchStart={handleDragStart} />
        ) : element.type === 'arrow' ? (
          <div className="w-full h-full relative flex items-center justify-center" onMouseDown={handleDragStart} onTouchStart={handleDragStart}>
             <ArrowElementIcon color={element.color} rotation={geom.rotation} className="w-full h-full" />
          </div>
        ) : element.type === 'figure' ? (
          <div className="w-full h-full relative flex items-center justify-center" onMouseDown={handleDragStart} onTouchStart={handleDragStart}>
             <FigureIcon gender={element.gender} color={element.color} viewMode={globalFigureView} rotation={geom.rotation} name={String(element.name || '')} isLaying={element.isLaying} className="w-full h-full" />
          </div>
        ) : (
          <div className="relative w-full h-full" style={isField ? {} : { transformStyle: 'preserve-3d', transition: 'transform 0.6s ease', transform: element.isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }} onMouseDown={handleDragStart} onTouchStart={handleDragStart}>
            {isField ? (
              <img src={element.img} decoding="async" className="w-full h-full object-contain pointer-events-none" alt="Игровое поле" />
            ) : (
              <>
                <div className="absolute inset-0 rounded-[1rem] overflow-hidden flex items-center justify-center bg-white border border-black/5" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
                  <CardImage src={getSmallImageUrl(element.img, ШИРИНА_КАРТЫ_НА_СТОЛЕ)} decoding="async" fetchpriority="high" className="w-full h-full object-contain pointer-events-none" alt="Карта" />
                </div>
                <div className="absolute inset-0 rounded-[1rem] overflow-hidden flex items-center justify-center border border-white/10" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)', backgroundImage: `linear-gradient(to bottom right, ${COLORS.forest}, ${COLORS.ink})` }}>
                  {element.backImg
                    ? <CardImage src={getSmallImageUrl(element.backImg, ШИРИНА_КАРТЫ_НА_СТОЛЕ)} decoding="async" fetchpriority="high" className="w-full h-full object-cover absolute inset-0 pointer-events-none" alt="Рубашка" />
                    : <div className="flex flex-col items-center justify-center gap-2 opacity-30"><Layers size={40} className="text-white" /><span className="text-[10px] text-white font-black uppercase tracking-widest leading-none">MAK SPACE</span></div>}
                </div>
              </>
            )}
          </div>
        )}
      </div>
      {(!isLocked && (!isClientMode || !isField) && !(isLaserMode && !isClientMode)) && (
        <div onMouseDown={handleResizeStart} onTouchStart={handleResizeStart} className="absolute -bottom-3 -right-3 w-10 h-10 cursor-nwse-resize opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center z-30 drop-shadow-md bg-white/90 backdrop-blur-md rounded-full scale-75 hover:scale-100 shadow-[0_4px_15px_rgb(0,0,0,0.15)] border border-white/50 text-plum">
          <Move size={16} />
        </div>
      )}
      {element.owner && element.type === 'card' && (
        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-ink/80 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded-full z-10 whitespace-nowrap shadow-lg pointer-events-none flex items-center gap-1.5 border border-white/10">
          <UserCircle size={12} /> {element.ownerName}
        </div>
      )}
    </div>
  );
}
