import { AlertCircle, ArrowRight, Camera, Search, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { STARTER_VOCABULARY } from '../data/starterVocabulary';
import type { DictionaryEntry, SrsCard } from '../types/vocabulary';
import { getStatusLabelZh, isCardDue } from '../utils/srs';
import { DictionaryEntryView } from './DictionaryEntryView';
import { PhotoVocabScanner } from './PhotoVocabScanner';

interface LookupWorkspaceProps {
  currentEntry: DictionaryEntry;
  isLoading: boolean;
  errorMessage: string | null;
  deck: SrsCard[];
  recentWords: string[];
  streakDays: number;
  todayReviewCount: number;
  onLookupWord: (query: string, forceRefresh?: boolean) => void;
  onAddToDeck: (entry: DictionaryEntry) => void;
  onBatchAddWords: (words: string[]) => Promise<{ addedCount: number; failedWords: string[] }>;
  onStartReview: () => void;
}

const QUICK_SAMPLE_QUERIES = [
  'resilient',
  'mitigate',
  'procrastinate',
  'sustainable',
  'empathy',
  '毅力',
];

export function LookupWorkspace({
  currentEntry,
  isLoading,
  errorMessage,
  deck,
  recentWords,
  streakDays,
  todayReviewCount,
  onLookupWord,
  onAddToDeck,
  onBatchAddWords,
  onStartReview,
}: LookupWorkspaceProps) {
  const [searchInput, setSearchInput] = useState('');
  const [lookupTab, setLookupTab] = useState<'text' | 'photo'>('text');

  const dueCount = deck.filter((c) => isCardDue(c)).length;
  const masteredCount = deck.filter((c) => c.status === 'mastered').length;
  const savedCardForCurrent = deck.find(
    (c) => c.id === currentEntry.word.trim().toLowerCase()
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!searchInput.trim() || isLoading) return;
    onLookupWord(searchInput.trim());
  }

  return (
    <div className="space-y-8">
      {/* Hero Search Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-slate-500 mb-2">
              高中英文 7000 單字分級 · AI 語境例句解析 · 拍照辨識生字 · SM-2 記憶曲線排程
            </p>
            <h1 className="font-display-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              把每一個查過的單字，真正轉化為考場上的長期記憶
            </h1>
            <p className="mt-2 text-sm md:text-base text-slate-600 leading-relaxed">
              輸入單字、或直接拍攝英文課本與考卷，由 AI 整理學測大考釋義、字根記憶法與例句，並一鍵加入間隔重複單字卡。
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start shrink-0">
            <button
              type="button"
              onClick={() => setLookupTab('text')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lookupTab === 'text'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>文字查字</span>
            </button>
            <button
              type="button"
              onClick={() => setLookupTab('photo')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lookupTab === 'photo'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>拍照偵測單字</span>
            </button>
          </div>
        </div>

        {lookupTab === 'text' ? (
          <>
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="輸入英文單字或中文，例如：procrastinate、sustainable、同理心..."
                  aria-label="查詢英文單字或中文詞意"
                  className="w-full h-11 pl-10 pr-4 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/15 transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !searchInput.trim()}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isLoading ? 'AI 解析中...' : 'AI 查詢解析'}</span>
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
              <span className="font-medium text-slate-500">試試查詢：</span>
              {QUICK_SAMPLE_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setSearchInput(q);
                    onLookupWord(q);
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {q}
                </button>
              ))}
            </div>
          </>
        ) : (
          <PhotoVocabScanner
            deck={deck}
            onInspectWord={(word) => {
              setSearchInput(word);
              onLookupWord(word);
            }}
            onBatchAddWords={onBatchAddWords}
          />
        )}
      </section>

      {/* Main Two-Column Study Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Main Dictionary Entry */}
        <div className="lg:col-span-8 space-y-4">
          {errorMessage ? (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-xl p-5 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
              <div className="space-y-2 min-w-0">
                <h2 className="text-sm font-semibold text-rose-900">AI 查詢暫時無法完成</h2>
                <p className="text-sm text-rose-800 leading-relaxed">{errorMessage}</p>
                {searchInput.trim() ? (
                  <button
                    type="button"
                    onClick={() => onLookupWord(searchInput.trim(), true)}
                    className="text-xs font-semibold text-rose-900 underline hover:no-underline"
                  >
                    重新嘗試查詢「{searchInput.trim()}」
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {isLoading ? (
            <div
              aria-busy="true"
              className="bg-white border border-slate-200 rounded-xl p-8 space-y-6 animate-pulse"
            >
              <div className="space-y-3 border-b border-slate-200 pb-6">
                <div className="h-3 w-40 bg-slate-200 rounded" />
                <div className="h-9 w-56 bg-slate-200 rounded" />
                <div className="h-7 w-64 bg-slate-100 rounded" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-full bg-slate-100 rounded" />
                <div className="h-4 w-5/6 bg-slate-100 rounded" />
              </div>
              <div className="space-y-3 pt-2">
                <div className="h-4 w-32 bg-slate-200 rounded" />
                <div className="h-20 w-full bg-slate-100 rounded-lg" />
                <div className="h-20 w-full bg-slate-100 rounded-lg" />
              </div>
            </div>
          ) : (
            <DictionaryEntryView
              entry={currentEntry}
              savedCard={savedCardForCurrent}
              onAddToDeck={onAddToDeck}
              onLookupWord={(w, force) => {
                setSearchInput(w);
                onLookupWord(w, force);
              }}
              isRefreshing={isLoading}
            />
          )}
        </div>

        {/* Right Utility & Word Index Column */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Today's SRS Snapshot */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">今日記憶排程概況</h2>
              <p className="text-xs text-slate-500 mt-1">
                依據遺忘曲線自動計算每日最佳複習時機
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-200">
              <div>
                <div className="text-xs text-slate-500">待複習</div>
                <div className="font-mono-tabular text-2xl font-bold text-sky-700 mt-0.5">
                  {dueCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">今日已練</div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-0.5">
                  {todayReviewCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">已熟記</div>
                <div className="font-mono-tabular text-2xl font-bold text-emerald-700 mt-0.5">
                  {masteredCount}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>連續學習天數</span>
              <span className="font-mono-tabular font-semibold text-slate-900">{streakDays} 天</span>
            </div>

            <button
              type="button"
              onClick={onStartReview}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <span>{dueCount > 0 ? `立即複習 ${dueCount} 張單字卡` : '進入間隔重複複習室'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>

          {/* Recent & Starter GSAT Word Index */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900">學測高頻核心詞彙</h2>
              <span className="text-xs text-slate-500">點擊瀏覽解析</span>
            </div>

            <ul className="divide-y divide-slate-100">
              {STARTER_VOCABULARY.map((item) => {
                const isSelected = item.word.toLowerCase() === currentEntry.word.toLowerCase();
                const inDeck = deck.find((c) => c.id === item.word.toLowerCase());
                return (
                  <li key={item.word}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput(item.word);
                        onLookupWord(item.word);
                      }}
                      className={`w-full py-2.5 px-2 -mx-2 rounded-lg flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected ? 'bg-sky-50 text-sky-900' : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{item.word}</div>
                        <div className="text-xs text-slate-500 truncate">
                          {item.definitions[0]?.meaningZh}
                        </div>
                      </div>
                      <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                        {inDeck ? getStatusLabelZh(inDeck.status) : item.cefrLevel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {recentWords.length > 0 ? (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-500">最近 AI 查詢紀錄</div>
                <div className="flex flex-wrap gap-2">
                  {recentWords.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setSearchInput(w);
                        onLookupWord(w);
                      }}
                      className="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline"
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
