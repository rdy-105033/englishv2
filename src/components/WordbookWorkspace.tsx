import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckSquare,
  Cloud,
  CloudOff,
  Download,
  Edit3,
  FolderCog,
  Loader2,
  Minus,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Target,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { CardStatus, DictionaryEntry, SrsCard, StudyGoals } from '../types/vocabulary';
import { CEEC_LEVEL_COUNTS, findCeecEntry } from '../utils/ceecIndex';
import { speakEnglish } from '../utils/speech';
import {
  formatDueRelative,
  get7DayForecast,
  getStatusLabelZh,
  isCardDue,
} from '../utils/srs';
import {
  extractDeckTagSummaries,
  isCardUntagged,
  MAX_TAG_LENGTH,
  mergeCardTags,
  normalizeTagName,
  normalizeTags,
  removeCardTag,
} from '../utils/tags';
import type { CloudUserInfo } from '../utils/userCloudSync';
import { CardTagEditor, TargetTagPicker } from './CardTagEditor';
import { CeecWordBankBrowser } from './CeecWordBankBrowser';
import type { CloudSyncState } from './CloudSyncControl';
import type { ReviewCategoryScope } from './SrsReviewWorkspace';

interface WordbookWorkspaceProps {
  deck: SrsCard[];
  todayNewCount?: number;
  todayReviewCount?: number;
  studyGoals?: StudyGoals;
  onUpdateStudyGoals?: (goals: StudyGoals) => void;
  onUpgradeFallbackCards?: (
    cardIds: string[]
  ) => Promise<{ upgradedCount: number; stillFallbackCount: number }>;
  cloudUser?: CloudUserInfo | null;
  syncState?: CloudSyncState;
  syncError?: string | null;
  isSigningIn?: boolean;
  initialOpenTagManager?: boolean;
  onConsumeOpenTagManager?: () => void;
  onSignInCloud?: () => void;
  onManualSync?: () => void;
  onInspectInDictionary: (entry: DictionaryEntry) => void;
  onLookupWord: (word: string) => void;
  onBatchAddWords: (
    words: string[],
    initialTags?: string[]
  ) => Promise<{ addedCount: number; failedWords: string[] }>;
  onDeleteCard: (cardId: string) => void;
  onResetCard: (cardId: string) => void;
  onUpdateNote: (cardId: string, note: string) => void;
  onUpdateCardTags?: (cardId: string, tags: string[]) => void;
  onBatchUpdateCardTags?: (updates: Array<{ cardId: string; tags: string[] }>) => void;
  onRenameGlobalTag?: (oldTag: string, newTag: string) => void;
  onDeleteGlobalTag?: (tagToDelete: string) => void;
  onStartReviewCategory?: (category: ReviewCategoryScope) => void;
  onImportDeck: (cards: SrsCard[]) => void;
  onRestoreStarterPack: () => void;
  viewMode?: WordbookView;
  onChangeViewMode?: (view: WordbookView) => void;
}

type FilterOption = 'all' | 'due' | 'fallback' | CardStatus;
type TagFilterOption = 'all' | '__untagged__' | string;
export type WordbookView = 'my-deck' | 'ceec-bank';

