import { CheckCircle2, FolderGit2, Server, Terminal } from 'lucide-react';
import { useState } from 'react';

interface HealthStatus {
  checked: boolean;
  ok: boolean;
  hasApiKey: boolean;
  message: string;
}

export function DeployGuideWorkspace() {
  const [health, setHealth] = useState<HealthStatus>({
    checked: false,
    ok: false,
    hasApiKey: false,
    message: '',
  });
  const [checking, setChecking] = useState(false);

  async function checkBackendHealth() {
    setChecking(true);
    try {
      const res = await fetch('/api/health');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { ok: boolean; hasApiKey: boolean };
      setHealth({
        checked: true,
        ok: data.ok,
        hasApiKey: data.hasApiKey,
        message: data.hasApiKey
          ? '後端 API 路由運作正常，且已偵測到 GEMINI_API_KEY。'
          : '後端 API 路由運作正常，但尚未設定 GEMINI_API_KEY（請於 Secrets 或 Vercel 環境變數設定）。',
      });
    } catch (error) {
      setHealth({
        checked: true,
        ok: false,
        hasApiKey: false,
        message:
          error instanceof Error
            ? `無法連線至 /api/health：${error.message}`
            : '連線檢查失敗。',
      });
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-4">
        <div className="text-xs font-medium text-slate-500">
          GitHub 版本控管 · Vercel Serverless 部署架構
        </div>
        <h1 className="font-display-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
          專案架構與 GitHub / Vercel 部署指南
        </h1>
        <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-prose">
          本應用程式採用前後端分離與無伺服器函式相容設計：前端為 React + Vite + Tailwind CSS，AI
          字典查詢透過後端安全呼叫 Gemini API，避免金鑰暴露於瀏覽器，可直接推送至 GitHub 並連結
          Vercel 一鍵上線。
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={checkBackendHealth}
            disabled={checking}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors"
          >
            <Server className="w-4 h-4" />
            <span>{checking ? '檢測中...' : '檢測目前環境 API 狀態'}</span>
          </button>

          {health.checked ? (
            <span
              className={`text-xs font-medium ${
                health.ok && health.hasApiKey ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {health.message}
            </span>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <FolderGit2 className="w-4 h-4 text-sky-700" />
            <span>01. 推送至 GitHub</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            將本專案所有原始碼提交並推送至你的 GitHub 儲存庫。專案已包含{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">vercel.json</code>
            與{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">api/lookup.ts</code>
            ，無須額外改寫路由。
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <Terminal className="w-4 h-4 text-sky-700" />
            <span>02. 在 Vercel 匯入專案</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            登入 Vercel 並選擇「Add New Project」匯入該 GitHub repo。Framework Preset 自動偵測為{' '}
            <strong className="font-semibold text-slate-800">Vite</strong>，建置指令為{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">npm run build</code>。
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 text-sky-700" />
            <span>03. 設定環境變數</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            在 Vercel Project Settings → Environment Variables 新增{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GEMINI_API_KEY</code>
            ，重新部署（Redeploy）後即可由雲端 Serverless Function 執行 AI 單字解析。
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">關鍵檔案結構說明</h2>
        <div className="divide-y divide-slate-100 text-sm">
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <code className="font-mono text-xs font-semibold text-sky-800">api/lookup.ts</code>
            <span className="text-slate-600">Vercel Serverless Function，處理線上環境 POST /api/lookup</span>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <code className="font-mono text-xs font-semibold text-sky-800">lib/dictionary-ai.ts</code>
            <span className="text-slate-600">共用 Gemini AI 結構化字典解析模組（繁體中文大考格式）</span>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <code className="font-mono text-xs font-semibold text-sky-800">server.ts</code>
            <span className="text-slate-600">本機開發與全端預覽用 Express 伺服器（整合 Vite Middleware）</span>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <code className="font-mono text-xs font-semibold text-sky-800">src/utils/srs.ts</code>
            <span className="text-slate-600">SM-2 間隔重複記憶演算法與 7 天複習預測計算引擎</span>
          </div>
          <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <code className="font-mono text-xs font-semibold text-sky-800">vercel.json</code>
            <span className="text-slate-600">Vercel 建置輸出目錄（dist）與 SPA 路由重寫規則</span>
          </div>
        </div>
      </section>
    </div>
  );
}
