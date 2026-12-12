import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  RefreshCw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CeecLevel } from '../data/ceecVocab';
import { STARTER_VOCABULARY } from '../data/starterVocabulary';
import type { DictionaryEntry, SrsCard } from '../types/vocabulary';
import { CEEC_VOCAB_LIST, findCeecEntry, matchesPosCategory, type CeecPosCategory } from '../utils/ceecIndex';
import { getPreloadedEntriesForLevels } from '../utils/preloadedVocabCache';
import { speakEnglish } from '../utils/speech';
import { isCardDue } from '../utils/srs';

interface VocabMcqQuizProps {
  deck: SrsCard[];
  onApplyQuizPenalty: (wrongWords: string[]) => void;
  onGoToReview: () => void;
}

interface McqQuestion {
  id: string;
  targetWord: string;
  partOfSpeech: string;
  meaningZh: string;
  promptEn: string | null;
  promptFallbackZh: string | null;
  sentenceZh: string | null;
  options: string[];
  memoryHintZh: string | null;
  ceecLabel: string;
}

type SourceMode = 'priority' | 'all' | 'ceec';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function maskTargetWordInSentence(sentence: string, word: string): string | null {
  const escaped = word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return null;
  const exactRegex = new RegExp(`\\b${escaped}(?:s|es|ed|d|ing|er|est|ly)?\\b`, 'gi');
  if (exactRegex.test(sentence)) {
    return sentence.replace(exactRegex, '________');
  }
  const stem = escaped.length > 4 ? escaped.slice(0, -1) : escaped;
  const stemRegex = new RegExp(`\\b${stem}[a-z]*\\b`, 'gi');
  if (stemRegex.test(sentence)) {
    return sentence.replace(stemRegex, '________');
  }
  return null;
}

