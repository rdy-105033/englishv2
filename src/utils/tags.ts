import type { SrsCard } from '../types/vocabulary';
import { isCardDue } from './srs';

export const MAX_TAGS_PER_CARD = 10;
export const MAX_TAG_LENGTH = 40;

export const SUGGESTED_PRESET_TAGS = [
  '第一次段考',
  '第二次段考',
  '第三次段考',
  '模考錯題',
  '學測高頻',
  '閱讀生字',
  '作文替換字',
] as const;

export interface TagSummary {
  name: string;
  totalCount: number;
  dueCount: number;
  masteredCount: number;
}

export function normalizeTagName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LENGTH);
}

export function normalizeTags(tags?: readonly string[]): string[] {
  if (!Array.isArray(tags) || tags.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const clean = normalizeTagName(raw);
    if (!clean) continue;
    const dedupeKey = clean.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(clean);
    if (result.length >= MAX_TAGS_PER_CARD) break;
  }
  return result;
}

export function mergeCardTags(existing: readonly string[] | undefined, additions: readonly string[]): string[] {
  return normalizeTags([...(existing ?? []), ...additions]);
}

export function removeCardTag(existing: readonly string[] | undefined, targetTag: string): string[] {
  if (!Array.isArray(existing)) return [];
  const key = normalizeTagName(targetTag).toLowerCase();
  return normalizeTags(existing).filter((t) => t.toLowerCase() !== key);
}

export function renameCardTag(
  existing: readonly string[] | undefined,
  oldTag: string,
  newTag: string
): string[] {
  const cleanNew = normalizeTagName(newTag);
  if (!Array.isArray(existing)) return [];
  const oldKey = normalizeTagName(oldTag).toLowerCase();
  const mapped = existing.map((t) =>
    normalizeTagName(t).toLowerCase() === oldKey ? cleanNew : t
  );
  return normalizeTags(mapped);
}

export function extractDeckTagSummaries(deck: readonly SrsCard[], now = Date.now()): TagSummary[] {
  const map = new Map<string, TagSummary>();
  for (const card of deck) {
    const tags = normalizeTags(card.tags);
    const due = isCardDue(card, now);
    const mastered = card.status === 'mastered';
    for (const tag of tags) {
      const existing = map.get(tag);
      if (existing) {
        existing.totalCount += 1;
        if (due) existing.dueCount += 1;
        if (mastered) existing.masteredCount += 1;
      } else {
        map.set(tag, {
          name: tag,
          totalCount: 1,
          dueCount: due ? 1 : 0,
          masteredCount: mastered ? 1 : 0,
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
}

export function isCardUntagged(card: SrsCard): boolean {
  return normalizeTags(card.tags).length === 0;
}
