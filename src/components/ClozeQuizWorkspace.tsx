import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ListChecks,
  Loader2,
  PenLine,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { Fragment, lazy, Suspense, useMemo, useState } from 'react';
import type { CeecLevel } from '../data/ceecVocab';
import { STARTER_VOCABULARY } from '../data/starterVocabulary';
import type { ClozeQuizData, SrsCard } from '../types/vocabulary';
import { pickRandomCeecWords } from '../utils/ceecIndex';
import { speakEnglish } from '../utils/speech';

const VocabMcqQuiz = lazy(() =>
  import('./VocabMcqQuiz').then((m) => ({ default: m.VocabMcqQuiz }))
);
const WritingPracticeWorkspace = lazy(() =>
  import('./WritingPracticeWorkspace').then((m) => ({ default: m.WritingPracticeWorkspace }))
);

export type QuizSubMode = 'cloze' | 'mcq' | 'writing';

interface ClozeQuizWorkspaceProps {
  deck: SrsCard[];
  subMode?: QuizSubMode;
  onChangeSubMode?: (mode: QuizSubMode) => void;
  onApplyQuizPenalty: (wrongWords: string[]) => void;
  onGoToReview: () => void;
}

const TOPIC_OPTIONS = [
  { id: '', label: 'AI 自動挑選大考主題' },
  { id: 'AI 科技與媒體識讀', label: 'AI 科技與媒體識讀' },
  { id: '環境永續與氣候變遷', label: '環境永續與氣候變遷' },
  { id: '校園成長與心理健康', label: '校園成長與心理健康' },
];

