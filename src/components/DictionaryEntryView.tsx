import { AlertTriangle, BookmarkCheck, BookmarkPlus, RefreshCw, Sparkles, Volume2 } from 'lucide-react';
import type { DictionaryEntry, SrsCard } from '../types/vocabulary';
import { speakEnglish } from '../utils/speech';
import { formatDueRelative, getStatusLabelZh } from '../utils/srs';
import { normalizeTags } from '../utils/tags';
import { CardTagEditor } from './CardTagEditor';

export type LookupSourceType = 'offline' | 'preloaded' | 'local' | 'shared' | 'ai' | 'fallback';

interface DictionaryEntryViewProps {
  entry: Partial<DictionaryEntry> & { word: string };
  savedCard?: SrsCard;
  availableTags?: string[];
  onAddToDeck: (entry: DictionaryEntry) => void;
  onUpdateCardTags?: (cardId: string, tags: string[]) => void;
  onLookupWord: (word: string, forceRefresh?: boolean) => void;
  isRefreshing?: boolean;
  isStreaming?: boolean;
  lookupSource?: LookupSourceType | null;
}

function highlightTargetWord(sentence: string, word: string) {
  if (!word) return sentence;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(\\b${escaped}[a-z]*\\b)`, 'gi');
  const parts = sentence.split(regex);
  return parts.map((part, idx) =>
    regex.test(part) ? (
      <strong key={idx} className="font-semibold text-sky-800 underline decoration-sky-300 underline-offset-4">
        {part}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

function getSourceLabelText(source?: LookupSourceType | null, isStreaming?: boolean): string | null {
  if (isStreaming) return '串流解析中';
  switch (source) {
    case 'offline':
      return '離線常用字庫 · 0ms';
    case 'preloaded':
      return '預生成離線字庫 · 0ms';
    case 'local':
      return '本機快取 · 0ms';
    case 'shared':
      return '全站共用快取';
    case 'ai':
      return 'AI 即時解析';
    case 'fallback':
      return '開源辭典備援';
    default:
      return null;
  }
}

export function DictionaryEntryView({
  entry,
  savedCard,
  availableTags = [],
  onAddToDeck,
  onUpdateCardTags,
  onLookupWord,
  isRefreshing = false,
  isStreaming = false,
  lookupSource = null,
}: DictionaryEntryViewProps) {
  const definitions = Array.isArray(entry.definitions) ? entry.definitions : [];
  const examples = Array.isArray(entry.examples) ? entry.examples : [];
  const wordFamily = Array.isArray(entry.wordFamily) ? entry.wordFamily : [];
  const synonyms = Array.isArray(entry.synonyms) ? entry.synonyms : [];
  const confusables = Array.isArray(entry.confusables) ? entry.confusables : [];
  const isFallbackEntry = Boolean(entry.isFallback || lookupSource === 'fallback');
  const isCompleteEntry =
    !isStreaming &&
    Boolean(
      entry.word &&
        definitions.length > 0 &&
        (isFallbackEntry || (entry.coreSummaryZh && entry.memoryHook))
    );
  const sourceLabel = getSourceLabelText(lookupSource, isStreaming);

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs">
      {/* Stage 1: Headword Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-2">
            <span>CEFR {entry.cefrLevel || '—'}</span>
            {entry.twHighSchoolLevel ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{entry.twHighSchoolLevel}</span>
              </>
            ) : null}
            {sourceLabel ? (
              <>
                <span aria-hidden="true">·</span>
                <span className={isStreaming ? 'text-sky-700 font-semibold' : 'text-slate-500'}>
                  {sourceLabel}
                </span>
              </>
            ) : null}
            {entry.queryMatchedFrom ? (
              <>
                <span aria-hidden="true">·</span>
                <span>對應查詢：{entry.queryMatchedFrom}</span>
              </>
            ) : null}
            {savedCard ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700 font-semibold">
                  已收錄（{getStatusLabelZh(savedCard.status)} · {formatDueRelative(savedCard.dueAt)}）
                </span>
              </>
            ) : null}
          </div>

          <h2 className="font-display-serif text-3xl md:text-4xl font-bold tracking-tight text-slate-900 break-words">
            {entry.word}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => speakEnglish(entry.word, 'US')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              aria-label={`朗讀 ${entry.word} 美式發音`}
            >
              <Volume2 className="w-3.5 h-3.5 text-sky-700" />
              <span>US</span>
              <span className="font-mono-tabular text-slate-600">{entry.phoneticUS || '...'}</span>
            </button>

            <button
              type="button"
              onClick={() => speakEnglish(entry.word, 'UK')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              aria-label={`朗讀 ${entry.word} 英式發音`}
            >
              <Volume2 className="w-3.5 h-3.5 text-slate-600" />
              <span>UK</span>
              <span className="font-mono-tabular text-slate-600">{entry.phoneticUK || '...'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onLookupWord(entry.word, true)}
            disabled={isRefreshing || isStreaming}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
              isFallbackEntry
                ? 'text-amber-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 font-semibold'
                : 'text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300'
            }`}
            title={isFallbackEntry ? '離峰時點擊升級為完整 AI 中文解析與字根記憶法' : '使用 AI 重新整理此單字解析'}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || isStreaming ? 'animate-spin' : ''}`} />
            <span>{isFallbackEntry ? '升級完整 AI 解析' : '重新 AI 解析'}</span>
          </button>

          {savedCard ? (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap shrink-0">
              <BookmarkCheck className="w-4 h-4 text-emerald-700" />
              <span>已加入複習清單</span>
            </span>
          ) : (
            <button
              type="button"
              disabled={!isCompleteEntry}
              onClick={() => {
                if (isCompleteEntry) {
                  onAddToDeck(entry as DictionaryEntry);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>{isStreaming ? '解析完成可加入' : '加入 SRS 單字卡'}</span>
            </button>
          )}
        </div>
      </div>

      {isFallbackEntry && !isStreaming ? (
        <div
          role="status"
          className="mt-5 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed space-y-0.5">
              <div className="font-semibold">
                目前為開源辭典備援模式（{entry.fallbackProvider || 'Open Dictionary'}）
              </div>
              <p className="text-amber-800">
                因 AI 服務尖峰忙碌或暫時無法連線，已自動改由免金鑰開源辭典載入音標、詞性、釋義與例句，並結合教育部詞彙分級；您仍可先加入單字卡，待離峰時點「升級完整 AI 解析」補齊繁中詳解。
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => onLookupWord(entry.word, true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>升級完整 AI 解析</span>
          </button>
        </div>
      ) : null}

      {savedCard && onUpdateCardTags ? (
        <div className="py-3.5 border-b border-slate-200">
          <CardTagEditor
            tags={normalizeTags(savedCard.tags)}
            availableTags={availableTags}
            onChange={(nextTags) => onUpdateCardTags(savedCard.id, nextTags)}
            label="單字卡分類標籤："
          />
        </div>
      ) : null}

      {/* Stage 1: Core Summary */}
      <div className="py-5 border-b border-slate-200">
        <h3 className="text-xs font-semibold tracking-wide text-slate-500 mb-1.5">
          {isFallbackEntry ? '備援查詢摘要' : '核心語意總覽'}
        </h3>
        {entry.coreSummaryZh ? (
          <p className="text-base leading-relaxed text-slate-800 max-w-prose">{entry.coreSummaryZh}</p>
        ) : (
          <div className="h-5 w-3/4 bg-slate-100 rounded animate-pulse" />
        )}
      </div>

      {/* Stage 1: Definitions & Collocations */}
      <section className="py-6 border-b border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">詞義解析與大考搭配詞</h3>
        {definitions.length > 0 ? (
          <div className="space-y-6">
            {definitions.map((def, idx) => (
              <div key={`${def.partOfSpeech}-${idx}`} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono-tabular text-xs font-semibold text-sky-800">
                    {def.partOfSpeech}
                  </span>
                  <p className="text-base font-semibold text-slate-900">{def.meaningZh}</p>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 max-w-prose">{def.nuanceNote}</p>
                {def.collocations && def.collocations.length > 0 ? (
                  <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-700">
                    <span className="text-xs font-semibold text-slate-500 self-center">常用搭配：</span>
                    {def.collocations.map((col, cIdx) => (
                      <span key={cIdx} className="text-slate-700">
                        {col}
                        {cIdx < def.collocations.length - 1 ? (
                          <span className="ml-4 text-slate-300" aria-hidden="true">
                            /
                          </span>
                        ) : null}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3 animate-pulse">
            <div className="h-5 w-1/2 bg-slate-100 rounded" />
            <div className="h-4 w-5/6 bg-slate-100 rounded" />
          </div>
        )}
      </section>

      {/* Stage 2: Memory Hook */}
      <section className="py-6 border-b border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">字根字首與記憶聯想</h3>
        {entry.memoryHook ? (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="font-mono-tabular text-xs md:text-sm font-medium text-sky-900 break-words">
              {entry.memoryHook.rootsAndAffixes}
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{entry.memoryHook.mnemonicZh}</p>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 animate-pulse">
            <div className="h-4 w-2/3 bg-slate-200 rounded" />
            <div className="h-4 w-5/6 bg-slate-100 rounded" />
          </div>
        )}
      </section>

      {/* Stage 2: Contextual Examples */}
      <section className="py-6 border-b border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">
          {isFallbackEntry ? '開源辭典真實例句' : 'AI 精選學測語境例句'}
        </h3>
        {examples.length > 0 ? (
          <ol className="space-y-5">
            {examples.map((ex, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono-tabular text-xs font-medium text-slate-400 mt-1 shrink-0">
                  0{idx + 1}.
                </span>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base leading-relaxed text-slate-900">
                      {highlightTargetWord(ex.english, entry.word)}
                    </p>
                    <button
                      type="button"
                      onClick={() => speakEnglish(ex.english, 'US')}
                      className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-slate-100 rounded-md transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                      aria-label={`朗讀例句 ${idx + 1}`}
                      title="朗讀例句"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">{ex.chinese}</p>
                  <p className="text-xs text-slate-500">語境分類 · {ex.contextTag}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : isStreaming ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-14 w-full bg-slate-100 rounded-lg" />
            <div className="h-14 w-full bg-slate-100 rounded-lg" />
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            {isFallbackEntry
              ? '此備援詞條暫無提供例句，離峰後點「升級完整 AI 解析」可生成學測例句。'
              : '暫無例句。'}
          </p>
        )}
      </section>

      {/* Stage 2: Word Family, Synonyms, Confusables */}
      <section className="py-6 border-b border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">衍生詞族與同義替換</h3>
          {wordFamily.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {wordFamily.map((item, idx) => (
                <li key={idx} className="flex items-baseline gap-2.5">
                  <button
                    type="button"
                    onClick={() => onLookupWord(item.word)}
                    className="font-semibold text-sky-800 hover:underline text-left"
                  >
                    {item.word}
                  </button>
                  <span className="font-mono-tabular text-xs text-slate-500">{item.partOfSpeech}</span>
                  <span className="text-slate-700">{item.meaningZh}</span>
                </li>
              ))}
            </ul>
          ) : isStreaming ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 w-2/3 bg-slate-100 rounded" />
              <div className="h-4 w-1/2 bg-slate-100 rounded" />
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {isFallbackEntry
                ? '備援模式暫未提供衍生詞族，離峰後點「升級完整 AI 解析」即可補全。'
                : '暫無常見詞族變化。'}
            </p>
          )}

          {synonyms.length > 0 ? (
            <div className="pt-2">
              <div className="text-xs font-semibold text-slate-500 mb-2">同義字（點擊可直接查詢）</div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                {synonyms.map((syn, idx) => (
                  <button
                    key={syn}
                    type="button"
                    onClick={() => onLookupWord(syn)}
                    className="text-sky-700 hover:text-sky-900 hover:underline font-medium"
                  >
                    {syn}
                    {idx < synonyms.length - 1 ? (
                      <span className="ml-3 text-slate-300 no-underline" aria-hidden="true">
                        ·
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">易混淆字辨析</h3>
          {confusables.length > 0 ? (
            <ul className="space-y-3 text-sm">
              {confusables.map((conf, idx) => (
                <li key={idx} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onLookupWord(conf.word)}
                    className="font-semibold text-slate-900 hover:text-sky-700 hover:underline"
                  >
                    vs. {conf.word}
                  </button>
                  <p className="text-slate-600 leading-relaxed">{conf.differenceZh}</p>
                </li>
              ))}
            </ul>
          ) : isStreaming ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 w-1/2 bg-slate-100 rounded" />
              <div className="h-4 w-5/6 bg-slate-100 rounded" />
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {isFallbackEntry
                ? '備援模式暫未提供易混淆字辨析，離峰後點「升級完整 AI 解析」即可補全。'
                : '此單字拼寫辨識度高，較無常見混淆字。'}
            </p>
          )}
        </div>
      </section>

      {/* Stage 2: Exam Tip */}
      <section className="pt-6">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <h3 className="text-xs font-semibold text-slate-600 mb-1">大考高頻考點與寫作建議</h3>
          {entry.examTipZh ? (
            <p className="text-sm leading-relaxed text-slate-800">{entry.examTipZh}</p>
          ) : (
            <div className="h-4 w-5/6 bg-slate-200 rounded animate-pulse mt-1" />
          )}
        </div>
      </section>
    </article>
  );
}
