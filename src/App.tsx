import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { LookupSourceType } from './components/DictionaryEntryView';
import { LookupWorkspace } from './components/LookupWorkspace';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { STARTER_VOCABULARY } from './data/starterVocabulary';
import type { DictionaryEntry, ReviewRating, SrsCard, StudyStats } from './types/vocabulary';
import { loadAllFromIndexedCache, saveEntriesToIndexedCache } from './utils/indexedCache';
import {
  applySm2Review,
  createSrsCardFromEntry,
  isCardDue,
  updateStudyStatsOnReview,
} from './utils/srs';
import {
  loadDeck,
  loadLookupCache,
  loadStudyStats,
  saveDeck,
  saveLookupCache,
  saveStudyStats,
} from './utils/storage';

const SrsReviewWorkspace = lazy(() =>
  import('./components/SrsReviewWorkspace').then((m) => ({ default: m.SrsReviewWorkspace }))
);
const ClozeQuizWorkspace = lazy(() =>
  import('./components/ClozeQuizWorkspace').then((m) => ({ default: m.ClozeQuizWorkspace }))
);
const WordbookWorkspace = lazy(() =>
  import('./components/WordbookWorkspace').then((m) => ({ default: m.WordbookWorkspace }))
);

let offlineDictPromise: Promise<typeof import('./data/offlineDictionary')> | null = null;
function loadOfflineDictionary() {
  if (!offlineDictPromise) {
    offlineDictPromise = import('./data/offlineDictionary');
  }
  return offlineDictPromise;
}

let sharedCachePromise: Promise<typeof import('./utils/sharedCache')> | null = null;
function loadSharedCache() {
  if (!sharedCachePromise) {
    sharedCachePromise = import('./utils/sharedCache');
  }
  return sharedCachePromise;
}

function TabLoadingFallback() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3 animate-pulse">
      <div className="h-5 w-44 bg-slate-200 rounded mx-auto" />
      <div className="h-4 w-72 bg-slate-100 rounded mx-auto" />
    </div>
  );
}

