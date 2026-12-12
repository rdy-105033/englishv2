import { BookmarkCheck, BookmarkPlus, Check, FileText, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CeecLevel } from '../data/ceecVocab';
import type { SrsCard } from '../types/vocabulary';
import { findCeecEntry, formatCeecShortLabel, type CeecVocabEntry } from '../utils/ceecIndex';
import { extractDeckTagSummaries, normalizeTagName } from '../utils/tags';
import { TargetTagPicker } from './CardTagEditor';

interface TextVocabExtractorProps {
  deck: SrsCard[];
  onInspectWord: (word: string) => void;
  onBatchAddWords: (
    words: string[],
    initialTags?: string[]
  ) => Promise<{ addedCount: number; failedWords: string[] }>;
}

interface ExtractedVocabItem {
  ceec: CeecVocabEntry;
  count: number;
  matchedForms: string[];
  sampleSentence: string;
}

type LevelFilter = 'all' | 'core46' | 'adv56';

const SAMPLE_PASSAGE = `In recent years, urban planners have increasingly recognized that sustainable development requires a resilient infrastructure. Rather than relying solely on traditional concrete barriers, many coastal cities now integrate natural wetlands to mitigate severe flooding. This innovative approach not only preserves biodiversity but also fosters community well-being. Nevertheless, implementing such ambitious projects often encounters financial constraints and skepticism from local stakeholders, making transparent communication essential for long-term success.`;

