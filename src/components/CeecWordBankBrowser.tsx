import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dice5,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CeecLevel } from '../data/ceecVocab';
import { CEEC_TOPIC_PACKS } from '../data/vocabPacks';
import type { SrsCard } from '../types/vocabulary';
import {
  CEEC_LEVEL_COUNTS,
  CEEC_VOCAB_LIST,
  filterCeecVocab,
  isCeecEntryInDeck,
  pickRandomCeecWords,
  type CeecPosCategory,
  type CeecVocabEntry,
} from '../utils/ceecIndex';
import { speakEnglish } from '../utils/speech';
import { getStatusLabelZh } from '../utils/srs';
import { normalizeTagName } from '../utils/tags';
import { TargetTagPicker } from './CardTagEditor';

interface CeecWordBankBrowserProps {
  deck: SrsCard[];
  availableTags?: string[];
  onLookupWord: (word: string) => void;
  onBatchAddWords: (
    words: string[],
    initialTags?: string[]
  ) => Promise<{ addedCount: number; failedWords: string[] }>;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const PAGE_SIZE = 60;

const LEVEL_META: { level: CeecLevel; title: string; subtitle: string }[] = [
  { level: 3, title: '第 3 級', subtitle: '基礎進階核心' },
  { level: 4, title: '第 4 級', subtitle: '學測核心詞彙' },
  { level: 5, title: '第 5 級', subtitle: '學測高頻進階' },
  { level: 6, title: '第 6 級', subtitle: '分科與頂標進階' },
];

export function CeecWordBankBrowser({
  deck,
  availableTags = [],
  onLookupWord,
  onBatchAddWords,
}: CeecWordBankBrowserProps) {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<CeecLevel | 'all'>('all');
  const [letterFilter, setLetterFilter] = useState<string | 'all'>('all');
  const [posFilter, setPosFilter] = useState<CeecPosCategory>('all');
  const [deckStatusFilter, setDeckStatusFilter] = useState<'all' | 'saved' | 'unsaved'>('all');
  const [page, setPage] = useState(1);

  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [batchTargetTag, setBatchTargetTag] = useState('');
  const [isBatchAdding, setIsBatchAdding] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);

  // Daily Random Draw state
  const [drawLevel, setDrawLevel] = useState<CeecLevel | 'all'>(4);
  const [drawCount, setDrawCount] = useState<number>(5);
  const [drawnWords, setDrawnWords] = useState<CeecVocabEntry[]>(() =>
    pickRandomCeecWords({ level: 4, count: 5 })
  );
  const [isAddingDrawn, setIsAddingDrawn] = useState(false);
  const [drawFeedback, setDrawFeedback] = useState<string | null>(null);
  const [addingPackId, setAddingPackId] = useState<string | null>(null);
  const [packFeedback, setPackFeedback] = useState<string | null>(null);

  const deckMap = useMemo(() => {
    const map = new Map<string, SrsCard>();
    for (const c of deck) {
      map.set(c.id.toLowerCase(), c);
    }
    return map;
  }, [deck]);

  const deckIdSet = useMemo(() => new Set(deckMap.keys()), [deckMap]);

  const levelSavedCounts = useMemo(() => {
    const counts: Record<CeecLevel, number> = { 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const entry of CEEC_VOCAB_LIST) {
      if (isCeecEntryInDeck(entry, deckIdSet)) {
        counts[entry.level]++;
      }
    }
    return counts;
  }, [deckIdSet]);