function toCeecPosCategory(rawPos: string): CeecPosCategory {
  const lower = rawPos.toLowerCase();
  if (lower.includes('adj')) return 'adj.';
  if (lower.includes('adv')) return 'adv.';
  if (lower.includes('v')) return 'v.';
  if (lower.includes('n')) return 'n.';
  return 'all';
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function pickDistractors(
  target: DictionaryEntry,
  pos: string,
  extraEntries: DictionaryEntry[]
): string[] {
  const targetLower = target.word.trim().toLowerCase();
  const excluded = new Set<string>([
    targetLower,
    ...target.synonyms.map((s) => s.trim().toLowerCase()),
    ...target.wordFamily.map((wf) => wf.word.trim().toLowerCase()),
  ]);

  const chosen: string[] = [];
  const chosenSet = new Set<string>();

  const tryPush = (rawWord: string) => {
    const clean = rawWord.trim();
    const lower = clean.toLowerCase();
    if (
      !clean ||
      clean.includes(' ') ||
      excluded.has(lower) ||
      chosenSet.has(lower)
    ) {
      return;
    }
    chosenSet.add(lower);
    chosen.push(clean);
  };

  // 1. Prefer high-value confusable words
  for (const c of target.confusables ?? []) {
    if (chosen.length >= 3) break;
    tryPush(c.word);
  }

  // 2. Match same part of speech from provided pool
  const posCat = toCeecPosCategory(pos);
  const samePosExtra = shuffleArray(extraEntries).filter((e) => {
    const p = e.definitions[0]?.partOfSpeech || '';
    return posCat === 'all' || toCeecPosCategory(p) === posCat;
  });
  for (const item of samePosExtra) {
    if (chosen.length >= 3) break;
    tryPush(item.word);
  }

  // 3. Fill remaining distractors from CEEC Level 3-6 list matching POS
  if (chosen.length < 3) {
    const ceecPool = CEEC_VOCAB_LIST.filter(
      (c) => posCat === 'all' || matchesPosCategory(c.pos, posCat)
    );
    for (let attempts = 0; attempts < 40 && chosen.length < 3; attempts++) {
      const pick = ceecPool[Math.floor(Math.random() * ceecPool.length)];
      if (pick) tryPush(pick.primaryWord);
    }
  }

  // 4. Final guarantee from full CEEC list
  for (let attempts = 0; attempts < 30 && chosen.length < 3; attempts++) {
    const pick = CEEC_VOCAB_LIST[Math.floor(Math.random() * CEEC_VOCAB_LIST.length)];
    if (pick) tryPush(pick.primaryWord);
  }

  return chosen.slice(0, 3);
}

export function VocabMcqQuiz({
  deck,
  onApplyQuizPenalty,
  onGoToReview,
}: VocabMcqQuizProps) {
  const [sourceMode, setSourceMode] = useState<SourceMode>('priority');
  const [ceecLevel, setCeecLevel] = useState<CeecLevel | 'all'>(4);
  const [questionCount, setQuestionCount] = useState<10 | 15>(10);
  const [timedMode, setTimedMode] = useState(false);

  const [isLoadingPool, setIsLoadingPool] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<McqQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showClue, setShowClue] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [penaltyApplied, setPenaltyApplied] = useState(false);

  const deckCount = deck.length;
  const dueOrLapsedCount = useMemo(
    () => deck.filter((c) => isCardDue(c) || c.lapses > 0).length,
    [deck]
  );

  // Countdown timer for timed mode
  useEffect(() => {
    if (!timedMode || questions.length === 0 || isFinished) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timedMode, questions.length, isFinished]);

  const currentQuestion = questions[currentIdx] ?? null;

  const handleSelectOption = useCallback(
    (option: string) => {
      if (!currentQuestion || selectedOption !== null || isFinished) return;
      setSelectedOption(option);
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
    },
    [currentQuestion, selectedOption, isFinished]
  );

  const handleNext = useCallback(() => {
    if (currentIdx + 1 >= questions.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelectedOption(null);
    setShowClue(false);
  }, [currentIdx, questions.length]);

  // Keyboard shortcuts (1-4 or A-D to answer, Enter/Space for next)
  useEffect(() => {
    if (questions.length === 0 || isFinished) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;

      if (selectedOption === null && currentQuestion) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && currentQuestion.options[idx]) {
          e.preventDefault();
          handleSelectOption(currentQuestion.options[idx]);
        }
      } else if (selectedOption !== null && (e.key === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleNext();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [questions.length, isFinished, selectedOption, currentQuestion, handleSelectOption, handleNext]);

  async function handleStartQuiz() {
    setIsLoadingPool(true);
    setSetupError(null);
    setPenaltyApplied(false);

    try {
      let candidateEntries: DictionaryEntry[] = [];

      if (sourceMode === 'ceec') {
        const levels: CeecLevel[] = ceecLevel === 'all' ? [3, 4, 5, 6] : [ceecLevel];
        const [offlineMod, preloaded] = await Promise.all([
          import('../data/offlineDictionary'),
          getPreloadedEntriesForLevels(levels),
        ]);
        const offlineFiltered = offlineMod.getAllOfflineEntries().filter((entry) => {
          if (ceecLevel === 'all') return true;
          const ceec = findCeecEntry(entry.word);
          return ceec?.level === ceecLevel;
        });

        const map = new Map<string, DictionaryEntry>();
        for (const e of [...preloaded, ...offlineFiltered, ...STARTER_VOCABULARY]) {
          const key = e.word.trim().toLowerCase();
          if (!map.has(key)) map.set(key, e);
        }
        candidateEntries = shuffleArray(Array.from(map.values()));
      } else {
        const sortedCards =
          sourceMode === 'priority'
            ? [...deck].sort((a, b) => {
                const aScore = (isCardDue(a) ? 0 : 10) - a.lapses * 2;
                const bScore = (isCardDue(b) ? 0 : 10) - b.lapses * 2;
                if (aScore !== bScore) return aScore - bScore;
                return a.dueAt - b.dueAt;
              })
            : shuffleArray(deck);

        const map = new Map<string, DictionaryEntry>();
        for (const card of sortedCards) {
          const key = card.entry.word.trim().toLowerCase();
          if (!map.has(key)) map.set(key, card.entry);
        }

        // Top up from offline dictionary if personal deck has fewer words than requested
        if (map.size < questionCount) {
          const offlineMod = await import('../data/offlineDictionary');
          for (const e of shuffleArray(offlineMod.getAllOfflineEntries())) {
            if (map.size >= questionCount) break;
            const key = e.word.trim().toLowerCase();
            if (!map.has(key)) map.set(key, e);
          }
        }
        candidateEntries = Array.from(map.values());
      }

      if (candidateEntries.length === 0) {
        setSetupError('目前字庫尚無足夠單字可以出題，請先查詢並加入單字或改選教育部字庫。');
        return;
      }

      const selected = candidateEntries.slice(0, Math.min(questionCount, candidateEntries.length));
      const distractorPool = [...candidateEntries, ...deck.map((c) => c.entry), ...STARTER_VOCABULARY];

      const built: McqQuestion[] = selected.map((entry, idx) => {
        const primaryDef = entry.definitions[0];
        const pos = primaryDef?.partOfSpeech || 'n./v.';
        const meaningZh = primaryDef?.meaningZh || entry.coreSummaryZh;

        let maskedSentence: string | null = null;
        let sentenceZh: string | null = null;
        for (const ex of entry.examples ?? []) {
          const masked = maskTargetWordInSentence(ex.english, entry.word);
          if (masked) {
            maskedSentence = masked;
            sentenceZh = ex.chinese;
            break;
          }
        }

        const distractors = pickDistractors(entry, pos, distractorPool);
        const options = shuffleArray([entry.word, ...distractors]);

        return {
          id: `${entry.word}-${idx}`,
          targetWord: entry.word,
          partOfSpeech: pos,
          meaningZh,
          promptEn: maskedSentence,
          promptFallbackZh: maskedSentence
            ? null
            : `請依下列中文詞義，選出最適當的英文單字：${meaningZh}`,
          sentenceZh,
          options,
          memoryHintZh: entry.memoryHook?.mnemonicZh || entry.examTipZh || null,
          ceecLabel: entry.twHighSchoolLevel,
        };
      });

      setQuestions(built);
      setCurrentIdx(0);
      setSelectedOption(null);
      setAnswers({});
      setShowClue(false);
      setIsFinished(false);
      setSecondsLeft(300);
    } catch {
      setSetupError('載入字庫失敗，請重新嘗試。');
    } finally {
      setIsLoadingPool(false);
    }
  }

  const wrongQuestions = useMemo(
    () =>
      questions.filter((q) => {
        const picked = answers[q.id];
        return !picked || picked.toLowerCase() !== q.targetWord.toLowerCase();
      }),
    [questions, answers]
  );

  const deckIdSet = useMemo(() => new Set(deck.map((c) => c.id.toLowerCase())), [deck]);
  const wrongInDeckWords = useMemo(
    () => wrongQuestions.map((q) => q.targetWord).filter((w) => deckIdSet.has(w.toLowerCase())),
    [wrongQuestions, deckIdSet]
  );

  function handlePenaltyWrongWords() {
    if (penaltyApplied || wrongInDeckWords.length === 0) return;
    onApplyQuizPenalty(wrongInDeckWords);
    setPenaltyApplied(true);
  }

  // Setup View
  if (questions.length === 0) {
    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-5">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              免連網即時出題 · 學測第一大題詞彙測驗模擬
            </div>
            <h2 className="font-display-serif text-2xl font-bold text-slate-900 tracking-tight">
              學測詞彙四選一速測
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-prose">
              系統直接從您的個人字庫、易混淆詞與教育部 Level 3–6 字庫組合高鑑別度選項，支援離線作答與 5 分鐘計時衝刺。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">出題範圍</div>
              <div className="flex flex-col gap-1.5">
                {(
                  [
                    {
                      id: 'priority',
                      label: `個人字庫（到期／錯字優先 · ${dueOrLapsedCount} 字）`,
                    },
                    { id: 'all', label: `全部個人單字庫 (${deckCount} 字)` },
                    { id: 'ceec', label: '教育部 Level 3–6 字庫' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSourceMode(item.id)}
                    className={`px-3 py-2 text-xs font-medium text-left rounded-lg border transition-colors ${
                      sourceMode === item.id
                        ? 'bg-sky-50 border-sky-700 text-sky-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">題數與級數設定</div>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {([10, 15] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        questionCount === cnt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cnt} 題
                    </button>
                  ))}
                </div>
              </div>

              {sourceMode === 'ceec' ? (
                <div className="space-y-1.5">
                  <label htmlFor="mcq-ceec-level" className="block text-xs font-semibold text-slate-700">
                    字彙級數
                  </label>
                  <select
                    id="mcq-ceec-level"
                    value={ceecLevel}
                    onChange={(e) =>
                      setCeecLevel(
                        e.target.value === 'all' ? 'all' : (Number(e.target.value) as CeecLevel)
                      )
                    }
                    className="w-full h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-700"
                  >
                    <option value={3}>第 3 級（基礎核心）</option>
                    <option value={4}>第 4 級（學測核心）</option>
                    <option value={5}>第 5 級（學測高頻）</option>
                    <option value={6}>第 6 級（分科進階）</option>
                    <option value="all">3–6 級混合挑戰</option>
                  </select>
                </div>
              ) : null}
            </div>

            <div className="space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">測驗計時模式</div>
                <button
                  type="button"
                  onClick={() => setTimedMode((v) => !v)}
                  className={`w-full px-3.5 py-2.5 text-xs font-medium rounded-lg border flex items-center justify-between transition-colors ${
                    timedMode
                      ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>5 分鐘限時模式</span>
                  </span>
                  <span>{timedMode ? '已開啟' : '不限時'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isLoadingPool}
                onClick={() => void handleStartQuiz()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-lg transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>{isLoadingPool ? '正在準備題庫...' : '開始四選一測驗'}</span>
              </button>
            </div>
          </div>
        </section>

        {setupError ? (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            <span>{setupError}</span>
          </div>
        ) : null}
      </div>
    );
  }

  // Final Result View
  if (isFinished) {
    const score = questions.length - wrongQuestions.length;
    const accuracy = Math.round((score / questions.length) * 100);

    return (
      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">學測詞彙四選一結算</div>
            <h2 className="font-display-serif text-2xl md:text-3xl font-bold text-slate-900">
              答對{' '}
              <span className="font-mono-tabular text-sky-700">
                {score} / {questions.length}
              </span>{' '}
              題 · <span className="font-mono-tabular">{accuracy}%</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {wrongInDeckWords.length > 0 && !penaltyApplied ? (
              <button
                type="button"
                onClick={handlePenaltyWrongWords}
                className="px-4 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors"
              >
                將 {wrongInDeckWords.length} 個錯字調降 SRS 排程
              </button>
            ) : null}
            {penaltyApplied ? (
              <button
                type="button"
                onClick={onGoToReview}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
              >
                立即複習錯字
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setQuestions([])}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>再測驗一回</span>
            </button>
          </div>
        </div>

        {wrongQuestions.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              全數答對！詞彙語境與詞性辨識度非常穩固。
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              錯題檢討（共 <span className="font-mono-tabular">{wrongQuestions.length}</span> 題）
            </h3>
            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {wrongQuestions.map((q) => {
                const userAns = answers[q.id] || '未作答';
                return (
                  <li key={q.id} className="p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-display-serif text-base font-bold text-slate-900">
                          {q.targetWord}
                        </span>
                        <span className="font-mono-tabular text-xs text-slate-500">
                          {q.partOfSpeech}
                        </span>
                        <span className="text-xs text-slate-700">{q.meaningZh}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-rose-700">你的作答：{userAns}</span>
                        <button
                          type="button"
                          onClick={() => speakEnglish(q.targetWord, 'US')}
                          className="p-1.5 text-slate-500 hover:text-sky-700 rounded hover:bg-slate-100"
                          aria-label={`朗讀 ${q.targetWord}`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {q.promptEn ? (
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {q.promptEn.replace('________', q.targetWord)}
                        {q.sentenceZh ? ` — ${q.sentenceZh}` : ''}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    );
  }

  // Active Question View
  const isAnswered = selectedOption !== null;
  const isCorrect =
    isAnswered &&
    selectedOption.toLowerCase() === currentQuestion.targetWord.toLowerCase();
  const progressPct = Math.round(((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-xs space-y-6">
      {/* Header + Progress */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="font-mono-tabular font-semibold text-slate-900">
              第 {currentIdx + 1} / {questions.length} 題
            </span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.ceecLabel}</span>
          </div>

          <div className="flex items-center gap-3">
            {timedMode ? (
              <span
                className={`font-mono-tabular font-semibold inline-flex items-center gap-1 ${
                  secondsLeft <= 45 ? 'text-rose-700' : 'text-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(secondsLeft)}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setQuestions([])}
              className="text-slate-500 hover:text-slate-800"
            >
              結束本次測驗
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-700 transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      {/* Stem */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 md:p-6 space-y-3">
        <p className="text-lg md:text-xl leading-relaxed font-medium text-slate-900">
          {currentQuestion.promptEn || currentQuestion.promptFallbackZh}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowClue((v) => !v)}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-sky-800"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showClue ? '隱藏詞性提示' : '查看詞性提示'}</span>
          </button>
          <span className="font-mono-tabular text-slate-400">
            快捷鍵 1–4 選擇 · Enter 下一題
          </span>
        </div>

        {showClue ? (
          <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-md px-3 py-2">
            提示詞性：{currentQuestion.partOfSpeech}
            {currentQuestion.promptEn && currentQuestion.sentenceZh
              ? ` · 句意參考：${currentQuestion.sentenceZh}`
              : ''}
          </p>
        ) : null}
      </div>

      {/* 4 Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {currentQuestion.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isThisOptionCorrect =
            opt.toLowerCase() === currentQuestion.targetWord.toLowerCase();
          const isThisSelected = selectedOption === opt;

          let cardClass =
            'bg-white border-slate-200 hover:border-sky-700 hover:bg-sky-50/40 text-slate-900';
          if (isAnswered) {
            if (isThisOptionCorrect) {
              cardClass = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
            } else if (isThisSelected) {
              cardClass = 'bg-rose-50 border-rose-400 text-rose-950';
            } else {
              cardClass = 'bg-slate-50 border-slate-200 text-slate-400';
            }
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectOption(opt)}
              className={`p-4 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${cardClass}`}
            >
              <span className="text-base font-medium">
                <span className="font-mono-tabular text-xs opacity-60 mr-2.5">({letter})</span>
                {opt}
              </span>
              {isAnswered && isThisOptionCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : isAnswered && isThisSelected && !isThisOptionCorrect ? (
                <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Answer Rationale */}
      {isAnswered ? (
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`text-sm font-semibold ${
                  isCorrect ? 'text-emerald-800' : 'text-rose-800'
                }`}
              >
                {isCorrect ? '答對了！' : `正解為「${currentQuestion.targetWord}」`}
              </span>
              <span className="font-mono-tabular text-xs text-slate-500">
                {currentQuestion.partOfSpeech}
              </span>
              <span className="text-sm text-slate-800">{currentQuestion.meaningZh}</span>
            </div>

            <button
              type="button"
              onClick={() =>
                speakEnglish(
                  currentQuestion.promptEn
                    ? currentQuestion.promptEn.replace('________', currentQuestion.targetWord)
                    : currentQuestion.targetWord,
                  'US'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5 text-sky-700" />
              <span>聆聽完整句子</span>
            </button>
          </div>

          {currentQuestion.sentenceZh ? (
            <p className="text-xs text-slate-600 leading-relaxed">
              中文句意：{currentQuestion.sentenceZh}
            </p>
          ) : null}
          {currentQuestion.memoryHintZh ? (
            <p className="text-xs text-slate-600 leading-relaxed">
              記憶點撥：{currentQuestion.memoryHintZh}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
            >
              {currentIdx + 1 >= questions.length ? '查看總成績與解析' : '下一題'}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