function resolveInflectedCeecEntry(rawToken: string): CeecVocabEntry | null {
  const clean = rawToken.trim().toLowerCase().replace(/^[^a-z]+|[^a-z'-]+$/g, '');
  if (clean.length < 3) return null;

  const direct = findCeecEntry(clean);
  if (direct) return direct;

  const candidates: string[] = [];
  if (clean.endsWith('ies') && clean.length > 4) {
    candidates.push(`${clean.slice(0, -3)}y`);
  }
  if (clean.endsWith('ied') && clean.length > 4) {
    candidates.push(`${clean.slice(0, -3)}y`);
  }
  if (clean.endsWith('es') && clean.length > 4) {
    candidates.push(clean.slice(0, -2), clean.slice(0, -1));
  }
  if (clean.endsWith('s') && clean.length > 3) {
    candidates.push(clean.slice(0, -1));
  }
  if (clean.endsWith('ed') && clean.length > 4) {
    candidates.push(clean.slice(0, -2), clean.slice(0, -1));
    if (clean.length > 5 && clean[clean.length - 3] === clean[clean.length - 4]) {
      candidates.push(clean.slice(0, -3));
    }
  }
  if (clean.endsWith('ing') && clean.length > 5) {
    const stem = clean.slice(0, -3);
    candidates.push(stem, `${stem}e`);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      candidates.push(stem.slice(0, -1));
    }
  }
  if (clean.endsWith('ly') && clean.length > 4) {
    const stem = clean.slice(0, -2);
    candidates.push(stem);
    if (stem.endsWith('i')) {
      candidates.push(`${stem.slice(0, -1)}y`);
    }
  }

  for (const c of candidates) {
    const hit = findCeecEntry(c);
    if (hit) return hit;
  }
  return null;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?。\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function TextVocabExtractor({
  deck,
  onInspectWord,
  onBatchAddWords,
}: TextVocabExtractorProps) {
  const [rawText, setRawText] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [hideSaved, setHideSaved] = useState(false);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [targetTag, setTargetTag] = useState('');
  const [isBatchAdding, setIsBatchAdding] = useState(false);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);

  const deckIdSet = useMemo(() => new Set(deck.map((c) => c.id.toLowerCase())), [deck]);
  const availableTags = useMemo(
    () => extractDeckTagSummaries(deck).map((t) => t.name),
    [deck]
  );

  const extractedAll = useMemo<ExtractedVocabItem[]>(() => {
    if (!rawText.trim()) return [];
    const sentences = splitSentences(rawText);
    const map = new Map<string, ExtractedVocabItem>();

    for (const sentence of sentences) {
      const tokens = sentence.match(/[A-Za-z][A-Za-z'-]{1,}/g) ?? [];
      for (const token of tokens) {
        const ceec = resolveInflectedCeecEntry(token);
        if (!ceec) continue;
        const key = ceec.primaryWord.toLowerCase();
        const existing = map.get(key);
        if (existing) {
          existing.count++;
          if (!existing.matchedForms.includes(token.toLowerCase())) {
            existing.matchedForms.push(token.toLowerCase());
          }
        } else {
          map.set(key, {
            ceec,
            count: 1,
            matchedForms: [token.toLowerCase()],
            sampleSentence: sentence.length > 180 ? `${sentence.slice(0, 177)}...` : sentence,
          });
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.ceec.level !== a.ceec.level) return b.ceec.level - a.ceec.level;
      return b.count - a.count;
    });
  }, [rawText]);

  const filteredItems = useMemo(() => {
    return extractedAll.filter((item) => {
      const lvl: CeecLevel = item.ceec.level;
      if (levelFilter === 'core46' && lvl < 4) return false;
      if (levelFilter === 'adv56' && lvl < 5) return false;
      if (hideSaved && deckIdSet.has(item.ceec.primaryWord.toLowerCase())) return false;
      return true;
    });
  }, [deckIdSet, extractedAll, hideSaved, levelFilter]);

  const unsavedFilteredWords = useMemo(
    () =>
      filteredItems
        .map((item) => item.ceec.primaryWord)
        .filter((w) => !deckIdSet.has(w.toLowerCase())),
    [deckIdSet, filteredItems]
  );

  function toggleSelection(word: string) {
    setSelectedWords((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  }

  function handleSelectAllUnsaved() {
    const allSelected =
      unsavedFilteredWords.length > 0 &&
      unsavedFilteredWords.every((w) => selectedWords.includes(w));
    if (allSelected) {
      setSelectedWords((prev) => prev.filter((w) => !unsavedFilteredWords.includes(w)));
    } else {
      setSelectedWords(Array.from(new Set([...selectedWords, ...unsavedFilteredWords])));
    }
  }

  async function handleBatchAdd() {
    if (selectedWords.length === 0 || isBatchAdding) return;
    setIsBatchAdding(true);
    setBatchMessage(null);
    try {
      const cleanTag = normalizeTagName(targetTag);
      const initialTags = cleanTag ? [cleanTag] : undefined;
      const { addedCount, failedWords } = await onBatchAddWords(selectedWords, initialTags);
      setSelectedWords([]);
      const tagSuffix = cleanTag ? `（已歸類至「${cleanTag}」）` : '';
      if (failedWords.length > 0) {
        setBatchMessage(
          `已成功加入 ${addedCount} 個單字卡${tagSuffix}；另有 ${failedWords.join(', ')} 暫時無法解析，可稍後單獨查詢。`
        );
      } else {
        setBatchMessage(`已成功將 ${addedCount} 個單字加入間隔重複複習清單${tagSuffix}！`);
      }
    } finally {
      setIsBatchAdding(false);
    }
  }

  return (
    <div className="mt-5 space-y-5">
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              貼上英文文章、外電或講義單字表，即時對照教育部 3–6 級抓生字
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              純本機詞形還原比對（0ms 完成、免消耗 AI 額度），自動標記已收錄與待學關鍵字
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRawText(SAMPLE_PASSAGE);
                setBatchMessage(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>載入學測閱讀範例</span>
            </button>
            {rawText ? (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setSelectedWords([]);
                  setBatchMessage(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>清除</span>
              </button>
            ) : null}
          </div>
        </div>

        <textarea
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            setBatchMessage(null);
          }}
          rows={5}
          placeholder="在此貼上英文閱讀測驗段落、雜誌文章或考卷單字清單..."
          aria-label="貼上英文文章以擷取生字"
          className="w-full p-3.5 text-sm leading-relaxed text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-700/15"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: 'all', label: '全部 3–6 級' },
                { id: 'core46', label: 'Level 4–6 核心' },
                { id: 'adv56', label: 'Level 5–6 進階' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLevelFilter(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  levelFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hideSaved}
              onChange={(e) => setHideSaved(e.target.checked)}
              className="rounded border-slate-300 text-sky-700 focus:ring-sky-700"
            />
            <span>僅顯示尚未收錄單字</span>
          </label>
        </div>
      </div>

      {rawText.trim() ? (
        <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FileText className="w-4 h-4 text-sky-700" />
                <span>
                  共比對出 {extractedAll.length} 個教育部參考單字（目前顯示 {filteredItems.length} 個）
                </span>
              </div>
              {unsavedFilteredWords.length > 0 ? (
                <button
                  type="button"
                  onClick={handleSelectAllUnsaved}
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  {unsavedFilteredWords.every((w) => selectedWords.includes(w))
                    ? '取消全選未收錄單字'
                    : `全選未收錄單字 (${unsavedFilteredWords.length})`}
                </button>
              ) : null}
            </div>

            {filteredItems.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <TargetTagPicker
                  value={targetTag}
                  availableTags={availableTags}
                  onChange={setTargetTag}
                />
                <button
                  type="button"
                  disabled={selectedWords.length === 0 || isBatchAdding}
                  onClick={handleBatchAdd}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {isBatchAdding ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>正在批次建卡...</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>批次加入單字卡 ({selectedWords.length})</span>
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </div>

          {batchMessage ? (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
              {batchMessage}
            </div>
          ) : null}

          {filteredItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              在目前篩選條件下沒有符合的教育部 3–6 級單字。
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const word = item.ceec.primaryWord;
                const alreadySaved = deckIdSet.has(word.toLowerCase());
                const isChecked = selectedWords.includes(word);
                return (
                  <li key={item.ceec.id} className="py-3 flex items-start gap-3">
                    <button
                      type="button"
                      disabled={alreadySaved}
                      onClick={() => toggleSelection(word)}
                      aria-label={`選取單字 ${word}`}
                      className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        alreadySaved
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : isChecked
                            ? 'bg-sky-700 border-sky-700 text-white'
                            : 'bg-white border-slate-300 hover:border-sky-600'
                      }`}
                    >
                      {alreadySaved || isChecked ? <Check className="w-3.5 h-3.5" /> : null}
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-display-serif text-base font-bold text-slate-900">
                            {word}
                          </span>
                          <span className="font-mono-tabular text-xs text-sky-800 font-semibold">
                            {item.ceec.pos}
                          </span>
                          <span className="text-xs text-slate-500">
                            {formatCeecShortLabel(item.ceec.level)} · 出現 {item.count} 次
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {alreadySaved ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <BookmarkCheck className="w-3.5 h-3.5" />
                              <span>已在單字庫</span>
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => onInspectWord(word)}
                            className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap"
                          >
                            查詢詳細解析
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        原文語境：{item.sampleSentence}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