  const filteredEntries = useMemo(
    () =>
      filterCeecVocab({
        query,
        level: levelFilter,
        letter: letterFilter,
        pos: posFilter,
        deckStatus: deckStatusFilter,
        deckIdSet,
      }),
    [query, levelFilter, letterFilter, posFilter, deckStatusFilter, deckIdSet]
  );

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedEntries = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEntries.slice(start, start + PAGE_SIZE);
  }, [filteredEntries, safePage]);

  function findSavedCardForEntry(entry: CeecVocabEntry): SrsCard | undefined {
    const primary = deckMap.get(entry.primaryWord.toLowerCase());
    if (primary) return primary;
    for (const variant of entry.variants) {
      const hit = deckMap.get(variant);
      if (hit) return hit;
    }
    return undefined;
  }

  function handleFilterResetPage(updater: () => void) {
    updater();
    setPage(1);
  }

  function toggleSelectWord(word: string) {
    setSelectedWords((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  }

  async function handleBatchAddSelected() {
    if (selectedWords.length === 0 || isBatchAdding) return;
    setIsBatchAdding(true);
    setBatchFeedback(null);
    try {
      const targets = selectedWords.slice(0, 15);
      const cleanTag = normalizeTagName(batchTargetTag);
      const { addedCount, failedWords } = await onBatchAddWords(
        targets,
        cleanTag ? [cleanTag] : undefined
      );
      setSelectedWords([]);
      const tagSuffix = cleanTag ? `（歸類至「${cleanTag}」）` : '';
      if (addedCount > 0 && failedWords.length === 0) {
        setBatchFeedback(`已完成 AI 解析並將 ${addedCount} 個單字加入您的 SRS 複習清單${tagSuffix}。`);
      } else if (addedCount > 0) {
        setBatchFeedback(
          `已加入 ${addedCount} 個單字${tagSuffix}；${failedWords.join('、')} 暫時無法解析。`
        );
      } else {
        setBatchFeedback('所選單字已全數收錄於單字庫內，或暫時無法連線 AI 服務。');
      }
    } finally {
      setIsBatchAdding(false);
    }
  }

  function handleRedraw(nextLevel: CeecLevel | 'all' = drawLevel, nextCount: number = drawCount) {
    setDrawFeedback(null);
    setDrawnWords(
      pickRandomCeecWords({
        level: nextLevel,
        count: nextCount,
        excludeSet: deckIdSet,
      })
    );
  }

  async function handleAddDrawnWords() {
    if (drawnWords.length === 0 || isAddingDrawn) return;
    setIsAddingDrawn(true);
    setDrawFeedback(null);
    try {
      const targets = drawnWords
        .filter((e) => !isCeecEntryInDeck(e, deckIdSet))
        .map((e) => e.primaryWord);

      if (targets.length === 0) {
        setDrawFeedback('這組隨機單字已全部在您的單字庫中，請按「換一組」抽取其他新字。');
        return;
      }

      const { addedCount, failedWords } = await onBatchAddWords(targets);
      if (addedCount > 0 && failedWords.length === 0) {
        setDrawFeedback(`已抽取並完成 AI 解析，成功將 ${addedCount} 個新單字排入今日 SRS 複習！`);
      } else if (addedCount > 0) {
        setDrawFeedback(`已加入 ${addedCount} 個單字；${failedWords.join('、')} 暫時無法解析。`);
      } else {
        setDrawFeedback('暫時無法完成 AI 解析，請稍後再試。');
      }
    } finally {
      setIsAddingDrawn(false);
    }
  }

  async function handleAddTopicPack(
    packId: string,
    packTitle: string,
    topicLabel: string,
    words: string[]
  ) {
    if (addingPackId) return;
    const missing = words.filter((w) => !deckIdSet.has(w.toLowerCase()));
    if (missing.length === 0) return;

    setAddingPackId(packId);
    setPackFeedback(null);
    try {
      const cleanTag = normalizeTagName(topicLabel);
      const { addedCount, failedWords } = await onBatchAddWords(
        missing,
        cleanTag ? [cleanTag] : undefined
      );
      const tagSuffix = cleanTag ? `並自動標記為「${cleanTag}」` : '';
      if (addedCount > 0 && failedWords.length === 0) {
        setPackFeedback(`已將「${packTitle}」的 ${addedCount} 個官方單字加入您的 SRS 複習清單${tagSuffix}。`);
      } else if (addedCount > 0) {
        setPackFeedback(
          `已加入 ${addedCount} 個單字${tagSuffix}；${failedWords.join('、')} 暫時無法解析。`
        );
      } else {
        setPackFeedback('暫時無法完成 AI 解析，請稍後再試。');
      }
    } finally {
      setAddingPackId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* MOE Level 3-6 Mastery Overview Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {LEVEL_META.map((meta) => {
          const total = CEEC_LEVEL_COUNTS[meta.level];
          const saved = levelSavedCounts[meta.level];
          const pct = Math.min(100, Math.round((saved / total) * 100));
          const isActive = levelFilter === meta.level;
          return (
            <button
              key={meta.level}
              type="button"
              onClick={() =>
                handleFilterResetPage(() =>
                  setLevelFilter(isActive ? 'all' : meta.level)
                )
              }
              className={`text-left bg-white border rounded-xl p-5 transition-colors ${
                isActive
                  ? 'border-sky-700 ring-2 ring-sky-700/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">{meta.title}</span>
                <span className="text-xs text-slate-500">{meta.subtitle}</span>
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-2">
                {saved}
                <span className="text-sm font-normal text-slate-400"> / {total}</span>
              </div>
              <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-700 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </section>

      {/* Daily Random Draw from MOE 3-6 */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Dice5 className="w-4 h-4 text-sky-700" />
              <span>教育部 3–6 級每日隨機抽詞學習</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              系統自動避開您已收錄的單字，每日抽取指定級數的新詞並由 AI 生成記憶卡加入排程
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={drawLevel}
              onChange={(e) => {
                const val = e.target.value === 'all' ? 'all' : (Number(e.target.value) as CeecLevel);
                setDrawLevel(val);
                handleRedraw(val, drawCount);
              }}
              aria-label="選擇抽詞級數"
              className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
            >
              <option value="all">3–6 級混合抽取</option>
              <option value={3}>第 3 級（基礎進階）</option>
              <option value={4}>第 4 級（學測核心）</option>
              <option value={5}>第 5 級（學測高頻）</option>
              <option value={6}>第 6 級（分科進階）</option>
            </select>

            <select
              value={drawCount}
              onChange={(e) => {
                const nextCount = Number(e.target.value);
                setDrawCount(nextCount);
                handleRedraw(drawLevel, nextCount);
              }}
              aria-label="選擇抽詞數量"
              className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
            >
              <option value={3}>每次 3 字</option>
              <option value={5}>每次 5 字</option>
              <option value={8}>每次 8 字</option>
            </select>

            <button
              type="button"
              onClick={() => handleRedraw()}
              className="h-9 px-3.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              換一組抽樣
            </button>

            <button
              type="button"
              onClick={handleAddDrawnWords}
              disabled={isAddingDrawn}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {isAddingDrawn ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>AI 建卡中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>一鍵 AI 解析加入 SRS</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {drawnWords.map((item) => {
            const saved = findSavedCardForEntry(item);
            return (
              <div
                key={item.id}
                className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/60 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display-serif text-base font-bold text-slate-900 truncate">
                      {item.displayWord}
                    </div>
                    <div className="text-xs text-slate-500 font-mono-tabular">
                      {item.pos} · 第 {item.level} 級
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(item.primaryWord, 'US')}
                    className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-white rounded-md transition-colors shrink-0"
                    aria-label={`發音 ${item.primaryWord}`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                  {saved ? (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      已收錄 ({getStatusLabelZh(saved.status)})
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">待收錄</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onLookupWord(item.primaryWord)}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-900 hover:underline"
                  >
                    AI 查字
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {drawFeedback ? (
          <p className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3.5 py-2.5">
            {drawFeedback}
          </p>
        ) : null}
      </section>

      {/* Curated 108 Curriculum Packs (Aligned with Official 3-6 PDF) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-700" />
              <span>108 課綱主題詞彙速選包（皆對應教育部 3–6 級官方字庫）</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              從官方 4,008 字庫整理高頻主題組合，點選單字可單獨查閱，或一鍵批次加入複習清單
            </p>
          </div>
          {packFeedback ? (
            <span className="text-xs font-medium text-emerald-700">{packFeedback}</span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CEEC_TOPIC_PACKS.map((pack) => {
            const missingWords = pack.items
              .map((item) => item.word)
              .filter((w) => !deckIdSet.has(w.toLowerCase()));
            const allImported = missingWords.length === 0;
            const isThisPackLoading = addingPackId === pack.id;

            return (
              <div
                key={pack.id}
                className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/50"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500">
                    {pack.levelRangeLabel} · {pack.topicLabel}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{pack.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{pack.descriptionZh}</p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-xs">
                    {pack.items.map((item, idx) => (
                      <button
                        key={item.word}
                        type="button"
                        onClick={() => onLookupWord(item.word)}
                        className="font-mono-tabular text-sky-800 hover:underline"
                      >
                        {item.word} (L{item.level})
                        {idx < pack.items.length - 1 ? (
                          <span className="text-slate-300 ml-2" aria-hidden="true">
                            ·
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
                  <span className="text-xs text-slate-500 font-mono-tabular">
                    共 {pack.items.length} 字 ·{' '}
                    {allImported ? '已全數收錄' : `可新增 ${missingWords.length} 字`}
                  </span>

                  {allImported ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>已全部加入</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(addingPackId)}
                      onClick={() =>
                        handleAddTopicPack(
                          pack.id,
                          pack.title,
                          pack.topicLabel,
                          pack.items.map((i) => i.word)
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isThisPackLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>AI 建卡中...</span>
                        </>
                      ) : (
                        <span>一鍵加入 ({missingWords.length})</span>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Official Full Word Bank Browser */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-700" />
              <span>教育部 111 學年度高中英文參考詞彙表（第 3–6 級完整字庫）</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              收錄官方第 3 級至第 6 級共{' '}
              <span className="font-mono-tabular">{CEEC_LEVEL_COUNTS.total}</span> 個單字條目；點擊可即時呼叫 AI 生成例句與字根記憶法，或勾選批次加入複習
            </p>
          </div>

          <div className="text-xs font-mono-tabular text-slate-500">
            符合條件：{filteredEntries.length} 字
          </div>
        </div>

        {/* Search & Attribute Filters */}
        <div className="space-y-3">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleFilterResetPage(() => setQuery(e.target.value))}
                placeholder="輸入英文單字或字首搜尋官方字庫，例如：abundant、acknowledge..."
                className="w-full h-10 pl-9 pr-4 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={levelFilter}
                onChange={(e) =>
                  handleFilterResetPage(() =>
                    setLevelFilter(
                      e.target.value === 'all' ? 'all' : (Number(e.target.value) as CeecLevel)
                    )
                  )
                }
                aria-label="依級數篩選"
                className="h-10 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
              >
                <option value="all">全部級數 (3–6 級)</option>
                <option value={3}>第 3 級 ({CEEC_LEVEL_COUNTS[3]})</option>
                <option value={4}>第 4 級 ({CEEC_LEVEL_COUNTS[4]})</option>
                <option value={5}>第 5 級 ({CEEC_LEVEL_COUNTS[5]})</option>
                <option value={6}>第 6 級 ({CEEC_LEVEL_COUNTS[6]})</option>
              </select>

              <select
                value={posFilter}
                onChange={(e) =>
                  handleFilterResetPage(() => setPosFilter(e.target.value as CeecPosCategory))
                }
                aria-label="依詞性篩選"
                className="h-10 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
              >
                <option value="all">全部詞性</option>
                <option value="n.">n. 名詞</option>
                <option value="v.">v. 動詞</option>
                <option value="adj.">adj. 形容詞</option>
                <option value="adv.">adv. 副詞</option>
                <option value="other">prep./conj. 其他</option>
              </select>

              <select
                value={deckStatusFilter}
                onChange={(e) =>
                  handleFilterResetPage(() =>
                    setDeckStatusFilter(e.target.value as 'all' | 'saved' | 'unsaved')
                  )
                }
                aria-label="依收錄狀態篩選"
                className="h-10 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
              >
                <option value="all">全部狀態</option>
                <option value="unsaved">尚未收錄</option>
                <option value="saved">已收錄</option>
              </select>
            </div>
          </div>

          {/* A-Z Letter Jump Bar */}
          <div className="flex flex-wrap items-center gap-1 pt-1">
            <button
              type="button"
              onClick={() => handleFilterResetPage(() => setLetterFilter('all'))}
              className={`px-2 py-1 text-xs font-semibold rounded transition-colors ${
                letterFilter === 'all'
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              全部
            </button>
            {LETTERS.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() =>
                  handleFilterResetPage(() =>
                    setLetterFilter(letterFilter === letter ? 'all' : letter)
                  )
                }
                className={`w-7 py-1 text-xs font-mono-tabular font-semibold rounded transition-colors ${
                  letterFilter === letter
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>

        {/* Batch Selection Action Strip */}
        {(selectedWords.length > 0 || batchFeedback) && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-700">
              {selectedWords.length > 0 ? (
                <span>
                  已勾選{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {selectedWords.length}
                  </strong>{' '}
                  個單字（每次批次最多 AI 解析 15 字）：{' '}
                  <span className="text-slate-500">
                    {selectedWords.slice(0, 6).join(' · ')}
                    {selectedWords.length > 6 ? ' ...' : ''}
                  </span>
                </span>
              ) : (
                <span className="text-sky-800 font-medium">{batchFeedback}</span>
              )}
            </div>

            {selectedWords.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <TargetTagPicker
                  value={batchTargetTag}
                  availableTags={availableTags}
                  onChange={setBatchTargetTag}
                />
                <button
                  type="button"
                  onClick={() => setSelectedWords([])}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  清空
                </button>
                <button
                  type="button"
                  onClick={handleBatchAddSelected}
                  disabled={isBatchAdding}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {isBatchAdding ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>AI 解析建卡中...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>批次加入 SRS 單字卡</span>
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </div>
        )}

        {/* Word Grid */}
        {pagedEntries.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            沒有符合目前篩選條件的官方單字，請調整級數或字母篩選。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pagedEntries.map((entry) => {
              const savedCard = findSavedCardForEntry(entry);
              const isSelected = selectedWords.includes(entry.primaryWord);

              return (
                <div
                  key={entry.id}
                  className={`border rounded-lg p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    savedCard
                      ? 'bg-emerald-50/30 border-emerald-200/80'
                      : isSelected
                      ? 'bg-sky-50/70 border-sky-300'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {savedCard ? (
                      <span
                        className="mt-0.5 w-4 h-4 rounded bg-emerald-600 text-white inline-flex items-center justify-center shrink-0"
                        title="已收錄於 SRS 單字卡"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleSelectWord(entry.primaryWord)}
                        aria-label={`選取 ${entry.displayWord}`}
                        className={`mt-0.5 w-4 h-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-sky-700 border-sky-700 text-white'
                            : 'bg-white border-slate-300 hover:border-sky-600'
                        }`}
                      >
                        {isSelected ? <Check className="w-3 h-3" /> : null}
                      </button>
                    )}

                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onLookupWord(entry.primaryWord)}
                        className="font-display-serif text-base font-bold text-slate-900 hover:text-sky-700 text-left truncate block max-w-full"
                      >
                        {entry.displayWord}
                      </button>
                      <div className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                        {entry.pos} · 第 {entry.level} 級
                        {savedCard ? (
                          <span className="text-emerald-700 font-sans ml-1.5">
                            · {getStatusLabelZh(savedCard.status)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(entry.primaryWord, 'US')}
                      className="p-1.5 text-slate-400 hover:text-sky-700 rounded-md transition-colors"
                      aria-label={`朗讀 ${entry.primaryWord}`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onLookupWord(entry.primaryWord)}
                      className="px-2.5 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-50 rounded-md transition-colors whitespace-nowrap"
                    >
                      AI 解析
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 ? (
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs text-slate-600">
            <span className="font-mono-tabular">
              第 {safePage} / {totalPages} 頁（共 {filteredEntries.length} 字）
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一頁</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <span>下一頁</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
