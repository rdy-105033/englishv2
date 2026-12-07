import { CheckCircle2, Eye, Headphones, HelpCircle, RotateCcw, Volume2, Tag, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { ReviewRating, SrsCard } from '../types/vocabulary';
import { speakEnglish } from '../utils/speech';
import { formatDueRelative, getStatusLabelZh, isCardDue, previewRatingIntervals } from '../utils/srs';

interface SrsReviewWorkspaceProps {
  deck: SrsCard[];
  onRateCard: (cardId: string, rating: ReviewRating) => void;
  onUpdateNote: (cardId: string, note: string) => void;
  onUpdateCardTags?: (cardId: string, tags: string[]) => void;
  onBackToLookup: () => void;
}

type ReviewMode = 'flashcard' | 'cloze' | 'dictation';
type ReviewCategoryScope = 'all' | string;

function maskWordInSentence(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}[a-z]*\\b`, 'gi');
  return sentence.replace(regex, '________');
}

export function SrsReviewWorkspace({
  deck,
  onRateCard,
  onUpdateNote,
  onUpdateCardTags,
  onBackToLookup,
}: SrsReviewWorkspaceProps) {
  const [mode, setMode] = useState<ReviewMode>('flashcard');
  const [selectedCategory, setSelectedCategory] = useState<ReviewCategoryScope>('all');
  const [practiceAllEarly, setPracticeAllEarly] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [clozeInput, setClozeInput] = useState('');
  const [clozeChecked, setClozeChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showDictationMeaning, setShowDictationMeaning] = useState(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);
  const [earlyReviewedIds, setEarlyReviewedIds] = useState<string[]>([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  // Extract all distinct user-defined tags across the deck
  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const card of deck) {
      if (Array.isArray(card.tags)) {
        for (const t of card.tags) {
          const trimmed = t.trim();
          if (trimmed) set.add(trimmed);
        }
      }
    }
    return Array.from(set).sort();
  }, [deck]);

  const dueQueue = useMemo(() => {
    const now = Date.now();
    const scopeFiltered = deck.filter((c) => {
      if (selectedCategory === 'all') return true;
      return Array.isArray(c.tags) && c.tags.includes(selectedCategory);
    });

    const due = scopeFiltered
      .filter((c) => isCardDue(c, now))
      .sort((a, b) => a.dueAt - b.dueAt);
    if (due.length > 0 || !practiceAllEarly) {
      return due;
    }
    return scopeFiltered
      .filter((c) => !earlyReviewedIds.includes(c.id))
      .sort((a, b) => a.dueAt - b.dueAt);
  }, [deck, selectedCategory, practiceAllEarly, earlyReviewedIds]);

  const currentCard = dueQueue[0] ?? null;

  useEffect(() => {
    setIsRevealed(false);
    setShowHint(false);
    setShowDictationMeaning(false);
    setClozeInput('');
    setClozeChecked('idle');
    setNoteDraft(currentCard?.personalNote ?? '');
    setShowTagInput(false);
    setNewTagInput('');
  }, [currentCard?.id]);

  const handleRate = useCallback(
    (rating: ReviewRating) => {
      if (!currentCard) return;
      if (practiceAllEarly) {
        setEarlyReviewedIds((prev) => [...prev, currentCard.id]);
      }
      onRateCard(currentCard.id, rating);
      setSessionReviewedCount((c) => c + 1);
      setIsRevealed(false);
      setShowHint(false);
      setShowDictationMeaning(false);
      setClozeInput('');
      setClozeChecked('idle');
    },
    [currentCard, onRateCard, practiceAllEarly]
  );

  // Keyboard shortcuts for fast review flow
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!currentCard) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (isTyping) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!isRevealed) {
          setIsRevealed(true);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        const sentence = currentCard.entry.examples[0]?.english;
        if (mode === 'dictation' && sentence) {
          speakEnglish(sentence, 'US', 0.96);
        } else {
          speakEnglish(currentCard.entry.word, 'US');
        }
      } else if (isRevealed) {
        if (e.key === '1') handleRate(1);
        if (e.key === '2') handleRate(2);
        if (e.key === '3') handleRate(3);
        if (e.key === '4') handleRate(4);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, handleRate, isRevealed, mode]);

  function handleClozeSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentCard) return;
    const guess = clozeInput.trim().toLowerCase();
    const answer = currentCard.entry.word.trim().toLowerCase();
    setClozeChecked(guess === answer ? 'correct' : 'wrong');
    setIsRevealed(true);
  }

  function handleAddTag(tagText: string) {
    if (!currentCard || !onUpdateCardTags) return;
    const clean = tagText.trim();
    if (!clean) return;
    const existing = Array.isArray(currentCard.tags) ? currentCard.tags : [];
    if (existing.includes(clean)) return;
    const nextTags = [...existing, clean];
    onUpdateCardTags(currentCard.id, nextTags);
    setNewTagInput('');
    setShowTagInput(false);
  }

  function handleRemoveTag(tagToRemove: string) {
    if (!currentCard || !onUpdateCardTags) return;
    const existing = Array.isArray(currentCard.tags) ? currentCard.tags : [];
    const nextTags = existing.filter((t) => t !== tagToRemove);
    onUpdateCardTags(currentCard.id, nextTags);
  }

  const totalRemaining = dueQueue.length;
  const totalInRun = sessionReviewedCount + totalRemaining;
  const progressPct = totalInRun > 0 ? Math.round((sessionReviewedCount / totalInRun) * 100) : 100;

  if (deck.length === 0) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h1 className="font-display-serif text-2xl font-bold text-slate-900">單字庫目前是空的</h1>
        <p className="text-sm text-slate-600">
          先到「AI 查單字」查詢並將單字加入單字卡，就能在這裡開始 SM-2 間隔重複訓練。
        </p>
        <button
          type="button"
          onClick={onBackToLookup}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
        >
          前往 AI 查單字
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Category Filter & Study Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
            複習分類：
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setEarlyReviewedIds([]);
              setPracticeAllEarly(false);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-sky-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            全部單字 ({deck.filter((c) => isCardDue(c)).length} 待複習)
          </button>

          {availableTags.map((tag) => {
            const dueTagCount = deck.filter(
              (c) => isCardDue(c) && Array.isArray(c.tags) && c.tags.includes(tag)
            ).length;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setSelectedCategory(tag);
                  setEarlyReviewedIds([]);
                  setPracticeAllEarly(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === tag
                    ? 'bg-sky-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tag} ({dueTagCount})
              </button>
            );
          })}
        </div>

        {/* Mode Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMode('flashcard')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'flashcard'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            翻卡
          </button>
          <button
            type="button"
            onClick={() => setMode('cloze')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'cloze'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            拼寫
          </button>
          <button
            type="button"
            onClick={() => setMode('dictation')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'dictation'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>聽寫</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1 px-1">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            目前分類：{selectedCategory === 'all' ? '全部單字' : selectedCategory}
          </span>
          <span className="font-mono-tabular">
            剩餘 {totalRemaining} 張（已完成 {sessionReviewedCount}）
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-700 transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      {!currentCard ? (
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 md:p-10 text-center space-y-6 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display-serif text-2xl md:text-3xl font-bold text-slate-900">
              {selectedCategory === 'all' ? '今日到期單字已全部複習完成' : `「${selectedCategory}」分類到期單字已複習完畢`}
            </h1>
            <p className="text-sm md:text-base text-slate-600">
              本次共完成 <span className="font-mono-tabular font-semibold text-slate-900">{sessionReviewedCount}</span> 次記憶提取。
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToLookup}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              查詢更多新單字
            </button>
            <button
              type="button"
              onClick={() => {
                setEarlyReviewedIds([]);
                setPracticeAllEarly(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>提前預習目前分類全單字</span>
            </button>
          </div>
        </div>
      ) : (
        (() => {
          const intervals = previewRatingIntervals(currentCard);
          const primaryExample = currentCard.entry.examples[0];
          const cardTags = Array.isArray(currentCard.tags) ? currentCard.tags : [];

          return (
            <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-10 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{getStatusLabelZh(currentCard.status)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentCard.entry.twHighSchoolLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    熟悉度 EF {currentCard.easeFactor.toFixed(2)}
                  </span>
                </div>
                <span className="font-mono-tabular text-slate-400">
                  R 朗讀 · Space 翻卡 · 1-4 評分
                </span>
              </div>

              {/* Tags Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Tag className="w-3.5 h-3.5 text-sky-700" />
                  <span>分類標籤：</span>
                </span>
                {cardTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-50 text-sky-900 border border-sky-200 rounded-md text-xs font-semibold"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`移除標籤 ${tag}`}
                      className="text-sky-700 hover:text-rose-700 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                {showTagInput ? (
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTag(newTagInput);
                        } else if (e.key === 'Escape') {
                          setShowTagInput(false);
                          setNewTagInput('');
                        }
                      }}
                      placeholder="輸入標籤，例：第一次段考"
                      autoFocus
                      className="h-7 px-2.5 text-xs text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-sky-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddTag(newTagInput)}
                      className="px-2.5 py-1 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md"
                    >
                      新增
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowTagInput(false);
                        setNewTagInput('');
                      }}
                      className="text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTagInput(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-medium transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>新增標籤</span>
                  </button>
                )}
              </div>

              {/* Card Front */}
              {mode === 'flashcard' ? (
                <div className="py-4 text-center space-y-4">
                  <h1 className="font-display-serif text-4xl md:text-5xl font-bold text-slate-900 tracking-tight">
                    {currentCard.entry.word}
                  </h1>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentCard.entry.word, 'US')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-sky-700" />
                      <span>US {currentCard.entry.phoneticUS}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentCard.entry.word, 'UK')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-slate-600" />
                      <span>UK {currentCard.entry.phoneticUK}</span>
                    </button>
                  </div>

                  {!isRevealed && primaryExample ? (
                    <div className="pt-2">
                      {showHint ? (
                        <p className="max-w-xl mx-auto text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                          語境提示：{maskWordInSentence(primaryExample.english, currentCard.entry.word)}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowHint(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-sky-700"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>需要一點提示？顯示遮罩例句</span>
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : mode === 'cloze' ? (
                <div className="py-3 space-y-5">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500">
                      請根據中文語意與克漏字句意，拼出正確英文單字：
                    </div>
                    <p className="text-lg leading-relaxed text-slate-900 font-medium">
                      {primaryExample
                        ? maskWordInSentence(primaryExample.english, currentCard.entry.word)
                        : `Please recall the word meaning: ${currentCard.entry.definitions[0]?.meaningZh}`}
                    </p>
                    <p className="text-sm text-slate-600">
                      中文線索：{currentCard.entry.definitions[0]?.partOfSpeech}{' '}
                      {currentCard.entry.definitions[0]?.meaningZh}
                    </p>
                  </div>

                  {!isRevealed ? (
                    <form onSubmit={handleClozeSubmit} className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={clozeInput}
                        onChange={(e) => setClozeInput(e.target.value)}
                        placeholder={`輸入開頭為 ${currentCard.entry.word[0]} 的英文單字（共 ${currentCard.entry.word.length} 字母）`}
                        autoFocus
                        className="flex-1 h-11 px-4 text-sm font-mono-tabular text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700"
                      />
                      <button
                        type="submit"
                        className="h-11 px-5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        送出檢查
                      </button>
                    </form>
                  ) : (
                    <div
                      className={`p-3.5 rounded-lg border text-sm font-medium ${
                        clozeChecked === 'correct'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      {clozeChecked === 'correct' ? (
                        <span>拼寫完全正確：{currentCard.entry.word}</span>
                      ) : (
                        <span>
                          你的作答：「{clozeInput || '未輸入'}」 · 正確拼寫為：
                          <strong className="ml-1 font-bold">{currentCard.entry.word}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-3 space-y-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-slate-500">
                        英聽與拼寫訓練 · 先聽例句語音，再拼出目標單字
                      </div>
                      <p className="text-sm text-slate-600">
                        預設隱藏英文句子以訓練聽力辨識（詞性提示：{currentCard.entry.definitions[0]?.partOfSpeech} · 共{' '}
                        <span className="font-mono-tabular">{currentCard.entry.word.length}</span> 字母）
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          speakEnglish(
                            primaryExample?.english || currentCard.entry.word,
                            'US',
                            0.96
                          )
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>播放例句（正常語速 1.0x）</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          speakEnglish(
                            primaryExample?.english || currentCard.entry.word,
                            'US',
                            0.78
                          )
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Headphones className="w-4 h-4 text-sky-700" />
                        <span>慢速精聽（0.80x）</span>
                      </button>
                    </div>

                    {!isRevealed ? (
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setShowDictationMeaning((v) => !v)}
                          className="text-slate-600 hover:text-sky-700 font-medium underline"
                        >
                          {showDictationMeaning ? '隱藏中文翻譯' : '顯示例句中文提示'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowHint((v) => !v)}
                          className="text-slate-600 hover:text-sky-700 font-medium underline"
                        >
                          {showHint ? '隱藏遮罩句型' : '顯示挖空句子提示'}
                        </button>
                      </div>
                    ) : null}

                    {!isRevealed && showDictationMeaning && primaryExample ? (
                      <p className="text-sm text-slate-700 pt-1">中文線索：{primaryExample.chinese}</p>
                    ) : null}
                    {!isRevealed && showHint && primaryExample ? (
                      <p className="text-sm text-slate-800 font-medium pt-1">
                        句型：{maskWordInSentence(primaryExample.english, currentCard.entry.word)}
                      </p>
                    ) : null}
                  </div>

                  {!isRevealed ? (
                    <form onSubmit={handleClozeSubmit} className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={clozeInput}
                        onChange={(e) => setClozeInput(e.target.value)}
                        placeholder={`聽音輸入拼寫（開頭字母：${currentCard.entry.word[0]}）`}
                        autoFocus
                        className="flex-1 h-11 px-4 text-sm font-mono-tabular text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                      />
                      <button
                        type="submit"
                        className="h-11 px-5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        檢查拼寫
                      </button>
                    </form>
                  ) : (
                    <div
                      className={`p-3.5 rounded-lg border text-sm font-medium ${
                        clozeChecked === 'correct'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      {clozeChecked === 'correct' ? (
                        <span>聽寫拼字完全正確：{currentCard.entry.word}</span>
                      ) : (
                        <span>
                          你的聽寫作答：「{clozeInput || '未輸入'}」 · 正確單字為：
                          <strong className="ml-1 font-bold">{currentCard.entry.word}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Reveal Button or Back Content */}
              {!isRevealed ? (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setIsRevealed(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                  >
                    <Eye className="w-4 h-4" />
                    <span>顯示解析與答案 (Space)</span>
                  </button>
                </div>
              ) : (
                <div className="pt-6 border-t border-slate-200 space-y-6">
                  {/* Definitions */}
                  <div className="space-y-2.5">
                    {currentCard.entry.definitions.map((def, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono-tabular text-xs font-semibold text-sky-800">
                            {def.partOfSpeech}
                          </span>
                          <span className="text-lg font-semibold text-slate-900">{def.meaningZh}</span>
                        </div>
                        <p className="text-sm text-slate-600">{def.nuanceNote}</p>
                      </div>
                    ))}
                  </div>

                  {/* Memory Hook & Example */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                      <div className="text-xs font-semibold text-slate-500">字根字首記憶法</div>
                      <div className="font-mono-tabular text-xs font-medium text-sky-900">
                        {currentCard.entry.memoryHook.rootsAndAffixes}
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {currentCard.entry.memoryHook.mnemonicZh}
                      </p>
                    </div>

                    {primaryExample ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">語境例句</span>
                          <button
                            type="button"
                            onClick={() => speakEnglish(primaryExample.english, 'US')}
                            className="text-xs text-sky-700 hover:underline inline-flex items-center gap-1"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>朗讀</span>
                          </button>
                        </div>
                        <p className="text-sm font-medium text-slate-900 leading-relaxed">
                          {primaryExample.english}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed">{primaryExample.chinese}</p>
                      </div>
                    ) : null}
                  </div>

                  {/* Personal Note */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="card-personal-note"
                      className="block text-xs font-semibold text-slate-500"
                    >
                      個人學習筆記（自動儲存）
                    </label>
                    <input
                      id="card-personal-note"
                      type="text"
                      value={noteDraft}
                      onChange={(e) => {
                        setNoteDraft(e.target.value);
                        onUpdateNote(currentCard.id, e.target.value);
                      }}
                      placeholder="記錄聯想口訣、錯題來源或搭配詞提醒..."
                      className="w-full px-3.5 py-2 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-sky-700"
                    />
                  </div>

                  {/* SM-2 Rating Controls */}
                  <div className="pt-2 space-y-2">
                    <div className="text-xs font-medium text-slate-500 text-center">
                      根據記憶提取流暢度評分，系統將自動安排下次複習間隔：
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <button
                        type="button"
                        onClick={() => handleRate(1)}
                        className="p-3 text-left border border-rose-200 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-rose-900">忘記了</span>
                          <span className="font-mono-tabular text-xs text-rose-700">1</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-rose-700 mt-1">{intervals[1]}</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRate(2)}
                        className="p-3 text-left border border-amber-200 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-amber-900">有點難</span>
                          <span className="font-mono-tabular text-xs text-amber-700">2</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-amber-700 mt-1">{intervals[2]}</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRate(3)}
                        className="p-3 text-left border border-sky-200 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-sky-900">記得</span>
                          <span className="font-mono-tabular text-xs text-sky-700">3</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-sky-700 mt-1">{intervals[3]}</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRate(4)}
                        className="p-3 text-left border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-emerald-900">很輕鬆</span>
                          <span className="font-mono-tabular text-xs text-emerald-700">4</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-emerald-700 mt-1">{intervals[4]}</div>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          );
        })()
      )}
    </div>
  );
}
