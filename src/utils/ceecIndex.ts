import { CEEC_RAW_ENTRIES, type CeecLevel } from '../data/ceecVocab.ts';

export interface CeecVocabEntry {
  id: string;
  displayWord: string;
  primaryWord: string;
  pos: string;
  level: CeecLevel;
  variants: string[];
  firstLetter: string;
}

export function normalizeWordToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function expandVariants(displayWord: string): { primaryWord: string; variants: string[] } {
  const slashParts = displayWord
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);

  const variantsSet = new Set<string>();
  let primaryWord = '';

  for (const part of slashParts) {
    const base = part.replace(/\([^)]*\)/g, '').trim();
    const expanded = part.replace(/[()]/g, '').trim();
    if (!primaryWord && base) {
      primaryWord = base;
    }
    if (base) {
      variantsSet.add(normalizeWordToken(base));
    }
    if (expanded) {
      variantsSet.add(normalizeWordToken(expanded));
    }
    // Also add lowercase original token with accents if any
    variantsSet.add(part.replace(/[()]/g, '').trim().toLowerCase());
  }

  if (!primaryWord) {
    primaryWord = displayWord.replace(/\([^)]*\)/g, '').trim();
  }

  return {
    primaryWord,
    variants: Array.from(variantsSet),
  };
}

export const CEEC_VOCAB_LIST: CeecVocabEntry[] = CEEC_RAW_ENTRIES.map(
  ([displayWord, pos, level]) => {
    const { primaryWord, variants } = expandVariants(displayWord);
    const firstChar = normalizeWordToken(primaryWord).charAt(0).toUpperCase();
    return {
      id: `${level}:${displayWord}`,
      displayWord,
      primaryWord,
      pos,
      level,
      variants,
      firstLetter: /[A-Z]/.test(firstChar) ? firstChar : '#',
    };
  }
);

export const CEEC_LEVEL_COUNTS = (() => {
  const counts = { 3: 0, 4: 0, 5: 0, 6: 0, total: CEEC_VOCAB_LIST.length };
  for (const item of CEEC_VOCAB_LIST) {
    counts[item.level]++;
  }
  return counts;
})();

const VARIANT_LOOKUP_MAP = (() => {
  const map = new Map<string, CeecVocabEntry>();
  for (const entry of CEEC_VOCAB_LIST) {
    for (const variant of entry.variants) {
      if (!map.has(variant)) {
        map.set(variant, entry);
      }
    }
  }
  return map;
})();

const CEEC_LETTER_BUCKETS = (() => {
  const buckets = new Map<string, CeecVocabEntry[]>();
  for (const entry of CEEC_VOCAB_LIST) {
    const existing = buckets.get(entry.firstLetter);
    if (existing) {
      existing.push(entry);
    } else {
      buckets.set(entry.firstLetter, [entry]);
    }
  }
  return buckets;
})();

export function formatCeecLevelLabel(level: CeecLevel): string {
  switch (level) {
    case 3:
      return '教育部第 3 級 (Level 3 · 基礎核心)';
    case 4:
      return '教育部第 4 級 (Level 4 · 學測核心)';
    case 5:
      return '教育部第 5 級 (Level 5 · 學測高頻)';
    case 6:
      return '教育部第 6 級 (Level 6 · 分科進階)';
  }
}

export function formatCeecShortLabel(level: CeecLevel): string {
  return `第 ${level} 級`;
}

export function findCeecEntry(word: string): CeecVocabEntry | null {
  const normalized = normalizeWordToken(word);
  if (!normalized) return null;
  return VARIANT_LOOKUP_MAP.get(normalized) ?? null;
}

export function isCeecEntryInDeck(entry: CeecVocabEntry, deckIdSet: Set<string>): boolean {
  if (deckIdSet.has(entry.primaryWord.toLowerCase())) {
    return true;
  }
  return entry.variants.some((v) => deckIdSet.has(v));
}

