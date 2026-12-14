import { ArrowLeft } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { QuizSubMode } from './components/ClozeQuizWorkspace';
import { CloudSyncControl, type CloudSyncState } from './components/CloudSyncControl';
import type { LookupSourceType } from './components/DictionaryEntryView';
import { LookupWorkspace } from './components/LookupWorkspace';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import type { ReviewCategoryScope } from './components/SrsReviewWorkspace';
import type { WordbookView } from './components/WordbookWorkspace';
import { STARTER_VOCABULARY } from './data/starterVocabulary';
import type {
  DictionaryEntry,
  ReviewRating,
  SrsCard,
  StudyGoals,
  StudyStats,
} from './types/vocabulary';
import { loadAllFromIndexedCache, saveEntriesToIndexedCache } from './utils/indexedCache';
import {
  findPreloadedCeecEntriesBatch,
  findPreloadedCeecEntry,
} from './utils/preloadedVocabCache';
import {
  applySm2Review,
  createSrsCardFromEntry,
  isCardDue,
  updateStudyStatsOnReview,
} from './utils/srs';
import {
  hasAuthSessionHint,
  loadDeck,
  loadLookupCache,
  loadStudyGoals,
  loadStudyStats,
  markDeckUserModified,
  saveDeck,
  saveLookupCache,
  saveStudyGoals,
  saveStudyStats,
} from './utils/storage';
import { normalizeTagName, normalizeTags, removeCardTag, renameCardTag } from './utils/tags';
import type { CloudUserInfo } from './utils/userCloudSync';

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

let userCloudSyncPromise: Promise<typeof import('./utils/userCloudSync')> | null = null;
function loadUserCloudSync() {
  if (!userCloudSyncPromise) {
    userCloudSyncPromise = import('./utils/userCloudSync');
  }
  return userCloudSyncPromise;
}

function formatCloudSyncError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('Quota exceeded') || msg.includes('Free daily')) {
    return '今日 Firestore 免費讀寫額度已達上限（將於太平洋時間午夜重置），本機紀錄仍安全保存。詳情可查看 Firebase Console：https://console.firebase.google.com/project/gen-lang-client-0785256738/firestore/databases/ai-studio-lexiatlasai-133a3a0c-52bd-4b7c-af9f-c6611df00c4a/data?openUpgradeDialog=true';
  }
  if (msg.includes('popup-closed-by-user')) {
    return '已取消 Google 登入視窗。';
  }
  if (msg.includes('popup-blocked')) {
    return '瀏覽器封鎖了 Google 登入視窗，請允許彈出視窗後再試一次。';
  }
  if (msg.includes('network-request-failed') || msg.includes('offline')) {
    return '目前無法連線至雲端，已先保存於本機，恢復連線後將自動同步。';
  }
  return '雲端同步暫時失敗，已保留本機單字進度。';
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
type LookupSubTab = 'text' | 'photo' | 'extract';

interface NavSnapshot {
  tab: ActiveTab;
  entry: DictionaryEntry;
  lookupSource: LookupSourceType | null;
  lookupTab: LookupSubTab;
  reviewCategory: ReviewCategoryScope;
  quizSubMode: QuizSubMode;
  wordbookView: WordbookView;
}

function areSnapshotsEquivalent(a: NavSnapshot, b: NavSnapshot): boolean {
  if (a.tab !== b.tab) return false;
  if (a.tab === 'lookup') {
    if (a.lookupTab !== b.lookupTab) return false;
    if (a.lookupTab === 'text') {
      return a.entry.word.trim().toLowerCase() === b.entry.word.trim().toLowerCase();
    }
    return true;
  }
  if (a.tab === 'review') return a.reviewCategory === b.reviewCategory;
  if (a.tab === 'quiz') return a.quizSubMode === b.quizSubMode;
  return a.wordbookView === b.wordbookView;
}

