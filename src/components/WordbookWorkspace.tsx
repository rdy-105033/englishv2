import {
  BookOpen,
  Cloud,
  CloudOff,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { CardStatus, DictionaryEntry, SrsCard } from '../types/vocabulary';
import { CEEC_LEVEL_COUNTS } from '../utils/ceecIndex';
import { speakEnglish } from '../utils/speech';
import {
  formatDueRelative,
  get7DayForecast,
  getStatusLabelZh,
  isCardDue,
} from '../utils/srs';
import type { CloudUserInfo } from '../utils/userCloudSync';
import { CeecWordBankBrowser } from './CeecWordBankBrowser';
import type { CloudSyncState } from './CloudSyncControl';

interface WordbookWorkspaceProps {
  deck: SrsCard[];
  cloudUser?: CloudUserInfo | null;
  syncState?: CloudSyncState;
  syncError?: string | null;
  isSigningIn?: boolean;
  onSignInCloud?: () => void;
  onManualSync?: () => void;
  onInspectInDictionary: (entry: DictionaryEntry) => void;
  onLookupWord: (word: string) => void;
  onBatchAddWords: (words: string[]) => Promise<{ addedCount: number; failedWords: string[] }>;
  onDeleteCard: (cardId: string) => void;
  onResetCard: (cardId: string) => void;
  onUpdateNote: (cardId: string, note: string) => void;
  onImportDeck: (cards: SrsCard[]) => void;
  onRestoreStarterPack: () => void;
}

type FilterOption = 'all' | 'due' | CardStatus;
type WordbookView = 'my-deck' | 'ceec-bank';

export function WordbookWorkspace({
  deck,
  cloudUser = null,
  syncState = 'idle',
  syncError = null,
  isSigningIn = false,
  onSignInCloud,
  onManualSync,
  onInspectInDictionary,
  onLookupWord,
  onBatchAddWords,
  onDeleteCard,
  onResetCard,
  onUpdateNote,
  onImportDeck,
  onRestoreStarterPack,
}: WordbookWorkspaceProps) {
  const [viewMode, setViewMode] = useState<WordbookView>('my-deck');
  const [filter, setFilter] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(deck[0]?.id ?? null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const now = Date.now();
  const dueCount = deck.filter((c) => isCardDue(c, now)).length;
  const learningCount = deck.filter((c) => c.status === 'learning' || c.status === 'review').length;
  const masteredCount = deck.filter((c) => c.status === 'mastered').length;

  const forecast = useMemo(() => get7DayForecast(deck, now), [deck, now]);
  const maxForecastCount = Math.max(1, ...forecast.map((d) => d.count));

  const filteredDeck = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deck
      .filter((card) => {
        if (filter === 'due') {
          if (!isCardDue(card, now)) return false;
        } else if (filter !== 'all') {
          if (card.status !== filter) return false;
        }
        if (!q) return true;
        const wordMatch = card.entry.word.toLowerCase().includes(q);
        const zhMatch = card.entry.definitions.some((d) => d.meaningZh.toLowerCase().includes(q));
        const noteMatch = card.personalNote.toLowerCase().includes(q);
        return wordMatch || zhMatch || noteMatch;
      })
      .sort((a, b) => a.dueAt - b.dueAt);
  }, [deck, filter, now, searchQuery]);

  const selectedCard =
    deck.find((c) => c.id === selectedCardId) ?? filteredDeck[0] ?? null;

  function handleExportJson() {
    const payload = JSON.stringify(deck, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexiatlas-wordbook-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setImportFeedback('匯入失敗：備份檔案格式不正確。');
        return;
      }
      const valid = parsed.filter(
        (item): item is SrsCard =>
          Boolean(item && typeof item.id === 'string' && item.entry && typeof item.entry.word === 'string')
      );
      if (valid.length === 0) {
        setImportFeedback('匯入失敗：找不到有效的單字卡資料。');
        return;
      }
      onImportDeck(valid);
      setImportFeedback(`成功匯入 ${valid.length} 張單字卡並合併至現有單字庫。`);
    } catch {
      setImportFeedback('匯入失敗：無法讀取備份檔案內容。');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-8">
      {/* Wordbook Section Switcher */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-6 py-4">
        <div>
          <h1 className="font-display-serif text-xl font-bold text-slate-900">
            個人單字庫與教育部 3–6 級字庫
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            管理您的 SM-2 記憶卡排程，或瀏覽 111 課綱官方第 3–6 級完整參考詞彙表
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('my-deck')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'my-deck'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            我的單字卡 ({deck.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('ceec-bank')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'ceec-bank'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            教育部 3–6 級字庫 ({CEEC_LEVEL_COUNTS.total})
          </button>
        </div>
      </section>

      {viewMode === 'ceec-bank' ? (
        <CeecWordBankBrowser
          deck={deck}
          onLookupWord={onLookupWord}
          onBatchAddWords={onBatchAddWords}
        />
      ) : (
        <>
      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">總收錄單字</div>
          <div className="font-mono-tabular text-3xl font-bold text-slate-900 mt-1">
            {deck.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">今日待複習</div>
          <div className="font-mono-tabular text-3xl font-bold text-sky-700 mt-1">{dueCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">間隔複習中</div>
          <div className="font-mono-tabular text-3xl font-bold text-amber-700 mt-1">
            {learningCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">已熟記（21天+）</div>
          <div className="font-mono-tabular text-3xl font-bold text-emerald-700 mt-1">
            {masteredCount}
          </div>
        </div>
      </section>

      {/* 7-Day Forecast & Data Backup */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">未來 7 天間隔複習負荷預測</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                顯示未來一週每日到期需複習的單字卡數量
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500">單位：張數</span>
          </div>

          <div className="pt-2">
            <svg
              viewBox="0 0 560 150"
              className="w-full h-36 overflow-visible"
              role="img"
              aria-label="未來七天複習單字數量長條圖"
            >
              {forecast.map((day, idx) => {
                const barWidth = 42;
                const slotWidth = 560 / 7;
                const x = idx * slotWidth + (slotWidth - barWidth) / 2;
                const maxBarHeight = 84;
                const barHeight = day.count === 0 ? 4 : Math.max(10, Math.round((day.count / maxForecastCount) * maxBarHeight));
                const y = 104 - barHeight;
                return (
                  <g key={day.dateLabel}>
                    <text
                      x={x + barWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="fill-slate-700 text-[11px] font-mono"
                    >
                      {day.count}
                    </text>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={4}
                      className={day.isToday ? 'fill-sky-700' : 'fill-slate-300'}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={124}
                      textAnchor="middle"
                      className={`text-[11px] ${day.isToday ? 'fill-sky-800 font-semibold' : 'fill-slate-600'}`}
                    >
                      {day.dayName}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={140}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {day.dateLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900">雲端跨裝置同步與備份</h2>
            {cloudUser ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900 truncate">
                    {syncState === 'syncing' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-700 shrink-0" />
                    ) : syncState === 'error' ? (
                      <CloudOff className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    )}
                    <span className="truncate">{cloudUser.email || cloudUser.displayName}</span>
                  </span>
                  {onManualSync ? (
                    <button
                      type="button"
                      disabled={syncState === 'syncing'}
                      onClick={onManualSync}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 hover:underline shrink-0"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncState === 'syncing' ? 'animate-spin' : ''}`} />
                      <span>同步</span>
                    </button>
                  ) : null}
                </div>
                <p className="text-[11px] text-emerald-800">
                  單字卡與複習進度已自動與雲端即時同步，切換手機或電腦皆可接續複習。
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-slate-600">
                  目前資料儲存在本機瀏覽器。登入 Google 帳號即可跨手機與電腦即時同步單字卡與複習紀錄。
                </p>
                {onSignInCloud ? (
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={onSignInCloud}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    {isSigningIn ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Cloud className="w-3.5 h-3.5" />
                    )}
                    <span>{isSigningIn ? '正在登入 Google...' : '登入 Google 帳號開啟雲端同步'}</span>
                  </button>
                ) : null}
              </div>
            )}
            {syncError ? (
              <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5 leading-relaxed">
                {syncError}
              </p>
            ) : null}
          </div>

          {importFeedback ? (
            <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg p-2.5">
              {importFeedback}
            </p>
          ) : null}

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>匯出備份</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>匯入備份</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => setViewMode('ceec-bank')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-lg transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>前往教育部 3–6 級字庫挑選新字</span>
            </button>

            <button
              type="button"
              onClick={onRestoreStarterPack}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>補充學測高頻精選詞彙（不覆蓋現有進度）</span>
            </button>
          </div>
        </div>
      </section>

      {/* Wordbook Filter & Table + Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋已收錄的英文單字、中文解釋或個人筆記..."
                className="w-full h-10 pl-9 pr-4 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'due', label: '待複習' },
                  { id: 'new', label: '新單字' },
                  { id: 'learning', label: '加強記憶' },
                  { id: 'review', label: '複習中' },
                  { id: 'mastered', label: '已熟記' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredDeck.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              沒有符合目前篩選條件的單字。
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredDeck.map((card) => {
                const isSelected = selectedCard?.id === card.id;
                const due = isCardDue(card, now);
                return (
                  <li key={card.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedCardId(card.id)}
                      className={`w-full py-3.5 px-3 -mx-3 rounded-lg flex items-center justify-between gap-4 text-left transition-colors ${
                        isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-display-serif text-base font-bold text-slate-900">
                            {card.entry.word}
                          </span>
                          <span className="font-mono-tabular text-xs text-slate-500">
                            {card.entry.phoneticUS}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {card.entry.definitions[0]?.meaningZh}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className={`text-xs font-semibold ${
                            due ? 'text-sky-700' : 'text-slate-600'
                          }`}
                        >
                          {formatDueRelative(card.dueAt, now)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {getStatusLabelZh(card.status)} · 間隔{' '}
                          <span className="font-mono-tabular">{card.intervalDays}</span> 天
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Selected Card Inspector */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          {selectedCard ? (
            <>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">
                    {selectedCard.entry.cefrLevel} · {selectedCard.entry.twHighSchoolLevel}
                  </div>
                  <h3 className="font-display-serif text-2xl font-bold text-slate-900 mt-1">
                    {selectedCard.entry.word}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(selectedCard.entry.word, 'US')}
                  className="p-2 text-slate-600 hover:text-sky-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  aria-label="發音"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <p className="font-semibold text-slate-900">
                  {selectedCard.entry.definitions[0]?.partOfSpeech}{' '}
                  {selectedCard.entry.definitions[0]?.meaningZh}
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {selectedCard.entry.coreSummaryZh}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs">
                <div>
                  <div className="text-slate-500">目前狀態</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {getStatusLabelZh(selectedCard.status)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">連續記住</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                    {selectedCard.repetitions} 次
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">易度係數</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                    {selectedCard.easeFactor.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="inspector-note"
                  className="block text-xs font-semibold text-slate-500"
                >
                  個人記憶筆記
                </label>
                <textarea
                  id="inspector-note"
                  rows={2}
                  value={selectedCard.personalNote}
                  onChange={(e) => onUpdateNote(selectedCard.id, e.target.value)}
                  placeholder="輸入考點筆記或例句心得..."
                  className="w-full px-3 py-2 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onInspectInDictionary(selectedCard.entry)}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
                >
                  在字典中查看完整解析
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onResetCard(selectedCard.id)}
                    className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors"
                  >
                    重設進度
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(selectedCard.id)}
                    className="p-2 text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                    aria-label="從單字庫移除"
                    title="從單字庫移除"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">
              點選左側任一單字查看詳細資訊與間隔排程。
            </div>
          )}
        </aside>
      </section>
        </>
      )}
    </div>
  );
}
