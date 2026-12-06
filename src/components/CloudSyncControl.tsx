import { Cloud, CloudOff, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CloudUserInfo } from '../utils/userCloudSync';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

interface CloudSyncControlProps {
  user: CloudUserInfo | null;
  syncState: CloudSyncState;
  syncError: string | null;
  lastSyncedAt: number | null;
  cardCount: number;
  isSigningIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onManualSync: () => void;
}

function formatSyncTime(ts: number | null): string {
  if (!ts) return '尚未同步';
  const d = new Date(ts);
  return d.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' });
}

export function CloudSyncControl({
  user,
  syncState,
  syncError,
  lastSyncedAt,
  cardCount,
  isSigningIn,
  onSignIn,
  onSignOut,
  onManualSync,
}: CloudSyncControlProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  if (!user) {
    return (
      <button
        type="button"
        disabled={isSigningIn}
        onClick={onSignIn}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        title="使用 Google 帳號登入，跨裝置同步單字本與複習進度"
      >
        {isSigningIn ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-700" />
        ) : (
          <Cloud className="w-3.5 h-3.5 text-sky-700" />
        )}
        <span>{isSigningIn ? '登入中...' : '雲端同步'}</span>
      </button>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        title={`已同步帳號：${user.email}`}
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName}
            className="w-5 h-5 rounded-full object-cover shrink-0"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="w-5 h-5 rounded-full bg-sky-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
            {user.displayName.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="hidden sm:inline max-w-[84px] truncate">{user.displayName}</span>
        {syncState === 'syncing' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-700 shrink-0" />
        ) : syncState === 'error' ? (
          <CloudOff className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        ) : (
          <Cloud className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        )}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="雲端同步狀態"
          className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-50 text-xs text-slate-700 space-y-3"
        >
          <div className="space-y-0.5 border-b border-slate-100 pb-2.5">
            <div className="font-semibold text-slate-900 truncate">{user.displayName}</div>
            <div className="text-slate-500 truncate">{user.email}</div>
          </div>

          <div className="space-y-1 text-slate-600">
            <div className="flex items-center justify-between">
              <span>同步狀態</span>
              <span
                className={`font-semibold ${
                  syncState === 'error'
                    ? 'text-rose-700'
                    : syncState === 'syncing'
                      ? 'text-sky-700'
                      : 'text-emerald-700'
                }`}
              >
                {syncState === 'syncing'
                  ? '同步中...'
                  : syncState === 'error'
                    ? '同步異常'
                    : '跨裝置即時同步'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>雲端單字卡</span>
              <span className="font-mono-tabular font-semibold text-slate-900">{cardCount} 張</span>
            </div>
            <div className="flex items-center justify-between">
              <span>最近更新</span>
              <span className="font-mono-tabular text-slate-500">{formatSyncTime(lastSyncedAt)}</span>
            </div>
          </div>

          {syncError ? (
            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-2 leading-relaxed">
              {syncError}
            </p>
          ) : null}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={syncState === 'syncing'}
              onClick={() => {
                onManualSync();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 disabled:opacity-50 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`} />
              <span>立即同步</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>登出</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
