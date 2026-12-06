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
}

export type CardStatus = 'new' | 'learning' | 'review' | 'mastered';

export type ReviewRating = 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy

export interface SrsCard {
  id: string;
  entry: DictionaryEntry;
  personalNote: string;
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
