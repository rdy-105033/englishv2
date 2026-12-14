import { AlertCircle, ArrowRight, Camera, FileText, Search, Sparkles } from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { STARTER_VOCABULARY } from '../data/starterVocabulary';
import type { DictionaryEntry, SrsCard } from '../types/vocabulary';
import type { CeecVocabEntry } from '../utils/ceecIndex';
import { getStatusLabelZh, isCardDue } from '../utils/srs';
import { extractDeckTagSummaries } from '../utils/tags';
import { DictionaryEntryView, type LookupSourceType } from './DictionaryEntryView';

const PhotoVocabScanner = lazy(() =>
  import('./PhotoVocabScanner').then((m) => ({ default: m.PhotoVocabScanner }))
);
const TextVocabExtractor = lazy(() =>
  import('./TextVocabExtractor').then((m) => ({ default: m.TextVocabExtractor }))
);

let ceecModulePromise: Promise<typeof import('../utils/ceecIndex')> | null = null;
function loadCeecModule() {
  if (!ceecModulePromise) {
    ceecModulePromise = import('../utils/ceecIndex');
  }
  return ceecModulePromise;
}

function isCeecEntrySaved(entry: CeecVocabEntry, deckIdSet: Set<string>): boolean {
  if (deckIdSet.has(entry.primaryWord.toLowerCase())) {
    return true;
  }
  return entry.variants.some((v) => deckIdSet.has(v));
}