export function WordbookWorkspace({
  deck,
  todayNewCount = 0,
  todayReviewCount = 0,
  studyGoals = { dailyNewTarget: 10, dailyReviewTarget: 25 },
  onUpdateStudyGoals,
  onUpgradeFallbackCards,
  cloudUser = null,
  syncState = 'idle',
  syncError = null,
  isSigningIn = false,
  initialOpenTagManager = false,
  onConsumeOpenTagManager,
  onSignInCloud,
  onManualSync,
  onInspectInDictionary,
  onLookupWord,
  onBatchAddWords,
  onDeleteCard,
  onResetCard,
  onUpdateNote,
  onUpdateCardTags,
  onBatchUpdateCardTags,
  onRenameGlobalTag,
  onDeleteGlobalTag,
  onStartReviewCategory,
  onImportDeck,
  onRestoreStarterPack,
  viewMode: controlledViewMode,
  onChangeViewMode,
}: WordbookWorkspaceProps) {
  const [internalViewMode, setInternalViewMode] = useState<WordbookView>('my-deck');
  const viewMode = controlledViewMode ?? internalViewMode;
  const setViewMode = onChangeViewMode ?? setInternalViewMode;
  const [filter, setFilter] = useState<FilterOption>('all');
  const [tagFilter, setTagFilter] = useState<TagFilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(deck[0]?.id ?? null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Batch tagging state
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchSelectedIds, setBatchSelectedIds] = useState<string[]>([]);
  const [batchTargetTag, setBatchTargetTag] = useState('');
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);

  // Tag Manager modal state
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false);
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteTag, setConfirmDeleteTag] = useState<string | null>(null);

  // Batch fallback upgrade & daily goals state
  const [isUpgradingFallback, setIsUpgradingFallback] = useState(false);
  const [upgradeFeedback, setUpgradeFeedback] = useState<string | null>(null);
  const [isEditingGoals, setIsEditingGoals] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialOpenTagManager) {
      if (onChangeViewMode) {
        onChangeViewMode('my-deck');
      } else {
        setInternalViewMode('my-deck');
      }
      setIsTagManagerOpen(true);
      onConsumeOpenTagManager?.();
    }
  }, [initialOpenTagManager, onChangeViewMode, onConsumeOpenTagManager]);

  const now = Date.now();
  const dueCount = deck.filter((c) => isCardDue(c, now)).length;
  const learningCount = deck.filter((c) => c.status === 'learning' || c.status === 'review').length;
  const masteredCount = deck.filter((c) => c.status === 'mastered').length;
  const fallbackCards = useMemo(() => deck.filter((c) => Boolean(c.entry.isFallback)), [deck]);

  const stubbornCards = useMemo(
    () =>
      [...deck]
        .filter((c) => c.lapses >= 1)
        .sort((a, b) => b.lapses - a.lapses || a.easeFactor - b.easeFactor || a.dueAt - b.dueAt),
    [deck]
  );

  const ceecCoverage = useMemo(() => {
    const levels = [3, 4, 5, 6] as const;
    const map: Record<3 | 4 | 5 | 6, { saved: number; mastered: number; total: number }> = {
      3: { saved: 0, mastered: 0, total: CEEC_LEVEL_COUNTS[3] },
      4: { saved: 0, mastered: 0, total: CEEC_LEVEL_COUNTS[4] },
      5: { saved: 0, mastered: 0, total: CEEC_LEVEL_COUNTS[5] },
      6: { saved: 0, mastered: 0, total: CEEC_LEVEL_COUNTS[6] },
    };
    for (const card of deck) {
      const match = findCeecEntry(card.entry.word);
      if (match) {
        map[match.level].saved += 1;
        if (card.status === 'mastered') {
          map[match.level].mastered += 1;
        }
      }
    }
    const labels: Record<3 | 4 | 5 | 6, string> = {
      3: '第 3 級 · 基礎核心',
      4: '第 4 級 · 學測核心',
      5: '第 5 級 · 學測高頻',
      6: '第 6 級 · 分科進階',
    };
    return levels.map((lv) => ({ level: lv, label: labels[lv], ...map[lv] }));
  }, [deck]);

  const tagSummaries = useMemo(() => extractDeckTagSummaries(deck, now), [deck, now]);
  const availableTagNames = useMemo(() => tagSummaries.map((t) => t.name), [tagSummaries]);
  const untaggedCount = useMemo(() => deck.filter((c) => isCardUntagged(c)).length, [deck]);

  // Reset tag filter if the active custom tag was deleted or renamed away
  useEffect(() => {
    if (
      tagFilter !== 'all' &&
      tagFilter !== '__untagged__' &&
      !availableTagNames.includes(tagFilter)
    ) {
      setTagFilter('all');
    }
  }, [availableTagNames, tagFilter]);

  const forecast = useMemo(() => get7DayForecast(deck, now), [deck, now]);
  const maxForecastCount = Math.max(1, ...forecast.map((d) => d.count));

  const filteredDeck = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deck
      .filter((card) => {
        if (filter === 'due') {
          if (!isCardDue(card, now)) return false;
        } else if (filter === 'fallback') {
          if (!card.entry.isFallback) return false;
        } else if (filter !== 'all') {
          if (card.status !== filter) return false;
        }

        if (tagFilter === '__untagged__') {
          if (!isCardUntagged(card)) return false;
        } else if (tagFilter !== 'all') {
          if (!normalizeTags(card.tags).includes(tagFilter)) return false;
        }

        if (!q) return true;
        const wordMatch = card.entry.word.toLowerCase().includes(q);
        const zhMatch = card.entry.definitions.some((d) => d.meaningZh.toLowerCase().includes(q));
        const noteMatch = card.personalNote.toLowerCase().includes(q);
        const tagMatch = normalizeTags(card.tags).some((t) => t.toLowerCase().includes(q));
        return wordMatch || zhMatch || noteMatch || tagMatch;
      })
      .sort((a, b) => a.dueAt - b.dueAt);
  }, [deck, filter, tagFilter, now, searchQuery]);

  async function handleRunBatchUpgrade() {
    if (!onUpgradeFallbackCards || fallbackCards.length === 0 || isUpgradingFallback) return;
    setIsUpgradingFallback(true);
    setUpgradeFeedback(null);
    try {
      const { upgradedCount, stillFallbackCount } = await onUpgradeFallbackCards(
        fallbackCards.map((c) => c.id)
      );
      if (upgradedCount > 0 && stillFallbackCount === 0) {
        setUpgradeFeedback(`已成功將全部 ${upgradedCount} 張單字卡升級為完整 AI 解析與記憶法。`);
      } else if (upgradedCount > 0) {
        setUpgradeFeedback(
          `已升級 ${upgradedCount} 張單字卡；另有 ${stillFallbackCount} 張因目前伺服器限流或連線限制暫維持基礎版本。`
        );
      } else {
        setUpgradeFeedback(
          '目前 AI 服務暫時無法完成升級（可能遇到尖峰限流），原有基礎單字卡皆已保留，可稍後再試。'
        );
      }
    } catch {
      setUpgradeFeedback('批次升級時發生錯誤，請稍後再試。');
    } finally {
      setIsUpgradingFallback(false);
    }
  }

  const selectedCard =
    deck.find((c) => c.id === selectedCardId) ?? filteredDeck[0] ?? null;

  const batchSelectedSet = useMemo(() => new Set(batchSelectedIds), [batchSelectedIds]);

  function toggleBatchSelect(cardId: string) {
    setBatchSelectedIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  }

  function handleSelectAllVisible() {
    const visibleIds = filteredDeck.map((c) => c.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => batchSelectedSet.has(id));
    if (allSelected) {
      setBatchSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setBatchSelectedIds(Array.from(new Set([...batchSelectedIds, ...visibleIds])));
    }
  }

  function handleApplyBatchTag(action: 'add' | 'remove') {
    const cleanTag = normalizeTagName(batchTargetTag);
    if (!cleanTag || batchSelectedIds.length === 0 || !onBatchUpdateCardTags) return;

    const updates: Array<{ cardId: string; tags: string[] }> = [];
    for (const card of deck) {
      if (!batchSelectedSet.has(card.id)) continue;
      const current = normalizeTags(card.tags);
      const next =
        action === 'add' ? mergeCardTags(current, [cleanTag]) : removeCardTag(current, cleanTag);
      if (JSON.stringify(current) !== JSON.stringify(next)) {
        updates.push({ cardId: card.id, tags: next });
      }
    }

    if (updates.length > 0) {
      onBatchUpdateCardTags(updates);
      setBatchFeedback(
        action === 'add'
          ? `已為 ${updates.length} 張單字卡加上「${cleanTag}」標籤。`
          : `已從 ${updates.length} 張單字卡移除「${cleanTag}」標籤。`
      );
    } else {
      setBatchFeedback(
        action === 'add'
          ? `所選單字卡皆已包含「${cleanTag}」標籤。`
          : `所選單字卡原本即無「${cleanTag}」標籤。`
      );
    }
    setBatchSelectedIds([]);
  }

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
            管理您的 SM-2 記憶卡排程與分類標籤，或瀏覽 111 課綱官方第 3–6 級完整參考詞彙表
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
          availableTags={availableTagNames}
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

      {/* Batch Fallback Upgrade Banner */}
      {(fallbackCards.length > 0 && onUpgradeFallbackCards) || upgradeFeedback ? (
        <section className="bg-amber-50/70 border border-amber-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
              <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                {fallbackCards.length > 0
                  ? `共有 ${fallbackCards.length} 張單字卡目前為基礎備援解析`
                  : '基礎單字卡 AI 解析狀態更新'}
              </span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              {upgradeFeedback ||
                '這些單字卡先以開源辭典收錄基本詞義與例句，您可隨時一鍵批次升級為完整中文考點、字根記憶法與學測搭配詞。'}
            </p>
          </div>
          {fallbackCards.length > 0 && onUpgradeFallbackCards ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFilter('fallback')}
                className="px-3 py-2 text-xs font-medium text-amber-900 bg-white border border-amber-300 hover:bg-amber-100/60 rounded-lg transition-colors whitespace-nowrap"
              >
                篩選檢視
              </button>
              <button
                type="button"
                disabled={isUpgradingFallback}
                onClick={() => void handleRunBatchUpgrade()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap"
              >
                {isUpgradingFallback ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>升級中...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>一鍵全部升級完整 AI 解析</span>
                  </>
                )}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Daily Study Goals, CEEC Level 3-6 Mastery Coverage & Stubborn Mistakes */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {/* Daily Goals */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-sky-700" />
                <h2 className="text-sm font-semibold text-slate-900">今日學習目標達成進度</h2>
              </div>
              {onUpdateStudyGoals ? (
                <button
                  type="button"
                  onClick={() => setIsEditingGoals((v) => !v)}
                  className="text-xs font-medium text-sky-800 hover:underline"
                >
                  {isEditingGoals ? '完成設定' : '調整每日目標'}
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-slate-600">今日新學單字</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {todayNewCount} / {studyGoals.dailyNewTarget} 字
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-700 transition-transform duration-200 origin-left"
                    style={{
                      transform: `scaleX(${Math.min(
                        1,
                        todayNewCount / Math.max(1, studyGoals.dailyNewTarget)
                      )})`,
                    }}
                  />
                </div>
                {isEditingGoals && onUpdateStudyGoals ? (
                  <div className="flex items-center justify-between pt-1 text-xs text-slate-600">
                    <span>目標新字數</span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStudyGoals({
                            ...studyGoals,
                            dailyNewTarget: Math.max(1, studyGoals.dailyNewTarget - 5),
                          })
                        }
                        aria-label="減少每日新學目標"
                        className="p-1 bg-white border border-slate-300 rounded hover:bg-slate-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono-tabular w-8 text-center font-semibold">
                        {studyGoals.dailyNewTarget}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStudyGoals({
                            ...studyGoals,
                            dailyNewTarget: Math.min(100, studyGoals.dailyNewTarget + 5),
                          })
                        }
                        aria-label="增加每日新學目標"
                        className="p-1 bg-white border border-slate-300 rounded hover:bg-slate-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-slate-600">今日完成複習</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {todayReviewCount} / {studyGoals.dailyReviewTarget} 次
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 transition-transform duration-200 origin-left"
                    style={{
                      transform: `scaleX(${Math.min(
                        1,
                        todayReviewCount / Math.max(1, studyGoals.dailyReviewTarget)
                      )})`,
                    }}
                  />
                </div>
                {isEditingGoals && onUpdateStudyGoals ? (
                  <div className="flex items-center justify-between pt-1 text-xs text-slate-600">
                    <span>目標複習數</span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStudyGoals({
                            ...studyGoals,
                            dailyReviewTarget: Math.max(5, studyGoals.dailyReviewTarget - 5),
                          })
                        }
                        aria-label="減少每日複習目標"
                        className="p-1 bg-white border border-slate-300 rounded hover:bg-slate-100"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono-tabular w-8 text-center font-semibold">
                        {studyGoals.dailyReviewTarget}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStudyGoals({
                            ...studyGoals,
                            dailyReviewTarget: Math.min(300, studyGoals.dailyReviewTarget + 5),
                          })
                        }
                        aria-label="增加每日複習目標"
                        className="p-1 bg-white border border-slate-300 rounded hover:bg-slate-100"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* CEEC Level 3-6 Coverage */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                教育部 Level 3–6 熟記覆蓋率
              </h2>
              <span className="text-[11px] text-slate-500">
                綠色為已熟記（21天+） · 藍色為已收錄進單字庫
              </span>
            </div>

            <div className="space-y-2.5">
              {ceecCoverage.map((row) => {
                const savedRatio = Math.min(1, row.saved / row.total);
                const masteredRatio = Math.min(1, row.mastered / row.total);
                return (
                  <div key={row.level} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-slate-700">{row.label}</span>
                      <span className="font-mono-tabular text-slate-600">
                        已熟記 <strong className="text-emerald-700">{row.mastered}</strong> · 已收錄{' '}
                        <strong className="text-sky-800">{row.saved}</strong> / {row.total}
                      </span>
                    </div>
                    <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-200 transition-all duration-300"
                        style={{ width: `${Math.max(row.saved > 0 ? 1.5 : 0, savedRatio * 100)}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-emerald-600 transition-all duration-300"
                        style={{
                          width: `${Math.max(row.mastered > 0 ? 1.5 : 0, masteredRatio * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Stubborn Mistakes Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <h2 className="text-sm font-semibold text-slate-900">頑固錯字與易忘排行</h2>
              </div>
              <span className="font-mono-tabular text-xs text-slate-500">
                共 {stubbornCards.length} 字
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              記錄複習或測驗中曾答錯／遺忘的單字，優先針對這些字彙集中特訓可最快拉升分數。
            </p>

            {stubbornCards.length === 0 ? (
              <div className="py-8 px-4 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs text-slate-500">
                目前沒有遺忘紀錄的頑固單字，繼續維持複習節奏！
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {stubbornCards.slice(0, 5).map((card) => (
                  <li key={card.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedCardId(card.id)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-display-serif text-sm font-bold text-slate-900 truncate">
                          {card.entry.word}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {card.entry.definitions[0]?.meaningZh}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-amber-800 shrink-0">
                        錯 {card.lapses} 次
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {onStartReviewCategory && stubbornCards.length > 0 ? (
            <button
              type="button"
              onClick={() => onStartReviewCategory('__stubborn__')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>開啟頑固錯字集中特訓 ({stubbornCards.length})</span>
            </button>
          ) : null}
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
                  單字卡、標籤分類與複習進度已與雲端即時同步，切換裝置皆可接續複習。
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-slate-600">
                  目前資料儲存在本機瀏覽器。登入 Google 帳號即可跨手機與電腦即時同步單字卡與分類標籤。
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
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜尋單字、中文解釋、筆記或標籤名稱..."
                  className="w-full h-10 pl-9 pr-4 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsBatchMode((v) => !v);
                    setBatchSelectedIds([]);
                    setBatchFeedback(null);
                  }}
                  className={`inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    isBatchMode
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>批次歸類</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsTagManagerOpen(true)}
                  className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <FolderCog className="w-3.5 h-3.5 text-sky-700" />
                  <span>管理標籤</span>
                </button>
              </div>
            </div>

            {/* Status Filter Row */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: '全部狀態' },
                  { id: 'due', label: '待複習' },
                  ...(fallbackCards.length > 0 || filter === 'fallback'
                    ? [{ id: 'fallback' as const, label: `待 AI 升級 (${fallbackCards.length})` }]
                    : []),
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

            {/* Tag Category Filter Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
                  <Tag className="w-3.5 h-3.5 text-sky-700" />
                  <span>分類：</span>
                </span>
                <button
                  type="button"
                  onClick={() => setTagFilter('all')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tagFilter === 'all'
                      ? 'bg-sky-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  全部
                </button>
                <button
                  type="button"
                  onClick={() => setTagFilter('__untagged__')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tagFilter === '__untagged__'
                      ? 'bg-sky-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  未分類 <span className="font-mono-tabular opacity-80">({untaggedCount})</span>
                </button>
                {tagSummaries.map((tag) => (
                  <button
                    key={tag.name}
                    type="button"
                    onClick={() => setTagFilter(tag.name)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      tagFilter === tag.name
                        ? 'bg-sky-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tag.name}{' '}
                    <span className="font-mono-tabular opacity-80">({tag.totalCount})</span>
                  </button>
                ))}
              </div>

              {onStartReviewCategory && tagFilter !== 'all' && filteredDeck.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onStartReviewCategory(tagFilter)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3 h-3" />
                  <span>複習此分類</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Batch Tagging Action Strip */}
          {isBatchMode ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSelectAllVisible}
                    className="font-semibold text-sky-800 hover:underline"
                  >
                    {filteredDeck.length > 0 &&
                    filteredDeck.every((c) => batchSelectedSet.has(c.id))
                      ? '取消全選目前列表'
                      : `全選目前顯示 (${filteredDeck.length})`}
                  </button>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-700 font-mono-tabular">
                    已選取 {batchSelectedIds.length} 張單字卡
                  </span>
                </div>
                {batchSelectedIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setBatchSelectedIds([])}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    清除選取
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <TargetTagPicker
                  value={batchTargetTag}
                  availableTags={availableTagNames}
                  onChange={setBatchTargetTag}
                  label="選擇要套用的標籤"
                />
                <button
                  type="button"
                  disabled={!batchTargetTag.trim() || batchSelectedIds.length === 0}
                  onClick={() => handleApplyBatchTag('add')}
                  className="h-8 px-3 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-45 rounded-md transition-colors whitespace-nowrap"
                >
                  批次加入標籤
                </button>
                <button
                  type="button"
                  disabled={!batchTargetTag.trim() || batchSelectedIds.length === 0}
                  onClick={() => handleApplyBatchTag('remove')}
                  className="h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-45 rounded-md transition-colors whitespace-nowrap"
                >
                  批次移除標籤
                </button>
              </div>

              {batchFeedback ? (
                <p className="text-xs font-medium text-emerald-800">{batchFeedback}</p>
              ) : null}
            </div>
          ) : null}

          {filteredDeck.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              沒有符合目前篩選條件的單字。
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredDeck.map((card) => {
                const isSelected = selectedCard?.id === card.id;
                const due = isCardDue(card, now);
                const cardTags = normalizeTags(card.tags);
                const isBatchChecked = batchSelectedSet.has(card.id);

                return (
                  <li key={card.id} className="flex items-center gap-2">
                    {isBatchMode ? (
                      <button
                        type="button"
                        onClick={() => toggleBatchSelect(card.id)}
                        aria-label={`勾選 ${card.entry.word}`}
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isBatchChecked
                            ? 'bg-sky-700 border-sky-700 text-white'
                            : 'bg-white border-slate-300 hover:border-sky-600'
                        }`}
                      >
                        {isBatchChecked ? <Check className="w-3.5 h-3.5" /> : null}
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => {
                        if (isBatchMode) {
                          toggleBatchSelect(card.id);
                        }
                        setSelectedCardId(card.id);
                      }}
                      className={`flex-1 min-w-0 py-3.5 px-3 rounded-lg flex items-center justify-between gap-4 text-left transition-colors ${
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
                        {cardTags.length > 0 ? (
                          <p className="text-[11px] text-sky-800 truncate mt-0.5">
                            標籤：{cardTags.join(' · ')}
                          </p>
                        ) : null}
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
                          {card.entry.isFallback ? (
                            <span className="text-amber-700 font-medium"> · 基礎版</span>
                          ) : null}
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

              {onUpdateCardTags ? (
                <div className="py-3 border-t border-slate-100">
                  <CardTagEditor
                    tags={normalizeTags(selectedCard.tags)}
                    availableTags={availableTagNames}
                    onChange={(nextTags) => onUpdateCardTags(selectedCard.id, nextTags)}
                    label="分類標籤："
                  />
                </div>
              ) : null}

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
              點選左側任一單字查看詳細資訊、標籤分類與間隔排程。
            </div>
          )}
        </aside>
      </section>

      {/* Tag Manager Modal */}
      {isTagManagerOpen ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="管理單字分類標籤"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display-serif text-lg font-bold text-slate-900">
                  單字分類標籤管理
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  重新命名標籤會自動同步所有單字卡；刪除標籤僅會解除歸類，不會刪除單字本身。
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsTagManagerOpen(false);
                  setEditingTagName(null);
                  setConfirmDeleteTag(null);
                }}
                aria-label="關閉視窗"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div>
                  <span className="font-semibold text-slate-900">未分類單字</span>
                  <span className="text-slate-500 ml-2 font-mono-tabular">
                    共 {untaggedCount} 張
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTagFilter('__untagged__');
                      setIsTagManagerOpen(false);
                    }}
                    className="px-2.5 py-1 font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md"
                  >
                    在單字庫篩選
                  </button>
                  {onStartReviewCategory && untaggedCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsTagManagerOpen(false);
                        onStartReviewCategory('__untagged__');
                      }}
                      className="px-2.5 py-1 font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md"
                    >
                      立即複習
                    </button>
                  ) : null}
                </div>
              </div>

              {tagSummaries.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  目前尚未建立任何分類標籤。您可以在「批次歸類」或單字卡資訊面板新增標籤。
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {tagSummaries.map((tag) => {
                    const isEditing = editingTagName === tag.name;
                    const isConfirmingDelete = confirmDeleteTag === tag.name;

                    return (
                      <li key={tag.name} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={MAX_TAG_LENGTH}
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const clean = normalizeTagName(renameDraft);
                                    if (clean && clean !== tag.name) {
                                      onRenameGlobalTag?.(tag.name, clean);
                                    }
                                    setEditingTagName(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingTagName(null);
                                  }
                                }}
                                autoFocus
                                className="h-8 px-2.5 text-xs text-slate-900 bg-white border border-sky-700 rounded-md focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const clean = normalizeTagName(renameDraft);
                                  if (clean && clean !== tag.name) {
                                    onRenameGlobalTag?.(tag.name, clean);
                                  }
                                  setEditingTagName(null);
                                }}
                                className="h-8 px-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md"
                              >
                                儲存
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTagName(null)}
                                className="text-xs text-slate-500 hover:text-slate-800 px-1"
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <div>
                              <div className="text-sm font-semibold text-slate-900">{tag.name}</div>
                              <div className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                                {tag.totalCount} 張單字 · {tag.dueCount} 張待複習 · {tag.masteredCount} 張已熟記
                              </div>
                            </div>
                          )}
                        </div>

                        {!isEditing ? (
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {isConfirmingDelete ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteGlobalTag?.(tag.name);
                                    setConfirmDeleteTag(null);
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-md"
                                >
                                  確認移除標籤
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTag(null)}
                                  className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                                >
                                  取消
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTagFilter(tag.name);
                                    setIsTagManagerOpen(false);
                                  }}
                                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                                >
                                  篩選
                                </button>
                                {onStartReviewCategory ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsTagManagerOpen(false);
                                      onStartReviewCategory(tag.name);
                                    }}
                                    className="px-2.5 py-1 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md"
                                  >
                                    複習
                                  </button>
                                ) : null}
                                {onRenameGlobalTag ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTagName(tag.name);
                                      setRenameDraft(tag.name);
                                      setConfirmDeleteTag(null);
                                    }}
                                    aria-label={`重新命名標籤 ${tag.name}`}
                                    title="重新命名標籤"
                                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                ) : null}
                                {onDeleteGlobalTag ? (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTag(tag.name)}
                                    aria-label={`移除標籤 ${tag.name}`}
                                    title="從所有單字移除此標籤"
                                    className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-md"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ) : null}
                              </>
                            )}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
        </>
      )}
    </div>
  );
}
