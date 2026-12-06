import { CheckCircle2, Download, Layers, RotateCcw, Search, Trash2, Upload, Volume2 } from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { VOCAB_PACKS } from '../data/vocabPacks';
import type { CardStatus, DictionaryEntry, SrsCard } from '../types/vocabulary';
import { speakEnglish } from '../utils/speech';
import {
  formatDueRelative,
  get7DayForecast,
  getStatusLabelZh,
  isCardDue,
} from '../utils/srs';

interface WordbookWorkspaceProps {
  deck: SrsCard[];
  onInspectInDictionary: (entry: DictionaryEntry) => void;
  onDeleteCard: (cardId: string) => void;
  onResetCard: (cardId: string) => void;
  onUpdateNote: (cardId: string, note: string) => void;
  onImportDeck: (cards: SrsCard[]) => void;
  onRestoreStarterPack: () => void;
  onAddVocabPack: (entries: DictionaryEntry[]) => number;
}

type FilterOption = 'all' | 'due' | CardStatus;

export function WordbookWorkspace({
  deck,
  onInspectInDictionary,
  onDeleteCard,
  onResetCard,
  onUpdateNote,
  onImportDeck,
  onRestoreStarterPack,
  onAddVocabPack,
}: WordbookWorkspaceProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(deck[0]?.id ?? null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [packFeedback, setPackFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const deckIdSet = useMemo(() => new Set(deck.map((c) => c.id.toLowerCase())), [deck]);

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
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-slate-900">單字庫備份與詞庫管理</h2>
            <p className="text-xs leading-relaxed text-slate-600">
              學習進度儲存在瀏覽器本機空間，可隨時匯出備份檔案，或在其他裝置匯入接續複習。
            </p>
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
              onClick={onRestoreStarterPack}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>補充學測高頻精選詞彙（不覆蓋現有進度）</span>
            </button>
          </div>
        </div>
      </section>

      {/* Level 3-6 Curated Vocabulary Packs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-700" />
              <span>高中 7000 單字 · Level 3–6 主題詞庫包一鍵匯入</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              依大考中心級數與 108 課綱主題分類，點選即可將尚未收錄的單字加入您的 SRS 複習清單
            </p>
          </div>
          {packFeedback ? (
            <span className="text-xs font-medium text-emerald-700">{packFeedback}</span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {VOCAB_PACKS.map((pack) => {
            const missingCount = pack.entries.filter(
              (e) => !deckIdSet.has(e.word.toLowerCase())
            ).length;
            const allImported = missingCount === 0;
            return (
              <div
                key={pack.id}
                className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/50"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500">
                    {pack.levelLabel} · {pack.topicLabel}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{pack.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{pack.descriptionZh}</p>
                  <div className="text-xs font-mono-tabular text-slate-500 pt-1">
                    收錄：{pack.entries.map((e) => e.word).join(' · ')}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
                  <span className="text-xs text-slate-500 font-mono-tabular">
                    共 {pack.entries.length} 字 ·{' '}
                    {allImported ? '已全數收錄' : `可新增 ${missingCount} 字`}
                  </span>

                  {allImported ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>已全部加入</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const added = onAddVocabPack(pack.entries);
                        setPackFeedback(
                          added > 0
                            ? `已將「${pack.title}」的 ${added} 個新單字加入複習清單。`
                            : `「${pack.title}」中的單字已全數在單字庫內。`
                        );
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      一鍵加入 ({missingCount})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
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
    </div>
  );
}