interface LookupWorkspaceProps {
  currentEntry: DictionaryEntry;
  streamingEntry?: Partial<DictionaryEntry> | null;
  lookupSource?: LookupSourceType | null;
  isLoading: boolean;
  errorMessage: string | null;
  deck: SrsCard[];
  recentWords: string[];
  streakDays: number;
  todayReviewCount: number;
  onLookupWord: (query: string, forceRefresh?: boolean) => void;
  onAddToDeck: (entry: DictionaryEntry) => void;
  onUpdateCardTags?: (cardId: string, tags: string[]) => void;
  onBatchAddWords: (
    words: string[],
    initialTags?: string[]
  ) => Promise<{ addedCount: number; failedWords: string[] }>;
  onStartReview: () => void;
  lookupTab?: 'text' | 'photo' | 'extract';
  onChangeLookupTab?: (tab: 'text' | 'photo' | 'extract') => void;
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
  streamingEntry = null,
  lookupSource = null,
  isLoading,
  errorMessage,
  deck,
  recentWords,
  streakDays,
  todayReviewCount,
  onLookupWord,
  onAddToDeck,
  onUpdateCardTags,
  onBatchAddWords,
  onStartReview,
  lookupTab: controlledLookupTab,
  onChangeLookupTab,
}: LookupWorkspaceProps) {
  const [searchInput, setSearchInput] = useState('');
  const [internalLookupTab, setInternalLookupTab] = useState<'text' | 'photo' | 'extract'>('text');
  const lookupTab = controlledLookupTab ?? internalLookupTab;
  const setLookupTab = onChangeLookupTab ?? setInternalLookupTab;
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [ceecApi, setCeecApi] = useState<typeof import('../utils/ceecIndex') | null>(null);

  useEffect(() => {
    let cancelled = false;
    const warm = () => {
      void loadCeecModule().then((mod) => {
        if (!cancelled) setCeecApi(mod);
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(warm, { timeout: 1500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(idleId);
      };
    }
    const timer = window.setTimeout(warm, 700);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  function ensureCeecLoaded() {
    if (!ceecApi) {
      void loadCeecModule().then((mod) => setCeecApi(mod));
    }
  }

  const dueCount = deck.filter((c) => isCardDue(c)).length;
  const masteredCount = deck.filter((c) => c.status === 'mastered').length;
  const savedCardForCurrent = deck.find(
    (c) => c.id === currentEntry.word.trim().toLowerCase()
  );
  const deckIdSet = useMemo(() => new Set(deck.map((c) => c.id.toLowerCase())), [deck]);
  const availableTags = useMemo(() => extractDeckTagSummaries(deck).map((t) => t.name), [deck]);

  const suggestions = useMemo(() => {
    if (!ceecApi || searchInput.trim().length < 2) return [];
    return ceecApi.searchCeecAutocomplete(searchInput, 8);
  }, [ceecApi, searchInput]);

  function handleSelectSuggestion(entry: CeecVocabEntry) {
    setSearchInput(entry.primaryWord);
    setIsSuggestOpen(false);
    setHighlightedIdx(-1);
    onLookupWord(entry.primaryWord);
  }

  function handleInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!isSuggestOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsSuggestOpen(false);
      setHighlightedIdx(-1);
    } else if (e.key === 'Enter' && highlightedIdx >= 0 && suggestions[highlightedIdx]) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[highlightedIdx]);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!searchInput.trim() || isLoading) return;
    setIsSuggestOpen(false);
    setHighlightedIdx(-1);
    onLookupWord(searchInput.trim());
  }

  return (
    <div className="space-y-8">
      {/* Compact Search Bar Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 md:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display-serif text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
              AI 英漢字典與生字辨識
            </h1>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0">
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
              <span>拍照抓字</span>
            </button>
            <button
              type="button"
              onClick={() => setLookupTab('extract')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                lookupTab === 'extract'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>貼文抓生字</span>
            </button>
          </div>
        </div>

        {lookupTab === 'text' ? (
          <>
            <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    ensureCeecLoaded();
                    setSearchInput(e.target.value);
                    setIsSuggestOpen(true);
                    setHighlightedIdx(-1);
                  }}
                  onFocus={() => {
                    ensureCeecLoaded();
                    setIsSuggestOpen(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => setIsSuggestOpen(false), 120);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="輸入英文單字或中文，例如：procrastinate、sustainable、同理心..."
                  aria-label="查詢英文單字或中文詞意"
                  aria-autocomplete="list"
                  aria-expanded={isSuggestOpen && suggestions.length > 0}
                  className="w-full h-11 pl-10 pr-4 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/15 transition-colors"
                />

                {isSuggestOpen && suggestions.length > 0 ? (
                  <ul
                    role="listbox"
                    aria-label="教育部 3–6 級字庫即時建議"
                    className="absolute z-20 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg divide-y divide-slate-100 overflow-hidden"
                  >
                    {suggestions.map((entry, idx) => {
                      const inDeck = isCeecEntrySaved(entry, deckIdSet);
                      const isHighlighted = idx === highlightedIdx;
                      return (
                        <li key={entry.id} role="option" aria-selected={isHighlighted}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectSuggestion(entry);
                            }}
                            className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                              isHighlighted ? 'bg-sky-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <span className="font-display-serif text-sm font-bold text-slate-900 truncate">
                                {entry.displayWord}
                              </span>
                              <span className="font-mono-tabular text-xs text-slate-500 shrink-0">
                                {entry.pos}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                              第 {entry.level} 級
                              {inDeck ? (
                                <span className="text-emerald-700 font-semibold ml-1.5">
                                  · 已收錄
                                </span>
                              ) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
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
        ) : lookupTab === 'photo' ? (
          <Suspense
            fallback={
              <div className="mt-4 py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                正在載入拍照辨識單字模組...
              </div>
            }
          >
            <PhotoVocabScanner
              deck={deck}
              onInspectWord={(word) => {
                setSearchInput(word);
                onLookupWord(word);
              }}
              onBatchAddWords={onBatchAddWords}
            />
          </Suspense>
        ) : (
          <Suspense
            fallback={
              <div className="mt-4 py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                正在載入文章生字擷取模組...
              </div>
            }
          >
            <TextVocabExtractor
              deck={deck}
              onInspectWord={(word) => {
                setSearchInput(word);
                onLookupWord(word);
              }}
              onBatchAddWords={onBatchAddWords}
            />
          </Suspense>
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

          {isLoading && !(streamingEntry && streamingEntry.word) ? (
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
              entry={
                isLoading && streamingEntry && streamingEntry.word
                  ? (streamingEntry as Partial<DictionaryEntry> & { word: string })
                  : currentEntry
              }
              savedCard={isLoading ? undefined : savedCardForCurrent}
              availableTags={availableTags}
              onAddToDeck={onAddToDeck}
              onUpdateCardTags={onUpdateCardTags}
              onLookupWord={(w, force) => {
                setSearchInput(w);
                onLookupWord(w, force);
              }}
              isRefreshing={isLoading}
              isStreaming={Boolean(isLoading && streamingEntry && streamingEntry.word)}
              lookupSource={lookupSource}
            />
          )}
        </div>

        {/* Right Utility & Word Index Column */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Today's SRS Snapshot */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-semibold text-slate-900">今日複習進度</h2>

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
