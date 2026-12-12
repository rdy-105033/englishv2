import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { STARTER_VOCABULARY } from '../data/starterVocabulary';
import type {
  SrsCard,
  WritingGradeResult,
  WritingPromptData,
} from '../types/vocabulary';
import { speakEnglish } from '../utils/speech';
import { isCardDue } from '../utils/srs';

interface WritingPracticeWorkspaceProps {
  deck: SrsCard[];
  onGoToReview: () => void;
}

type WritingMode = 'translation' | 'sentence';
type PoolStrategy = 'due' | 'stubborn' | 'random' | 'custom';

interface TargetWordOption {
  word: string;
  partOfSpeech: string;
  meaningZh: string;
}

export function WritingPracticeWorkspace({
  deck,
  onGoToReview,
}: WritingPracticeWorkspaceProps) {
  const [mode, setMode] = useState<WritingMode>('translation');
  const [poolStrategy, setPoolStrategy] = useState<PoolStrategy>('due');
  const [customSelectedWords, setCustomSelectedWords] = useState<string[]>([]);
  const [drawTick, setDrawTick] = useState(0);

  const [promptData, setPromptData] = useState<WritingPromptData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [studentText, setStudentText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState<WritingGradeResult | null>(null);
  const [showReferences, setShowReferences] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const allPoolWords = useMemo<TargetWordOption[]>(() => {
    const map = new Map<string, TargetWordOption>();
    for (const card of deck) {
      const key = card.entry.word.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          word: card.entry.word,
          partOfSpeech: card.entry.definitions[0]?.partOfSpeech || 'n./v.',
          meaningZh: card.entry.definitions[0]?.meaningZh || card.entry.coreSummaryZh,
        });
      }
    }
    for (const starter of STARTER_VOCABULARY) {
      const key = starter.word.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          word: starter.word,
          partOfSpeech: starter.definitions[0]?.partOfSpeech || 'n./v.',
          meaningZh: starter.definitions[0]?.meaningZh || starter.coreSummaryZh,
        });
      }
    }
    return Array.from(map.values());
  }, [deck]);

  const poolWordMetaMap = useMemo(() => {
    const map = new Map<string, TargetWordOption>();
    for (const item of allPoolWords) {
      map.set(item.word.toLowerCase(), item);
    }
    return map;
  }, [allPoolWords]);

  const stubbornWordsCount = useMemo(
    () => deck.filter((c) => c.lapses > 0).length,
    [deck]
  );

  const selectedTargetWords = useMemo<TargetWordOption[]>(() => {
    void drawTick;
    if (poolStrategy === 'custom') {
      const picks = allPoolWords.filter((item) =>
        customSelectedWords.includes(item.word.toLowerCase())
      );
      return picks.length > 0 ? picks.slice(0, 3) : allPoolWords.slice(0, 2);
    }

    let orderedCards = [...deck];
    if (poolStrategy === 'stubborn') {
      orderedCards = orderedCards
        .filter((c) => c.lapses > 0)
        .sort((a, b) => b.lapses - a.lapses || a.easeFactor - b.easeFactor);
    } else if (poolStrategy === 'due') {
      orderedCards = orderedCards.sort((a, b) => {
        const aDue = isCardDue(a) ? 0 : 1;
        const bDue = isCardDue(b) ? 0 : 1;
        if (aDue !== bDue) return aDue - bDue;
        return a.dueAt - b.dueAt;
      });
    } else {
      orderedCards = orderedCards.sort(() => Math.random() - 0.5);
    }

    const chosen: TargetWordOption[] = orderedCards.slice(0, 2).map((c) => ({
      word: c.entry.word,
      partOfSpeech: c.entry.definitions[0]?.partOfSpeech || 'n./v.',
      meaningZh: c.entry.definitions[0]?.meaningZh || c.entry.coreSummaryZh,
    }));

    const usedSet = new Set(chosen.map((c) => c.word.toLowerCase()));
    for (const fallback of allPoolWords) {
      if (chosen.length >= 2) break;
      if (!usedSet.has(fallback.word.toLowerCase())) {
        usedSet.add(fallback.word.toLowerCase());
        chosen.push(fallback);
      }
    }
    return chosen;
  }, [allPoolWords, customSelectedWords, deck, drawTick, poolStrategy]);

  function toggleCustomWord(word: string) {
    const key = word.toLowerCase();
    setCustomSelectedWords((prev) => {
      if (prev.includes(key)) {
        return prev.filter((w) => w !== key);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), key];
      }
      return [...prev, key];
    });
  }

  async function handleGeneratePrompt() {
    setIsGenerating(true);
    setErrorMessage(null);
    setGradeResult(null);
    setStudentText('');
    setShowHint(false);
    setShowReferences(false);

    try {
      const response = await fetch('/api/quiz/writing-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseType: mode,
          targetWords: selectedTargetWords,
        }),
      });
      const payload = (await response.json()) as {
        promptData?: WritingPromptData;
        error?: string;
      };
      if (!response.ok || !payload.promptData) {
        throw new Error(payload.error || '無法生成寫作練習題，請稍後再試。');
      }
      setPromptData(payload.promptData);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '生成寫作題目失敗。');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleGradeSubmission() {
    if (!promptData || !studentText.trim()) return;
    setIsGrading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/quiz/writing-grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chinesePrompt: promptData.chinesePrompt,
          targetWords: promptData.targetWords,
          userAnswer: studentText.trim(),
        }),
      });
      const payload = (await response.json()) as {
        result?: WritingGradeResult;
        error?: string;
      };
      if (!response.ok || !payload.result) {
        throw new Error(payload.error || '無法完成 AI 批改，請稍後再試。');
      }
      setGradeResult(payload.result);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'AI 批改失敗，請稍後再試。');
    } finally {
      setIsGrading(false);
    }
  }

  const normalizedDraft = studentText.toLowerCase();

  return (
    <div className="space-y-6">
      {/* Setup Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">
            學測非選題實戰 · 目標單字寫作輸出與逐句批改
          </div>
          <h2 className="font-display-serif text-2xl font-bold text-slate-900 tracking-tight">
            中譯英與目標字寫作批改
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-prose">
            挑選單字庫中的核心字彙，練習學測式連貫中譯英或自行造句；送出後由 AI 老師依文法、用字精準度批改並提供高分升級改寫示範。
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            {/* Mode Switch */}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('translation')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'translation'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                學測中譯英
              </button>
              <button
                type="button"
                onClick={() => setMode('sentence')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'sentence'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                目標字英文造句
              </button>
            </div>

            {/* Word Source Pool */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setPoolStrategy('due')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  poolStrategy === 'due'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                待複習優先
              </button>
              {stubbornWordsCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setPoolStrategy('stubborn')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    poolStrategy === 'stubborn'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  錯字優先 ({stubbornWordsCount})
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setPoolStrategy('random');
                  setDrawTick((t) => t + 1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  poolStrategy === 'random'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                隨機換詞
              </button>
              <button
                type="button"
                onClick={() => setPoolStrategy('custom')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  poolStrategy === 'custom'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                自選單字
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGeneratePrompt()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AI 出題中...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{promptData ? '重新出題' : 'AI 產生練習題'}</span>
              </>
            )}
          </button>
        </div>

        {poolStrategy === 'custom' ? (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="text-xs font-medium text-slate-600">
              點選最多 3 個想練習寫作的單字：
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {allPoolWords.slice(0, 36).map((item) => {
                const active = customSelectedWords.includes(item.word.toLowerCase());
                return (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => toggleCustomWord(item.word)}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                      active
                        ? 'bg-sky-700 border-sky-700 text-white font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-sky-600'
                    }`}
                  >
                    {item.word}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="text-xs text-slate-500">
          本次目標練習單字：{selectedTargetWords.map((w) => `${w.word} (${w.partOfSpeech})`).join(' · ')}
        </div>
      </section>

      {errorMessage ? (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-xl p-5 flex items-start gap-3 text-sm text-rose-800"
        >
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {promptData ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-6">
          <div className="space-y-2 pb-5 border-b border-slate-200">
            <div className="text-xs font-medium text-slate-500">
              {promptData.exerciseType === 'translation' ? '學測中譯英題目' : '目標字造句情境'}
              {promptData.topicTag ? ` · ${promptData.topicTag}` : ''}
            </div>
            <p className="font-display-serif text-lg md:text-xl font-bold text-slate-900 leading-relaxed">
              {promptData.chinesePrompt}
            </p>
          </div>

          {/* Required target words checklist */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">
              必用目標單字（輸入時系統會即時標記是否已納入）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {promptData.targetWords.map((word) => {
                const meta = poolWordMetaMap.get(word.toLowerCase());
                const stem = word.toLowerCase().slice(0, Math.max(4, word.length - 1));
                const appeared = normalizedDraft.includes(stem);
                return (
                  <div
                    key={word}
                    className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                      appeared
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-sm">{word}</span>
                      {meta?.partOfSpeech ? (
                        <span className="font-mono-tabular text-slate-500 ml-1.5">
                          {meta.partOfSpeech}
                        </span>
                      ) : null}
                      {meta?.meaningZh ? (
                        <span className="text-slate-600 ml-1.5 truncate">{meta.meaningZh}</span>
                      ) : null}
                    </div>
                    {appeared ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-sky-800"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? '隱藏文法／句型提示' : '查看文法與句型結構提示'}</span>
            </button>
            {showHint ? (
              <p className="mt-2 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {promptData.grammarHintZh}
              </p>
            ) : null}
          </div>

          {/* Student Answer Input */}
          <div className="space-y-3">
            <label
              htmlFor="writing-response-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <PenLine className="w-3.5 h-3.5 text-sky-700" />
              <span>請輸入你的英文翻譯或造句</span>
            </label>
            <textarea
              id="writing-response-input"
              rows={4}
              value={studentText}
              onChange={(e) => setStudentText(e.target.value)}
              placeholder="Write your complete English sentence here..."
              className="w-full px-4 py-3 text-base text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-700/15"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowReferences((v) => !v)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                {showReferences ? '隱藏參考範句' : '偷看參考範句'}
              </button>

              <button
                type="button"
                disabled={isGrading || studentText.trim().length < 5}
                onClick={() => void handleGradeSubmission()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors"
              >
                {isGrading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AI 批改中...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>送出給 AI 批改給分</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {showReferences && promptData.referenceAnswers.length > 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">大考參考譯文／範句</div>
              <ul className="space-y-1 text-sm text-slate-800">
                {promptData.referenceAnswers.map((ref, idx) => (
                  <li key={idx} className="flex items-start justify-between gap-2">
                    <span>{ref}</span>
                    <button
                      type="button"
                      onClick={() => speakEnglish(ref, 'US', 0.94)}
                      className="p-1 text-slate-500 hover:text-sky-700 shrink-0"
                      aria-label="朗讀參考句"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* AI Grade Result */}
          {gradeResult ? (
            <div className="pt-6 border-t border-slate-200 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5">
                <div>
                  <div className="text-xs text-slate-500">文法正確度</div>
                  <div className="font-mono-tabular text-2xl font-bold text-slate-900 mt-0.5">
                    {gradeResult.grammarScore} / 5
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">單字搭配與語意</div>
                  <div className="font-mono-tabular text-2xl font-bold text-sky-700 mt-0.5">
                    {gradeResult.usageScore} / 5
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">綜合評級</div>
                  <div className="text-base font-bold text-slate-900 mt-1">
                    {gradeResult.overallBandZh}
                  </div>
                </div>
              </div>

              {gradeResult.usedTargetWords.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">目標單字運用檢核</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {gradeResult.usedTargetWords.map((item, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 text-xs space-y-1"
                      >
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                          {item.usedCorrectly ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                          )}
                          <span>{item.word}</span>
                        </div>
                        <p className="text-slate-600">{item.noteZh}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">老師點評與大考寫作建議</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{gradeResult.feedbackZh}</p>
              </div>

              {gradeResult.corrections.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">具體修訂說明</h3>
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {gradeResult.corrections.map((item, idx) => (
                      <li key={idx} className="p-3.5 space-y-1 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="line-through text-rose-700">{item.original}</span>
                          <span className="text-slate-400">→</span>
                          <span className="font-semibold text-emerald-800">{item.revised}</span>
                        </div>
                        <p className="text-xs text-slate-600">{item.reasonZh}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-sky-900">高分升級示範句</span>
                  <button
                    type="button"
                    onClick={() => speakEnglish(gradeResult.upgradedSentenceEn, 'US', 0.94)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>朗讀示範句</span>
                  </button>
                </div>
                <p className="text-base font-medium text-slate-900 leading-relaxed">
                  {gradeResult.upgradedSentenceEn}
                </p>
                {gradeResult.upgradedNoteZh ? (
                  <p className="text-xs text-sky-900/90 pt-1">{gradeResult.upgradedNoteZh}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onGoToReview}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  前往單字複習
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawTick((t) => t + 1);
                    void handleGeneratePrompt();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>練習下一題</span>
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
