import { STARTER_VOCABULARY } from '../data/starterVocabulary';
import type { DictionaryEntry, SrsCard, StudyStats } from '../types/vocabulary';
import { createSrsCardFromEntry, DAY_MS, getLocalDateString } from './srs';

const DECK_STORAGE_KEY = 'lexiatlas_srs_deck_v1';
const DECK_TOUCHED_KEY = 'lexiatlas_deck_touched_v1';
const STATS_STORAGE_KEY = 'lexiatlas_study_stats_v1';
const CACHE_STORAGE_KEY = 'lexiatlas_ai_cache_v1';
const AUTH_HINT_KEY = 'lexiatlas_auth_hint_v1';

export function hasAuthSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUTH_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAuthSessionHint(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.localStorage.setItem(AUTH_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(AUTH_HINT_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

export function isDeckUserModified(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DECK_TOUCHED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markDeckUserModified(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DECK_TOUCHED_KEY, '1');
  } catch {
    // Ignore storage error
  }
}

export function loadDeck(): SrsCard[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) {
      const now = Date.now();
      const seeded = STARTER_VOCABULARY.map((entry, idx) => {
        const card = createSrsCardFromEntry(entry, '', now - (8 - idx) * DAY_MS);
        // Make first 5 due right away so students can experience SRS immediately,
        // and stagger the remaining 3 across upcoming days for a realistic 7-day forecast.
        if (idx < 5) {
          card.dueAt = now;
        } else if (idx === 5) {
          card.dueAt = now + 1 * DAY_MS;
          card.intervalDays = 1;
          card.repetitions = 1;
          card.status = 'review';
        } else if (idx === 6) {
          card.dueAt = now + 2 * DAY_MS;
          card.intervalDays = 3;
          card.repetitions = 2;
          card.status = 'review';
        } else {
          card.dueAt = now + 4 * DAY_MS;
          card.intervalDays = 6;
          card.repetitions = 2;
          card.status = 'review';
        }
        return card;
      });
      saveDeck(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SrsCard[]) : [];
  } catch {
    return [];
  }
}

export function saveDeck(cards: SrsCard[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(cards));
  } catch {
    // Ignore quota failures
  }
}

export function loadStudyStats(): StudyStats {
  const today = getLocalDateString();
  const defaults: StudyStats = {
    totalReviews: 0,
    streakDays: 0,
    lastStudyDate: null,
    todayReviewCount: 0,
    todayDate: today,
  };
  if (typeof window === 'undefined') {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as StudyStats;
    return {
      ...defaults,
      ...parsed,
      todayReviewCount: parsed.todayDate === today ? parsed.todayReviewCount : 0,
      todayDate: today,
    };
  } catch {
    return defaults;
  }
}

export function saveStudyStats(stats: StudyStats): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore quota failures
  }
}

export function loadLookupCache(): Record<string, DictionaryEntry> {
  if (typeof window === 'undefined') {
    return {};
  }
  const initial: Record<string, DictionaryEntry> = {};
  for (const entry of STARTER_VOCABULARY) {
    initial[entry.word.toLowerCase()] = entry;
  }
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) {
      return initial;
    }
    const parsed = JSON.parse(raw) as Record<string, DictionaryEntry>;
    return { ...initial, ...parsed };
  } catch {
    return initial;
  }
}

export function saveLookupCache(cache: Record<string, DictionaryEntry>): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    // Keep localStorage slim (40 hot entries) for fast startup; IndexedDB persists up to 5,000 entries
    const entries = Object.entries(cache).slice(-40);
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore quota failures; IndexedDB holds full 5000-entry local cache
  }
}

const GOALS_STORAGE_KEY = 'lexiatlas_study_goals_v1';

export function loadStudyGoals(): { dailyNewTarget: number; dailyReviewTarget: number } {
  const defaults = { dailyNewTarget: 10, dailyReviewTarget: 25 };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(GOALS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<{ dailyNewTarget: number; dailyReviewTarget: number }>;
    return {
      dailyNewTarget:
        typeof parsed.dailyNewTarget === 'number' && parsed.dailyNewTarget >= 1 && parsed.dailyNewTarget <= 200
          ? Math.round(parsed.dailyNewTarget)
          : defaults.dailyNewTarget,
      dailyReviewTarget:
        typeof parsed.dailyReviewTarget === 'number' &&
        parsed.dailyReviewTarget >= 1 &&
        parsed.dailyReviewTarget <= 500
          ? Math.round(parsed.dailyReviewTarget)
          : defaults.dailyReviewTarget,
    };
  } catch {
    return defaults;
  }
}

export function saveStudyGoals(goals: { dailyNewTarget: number; dailyReviewTarget: number }): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
  } catch {
    // Ignore storage error
  }
}

