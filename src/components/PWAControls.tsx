import { Download, Share, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { canPromptNative, canShowIOSGuide, promptInstall, dismissInstallPrompt } = usePWAInstall();
  const [showIOSPopover, setShowIOSPopover] = useState(false);

  if (!canPromptNative && !canShowIOSGuide) {
    return null;
  }

  if (canPromptNative) {
    return (
      <button
        type="button"
        onClick={() => {
          void promptInstall();
        }}
        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        title="安裝詞境離線 App 到桌面或主畫面"
      >
        <Download className="w-3.5 h-3.5 text-sky-700" />
        <span>安裝離線版</span>
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowIOSPopover((v) => !v)}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <Share className="w-3.5 h-3.5 text-sky-700" />
        <span>加入主畫面</span>
      </button>

      {showIOSPopover ? (
        <div
          role="dialog"
          aria-label="iOS 安裝離線版教學"
          className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-50 text-xs text-slate-700 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">安裝至 iPhone / iPad</span>
            <button
              type="button"
              onClick={() => {
                setShowIOSPopover(false);
                dismissInstallPrompt();
              }}
              aria-label="關閉安裝提示"
              className="text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="leading-relaxed text-slate-600">
            點擊 Safari 底部或工具列的「分享」圖示，再選擇「加入主畫面」，即可離線使用詞境與間隔複習。
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900"
    >
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 text-center">
        <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-700" />
        <span>
          目前為離線模式：內建學測高頻離線字庫、本機已查單字與間隔重複複習仍可 0 秒使用；新字 AI 解析將於恢復連線後可用。
        </span>
      </div>
    </div>
  );
}