export function ClozeQuizWorkspace({
  deck,
  subMode: controlledSubMode,
  onChangeSubMode,
  onApplyQuizPenalty,
  onGoToReview,
}: ClozeQuizWorkspaceProps) {
  const [internalSubMode, setInternalSubMode] = useState<QuizSubMode>('cloze');
  const subMode = controlledSubMode ?? internalSubMode;
  const setSubMode = onChangeSubMode ?? setInternalSubMode;
  const [sourceMode, setSourceMode] = useState<'priority' | 'all' | 'ceec'>('priority');
  const [ceecLevel, setCeecLevel] = useState<CeecLevel | 'all'>(4);
  const [ceecDrawTick, setCeecDrawTick] = useState(0);
  const [topicHint, setTopicHint] = useState('');
  const [quiz, setQuiz] = useState<ClozeQuizData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedBlank, setSelectedBlank] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [penaltyAppliedCount, setPenaltyAppliedCount] = useState(0);

  const candidateWords = useMemo(() => {
    if (sourceMode === 'ceec') {
      void ceecDrawTick;
      return pickRandomCeecWords({ level: ceecLevel, count: 6 }).map((item) => ({
        word: item.primaryWord,
        partOfSpeech: item.pos,
        meaningZh: `教育部第 ${item.level} 級詞彙（請依高中文意選填常見考法使用）`,
      }));
    }

    const pool =
      sourceMode === 'priority'
        ? [...deck].sort((a, b) => a.dueAt - b.dueAt)
        : [...deck].sort(() => Math.random() - 0.5);

    const mapped = pool.slice(0, 6).map((c) => ({
      word: c.entry.word,
      partOfSpeech: c.entry.definitions[0]?.partOfSpeech || 'n./v.',
      meaningZh: c.entry.definitions[0]?.meaningZh || c.entry.coreSummaryZh,
    }));

    if (mapped.length >= 4) {
      return mapped;
    }

    const existing = new Set(mapped.map((m) => m.word.toLowerCase()));
    for (const fallback of STARTER_VOCABULARY) {
      if (mapped.length >= 6) break;
      if (!existing.has(fallback.word.toLowerCase())) {
        mapped.push({
          word: fallback.word,
          partOfSpeech: fallback.definitions[0]?.partOfSpeech || 'n./v.',
          meaningZh: fallback.definitions[0]?.meaningZh || fallback.coreSummaryZh,
        });
      }
    }
    return mapped;
  }, [ceecDrawTick, ceecLevel, deck, sourceMode]);

  async function handleGenerateQuiz() {
    setIsGenerating(true);
    setErrorMessage(null);
    setIsSubmitted(false);
    setAnswers({});
    setSelectedBlank(1);
    setPenaltyAppliedCount(0);

    try {
      const response = await fetch('/api/quiz/cloze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetWords: candidateWords,
          topicHint: topicHint || undefined,
        }),
      });

      const payload = (await response.json()) as { quiz?: ClozeQuizData; error?: string };
      if (!response.ok || !payload.quiz) {
        throw new Error(payload.error || '無法生成測驗文章，請稍後再試。');
      }

      setQuiz(payload.quiz);
      setSelectedBlank(payload.quiz.blanks[0]?.blankNumber ?? 1);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '生成文意選填測驗失敗。');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleSelectWordFromBank(word: string) {
    if (!quiz || isSubmitted) return;
    setAnswers((prev) => ({
      ...prev,
      [selectedBlank]: word,
    }));

    const blankNumbers = quiz.blanks.map((b) => b.blankNumber);
    const nextUnfilled = blankNumbers.find(
      (num) => num > selectedBlank && !answers[num]
    ) ?? blankNumbers.find((num) => num !== selectedBlank && !answers[num]);

    if (nextUnfilled !== undefined) {
      setSelectedBlank(nextUnfilled);
    }
  }

  function handleSubmitQuiz() {
    if (!quiz || isSubmitted) return;
    setIsSubmitted(true);

    const wrongWords = quiz.blanks
      .filter((b) => (answers[b.blankNumber] || '').toLowerCase() !== b.answerWord.toLowerCase())
      .map((b) => b.answerWord);

    if (wrongWords.length > 0) {
      onApplyQuizPenalty(wrongWords);
      const deckWordSet = new Set(deck.map((c) => c.id.toLowerCase()));
      const affected = wrongWords.filter((w) => deckWordSet.has(w.toLowerCase()));
      setPenaltyAppliedCount(affected.length);
    }
  }

  const correctCount = quiz
    ? quiz.blanks.filter(
        (b) => (answers[b.blankNumber] || '').toLowerCase() === b.answerWord.toLowerCase()
      ).length
    : 0;

  const filledCount = quiz
    ? quiz.blanks.filter((b) => Boolean(answers[b.blankNumber])).length
    : 0;

  const usedWordsSet = new Set(Object.values(answers));

  function renderPassageWithInteractiveBlanks() {
    if (!quiz) return null;
    const parts = quiz.passageWithBlanks.split(/(\{\{\d+\}\})/g);
    return parts.map((segment, idx) => {
      const match = /^\{\{(\d+)\}\}$/.exec(segment);
      if (!match) {
        return <Fragment key={idx}>{segment}</Fragment>;
      }
      const blankNum = Number(match[1]);
      const blankMeta = quiz.blanks.find((b) => b.blankNumber === blankNum);
      const userWord = answers[blankNum];
      const isActive = selectedBlank === blankNum && !isSubmitted;
      const isCorrect =
        isSubmitted &&
        blankMeta &&
        (userWord || '').toLowerCase() === blankMeta.answerWord.toLowerCase();

      return (
        <button
          key={idx}
          type="button"
          onClick={() => {
            if (isSubmitted) return;
            if (userWord && selectedBlank === blankNum) {
              setAnswers((prev) => {
                const copy = { ...prev };
                delete copy[blankNum];
                return copy;
              });
            } else {
              setSelectedBlank(blankNum);
            }
          }}
          className={`inline-flex items-center gap-1 mx-1 px-2.5 py-0.5 rounded-md border text-sm font-semibold align-baseline transition-colors ${
            isSubmitted
              ? isCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
              : isActive
              ? 'bg-sky-100 border-sky-700 text-sky-900 ring-2 ring-sky-700/20'
              : userWord
              ? 'bg-slate-100 border-slate-300 text-slate-900 hover:border-sky-600'
              : 'bg-slate-50 border-slate-300 text-slate-500 hover:border-sky-600'
          }`}
        >
          <span className="font-mono-tabular text-xs">({blankNum})</span>
          <span>{userWord || '______'}</span>
          {isSubmitted && !isCorrect && blankMeta ? (
            <span className="text-xs text-emerald-800 ml-1">→ {blankMeta.answerWord}</span>
          ) : null}
        </button>
      );
    });
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Sub-mode Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display-serif text-lg font-bold text-slate-900">
            學測實戰測驗中心
          </h1>
          <p className="text-xs text-slate-500">
            自由切換文意選填、離線四選一速測與中譯英寫作批改
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubMode('cloze')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subMode === 'cloze'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="w-3.5 h-3.5 text-sky-700" />
            <span>文意選填 AI 文章</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('mcq')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subMode === 'mcq'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5 text-sky-700" />
            <span>學測詞彙四選一</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('writing')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subMode === 'writing'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenLine className="w-3.5 h-3.5 text-sky-700" />
            <span>中譯英／寫作批改</span>
          </button>
        </div>
      </div>

      {subMode === 'mcq' ? (
        <Suspense
          fallback={
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
              正在載入學測詞彙四選一模組...
            </div>
          }
        >
          <VocabMcqQuiz
            deck={deck}
            onApplyQuizPenalty={onApplyQuizPenalty}
            onGoToReview={onGoToReview}
          />
        </Suspense>
      ) : subMode === 'writing' ? (
        <Suspense
          fallback={
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
              正在載入中譯英／AI 寫作批改模組...
            </div>
          }
        >
          <WritingPracticeWorkspace deck={deck} onGoToReview={onGoToReview} />
        </Suspense>
      ) : (
        <>
          {/* Quiz Setup Header */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500">
                學測大考題型實戰 · 結合個人 SRS 單字庫自動出題
              </div>
              <h2 className="font-display-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                AI 學測文意選填實戰測驗
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed max-w-prose">
                系統會從您的單字庫挑選字彙，由 AI 編寫一篇貼近學測閱讀風格的短文。答錯的單字將自動排回今日間隔複習清單加強記憶。
              </p>
            </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSourceMode('priority')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  sourceMode === 'priority'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                待複習單字優先
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  sourceMode === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                個人字庫抽選
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('ceec')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  sourceMode === 'ceec'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                教育部 3–6 級隨機出題
              </button>
            </div>

            {sourceMode === 'ceec' ? (
              <div className="flex items-center gap-2">
                <select
                  value={ceecLevel}
                  onChange={(e) =>
                    setCeecLevel(
                      e.target.value === 'all' ? 'all' : (Number(e.target.value) as CeecLevel)
                    )
                  }
                  aria-label="選擇教育部單字級數"
                  className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
                >
                  <option value={3}>第 3 級（基礎進階）</option>
                  <option value={4}>第 4 級（學測核心）</option>
                  <option value={5}>第 5 級（學測高頻）</option>
                  <option value={6}>第 6 級（分科進階）</option>
                  <option value="all">3–6 級混合挑戰</option>
                </select>
                <button
                  type="button"
                  onClick={() => setCeecDrawTick((t) => t + 1)}
                  className="h-9 px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  換一組字
                </button>
              </div>
            ) : null}

            <select
              value={topicHint}
              onChange={(e) => setTopicHint(e.target.value)}
              aria-label="選擇文章主題"
              className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
            >
              {TOPIC_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleGenerateQuiz}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AI 命題中...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{quiz ? '重新產生新測驗' : '開始生成文意選填題'}</span>
              </>
            )}
          </button>
        </div>

        <div className="text-xs text-slate-500">
          本次命題目標單字：{candidateWords.map((w) => w.word).join(' · ')}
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

      {quiz ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1">
                主題 · {quiz.topicTag} · 共 {quiz.blanks.length} 題
              </div>
              <h2 className="font-display-serif text-xl md:text-2xl font-bold text-slate-900">
                {quiz.titleEn}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">{quiz.titleZh}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                speakEnglish(
                  quiz.passageWithBlanks.replace(/\{\{\d+\}\}/g, 'blank'),
                  'US',
                  0.92
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 text-sky-700" />
              <span>朗讀短文</span>
            </button>
          </div>

          {/* Passage */}
          <div className="text-base md:text-lg leading-loose text-slate-900">
            {renderPassageWithInteractiveBlanks()}
          </div>

          {/* Word Bank */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-600">
                選項詞庫（先點選上方空格，再點擊下方單字填入；再點一次已填空格可清除）
              </h3>
              {!isSubmitted ? (
                <span className="font-mono-tabular text-xs font-semibold text-sky-800">
                  目前作答空格：({selectedBlank})
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {quiz.wordBank.map((opt, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const isUsed = usedWordsSet.has(opt.word);
                return (
                  <button
                    key={opt.word}
                    type="button"
                    disabled={isSubmitted}
                    onClick={() => handleSelectWordFromBank(opt.word)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      isUsed
                        ? 'bg-slate-200/70 border-slate-300 text-slate-500'
                        : 'bg-white border-slate-200 hover:border-sky-700 text-slate-900'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="font-semibold text-sm truncate">
                        <span className="font-mono-tabular text-xs text-slate-400 mr-1.5">
                          ({letter})
                        </span>
                        {opt.word}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                        {opt.partOfSpeech}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit / Score & Explanations */}
          {!isSubmitted ? (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <span className="font-mono-tabular text-xs text-slate-500">
                已填寫 {filledCount} / {quiz.blanks.length} 格
              </span>
              <button
                type="button"
                disabled={filledCount < quiz.blanks.length}
                onClick={handleSubmitQuiz}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors"
              >
                交卷批改
              </button>
            </div>
          ) : (
            <div className="space-y-6 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-500">測驗批改結果</div>
                  <div className="font-display-serif text-2xl font-bold text-slate-900">
                    答對{' '}
                    <span className="font-mono-tabular text-sky-700">
                      {correctCount} / {quiz.blanks.length}
                    </span>{' '}
                    題
                  </div>
                  {penaltyAppliedCount > 0 ? (
                    <p className="text-xs text-amber-800 font-medium">
                      已將 {penaltyAppliedCount} 個答錯的單字自動排回今日 SRS 複習清單。
                    </p>
                  ) : (
                    <p className="text-xs text-emerald-700 font-medium">
                      全數答對，語境與詞性掌握度極佳！
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {penaltyAppliedCount > 0 ? (
                    <button
                      type="button"
                      onClick={onGoToReview}
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      前往複習答錯單字
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleGenerateQuiz}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>再挑戰一篇</span>
                  </button>
                </div>
              </div>

              {/* Explanations */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">逐題大考詳解</h3>
                <ul className="divide-y divide-slate-100">
                  {quiz.blanks.map((b) => {
                    const userAns = answers[b.blankNumber] || '未作答';
                    const isRight = userAns.toLowerCase() === b.answerWord.toLowerCase();
                    return (
                      <li key={b.blankNumber} className="py-3.5 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          {isRight ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                          )}
                          <span className="font-mono-tabular font-semibold text-slate-900">
                            第 ({b.blankNumber}) 題
                          </span>
                          <span className="font-semibold text-sky-800">
                            正解：{b.answerWord} ({b.partOfSpeech})
                          </span>
                          {!isRight ? (
                            <span className="text-xs text-rose-700">你的選擇：{userAns}</span>
                          ) : null}
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed pl-6">
                          {b.explanationZh}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Full Translation */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-600">全文中文翻譯</h3>
                <p className="text-sm leading-relaxed text-slate-700">{quiz.translationZh}</p>
              </div>
            </div>
          )}
        </section>
      ) : null}
        </>
      )}
    </div>
  );
}
