import type { CeecLevel } from '../data/ceecVocab';
import type { DictionaryEntry } from '../types/vocabulary';
import { findCeecEntry, normalizeWordToken } from './ceecIndex';

interface VocabCacheManifest {
  updatedAt?: string;
  counts?: Partial<Record<'3' | '4' | '5' | '6', number>>;
}

type LevelPackMap = Record<string, DictionaryEntry>;

let manifestPromise: Promise<VocabCacheManifest | null> | null = null;
const levelPackCache = new Map<CeecLevel, LevelPackMap>();
const levelPackPromises = new Map<CeecLevel, Promise<LevelPackMap | null>>();

async function loadManifest(): Promise<VocabCacheManifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch('/vocab-cache/manifest.json', { cache: 'no-cache' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as VocabCacheManifest;
        return data && typeof data === 'object' ? data : null;
      })
      .catch(() => null);
  }
  return manifestPromise;
}

async function loadLevelPack(level: CeecLevel): Promise<LevelPackMap | null> {
  const cached = levelPackCache.get(level);
  if (cached) return cached;

  const existingPromise = levelPackPromises.get(level);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const manifest = await loadManifest();
      const count = manifest?.counts?.[String(level) as '3' | '4' | '5' | '6'];
      if (typeof count === 'number' && count === 0) {
        levelPackCache.set(level, {});
        return {};
      }

      const res = await fetch(`/vocab-cache/level-${level}.json`);
      if (!res.ok) return null;
      const parsed = (await res.json()) as LevelPackMap;
      if (!parsed || typeof parsed !== 'object') return null;

      levelPackCache.set(level, parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      levelPackPromises.delete(level);
    }
  })();

  levelPackPromises.set(level, promise);
  return promise;
}

function matchEntryInPack(
  pack: LevelPackMap,
  rawQuery: string,
  primaryWord: string,
  variants: string[]
): DictionaryEntry | null {
  const candidates = [normalizeWordToken(primaryWord), normalizeWordToken(rawQuery), ...variants];
  for (const key of candidates) {
    if (!key) continue;
    const hit = pack[key];
    if (hit && !hit.isFallback && hit.word && Array.isArray(hit.definitions)) {
      return hit;
    }
  }
  return null;
}

export async function findPreloadedCeecEntry(rawQuery: string): Promise<DictionaryEntry | null> {
  const ceecMatch = findCeecEntry(rawQuery);
  if (!ceecMatch) return null;

  const pack = await loadLevelPack(ceecMatch.level);
  if (!pack) return null;

  const hit = matchEntryInPack(pack, rawQuery, ceecMatch.primaryWord, ceecMatch.variants);
  if (!hit) return null;

  const cleanQuery = rawQuery.trim();
  if (cleanQuery && cleanQuery.toLowerCase() !== hit.word.toLowerCase()) {
    return { ...hit, queryMatchedFrom: cleanQuery };
  }
  return hit;
}

export async function findPreloadedCeecEntriesBatch(
  rawWords: string[]
): Promise<Record<string, DictionaryEntry>> {
  const results: Record<string, DictionaryEntry> = {};
  const matchesByLevel = new Map<
    CeecLevel,
    Array<{ rawWord: string; primaryWord: string; variants: string[] }>
  >();

  for (const rawWord of rawWords) {
    const trimmed = rawWord.trim();
    if (!trimmed) continue;
    const ceecMatch = findCeecEntry(trimmed);
    if (!ceecMatch) continue;
    const list = matchesByLevel.get(ceecMatch.level) ?? [];
    list.push({ rawWord: trimmed, primaryWord: ceecMatch.primaryWord, variants: ceecMatch.variants });
    matchesByLevel.set(ceecMatch.level, list);
  }

  await Promise.all(
    Array.from(matchesByLevel.entries()).map(async ([level, items]) => {
      const pack = await loadLevelPack(level);
      if (!pack) return;
      for (const item of items) {
        const hit = matchEntryInPack(pack, item.rawWord, item.primaryWord, item.variants);
        if (hit) {
          results[item.rawWord.toLowerCase()] = hit;
          results[hit.word.trim().toLowerCase()] = hit;
        }
      }
    })
  );

  return results;
}

export async function getPreloadedEntriesForLevels(
  levels: CeecLevel[]
): Promise<DictionaryEntry[]> {
  const packs = await Promise.all(levels.map((lv) => loadLevelPack(lv)));
  const seen = new Set<string>();
  const entries: DictionaryEntry[] = [];
  for (const pack of packs) {
    if (!pack) continue;
    for (const entry of Object.values(pack)) {
      if (!entry || entry.isFallback || !entry.word || !Array.isArray(entry.definitions)) {
        continue;
      }
      const key = entry.word.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        entries.push(entry);
      }
    }
  }
  return entries;
}

