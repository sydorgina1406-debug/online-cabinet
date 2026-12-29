import React, { useRef } from 'react';
import { ArrowUpToLine, Lock, MoreHorizontal, RotateCcw, RotateCw, Trash2, Unlock, X } from 'lucide-react';

// Диалог открывается поверх стола в масштабе экрана, даже если заметку повернули.
export default function NoteActions({ size, isPrivate, isLocked, disabled, onRaise, onRotate, onLock, onRemove }) {
  const dialog = useRef(null);
  const stop = event => event.stopPropagation();
  const close = () => dialog.current.close();
  const run = action => () => {
    close();
    action();
  };
  const title = isPrivate ? 'Личная заметка' : 'Общая заметка';
  const row = 'w-full min-h-[48px] flex items-center gap-3 px-3 py-2 rounded-xl text-left hover:bg-black/5';
  return (
    <div className="shrink-0 cursor-default" onTouchStart={stop} onMouseDown={stop} onClick={stop} onKeyDown={stop}>
      <button type="button" aria-haspopup="dialog" aria-label="Меню заметки" title="Меню заметки"
        disabled={disabled} onClick={() => dialog.current.showModal()}
        className="flex items-center justify-center rounded-full hover:bg-white/70 disabled:opacity-40"
        style={{ width: size, height: size }}>
        <MoreHorizontal size={size * 0.7} strokeWidth={3} />
      </button>
      <dialog ref={dialog} aria-label={title} onClick={e => { if (e.target === e.currentTarget) close(); }}
        className="fixed inset-0 m-auto p-0 rounded-3xl shadow-2xl bg-white text-gray-800 backdrop:bg-black/40"
        style={{ width: 'min(320px, 92vw)', maxHeight: '90dvh' }}>
        <div className="p-3 text-sm font-semibold">
          <div className="flex items-center justify-between pl-3 mb-1">
            <h3 className="text-base font-bold">{title}</h3>
            <button type="button" aria-label="Закрыть меню заметки" onClick={close}
              className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-black/5"><X size={20} /></button>
          </div>
          <button type="button" className={row} onClick={run(onRaise)}><ArrowUpToLine size={18} />На передний план</button>
          <button type="button" className={row} onClick={run(() => onRotate(-90))}><RotateCcw size={18} />Повернуть влево</button>
          <button type="button" className={row} onClick={run(() => onRotate(90))}><RotateCw size={18} />Повернуть вправо</button>
          {onLock && <button type="button" className={row} onClick={run(onLock)}>
            {isLocked ? <Lock size={18} /> : <Unlock size={18} />}{isLocked ? 'Открепить' : 'Закрепить'}
          </button>}
          {onRemove && <button type="button" className={row + ' mt-2 text-red-800 bg-red-50'} onClick={run(onRemove)}>
            <Trash2 size={18} />Удалить заметку
          </button>}
        </div>
      </dialog>
    </div>
  );
}