function formatSnapshotLabel(snap: NavSnapshot): string {
  switch (snap.tab) {
    case 'lookup':
      if (snap.lookupTab === 'photo') return '拍照抓字';
      if (snap.lookupTab === 'extract') return '貼文抓生字';
      return `AI 查單字 · ${snap.entry.word}`;
    case 'review':
      if (snap.reviewCategory === '__stubborn__') return '間隔複習 · 頑固錯字特訓';
      if (snap.reviewCategory === '__untagged__') return '間隔複習 · 未分類';
      if (snap.reviewCategory !== 'all') return `間隔複習 · ${snap.reviewCategory}`;
      return '間隔複習';
    case 'quiz':
      if (snap.quizSubMode === 'mcq') return '學測詞彙四選一';
      if (snap.quizSubMode === 'writing') return '中譯英／寫作批改';
      return '文意選填測驗';
    case 'wordbook':
      return snap.wordbookView === 'ceec-bank' ? '教育部 3–6 級字庫' : '單字庫';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lookup');
  const [deck, setDeck] = useState<SrsCard[]>(() => loadDeck());
  const [stats, setStats] = useState<StudyStats>(() => loadStudyStats());
  const [studyGoals, setStudyGoals] = useState<StudyGoals>(() => loadStudyGoals());
  const [lookupCache, setLookupCache] = useState<Record<string, DictionaryEntry>>(() =>
    loadLookupCache()
  );
  const [currentEntry, setCurrentEntry] = useState<DictionaryEntry>(STARTER_VOCABULARY[0]);
  const [streamingEntry, setStreamingEntry] = useState<Partial<DictionaryEntry> | null>(null);
  const [lookupSource, setLookupSource] = useState<LookupSourceType | null>('offline');
  const [lookupTab, setLookupTab] = useState<LookupSubTab>('text');
  const [recentWords, setRecentWords] = useState<string[]>([]);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [reviewCategory, setReviewCategory] = useState<ReviewCategoryScope>('all');
  const [quizSubMode, setQuizSubMode] = useState<QuizSubMode>('cloze');
  const [wordbookView, setWordbookView] = useState<WordbookView>('my-deck');
  const [openWordbookTagManager, setOpenWordbookTagManager] = useState(false);
  const [navHistory, setNavHistory] = useState<NavSnapshot[]>([]);

  const [cloudUser, setCloudUser] = useState<CloudUserInfo | null>(null);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const activeRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lookupCacheRef = useRef(lookupCache);
  lookupCacheRef.current = lookupCache;
  const deckRef = useRef(deck);
  deckRef.current = deck;
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const knownCloudIdsRef = useRef<Set<string>>(new Set());
  const noteSyncTimersRef = useRef<Map<string, number>>(new Map());
  const authUnsubscribeRef = useRef<(() => void) | null>(null);
  const cloudUnsubscribeRef = useRef<(() => void) | null>(null);
  const cloudUserIdRef = useRef<string | null>(null);
  cloudUserIdRef.current = cloudUser?.uid ?? null;

  const currentSnapshotRef = useRef<NavSnapshot>({
    tab: activeTab,
    entry: currentEntry,
    lookupSource,
    lookupTab,
    reviewCategory,
    quizSubMode,
    wordbookView,
  });
  currentSnapshotRef.current = {
    tab: activeTab,
    entry: currentEntry,
    lookupSource,
    lookupTab,
    reviewCategory,
    quizSubMode,
    wordbookView,
  };
  const navHistoryRef = useRef<NavSnapshot[]>(navHistory);
  navHistoryRef.current = navHistory;

  const pushNavHistory = useCallback((nextOverride: Partial<NavSnapshot>) => {
    const curr = currentSnapshotRef.current;
    const next: NavSnapshot = { ...curr, ...nextOverride };
    if (areSnapshotsEquivalent(curr, next)) return;
    const updated = [...navHistoryRef.current.slice(-29), curr];
    navHistoryRef.current = updated;
    setNavHistory(updated);
    try {
      window.history.pushState({ lexiatlasHistory: true }, '');
    } catch {
      // Ignore restricted iframe history API failures
    }
  }, []);

  const restoreNavSnapshot = useCallback((target: NavSnapshot) => {
    abortControllerRef.current?.abort();
    activeRequestIdRef.current++;
    setIsLookingUp(false);
    setStreamingEntry(null);
    setLookupError(null);
    setActiveTab(target.tab);
    setCurrentEntry(target.entry);
    setLookupSource(target.lookupSource);
    setLookupTab(target.lookupTab);
    setReviewCategory(target.reviewCategory);
    setQuizSubMode(target.quizSubMode);
    setWordbookView(target.wordbookView);
  }, []);

  const handleGoBack = useCallback(() => {
    const stack = navHistoryRef.current;
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    const remaining = stack.slice(0, -1);
    navHistoryRef.current = remaining;
    setNavHistory(remaining);
    restoreNavSnapshot(previous);
  }, [restoreNavSnapshot]);

  useEffect(() => {
    const onPopState = () => {
      const stack = navHistoryRef.current;
      if (stack.length === 0) return;
      const previous = stack[stack.length - 1];
      const remaining = stack.slice(0, -1);
      navHistoryRef.current = remaining;
      setNavHistory(remaining);
      restoreNavSnapshot(previous);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [restoreNavSnapshot]);

  function navigateToTab(
    nextTab: ActiveTab,
    options?: {
      reviewCategory?: ReviewCategoryScope;
      wordbookView?: WordbookView;
      lookupTab?: LookupSubTab;
    }
  ) {
    pushNavHistory({
      tab: nextTab,
      ...(options?.reviewCategory !== undefined ? { reviewCategory: options.reviewCategory } : {}),
      ...(options?.wordbookView !== undefined ? { wordbookView: options.wordbookView } : {}),
      ...(options?.lookupTab !== undefined ? { lookupTab: options.lookupTab } : {}),
    });
    if (options?.reviewCategory !== undefined) {
      setReviewCategory(options.reviewCategory);
    }
    if (options?.wordbookView !== undefined) {
      setWordbookView(options.wordbookView);
    }
    if (options?.lookupTab !== undefined) {
      setLookupTab(options.lookupTab);
    }
    setActiveTab(nextTab);
  }

  const dueCount = deck.filter((c) => isCardDue(c)).length;
  const startOfTodayMs = new Date().setHours(0, 0, 0, 0);
  const todayNewCount = deck.filter((c) => c.createdAt >= startOfTodayMs).length;

  const ensureAuthListener = useCallback(async () => {
    if (authUnsubscribeRef.current) return;
    const syncMod = await loadUserCloudSync();
    if (authUnsubscribeRef.current) return;
    authUnsubscribeRef.current = syncMod.subscribeToAuth((nextUser) => {
      setCloudUser(nextUser);
    });
  }, []);

  useEffect(() => {
    if (hasAuthSessionHint()) {
      void ensureAuthListener();
    }
    return () => {
      authUnsubscribeRef.current?.();
      authUnsubscribeRef.current = null;
      cloudUnsubscribeRef.current?.();
      cloudUnsubscribeRef.current = null;
      for (const timer of noteSyncTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      noteSyncTimersRef.current.clear();
    };
  }, [ensureAuthListener]);

  const startCloudSyncForUser = useCallback(async (uid: string) => {
    cloudUnsubscribeRef.current?.();
    cloudUnsubscribeRef.current = null;
    setSyncState('syncing');
    setSyncError(null);

    try {
      const syncMod = await loadUserCloudSync();
      const { mergedDeck, mergedStats, knownCloudIds } =
        await syncMod.reconcileCloudAccountOnSignIn(uid, deckRef.current, statsRef.current);

      knownCloudIdsRef.current = knownCloudIds;
      setDeck(mergedDeck);
      saveDeck(mergedDeck);
      setStats(mergedStats);
      saveStudyStats(mergedStats);
      setSyncState('synced');
      setLastSyncedAt(Date.now());

      cloudUnsubscribeRef.current = syncMod.subscribeToCloudSync(uid, {
        onDeckSnapshot: (cloudCards, ids) => {
          knownCloudIdsRef.current = ids;
          setDeck(cloudCards);
          saveDeck(cloudCards);
          setSyncState('synced');
          setLastSyncedAt(Date.now());
        },
        onStatsSnapshot: (cloudStats) => {
          setStats(cloudStats);
          saveStudyStats(cloudStats);
          setLastSyncedAt(Date.now());
        },
        onError: (err) => {
          setSyncState('error');
          setSyncError(formatCloudSyncError(err));
        },
      });
    } catch (err) {
      setSyncState('error');
      setSyncError(formatCloudSyncError(err));
    }
  }, []);

  useEffect(() => {
    if (!cloudUser?.uid) {
      cloudUnsubscribeRef.current?.();
      cloudUnsubscribeRef.current = null;
      knownCloudIdsRef.current = new Set();
      setSyncState('idle');
      setSyncError(null);
      return;
    }
    void startCloudSyncForUser(cloudUser.uid);
  }, [cloudUser?.uid, startCloudSyncForUser]);

  async function handleSignInCloud() {
    setIsSigningIn(true);
    setSyncError(null);
    try {
      await ensureAuthListener();
      const syncMod = await loadUserCloudSync();
      const signedUser = await syncMod.signInWithGoogleCloud();
      setCloudUser(signedUser);
    } catch (err) {
      setSyncError(formatCloudSyncError(err));
      setSyncState('error');
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleSignOutCloud() {
    for (const timer of noteSyncTimersRef.current.values()) {
      window.clearTimeout(timer);
    }
    noteSyncTimersRef.current.clear();
    cloudUnsubscribeRef.current?.();
    cloudUnsubscribeRef.current = null;
    try {
      const syncMod = await loadUserCloudSync();
      await syncMod.signOutFromCloud();
      setCloudUser(null);
      setSyncState('idle');
      setSyncError(null);
      setLastSyncedAt(null);
    } catch (err) {
      setSyncError(formatCloudSyncError(err));
    }
  }

  function handleManualSync() {
    if (!cloudUser?.uid) return;
    void startCloudSyncForUser(cloudUser.uid);
  }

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
    const isFallback = source === 'fallback' || Boolean(entry.isFallback);

    setCurrentEntry(entry);
    setStreamingEntry(null);
    setLookupSource(isFallback ? 'fallback' : source);

    if (!isFallback) {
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

      if (deckRef.current.some((c) => c.id === canonicalKey)) {
        const nextDeck = deckRef.current.map((c) => (c.id === canonicalKey ? { ...c, entry } : c));
        deckRef.current = nextDeck;
        setDeck(nextDeck);
        saveDeck(nextDeck);

        const uid = cloudUserIdRef.current;
        if (uid && knownCloudIdsRef.current.has(canonicalKey)) {
          void loadUserCloudSync().then((m) =>
            m.cloudUpdateCardEntry(uid, canonicalKey, entry).catch((err) => {
              setSyncError(formatCloudSyncError(err));
            })
          );
        }
      }
    }

    setRecentWords((prev) => {
      const next = [entry.word, ...prev.filter((w) => w.toLowerCase() !== canonicalKey)];
      return next.slice(0, 8);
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
    const originSnapshot = currentSnapshotRef.current;
    let pushedOrigin = false;
    if (originSnapshot.tab !== 'lookup' || originSnapshot.lookupTab !== 'text') {
      pushNavHistory({ tab: 'lookup', lookupTab: 'text' });
      pushedOrigin = true;
    }

    const pushOriginForResolvedWord = (entry: DictionaryEntry) => {
      if (pushedOrigin || forceRefresh) return;
      if (
        entry.word.trim().toLowerCase() !== originSnapshot.entry.word.trim().toLowerCase()
      ) {
        const updated = [...navHistoryRef.current.slice(-29), originSnapshot];
        navHistoryRef.current = updated;
        setNavHistory(updated);
        try {
          window.history.pushState({ lexiatlasHistory: true }, '');
        } catch {
          // Ignore restricted iframe history API failures
        }
        pushedOrigin = true;
      }
    };

    setLookupError(null);
    setLookupTab('text');
    setActiveTab('lookup');

    // Layer 1: Static Offline Core Dictionary (0ms)
    if (!forceRefresh) {
      const offlineMod = await loadOfflineDictionary();
      const offlineHit = offlineMod.findOfflineDictionaryEntry(trimmed);
      if (offlineHit) {
        abortControllerRef.current?.abort();
        activeRequestIdRef.current++;
        setIsLookingUp(false);
        pushOriginForResolvedWord(offlineHit);
        commitCachedEntry(offlineHit, trimmed, 'offline');
        return;
      }

      // Layer 2: Local IndexedDB / localStorage Cache (0ms)
      if (lookupCache[normalized]) {
        abortControllerRef.current?.abort();
        activeRequestIdRef.current++;
        setIsLookingUp(false);
        pushOriginForResolvedWord(lookupCache[normalized]);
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
      // Layer 2.5: Pre-generated Static CEEC Level Packs (0ms after level fetch)
      if (!forceRefresh) {
        const preloadedHit = await findPreloadedCeecEntry(trimmed);
        if (requestId !== activeRequestIdRef.current) return;
        if (preloadedHit) {
          pushOriginForResolvedWord(preloadedHit);
          commitCachedEntry(preloadedHit, trimmed, 'preloaded');
          setIsLookingUp(false);
          return;
        }
      }

      const sharedMod = await loadSharedCache();

      // Layer 3: Site-Wide Shared Firestore Cache
      if (!forceRefresh) {
        const sharedHit = await sharedMod.getSharedDictionaryEntry(trimmed);
        if (requestId !== activeRequestIdRef.current) return;
        if (sharedHit) {
          pushOriginForResolvedWord(sharedHit);
          commitCachedEntry(sharedHit, trimmed, 'shared');
          setIsLookingUp(false);
          return;
        }
      }

      // Layer 4: Real-Time Two-Stage Streaming AI Lookup (with Open Dictionary Fallback)
      const entry = await runStreamingLookup(trimmed, forceRefresh, controller.signal, requestId);
      if (requestId !== activeRequestIdRef.current) return;

      const resolvedSource: LookupSourceType = entry.isFallback ? 'fallback' : 'ai';
      pushOriginForResolvedWord(entry);
      commitCachedEntry(entry, trimmed, resolvedSource);
      if (!entry.isFallback) {
        void sharedMod.saveSharedDictionaryEntry(entry, trimmed, forceRefresh);
      }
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
    markDeckUserModified();
    const newCard = createSrsCardFromEntry(entry);
    const nextDeck = [newCard, ...deck];
    setDeck(nextDeck);
    saveDeck(nextDeck);

    if (cloudUser?.uid) {
      knownCloudIdsRef.current.add(id);
      void loadUserCloudSync().then((m) =>
        m.cloudCreateCard(cloudUser.uid, newCard).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        })
      );
    }
  }

  function handleRateCard(cardId: string, rating: ReviewRating) {
    markDeckUserModified();
    const now = Date.now();
    let ratedCard: SrsCard | null = null;
    const nextDeck = deck.map((c) => {
      if (c.id === cardId) {
        ratedCard = applySm2Review(c, rating, now);
        return ratedCard;
      }
      return c;
    });
    setDeck(nextDeck);
    saveDeck(nextDeck);

    const nextStats = updateStudyStatsOnReview(stats, now);
    setStats(nextStats);
    saveStudyStats(nextStats);

    if (cloudUser?.uid && ratedCard) {
      const cardSnapshot = ratedCard;
      const uid = cloudUser.uid;
      void loadUserCloudSync().then((m) => {
        const cardWrite = knownCloudIdsRef.current.has(cardId.toLowerCase())
          ? m.cloudUpdateCardReview(uid, cardSnapshot)
          : m.cloudCreateCard(uid, cardSnapshot).then(() => {
              knownCloudIdsRef.current.add(cardId.toLowerCase());
            });
        void Promise.all([cardWrite, m.cloudUpdateStudyStats(uid, nextStats)]).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        });
      });
    }
  }

  function handleUpdateNote(cardId: string, personalNote: string) {
    markDeckUserModified();
    const nextDeck = deck.map((c) => (c.id === cardId ? { ...c, personalNote } : c));
    setDeck(nextDeck);
    saveDeck(nextDeck);

    if (cloudUser?.uid) {
      const uid = cloudUser.uid;
      const existingTimer = noteSyncTimersRef.current.get(cardId);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }
      // Debounce note saves (>= 1.2s) to avoid writing on every keystroke
      const timer = window.setTimeout(() => {
        noteSyncTimersRef.current.delete(cardId);
        void loadUserCloudSync().then((m) =>
          m.cloudUpdateCardNote(uid, cardId, personalNote).catch((err) => {
            setSyncError(formatCloudSyncError(err));
          })
        );
      }, 1200);
      noteSyncTimersRef.current.set(cardId, timer);
    }
  }

  function handleUpdateCardTags(cardId: string, tags: string[]) {
    markDeckUserModified();
    const cleanTags = normalizeTags(tags);
    const nextDeck = deck.map((c) => (c.id === cardId ? { ...c, tags: cleanTags } : c));
    setDeck(nextDeck);
    saveDeck(nextDeck);

    if (cloudUser?.uid) {
      const uid = cloudUser.uid;
      void loadUserCloudSync().then((m) =>
        m.cloudUpdateCardTags(uid, cardId, cleanTags).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        })
      );
    }
  }

  function handleBatchUpdateCardTags(updates: Array<{ cardId: string; tags: string[] }>) {
    if (updates.length === 0) return;
    markDeckUserModified();
    const updateMap = new Map<string, string[]>();
    for (const u of updates) {
      updateMap.set(u.cardId, normalizeTags(u.tags));
    }

    const nextDeck = deck.map((c) =>
      updateMap.has(c.id) ? { ...c, tags: updateMap.get(c.id)! } : c
    );
    setDeck(nextDeck);
    saveDeck(nextDeck);

    const uid = cloudUserIdRef.current;
    if (uid) {
      const cloudUpdates = updates.filter((u) => knownCloudIdsRef.current.has(u.cardId.toLowerCase()));
      if (cloudUpdates.length > 0) {
        void loadUserCloudSync().then((m) =>
          m.cloudBatchUpdateCardTags(uid, cloudUpdates).catch((err) => {
            setSyncError(formatCloudSyncError(err));
          })
        );
      }
    }
  }

  function handleRenameGlobalTag(oldTag: string, newTag: string) {
    const cleanOld = normalizeTagName(oldTag);
    const cleanNew = normalizeTagName(newTag);
    if (!cleanOld || !cleanNew || cleanOld.toLowerCase() === cleanNew.toLowerCase()) return;

    const updates: Array<{ cardId: string; tags: string[] }> = [];
    for (const c of deck) {
      const current = normalizeTags(c.tags);
      if (current.some((t) => t.toLowerCase() === cleanOld.toLowerCase())) {
        updates.push({ cardId: c.id, tags: renameCardTag(current, cleanOld, cleanNew) });
      }
    }
    if (updates.length > 0) {
      handleBatchUpdateCardTags(updates);
    }
    if (reviewCategory === cleanOld) {
      setReviewCategory(cleanNew);
    }
  }

  function handleDeleteGlobalTag(tagToDelete: string) {
    const cleanTarget = normalizeTagName(tagToDelete);
    if (!cleanTarget) return;

    const updates: Array<{ cardId: string; tags: string[] }> = [];
    for (const c of deck) {
      const current = normalizeTags(c.tags);
      if (current.some((t) => t.toLowerCase() === cleanTarget.toLowerCase())) {
        updates.push({ cardId: c.id, tags: removeCardTag(current, cleanTarget) });
      }
    }
    if (updates.length > 0) {
      handleBatchUpdateCardTags(updates);
    }
    if (reviewCategory === cleanTarget) {
      setReviewCategory('all');
    }
  }

  function handleDeleteCard(cardId: string) {
    markDeckUserModified();
    const pendingTimer = noteSyncTimersRef.current.get(cardId);
    if (pendingTimer) {
      window.clearTimeout(pendingTimer);
      noteSyncTimersRef.current.delete(cardId);
    }
    const nextDeck = deck.filter((c) => c.id !== cardId);
    setDeck(nextDeck);
    saveDeck(nextDeck);

    if (cloudUser?.uid) {
      knownCloudIdsRef.current.delete(cardId.toLowerCase());
      const uid = cloudUser.uid;
      void loadUserCloudSync().then((m) =>
        m.cloudDeleteCard(uid, cardId).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        })
      );
    }
  }

  function handleResetCard(cardId: string) {
    markDeckUserModified();
    let resetCard: SrsCard | null = null;
    const nextDeck = deck.map((c) => {
      if (c.id === cardId) {
        resetCard = createSrsCardFromEntry(
          c.entry,
          c.personalNote,
          Date.now(),
          normalizeTags(c.tags)
        );
        return resetCard;
      }
      return c;
    });
    setDeck(nextDeck);
    saveDeck(nextDeck);

    if (cloudUser?.uid && resetCard) {
      const cardSnapshot = resetCard;
      const uid = cloudUser.uid;
      void loadUserCloudSync().then((m) =>
        m.cloudUpdateCardReview(uid, cardSnapshot).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        })
      );
    }
  }

  function handleImportDeck(imported: SrsCard[]) {
    markDeckUserModified();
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

    if (cloudUser?.uid && imported.length > 0) {
      const uid = cloudUser.uid;
      void loadUserCloudSync().then((m) =>
        m.cloudFullSyncCards(uid, imported, knownCloudIdsRef.current).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        })
      );
    }
  }

  function handleRestoreStarterPack() {
    const existingIds = new Set(deck.map((c) => c.id));
    const additions = STARTER_VOCABULARY.filter(
      (entry) => !existingIds.has(entry.word.toLowerCase())
    ).map((entry) => createSrsCardFromEntry(entry));
    if (additions.length === 0) return;
    markDeckUserModified();
    const nextDeck = [...deck, ...additions];
    setDeck(nextDeck);
    saveDeck(nextDeck);

    if (cloudUser?.uid) {
      for (const c of additions) {
        knownCloudIdsRef.current.add(c.id.toLowerCase());
      }
      const uid = cloudUser.uid;
      void loadUserCloudSync().then((m) =>
        m.cloudCreateCardsBatch(uid, additions).catch((err) => {
          setSyncError(formatCloudSyncError(err));
        })
      );
    }
  }

  async function handleBatchAddWords(
    words: string[],
    initialTags?: string[]
  ): Promise<{ addedCount: number; failedWords: string[] }> {
    const cleanInitialTags = normalizeTags(initialTags);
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

    // 2. Check Pre-generated Static CEEC Level Packs & Firestore shared cache
    let pendingAfterPreload = pendingSharedLookup;
    if (pendingSharedLookup.length > 0) {
      const preloadedHits = await findPreloadedCeecEntriesBatch(pendingSharedLookup);
      const stillPending: string[] = [];
      for (const word of pendingSharedLookup) {
        const hit = preloadedHits[word.toLowerCase()];
        if (hit) {
          newEntries.push(hit);
          nextCache[word.toLowerCase()] = hit;
          nextCache[hit.word.trim().toLowerCase()] = hit;
          idbItems.push({ key: word.toLowerCase(), entry: hit });
          idbItems.push({ key: hit.word.trim().toLowerCase(), entry: hit });
        } else {
          stillPending.push(word);
        }
      }
      pendingAfterPreload = stillPending;
    }

    let pendingAiWords: string[] = [];
    if (pendingAfterPreload.length > 0) {
      const sharedHits = await sharedMod.getSharedDictionaryEntriesBatch(pendingAfterPreload);
      for (const word of pendingAfterPreload) {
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
            if (!entry.isFallback) {
              const canonical = entry.word.trim().toLowerCase();
              nextCache[canonical] = entry;
              idbItems.push({ key: canonical, entry });
              void sharedMod.saveSharedDictionaryEntry(entry);
            }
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

      const currentIds = new Set(deckRef.current.map((c) => c.id.toLowerCase()));
      const batchAdditions: SrsCard[] = [];
      for (const entry of newEntries) {
        const id = entry.word.trim().toLowerCase();
        if (!currentIds.has(id)) {
          currentIds.add(id);
          batchAdditions.push(createSrsCardFromEntry(entry, '', Date.now(), cleanInitialTags));
        }
      }

      if (batchAdditions.length > 0) {
        markDeckUserModified();
        const nextDeck = [...batchAdditions, ...deckRef.current];
        deckRef.current = nextDeck;
        setDeck(nextDeck);
        saveDeck(nextDeck);

        const uid = cloudUserIdRef.current;
        if (uid) {
          for (const c of batchAdditions) {
            knownCloudIdsRef.current.add(c.id.toLowerCase());
          }
          void loadUserCloudSync().then((m) =>
            m.cloudCreateCardsBatch(uid, batchAdditions).catch((err) => {
              setSyncError(formatCloudSyncError(err));
            })
          );
        }
      }
    }

    return { addedCount: newEntries.length, failedWords };
  }

  function handleUpdateStudyGoals(nextGoals: StudyGoals) {
    setStudyGoals(nextGoals);
    saveStudyGoals(nextGoals);
  }

  async function handleUpgradeFallbackCards(
    cardIds: string[]
  ): Promise<{ upgradedCount: number; stillFallbackCount: number }> {
    const idSet = new Set(cardIds.map((id) => id.toLowerCase()));
    const targetCards = deckRef.current.filter(
      (c) => idSet.has(c.id.toLowerCase()) && c.entry.isFallback
    );
    if (targetCards.length === 0) {
      return { upgradedCount: 0, stillFallbackCount: 0 };
    }

    const upgradedMap = new Map<string, DictionaryEntry>();
    const [offlineMod, sharedMod] = await Promise.all([
      loadOfflineDictionary(),
      loadSharedCache(),
    ]);

    const pendingPreloadWords: string[] = [];
    for (const card of targetCards) {
      const off = offlineMod.findOfflineDictionaryEntry(card.entry.word);
      if (off && !off.isFallback) {
        upgradedMap.set(card.id.toLowerCase(), off);
      } else {
        pendingPreloadWords.push(card.entry.word);
      }
    }

    const pendingSharedWords: string[] = [];
    if (pendingPreloadWords.length > 0) {
      const preloadedHits = await findPreloadedCeecEntriesBatch(pendingPreloadWords);
      for (const word of pendingPreloadWords) {
        const hit = preloadedHits[word.toLowerCase()];
        if (hit && !hit.isFallback) {
          upgradedMap.set(word.toLowerCase(), hit);
        } else {
          pendingSharedWords.push(word);
        }
      }
    }

    const pendingAiWords: string[] = [];
    if (pendingSharedWords.length > 0) {
      const sharedHits = await sharedMod.getSharedDictionaryEntriesBatch(pendingSharedWords);
      for (const word of pendingSharedWords) {
        const hit = sharedHits[word.toLowerCase()];
        if (hit && !hit.isFallback) {
          upgradedMap.set(word.toLowerCase(), hit);
        } else {
          pendingAiWords.push(word);
        }
      }
    }

    const newlyGeneratedEntries: DictionaryEntry[] = [];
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
        };
        if (response.ok && Array.isArray(payload.entries)) {
          for (const entry of payload.entries) {
            if (entry && !entry.isFallback) {
              upgradedMap.set(entry.word.trim().toLowerCase(), entry);
              newlyGeneratedEntries.push(entry);
            }
          }
        }
      } catch {
        // Keep existing fallback cards untouched
      }
    }

    let upgradedCount = 0;
    if (upgradedMap.size > 0) {
      const nextCache: Record<string, DictionaryEntry> = {};
      const idbItems: Array<{ key: string; entry: DictionaryEntry }> = [];
      const cloudUpdates: Array<{ cardId: string; entry: DictionaryEntry }> = [];

      const nextDeck = deckRef.current.map((card) => {
        const upgraded =
          upgradedMap.get(card.id.toLowerCase()) ??
          upgradedMap.get(card.entry.word.trim().toLowerCase());
        if (upgraded && !upgraded.isFallback) {
          upgradedCount++;
          const key = upgraded.word.trim().toLowerCase();
          nextCache[key] = upgraded;
          idbItems.push({ key, entry: upgraded });
          cloudUpdates.push({ cardId: card.id, entry: upgraded });
          return { ...card, entry: upgraded };
        }
        return card;
      });

      if (upgradedCount > 0) {
        markDeckUserModified();
        deckRef.current = nextDeck;
        setDeck(nextDeck);
        saveDeck(nextDeck);

        setLookupCache((prev) => {
          const merged = { ...prev, ...nextCache };
          saveLookupCache(merged);
          return merged;
        });

        if (idbItems.length > 0) {
          void saveEntriesToIndexedCache(idbItems);
        }

        for (const fresh of newlyGeneratedEntries) {
          void sharedMod.saveSharedDictionaryEntry(fresh);
        }

        const uid = cloudUserIdRef.current;
        if (uid) {
          void loadUserCloudSync().then((m) =>
            Promise.all(
              cloudUpdates
                .filter((u) => knownCloudIdsRef.current.has(u.cardId.toLowerCase()))
                .map((u) => m.cloudUpdateCardEntry(uid, u.cardId, u.entry))
            ).catch((err) => {
              setSyncError(formatCloudSyncError(err));
            })
          );
        }
      }
    }

    return {
      upgradedCount,
      stillFallbackCount: Math.max(0, targetCards.length - upgradedCount),
    };
  }

  function handleApplyQuizPenalty(wrongWords: string[]) {
    const wrongSet = new Set(wrongWords.map((w) => w.trim().toLowerCase()));
    const now = Date.now();
    let changed = false;
    const penalizedCards: SrsCard[] = [];
    const nextDeck = deck.map((card) => {
      if (wrongSet.has(card.id.toLowerCase())) {
        changed = true;
        const updated = applySm2Review(card, 1, now);
        penalizedCards.push(updated);
        return updated;
      }
      return card;
    });
    if (changed) {
      markDeckUserModified();
      setDeck(nextDeck);
      saveDeck(nextDeck);
      if (cloudUser?.uid && penalizedCards.length > 0) {
        const uid = cloudUser.uid;
        void loadUserCloudSync().then((m) => {
          void Promise.all(
            penalizedCards.map((c) => m.cloudUpdateCardReview(uid, c))
          ).catch((err) => {
            setSyncError(formatCloudSyncError(err));
          });
        });
      }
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
            onClick={() => navigateToTab('lookup')}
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
              onClick={() => navigateToTab('lookup')}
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
              onClick={() => navigateToTab('review')}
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
              onClick={() => navigateToTab('quiz')}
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
              onClick={() => navigateToTab('wordbook')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'wordbook'
                  ? 'text-slate-900 border-sky-700 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              單字庫
            </button>
          </nav>

          {/* Zone 3: Cloud Sync, Optional PWA Install & Primary CTA */}
          <div className="shrink-0 flex items-center gap-2">
            <CloudSyncControl
              user={cloudUser}
              syncState={syncState}
              syncError={syncError}
              lastSyncedAt={lastSyncedAt}
              cardCount={deck.length}
              isSigningIn={isSigningIn}
              onSignIn={() => {
                void handleSignInCloud();
              }}
              onSignOut={() => {
                void handleSignOutCloud();
              }}
              onManualSync={handleManualSync}
            />
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => navigateToTab('review')}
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
              onClick={() => navigateToTab(item.id)}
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
        {navHistory.length > 0 ? (
          <div className="mb-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-sky-700 hover:text-sky-800 rounded-lg shadow-2xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回上一頁</span>
              <span className="text-slate-400 font-normal">
                · {formatSnapshotLabel(navHistory[navHistory.length - 1])}
              </span>
            </button>
          </div>
        ) : null}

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
            lookupTab={lookupTab}
            onChangeLookupTab={(nextSubTab) => {
              pushNavHistory({ tab: 'lookup', lookupTab: nextSubTab });
              setLookupTab(nextSubTab);
            }}
            onLookupWord={handleLookupWord}
            onAddToDeck={handleAddToDeck}
            onUpdateCardTags={handleUpdateCardTags}
            onBatchAddWords={handleBatchAddWords}
            onStartReview={() => navigateToTab('review')}
          />
        ) : (
          <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'review' ? (
              <SrsReviewWorkspace
                deck={deck}
                selectedCategory={reviewCategory}
                onSelectCategory={(nextCategory) => {
                  pushNavHistory({ tab: 'review', reviewCategory: nextCategory });
                  setReviewCategory(nextCategory);
                }}
                onRateCard={handleRateCard}
                onUpdateNote={handleUpdateNote}
                onUpdateCardTags={handleUpdateCardTags}
                onOpenTagManager={() => {
                  setOpenWordbookTagManager(true);
                  navigateToTab('wordbook', { wordbookView: 'my-deck' });
                }}
                onBackToLookup={() => navigateToTab('lookup')}
              />
            ) : activeTab === 'quiz' ? (
              <ClozeQuizWorkspace
                deck={deck}
                subMode={quizSubMode}
                onChangeSubMode={(nextMode) => {
                  pushNavHistory({ tab: 'quiz', quizSubMode: nextMode });
                  setQuizSubMode(nextMode);
                }}
                onApplyQuizPenalty={handleApplyQuizPenalty}
                onGoToReview={() => navigateToTab('review')}
              />
            ) : (
              <WordbookWorkspace
                deck={deck}
                todayNewCount={todayNewCount}
                todayReviewCount={stats.todayReviewCount}
                studyGoals={studyGoals}
                onUpdateStudyGoals={handleUpdateStudyGoals}
                onUpgradeFallbackCards={handleUpgradeFallbackCards}
                cloudUser={cloudUser}
                syncState={syncState}
                syncError={syncError}
                isSigningIn={isSigningIn}
                initialOpenTagManager={openWordbookTagManager}
                onConsumeOpenTagManager={() => setOpenWordbookTagManager(false)}
                viewMode={wordbookView}
                onChangeViewMode={(nextView) => {
                  pushNavHistory({ tab: 'wordbook', wordbookView: nextView });
                  setWordbookView(nextView);
                }}
                onSignInCloud={() => {
                  void handleSignInCloud();
                }}
                onManualSync={handleManualSync}
                onInspectInDictionary={(entry) => {
                  pushNavHistory({
                    tab: 'lookup',
                    entry,
                    lookupTab: 'text',
                    lookupSource: 'local',
                  });
                  setCurrentEntry(entry);
                  setLookupSource('local');
                  setLookupTab('text');
                  setActiveTab('lookup');
                }}
                onLookupWord={(word) => handleLookupWord(word)}
                onBatchAddWords={handleBatchAddWords}
                onDeleteCard={handleDeleteCard}
                onResetCard={handleResetCard}
                onUpdateNote={handleUpdateNote}
                onUpdateCardTags={handleUpdateCardTags}
                onBatchUpdateCardTags={handleBatchUpdateCardTags}
                onRenameGlobalTag={handleRenameGlobalTag}
                onDeleteGlobalTag={handleDeleteGlobalTag}
                onStartReviewCategory={(category) => {
                  navigateToTab('review', { reviewCategory: category });
                }}
                onImportDeck={handleImportDeck}
                onRestoreStarterPack={handleRestoreStarterPack}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-center sm:justify-start text-xs text-slate-500">
          <span>詞境 LexiAtlas</span>
        </div>
      </footer>
    </div>
  );
}