export function searchCeecAutocomplete(rawQuery: string, limit = 8): CeecVocabEntry[] {
  const q = normalizeWordToken(rawQuery);
  if (!q || !/^[a-z0-9'\-\s]+$/.test(q)) {
    return [];
  }

  const prefixMatches: CeecVocabEntry[] = [];
  const containsMatches: CeecVocabEntry[] = [];

  const firstChar = q.charAt(0).toUpperCase();
  const prefixPool = /[A-Z]/.test(firstChar)
    ? CEEC_LETTER_BUCKETS.get(firstChar) ?? []
    : CEEC_VOCAB_LIST;

  for (const entry of prefixPool) {
    if (entry.variants.some((v) => v.startsWith(q))) {
      prefixMatches.push(entry);
    }
  }

  // Sort prefix matches so exact match comes first, then shorter/alphabetical
  prefixMatches.sort((a, b) => {
    const aExact = a.variants.includes(q) ? 0 : 1;
    const bExact = b.variants.includes(q) ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    return a.primaryWord.localeCompare(b.primaryWord);
  });

  if (prefixMatches.length >= limit) {
    return prefixMatches.slice(0, limit);
  }

  if (q.length >= 3) {
    const prefixSet = new Set(prefixMatches);
    const needed = limit - prefixMatches.length;
    for (const entry of CEEC_VOCAB_LIST) {
      if (prefixSet.has(entry)) continue;
      if (entry.variants.some((v) => v.includes(q))) {
        containsMatches.push(entry);
        if (containsMatches.length >= needed) break;
      }
    }
  }

  return [...prefixMatches, ...containsMatches].slice(0, limit);
}

export type CeecPosCategory = 'all' | 'n.' | 'v.' | 'adj.' | 'adv.' | 'other';

export function matchesPosCategory(posString: string, category: CeecPosCategory): boolean {
  if (category === 'all') return true;
  const tokens = posString
    .replace(/[()]/g, '')
    .split('/')
    .map((t) => t.trim())
    .filter(Boolean);
  if (category === 'other') {
    return tokens.some((t) => !['n.', 'v.', 'adj.', 'adv.'].includes(t));
  }
  return tokens.includes(category);
}

export function filterCeecVocab(options: {
  query?: string;
  level?: CeecLevel | 'all';
  letter?: string | 'all';
  pos?: CeecPosCategory;
  deckStatus?: 'all' | 'saved' | 'unsaved';
  deckIdSet?: Set<string>;
}): CeecVocabEntry[] {
  const {
    query = '',
    level = 'all',
    letter = 'all',
    pos = 'all',
    deckStatus = 'all',
    deckIdSet,
  } = options;

  const q = normalizeWordToken(query);
  const sourceList =
    letter !== 'all' ? CEEC_LETTER_BUCKETS.get(letter) ?? [] : CEEC_VOCAB_LIST;

  return sourceList.filter((entry) => {
    if (level !== 'all' && entry.level !== level) return false;
    if (pos !== 'all' && !matchesPosCategory(entry.pos, pos)) return false;

    if (deckStatus !== 'all' && deckIdSet) {
      const saved = isCeecEntryInDeck(entry, deckIdSet);
      if (deckStatus === 'saved' && !saved) return false;
      if (deckStatus === 'unsaved' && saved) return false;
    }

    if (q) {
      const hit =
        entry.displayWord.toLowerCase().includes(q) ||
        entry.variants.some((v) => v.includes(q));
      if (!hit) return false;
    }

    return true;
  });
}

export function pickRandomCeecWords(options: {
  level: CeecLevel | 'all';
  count: number;
  excludeSet?: Set<string>;
}): CeecVocabEntry[] {
  const { level, count, excludeSet } = options;
  const levelPool =
    level === 'all'
      ? CEEC_VOCAB_LIST
      : CEEC_VOCAB_LIST.filter((e) => e.level === level);

  const preferred =
    excludeSet && excludeSet.size > 0
      ? levelPool.filter((e) => !isCeecEntryInDeck(e, excludeSet))
      : levelPool;

  const sourcePool = preferred.length >= count ? preferred : levelPool;
  const copy = [...sourcePool];
  // Fisher-Yates partial shuffle
  const limit = Math.min(count, copy.length);
  for (let i = 0; i < limit; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, limit);
}
