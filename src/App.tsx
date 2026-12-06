import { useState } from 'react';
import { ClozeQuizWorkspace } from './components/ClozeQuizWorkspace';
import { LookupWorkspace } from './components/LookupWorkspace';
import { SrsReviewWorkspace } from './components/SrsReviewWorkspace';
import { WordbookWorkspace } from './components/WordbookWorkspace';
import { STARTER_VOCABULARY } from './data/starterVocabulary';
import type { DictionaryEntry, ReviewRating, SrsCard, StudyStats } from './types/vocabulary';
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

type ActiveTab = 'lookup' | 'review' | 'quiz' | 'wordbook';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('lookup');
  const [deck, setDeck] = useState<SrsCard[]>(() => loadDeck());
  const [stats, setStats] = useState<StudyStats>(() => loadStudyStats());
  const [lookupCache, setLookupCache] = useState<Record<string, DictionaryEntry>>(() =>
    loadLookupCache()
  );
  const [currentEntry, setCurrentEntry] = useState<DictionaryEntry>(STARTER_VOCABULARY[0]);
  const [recentWords, setRecentWords] = useState<string[]>([]);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const dueCount = deck.filter((c) => isCardDue(c)).length;

  async function handleLookupWord(rawQuery: string, forceRefresh = false) {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    const normalized = trimmed.toLowerCase();
    setLookupError(null);

    if (!forceRefresh && lookupCache[normalized]) {
      const cached = lookupCache[normalized];
      setCurrentEntry(cached);
      setActiveTab('lookup');
      return;
    }

    setIsLookingUp(true);
    setActiveTab('lookup');

    try {
      const response = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });

      const payload = (await response.json()) as { entry?: DictionaryEntry; error?: string };
      if (!response.ok || !payload.entry) {
        throw new Error(payload.error || '查詢失敗，請稍後再試。');
      }

      const entry = payload.entry;
      setCurrentEntry(entry);

      const updatedCache = {
        ...lookupCache,
        [normalized]: entry,
        [entry.word.trim().toLowerCase()]: entry,
      };
      setLookupCache(updatedCache);
      saveLookupCache(updatedCache);

      setRecentWords((prev) => {
        const next = [entry.word, ...prev.filter((w) => w.toLowerCase() !== entry.word.toLowerCase())];
        return next.slice(0, 8);
      });

      // Also refresh entry inside deck if already saved
      const cardId = entry.word.trim().toLowerCase();
      if (deck.some((c) => c.id === cardId)) {
        const nextDeck = deck.map((c) => (c.id === cardId ? { ...c, entry } : c));
        setDeck(nextDeck);
        saveDeck(nextDeck);
      }
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : '無法完成 AI 單字查詢，請稍後再試。');
    } finally {
      setIsLookingUp(false);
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

  function handleAddVocabPack(entries: DictionaryEntry[]): number {
    const existingIds = new Set(deck.map((c) => c.id.toLowerCase()));
    const additions = entries
      .filter((entry) => !existingIds.has(entry.word.trim().toLowerCase()))
      .map((entry) => createSrsCardFromEntry(entry));

    if (additions.length === 0) return 0;

    const nextDeck = [...additions, ...deck];
    setDeck(nextDeck);
    saveDeck(nextDeck);

    const nextCache = { ...lookupCache };
    for (const entry of entries) {
      nextCache[entry.word.trim().toLowerCase()] = entry;
    }
    setLookupCache(nextCache);
    saveLookupCache(nextCache);

    return additions.length;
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
    const nextCache = { ...lookupCache };

    // Process in small batches of 3 to avoid saturating API rate limits
    for (let i = 0; i < targets.length; i += 3) {
      const chunk = targets.slice(i, i + 3);
      const settled = await Promise.all(
        chunk.map(async (word) => {
          const key = word.toLowerCase();
          if (nextCache[key]) {
            return { word, entry: nextCache[key] };
          }
          try {
            const response = await fetch('/api/lookup', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query: word }),
            });
            const payload = (await response.json()) as { entry?: DictionaryEntry };
            if (!response.ok || !payload.entry) {
              return { word, entry: null };
            }
            return { word, entry: payload.entry };
          } catch {
            return { word, entry: null };
          }
        })
      );

      for (const item of settled) {
        if (item.entry) {
          newEntries.push(item.entry);
          nextCache[item.word.toLowerCase()] = item.entry;
          nextCache[item.entry.word.trim().toLowerCase()] = item.entry;
        } else {
          failedWords.push(item.word);
        }
      }
    }

    if (newEntries.length > 0) {
      setLookupCache(nextCache);
      saveLookupCache(nextCache);

      const currentIds = new Set(deck.map((c) => c.id.toLowerCase()));
      const additions: SrsCard[] = [];
      for (const entry of newEntries) {
        const id = entry.word.trim().toLowerCase();
        if (!currentIds.has(id)) {
          currentIds.add(id);
          additions.push(createSrsCardFromEntry(entry));
        }
      }
      if (additions.length > 0) {
        const nextDeck = [...additions, ...deck];
        setDeck(nextDeck);
        saveDeck(nextDeck);
      }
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

          {/* Zone 3: Primary CTA */}
          <div className="shrink-0">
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

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'lookup' ? (
          <LookupWorkspace
            currentEntry={currentEntry}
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
        ) : activeTab === 'review' ? (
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
              setActiveTab('lookup');
            }}
            onDeleteCard={handleDeleteCard}
            onResetCard={handleResetCard}
            onUpdateNote={handleUpdateNote}
            onImportDeck={handleImportDeck}
            onRestoreStarterPack={handleRestoreStarterPack}
            onAddVocabPack={handleAddVocabPack}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>詞境 LexiAtlas · 高中英文學習與 SM-2 間隔重複記憶系統</span>
          <span>學測核心詞彙 · AI 語境解析 · 個人化記憶排程</span>
        </div>
      </footer>
    </div>
  );
}
