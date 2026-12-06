import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { DictionaryEntry } from '../types/vocabulary';

function normalizeWordToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const SHARED_DICT_COLLECTION = 'shared_dictionary';
const SHARED_ALIAS_COLLECTION = 'shared_query_aliases';

function encodeUtf8Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let hex = '';
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Produces a deterministic Firestore document ID matching ^[a-zA-Z0-9_-]{1,80}$.
 */
export function toSafeWordKey(rawQuery: string): string {
  const trimmed = rawQuery.trim();
  if (!trimmed) return '';
  const normalized = normalizeWordToken(trimmed);
  if (/^[a-z0-9\s_-]+$/.test(normalized)) {
    const slug = normalized.replace(/\s+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80);
    if (slug) return slug;
  }
  return `q_${encodeUtf8Hex(trimmed.toLowerCase()).slice(0, 76)}`;
}

function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeForFirestore(entry: DictionaryEntry) {
  return {
    word: clampStr(entry.word, 80),
    phoneticUS: clampStr(entry.phoneticUS, 80),
    phoneticUK: clampStr(entry.phoneticUK, 80),
    cefrLevel: clampStr(entry.cefrLevel, 16),
    twHighSchoolLevel: clampStr(entry.twHighSchoolLevel, 80),
    coreSummaryZh: clampStr(entry.coreSummaryZh, 360) || entry.word,
    definitions: (Array.isArray(entry.definitions) ? entry.definitions : [])
      .slice(0, 6)
      .map((d) => ({
        partOfSpeech: clampStr(d.partOfSpeech, 24),
        meaningZh: clampStr(d.meaningZh, 180),
        nuanceNote: clampStr(d.nuanceNote, 260),
        collocations: (Array.isArray(d.collocations) ? d.collocations : [])
          .slice(0, 4)
          .map((c) => clampStr(c, 90))
          .filter(Boolean),
      })),
    examples: (Array.isArray(entry.examples) ? entry.examples : [])
      .slice(0, 4)
      .map((ex) => ({
        english: clampStr(ex.english, 260),
        chinese: clampStr(ex.chinese, 220),
        contextTag: clampStr(ex.contextTag, 40),
      })),
    memoryHook: {
      rootsAndAffixes: clampStr(entry.memoryHook?.rootsAndAffixes, 240),
      mnemonicZh: clampStr(entry.memoryHook?.mnemonicZh, 320),
    },
    wordFamily: (Array.isArray(entry.wordFamily) ? entry.wordFamily : [])
      .slice(0, 8)
      .map((w) => ({
        word: clampStr(w.word, 60),
        partOfSpeech: clampStr(w.partOfSpeech, 24),
        meaningZh: clampStr(w.meaningZh, 100),
      })),
    synonyms: (Array.isArray(entry.synonyms) ? entry.synonyms : [])
      .slice(0, 8)
      .map((s) => clampStr(s, 60))
      .filter(Boolean),
    confusables: (Array.isArray(entry.confusables) ? entry.confusables : [])
      .slice(0, 5)
      .map((c) => ({
        word: clampStr(c.word, 60),
        differenceZh: clampStr(c.differenceZh, 240),
      })),
    examTipZh: clampStr(entry.examTipZh, 420),
  };
}

function docDataToDictionaryEntry(
  data: Record<string, unknown>,
  matchedFrom?: string
): DictionaryEntry | null {
  if (typeof data.word !== 'string' || !Array.isArray(data.definitions) || data.definitions.length === 0) {
    return null;
  }
  const entry: DictionaryEntry = {
    word: data.word,
    phoneticUS: typeof data.phoneticUS === 'string' ? data.phoneticUS : '',
    phoneticUK: typeof data.phoneticUK === 'string' ? data.phoneticUK : '',
    cefrLevel: typeof data.cefrLevel === 'string' ? data.cefrLevel : 'B2',
    twHighSchoolLevel: typeof data.twHighSchoolLevel === 'string' ? data.twHighSchoolLevel : '',
    coreSummaryZh: typeof data.coreSummaryZh === 'string' ? data.coreSummaryZh : '',
    definitions: data.definitions as DictionaryEntry['definitions'],
    examples: Array.isArray(data.examples) ? (data.examples as DictionaryEntry['examples']) : [],
    memoryHook:
      data.memoryHook && typeof data.memoryHook === 'object'
        ? (data.memoryHook as DictionaryEntry['memoryHook'])
        : { rootsAndAffixes: '', mnemonicZh: '' },
    wordFamily: Array.isArray(data.wordFamily) ? (data.wordFamily as DictionaryEntry['wordFamily']) : [],
    synonyms: Array.isArray(data.synonyms) ? (data.synonyms as string[]) : [],
    confusables: Array.isArray(data.confusables) ? (data.confusables as DictionaryEntry['confusables']) : [],
    examTipZh: typeof data.examTipZh === 'string' ? data.examTipZh : '',
  };
  if (matchedFrom && matchedFrom.toLowerCase() !== entry.word.toLowerCase()) {
    entry.queryMatchedFrom = matchedFrom;
  }
  return entry;
}

