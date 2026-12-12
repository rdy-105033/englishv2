export interface ExampleSentence {
  english: string;
  chinese: string;
  contextTag: string;
}

export interface WordDefinition {
  partOfSpeech: string;
  meaningZh: string;
  nuanceNote: string;
  collocations: string[];
}

export interface WordFamilyItem {
  word: string;
  partOfSpeech: string;
  meaningZh: string;
}

export interface ConfusableWord {
  word: string;
  differenceZh: string;
}

export interface DictionaryEntry {
  word: string;
  queryMatchedFrom?: string;
  phoneticUS: string;
  phoneticUK: string;
  cefrLevel: string;
  twHighSchoolLevel: string;
  coreSummaryZh: string;
  definitions: WordDefinition[];
  examples: ExampleSentence[];
  memoryHook: {
    rootsAndAffixes: string;
    mnemonicZh: string;
  };
  wordFamily: WordFamilyItem[];
  synonyms: string[];
  confusables: ConfusableWord[];
  examTipZh: string;
  isFallback?: boolean;
  fallbackProvider?: string;
}

export type CardStatus = 'new' | 'learning' | 'review' | 'mastered';

export type ReviewRating = 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy

export interface SrsCard {
  id: string;
  entry: DictionaryEntry;
  personalNote: string;
  tags?: string[];
  createdAt: number;
  // SM-2 algorithm state
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number | null;
  status: CardStatus;
}

export interface StudyStats {
  totalReviews: number;
  streakDays: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  todayReviewCount: number;
  todayDate: string; // YYYY-MM-DD
}

export interface ScannedWordItem {
  word: string;
  partOfSpeech: string;
  meaningZh: string;
  twHighSchoolLevel: string;
  contextSentence: string;
  reasonZh: string;
}

export interface ImageScanResult {
  detectedSummaryZh: string;
  words: ScannedWordItem[];
}

export interface ClozeWordBankOption {
  word: string;
  partOfSpeech: string;
  meaningZh: string;
}

export interface ClozeBlankItem {
  blankNumber: number;
  answerWord: string;
  partOfSpeech: string;
  explanationZh: string;
}

export interface ClozeQuizData {
  titleEn: string;
  titleZh: string;
  topicTag: string;
  passageWithBlanks: string; // Uses {{1}}, {{2}}, ... placeholders
  translationZh: string;
  wordBank: ClozeWordBankOption[];
  blanks: ClozeBlankItem[];
}

export interface VocabPack {
  id: string;
  title: string;
  levelLabel: string;
  topicLabel: string;
  descriptionZh: string;
  entries: DictionaryEntry[];
}

export interface StudyGoals {
  dailyNewTarget: number;
  dailyReviewTarget: number;
}

export interface WritingPromptData {
  exerciseType: 'translation' | 'sentence';
  topicTag: string;
  chinesePrompt: string;
  targetWords: string[];
  grammarHintZh: string;
  referenceAnswers: string[];
}

export interface WritingCorrectionItem {
  original: string;
  revised: string;
  reasonZh: string;
}

export interface WritingGradeResult {
  overallBandZh: string;
  grammarScore: number; // 0-5
  usageScore: number; // 0-5
  usedTargetWords: Array<{ word: string; usedCorrectly: boolean; noteZh: string }>;
  corrections: WritingCorrectionItem[];
  feedbackZh: string;
  upgradedSentenceEn: string;
  upgradedNoteZh: string;
}