type ActiveTab = 'lookup' | 'review' | 'quiz' | 'wordbook';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lookup');
  const [deck, setDeck] = useState<SrsCard[]>(() => loadDeck());
  const [stats, setStats] = useState<StudyStats>(() => loadStudyStats());
  const [lookupCache, setLookupCache] = useState<Record<string, DictionaryEntry>>(() =>
    loadLookupCache()
  );
  const [currentEntry, setCurrentEntry] = useState<DictionaryEntry>(STARTER_VOCABULARY[0]);
  const [streamingEntry, setStreamingEntry] = useState<Partial<DictionaryEntry> | null>(null);
  const [lookupSource, setLookupSource] = useState<LookupSourceType | null>('offline');
  const [recentWords, setRecentWords] = useState<string[]>([]);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const activeRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lookupCacheRef = useRef(lookupCache);
  lookupCacheRef.current = lookupCache;

  const dueCount = deck.filter((c) => isCardDue(c)).length;

  // Hydrate high-capacity IndexedDB cache (up to 5,000 entries) & warm offline dictionary on idle
  useEffect(() => {
    let cancelled = false;
    void loadAllFromIndexedCache().then((idbMap) => {
      if (cancelled || Object.keys(idbMap).length === 0) return;
      setLookupCache((prev) => ({ ...idbMap, ...prev }));
    });

    const warmOffline = () => {
      void loadOfflineDictionary().then((mod) => {
        if (cancelled) return;
        const entries = mod.getAllOfflineEntries();
        setLookupCache((prev) => {
          const offlineMap: Record<string, DictionaryEntry> = {};
          for (const e of entries) {
            const k = e.word.toLowerCase();
            if (!prev[k]) offlineMap[k] = e;
          }
          return Object.keys(offlineMap).length > 0 ? { ...offlineMap, ...prev } : prev;
        });
      });
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let timerId: number | null = null;

    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(warmOffline, { timeout: 1200 });
    } else {
      timerId = window.setTimeout(warmOffline, 400);
    }

    return () => {
      cancelled = true;
      if (idleId !== null) w.cancelIdleCallback?.(idleId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Idle background prefetch of related synonyms & confusables from Firestore shared cache (0 extra AI cost)
  useEffect(() => {
    if (isLookingUp || !currentEntry?.word) return;

    const candidates = Array.from(
      new Set(
        [
          ...(currentEntry.synonyms ?? []).slice(0, 2),
          ...(currentEntry.confusables ?? []).slice(0, 1).map((c) => c.word),
        ]
          .map((w) => w.trim())
          .filter((w) => w.length > 0 && !lookupCacheRef.current[w.toLowerCase()])
      )
    );
    if (candidates.length === 0) return;

    let cancelled = false;
    const runPrefetch = async () => {
      try {
        const offlineMod = await loadOfflineDictionary();
        if (cancelled) return;

        const remainingForShared: string[] = [];
        const foundEntries: Array<{ key: string; entry: DictionaryEntry }> = [];

        for (const word of candidates) {
          const off = offlineMod.findOfflineDictionaryEntry(word);
          if (off) {
            foundEntries.push({ key: word.toLowerCase(), entry: off });
          } else {
            remainingForShared.push(word);
          }
        }

        if (remainingForShared.length > 0) {
          const sharedMod = await loadSharedCache();
          if (cancelled) return;
          const sharedHits = await sharedMod.getSharedDictionaryEntriesBatch(remainingForShared);
          if (cancelled) return;
          for (const hit of Object.values(sharedHits)) {
            foundEntries.push({ key: hit.word.trim().toLowerCase(), entry: hit });
          }
        }

        if (foundEntries.length > 0 && !cancelled) {
          setLookupCache((prev) => {
            const next = { ...prev };
            for (const item of foundEntries) {
              next[item.key] = item.entry;
            }
            return next;
          });
          void saveEntriesToIndexedCache(foundEntries);
        }
      } catch {
        // Silent background prefetch failure
      }
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let timerId: number | null = null;

    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(() => void runPrefetch(), { timeout: 2500 });
    } else {
      timerId = window.setTimeout(() => void runPrefetch(), 900);
    }

    return () => {
      cancelled = true;
      if (idleId !== null) w.cancelIdleCallback?.(idleId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [currentEntry, isLookingUp]);

  function commitCachedEntry(
    entry: DictionaryEntry,
    rawQuery: string,
    source: LookupSourceType
  ) {
    const normalizedQuery = rawQuery.trim().toLowerCase();
    const canonicalKey = entry.word.trim().toLowerCase();

    setCurrentEntry(entry);
    setStreamingEntry(null);
    setLookupSource(source);

    setLookupCache((prev) => {
      const updated = {
        ...prev,
        [normalizedQuery]: entry,
        [canonicalKey]: entry,
      };
      saveLookupCache(updated);
      return updated;
    });

    void saveEntriesToIndexedCache([
      { key: normalizedQuery, entry },
      { key: canonicalKey, entry },
    ]);

    setRecentWords((prev) => {
      const next = [entry.word, ...prev.filter((w) => w.toLowerCase() !== canonicalKey)];
      return next.slice(0, 8);
    });

    setDeck((prevDeck) => {
      if (!prevDeck.some((c) => c.id === canonicalKey)) return prevDeck;
      const nextDeck = prevDeck.map((c) => (c.id === canonicalKey ? { ...c, entry } : c));
      saveDeck(nextDeck);
      return nextDeck;
    });
  }

  async function runStreamingLookup(
    trimmedQuery: string,
    forceRefresh: boolean,
    signal: AbortSignal,
    requestId: number
  ): Promise<DictionaryEntry> {
    const response = await fetch('/api/lookup-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: trimmedQuery, forceRefresh }),
      signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !response.body || !contentType.includes('text/event-stream')) {
      const fallbackRes = !forceRefresh
        ? await fetch(`/api/lookup?word=${encodeURIComponent(trimmedQuery)}`, {
            method: 'GET',
            signal,
          })
        : await fetch('/api/lookup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: trimmedQuery, forceRefresh }),
            signal,
          });
      const payload = (await fallbackRes.json()) as { entry?: DictionaryEntry; error?: string };
      if (!fallbackRes.ok || !payload.entry) {
        throw new Error(payload.error || '查詢失敗，請稍後再試。');
      }
      return payload.entry;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let completedEntry: DictionaryEntry | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (requestId !== activeRequestIdRef.current) {
        throw new DOMException('Aborted', 'AbortError');
      }

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        const lines = block.split('\n');
        let eventName = 'message';
        const dataLines: string[] = [];
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }
        if (dataLines.length === 0) continue;
        const dataStr = dataLines.join('\n');
        const parsedData = JSON.parse(dataStr) as {
          partial?: Partial<DictionaryEntry>;
          entry?: DictionaryEntry;
          error?: string;
        };

        if (eventName === 'partial' && parsedData.partial) {
          setStreamingEntry(parsedData.partial);
        } else if (eventName === 'complete' && parsedData.entry) {
          completedEntry = parsedData.entry;
        } else if (eventName === 'error') {
          throw new Error(parsedData.error || '查詢失敗，請稍後再試。');
        }
      }
    }

    if (!completedEntry) {
      throw new Error('AI 未完整回傳查詢結果，請稍後再試。');
    }
    return completedEntry;
  }

  async function handleLookupWord(rawQuery: string, forceRefresh = false) {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    const normalized = trimmed.toLowerCase();
    setLookupError(null);
    setActiveTab('lookup');

    // Layer 1: Static Offline Core Dictionary (0ms)
    if (!forceRefresh) {
      const offlineMod = await loadOfflineDictionary();
      const offlineHit = offlineMod.findOfflineDictionaryEntry(trimmed);
      if (offlineHit) {
        abortControllerRef.current?.abort();
        activeRequestIdRef.current++;
        setIsLookingUp(false);
        commitCachedEntry(offlineHit, trimmed, 'offline');
        return;
      }

      // Layer 2: Local IndexedDB / localStorage Cache (0ms)
      if (lookupCache[normalized]) {
        abortControllerRef.current?.abort();
        activeRequestIdRef.current++;
        setIsLookingUp(false);
        commitCachedEntry(lookupCache[normalized], trimmed, 'local');
        return;
      }
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++activeRequestIdRef.current;

    setStreamingEntry(null);
    setIsLookingUp(true);

    try {
      const sharedMod = await loadSharedCache();

      // Layer 3: Site-Wide Shared Firestore Cache
      if (!forceRefresh) {
        const sharedHit = await sharedMod.getSharedDictionaryEntry(trimmed);
        if (requestId !== activeRequestIdRef.current) return;
        if (sharedHit) {
          commitCachedEntry(sharedHit, trimmed, 'shared');
          setIsLookingUp(false);
          return;
        }
      }

      // Layer 4: Real-Time Two-Stage Streaming AI Lookup
      const entry = await runStreamingLookup(trimmed, forceRefresh, controller.signal, requestId);
      if (requestId !== activeRequestIdRef.current) return;

      commitCachedEntry(entry, trimmed, 'ai');
      void sharedMod.saveSharedDictionaryEntry(entry, trimmed, forceRefresh);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      if (requestId !== activeRequestIdRef.current) return;
      setStreamingEntry(null);
      setLookupError(error instanceof Error ? error.message : '無法完成 AI 單字查詢，請稍後再試。');
    } finally {
      if (requestId === activeRequestIdRef.current) {
        setIsLookingUp(false);
      }
    }
  }

  function handleAddToDeck(entry: DictionaryEntry) {
    const id = entry.word.trim().toLowerCase();
    if (deck.some((c) => c.id === id)) {
      return;
    }
    const newCard = createSrsCardFromEntry(entry);
    const nextDeck = [newCard, ...deck];
    setDeck(nextDeck);
    saveDeck(nextDeck);
  }

  function handleRateCard(cardId: string, rating: ReviewRating) {
    const now = Date.now();
    const nextDeck = deck.map((c) => (c.id === cardId ? applySm2Review(c, rating, now) : c));
    setDeck(nextDeck);
    saveDeck(nextDeck);

    const nextStats = updateStudyStatsOnReview(stats, now);
    setStats(nextStats);
    saveStudyStats(nextStats);
  }

  function handleUpdateNote(cardId: string, personalNote: string) {
    const nextDeck = deck.map((c) => (c.id === cardId ? { ...c, personalNote } : c));
    setDeck(nextDeck);
    saveDeck(nextDeck);
  }

  function handleDeleteCard(cardId: string) {
    const nextDeck = deck.filter((c) => c.id !== cardId);
    setDeck(nextDeck);
    saveDeck(nextDeck);
  }

  function handleResetCard(cardId: string) {
    const nextDeck = deck.map((c) =>
      c.id === cardId ? createSrsCardFromEntry(c.entry, c.personalNote) : c
    );
    setDeck(nextDeck);
    saveDeck(nextDeck);
  }

  function handleImportDeck(imported: SrsCard[]) {
    const map = new Map<string, SrsCard>();
    for (const c of deck) {
      map.set(c.id, c);
    }
    for (const c of imported) {
      map.set(c.id, c);
    }
    const merged = Array.from(map.values());
    setDeck(merged);
    saveDeck(merged);
  }

  function handleRestoreStarterPack() {
    const existingIds = new Set(deck.map((c) => c.id));
    const additions = STARTER_VOCABULARY.filter(
      (entry) => !existingIds.has(entry.word.toLowerCase())
    ).map((entry) => createSrsCardFromEntry(entry));
    if (additions.length === 0) return;
    const nextDeck = [...deck, ...additions];
    setDeck(nextDeck);
    saveDeck(nextDeck);
  }

  async function handleBatchAddWords(
    words: string[]
  ): Promise<{ addedCount: number; failedWords: string[] }> {
    const existingIds = new Set(deck.map((c) => c.id.toLowerCase()));
    const targets = words
      .map((w) => w.trim())
      .filter((w) => w.length > 0 && !existingIds.has(w.toLowerCase()));

    if (targets.length === 0) {
      return { addedCount: 0, failedWords: [] };
    }

    const newEntries: DictionaryEntry[] = [];
    const failedWords: string[] = [];
    const nextCache: Record<string, DictionaryEntry> = { ...lookupCache };
    const idbItems: Array<{ key: string; entry: DictionaryEntry }> = [];
    const pendingSharedLookup: string[] = [];

    const [offlineMod, sharedMod] = await Promise.all([
      loadOfflineDictionary(),
      loadSharedCache(),
    ]);

    // 1. Resolve offline & local cache hits instantly (0ms)
    for (const word of targets) {
      const key = word.toLowerCase();
      const offlineHit = offlineMod.findOfflineDictionaryEntry(word);
      const hit = offlineHit ?? nextCache[key];
      if (hit) {
        newEntries.push(hit);
        nextCache[key] = hit;
        nextCache[hit.word.trim().toLowerCase()] = hit;
      } else {
        pendingSharedLookup.push(word);
      }
    }

    // 2. Check Firestore site-wide shared cache for remaining words
    let pendingAiWords: string[] = [];
    if (pendingSharedLookup.length > 0) {
      const sharedHits = await sharedMod.getSharedDictionaryEntriesBatch(pendingSharedLookup);
      for (const word of pendingSharedLookup) {
        const hit = sharedHits[word.toLowerCase()];
        if (hit) {
          newEntries.push(hit);
          nextCache[word.toLowerCase()] = hit;
          nextCache[hit.word.trim().toLowerCase()] = hit;
          idbItems.push({ key: word.toLowerCase(), entry: hit });
          idbItems.push({ key: hit.word.trim().toLowerCase(), entry: hit });
        } else {
          pendingAiWords.push(word);
        }
      }
    }

    // 3. Merge remaining uncached words into compact batch API requests (up to 8 words per Gemini call)
    for (let i = 0; i < pendingAiWords.length; i += 8) {
      const chunk = pendingAiWords.slice(i, i + 8);
      try {
        const response = await fetch('/api/lookup-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ words: chunk }),
        });
        const payload = (await response.json()) as {
          entries?: DictionaryEntry[];
          failedWords?: string[];
        };
        if (response.ok && Array.isArray(payload.entries)) {
          for (const entry of payload.entries) {
            newEntries.push(entry);
            const canonical = entry.word.trim().toLowerCase();
            nextCache[canonical] = entry;
            idbItems.push({ key: canonical, entry });
            void sharedMod.saveSharedDictionaryEntry(entry);
          }
          if (Array.isArray(payload.failedWords)) {
            failedWords.push(...payload.failedWords);
          }
        } else {
          failedWords.push(...chunk);
        }
      } catch {
        failedWords.push(...chunk);
      }
    }

    if (newEntries.length > 0) {
      setLookupCache((prev) => {
        const merged = { ...prev, ...nextCache };
        saveLookupCache(merged);
        return merged;
      });

      if (idbItems.length > 0) {
        void saveEntriesToIndexedCache(idbItems);
      }

      setDeck((prevDeck) => {
        const currentIds = new Set(prevDeck.map((c) => c.id.toLowerCase()));
        const additions: SrsCard[] = [];
        for (const entry of newEntries) {
          const id = entry.word.trim().toLowerCase();
          if (!currentIds.has(id)) {
            currentIds.add(id);
            additions.push(createSrsCardFromEntry(entry));
          }
        }
        if (additions.length === 0) return prevDeck;
        const nextDeck = [...additions, ...prevDeck];
        saveDeck(nextDeck);
        return nextDeck;
      });
    }

    return { addedCount: newEntries.length, failedWords };
  }

  function handleApplyQuizPenalty(wrongWords: string[]) {
    const wrongSet = new Set(wrongWords.map((w) => w.trim().toLowerCase()));
    const now = Date.now();
    let changed = false;
    const nextDeck = deck.map((card) => {
      if (wrongSet.has(card.id.toLowerCase())) {
        changed = true;
        return applySm2Review(card, 1, now);
      }
      return card;
    });
    if (changed) {
      setDeck(nextDeck);
      saveDeck(nextDeck);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navigation Bar: Strict 3-Zone Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('lookup')}
            className="font-display-serif text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            詞境 LexiAtlas
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="主導覽列"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setActiveTab('lookup')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'lookup'
                  ? 'text-slate-900 border-sky-700 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              AI 查單字
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'review'
                  ? 'text-slate-900 border-sky-700 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              間隔複習
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quiz')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'quiz'
                  ? 'text-slate-900 border-sky-700 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              文意測驗
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wordbook')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'wordbook'
                  ? 'text-slate-900 border-sky-700 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              單字庫
            </button>
          </nav>

          {/* Zone 3: Primary CTA (+ Optional PWA Install Action) */}
          <div className="shrink-0 flex items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              {dueCount > 0 ? `開始複習 (${dueCount})` : '開始複習'}
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          aria-label="行動版導覽列"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto text-xs font-medium text-slate-600"
        >
          {(
            [
              { id: 'lookup', label: 'AI 查單字' },
              { id: 'review', label: '間隔複習' },
              { id: 'quiz', label: '文意測驗' },
              { id: 'wordbook', label: '單字庫' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-sky-50 text-sky-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <OfflineIndicator />

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'lookup' ? (
          <LookupWorkspace
            currentEntry={currentEntry}
            streamingEntry={streamingEntry}
            lookupSource={lookupSource}
            isLoading={isLookingUp}
            errorMessage={lookupError}
            deck={deck}
            recentWords={recentWords}
            streakDays={stats.streakDays}
            todayReviewCount={stats.todayReviewCount}
            onLookupWord={handleLookupWord}
            onAddToDeck={handleAddToDeck}
            onBatchAddWords={handleBatchAddWords}
            onStartReview={() => setActiveTab('review')}
          />
        ) : (
          <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'review' ? (
              <SrsReviewWorkspace
                deck={deck}
                onRateCard={handleRateCard}
                onUpdateNote={handleUpdateNote}
                onBackToLookup={() => setActiveTab('lookup')}
              />
            ) : activeTab === 'quiz' ? (
              <ClozeQuizWorkspace
                deck={deck}
                onApplyQuizPenalty={handleApplyQuizPenalty}
                onGoToReview={() => setActiveTab('review')}
              />
            ) : (
              <WordbookWorkspace
                deck={deck}
                onInspectInDictionary={(entry) => {
                  setCurrentEntry(entry);
                  setLookupSource('local');
                  setActiveTab('lookup');
                }}
                onLookupWord={(word) => handleLookupWord(word)}
                onBatchAddWords={handleBatchAddWords}
                onDeleteCard={handleDeleteCard}
                onResetCard={handleResetCard}
                onUpdateNote={handleUpdateNote}
                onImportDeck={handleImportDeck}
                onRestoreStarterPack={handleRestoreStarterPack}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>詞境 LexiAtlas · 高中英文學習與 SM-2 間隔重複記憶系統</span>
          <span>學測核心詞彙 · 離線字庫秒查 · 全站共用快取</span>
        </div>
      </footer>
    </div>
  );
}