export async function getSharedDictionaryEntry(rawQuery: string): Promise<DictionaryEntry | null> {
  const key = toSafeWordKey(rawQuery);
  if (!key) return null;

  const directPath = `${SHARED_DICT_COLLECTION}/${key}`;
  try {
    const directSnap = await getDoc(doc(db, SHARED_DICT_COLLECTION, key));
    if (directSnap.exists()) {
      return docDataToDictionaryEntry(directSnap.data() as Record<string, unknown>);
    }

    // Check alias collection (for Chinese terms or inflected forms)
    const aliasSnap = await getDoc(doc(db, SHARED_ALIAS_COLLECTION, key));
    if (aliasSnap.exists()) {
      const aliasData = aliasSnap.data() as { wordKey?: string; originalQuery?: string };
      if (aliasData.wordKey) {
        const targetSnap = await getDoc(doc(db, SHARED_DICT_COLLECTION, aliasData.wordKey));
        if (targetSnap.exists()) {
          return docDataToDictionaryEntry(
            targetSnap.data() as Record<string, unknown>,
            rawQuery.trim()
          );
        }
      }
    }
    return null;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, directPath);
    } catch {
      return null;
    }
  }
}

export async function getSharedDictionaryEntriesBatch(
  queries: string[]
): Promise<Record<string, DictionaryEntry>> {
  const results: Record<string, DictionaryEntry> = {};
  const unique = Array.from(new Set(queries.map((q) => q.trim()).filter(Boolean)));
  await Promise.all(
    unique.map(async (q) => {
      const hit = await getSharedDictionaryEntry(q);
      if (hit) {
        results[q.toLowerCase()] = hit;
        results[hit.word.trim().toLowerCase()] = hit;
      }
    })
  );
  return results;
}

export async function saveSharedDictionaryEntry(
  entry: DictionaryEntry,
  rawQuery?: string,
  overwrite = false
): Promise<void> {
  const wordKey = toSafeWordKey(entry.word);
  if (!wordKey) return;

  const sanitized = sanitizeForFirestore(entry);
  if (!sanitized.word || sanitized.definitions.length === 0) return;

  const dictRef = doc(db, SHARED_DICT_COLLECTION, wordKey);
  const dictPath = `${SHARED_DICT_COLLECTION}/${wordKey}`;

  try {
    const existingSnap = await getDoc(dictRef);
    if (!existingSnap.exists()) {
      await setDoc(dictRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (overwrite) {
      await updateDoc(dictRef, {
        phoneticUS: sanitized.phoneticUS,
        phoneticUK: sanitized.phoneticUK,
        cefrLevel: sanitized.cefrLevel,
        twHighSchoolLevel: sanitized.twHighSchoolLevel,
        coreSummaryZh: sanitized.coreSummaryZh,
        definitions: sanitized.definitions,
        examples: sanitized.examples,
        memoryHook: sanitized.memoryHook,
        wordFamily: sanitized.wordFamily,
        synonyms: sanitized.synonyms,
        confusables: sanitized.confusables,
        examTipZh: sanitized.examTipZh,
        updatedAt: serverTimestamp(),
      });
    }

    if (rawQuery) {
      const aliasKey = toSafeWordKey(rawQuery);
      if (aliasKey && aliasKey !== wordKey) {
        const aliasRef = doc(db, SHARED_ALIAS_COLLECTION, aliasKey);
        const aliasSnap = await getDoc(aliasRef);
        if (!aliasSnap.exists()) {
          await setDoc(aliasRef, {
            wordKey,
            originalQuery: clampStr(rawQuery, 80),
            createdAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, dictPath);
    } catch {
      // Non-fatal: cache write failures must not block user lookup
    }
  }
}
