import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DictionaryEntry } from '../src/types/vocabulary.ts';
import { findCeecEntry, formatCeecLevelLabel } from '../src/utils/ceecIndex.ts';
import { lookupOpenSourceDictionaryFallback } from './opensource-dictionary.ts';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      '尚未設定 GEMINI_API_KEY。請在 AI Studio 的 Secrets 面板或 Vercel 環境變數中設定有效的 Gemini API Key。'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Compact schema with Stage-1-first propertyOrdering for instant progressive streaming
const dictionarySchema = {
  type: Type.OBJECT,
  properties: {
    word: {
      type: Type.STRING,
      description: 'Canonical English lemma (lowercase unless proper noun).',
    },
    queryMatchedFrom: {
      type: Type.STRING,
      description: 'Original query only if Chinese or inflected; otherwise empty string.',
    },
    phoneticUS: {
      type: Type.STRING,
      description: 'US IPA in slashes, e.g. /pərˈsɪst/.',
    },
    phoneticUK: {
      type: Type.STRING,
      description: 'UK IPA in slashes, e.g. /pəˈsɪst/.',
    },
    cefrLevel: {
      type: Type.STRING,
      description: 'A1, A2, B1, B2, C1, or C2.',
    },
    twHighSchoolLevel: {
      type: Type.STRING,
      description: 'MOE level label e.g. 教育部第 4 級 (Level 4 · 學測核心).',
    },
    coreSummaryZh: {
      type: Type.STRING,
      description: 'One crisp Traditional Chinese sentence (<= 45 chars) summarizing core meaning.',
    },
    definitions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          partOfSpeech: { type: Type.STRING, description: 'n., v., adj., adv., prep., conj.' },
          meaningZh: { type: Type.STRING, description: 'Concise Traditional Chinese meanings.' },
          nuanceNote: {
            type: Type.STRING,
            description: 'Short grammar/usage note in Traditional Chinese (<= 45 chars).',
          },
          collocations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 high-frequency collocations with short Chinese gloss.',
          },
        },
        required: ['partOfSpeech', 'meaningZh', 'nuanceNote', 'collocations'],
        propertyOrdering: ['partOfSpeech', 'meaningZh', 'nuanceNote', 'collocations'],
      },
    },
    memoryHook: {
      type: Type.OBJECT,
      properties: {
        rootsAndAffixes: {
          type: Type.STRING,
          description: 'Concise prefix + root + suffix breakdown or syllable note.',
        },
        mnemonicZh: {
          type: Type.STRING,
          description: 'Short memorable Traditional Chinese memory hook (<= 55 chars).',
        },
      },
      required: ['rootsAndAffixes', 'mnemonicZh'],
      propertyOrdering: ['rootsAndAffixes', 'mnemonicZh'],
    },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          english: { type: Type.STRING, description: 'Natural GSAT-level sentence.' },
          chinese: { type: Type.STRING, description: 'Idiomatic Traditional Chinese translation.' },
          contextTag: { type: Type.STRING, description: 'Short tag e.g. 學測閱讀語境, 作文佳句.' },
        },
        required: ['english', 'chinese', 'contextTag'],
        propertyOrdering: ['english', 'chinese', 'contextTag'],
      },
    },
    wordFamily: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          partOfSpeech: { type: Type.STRING },
          meaningZh: { type: Type.STRING },
        },
        required: ['word', 'partOfSpeech', 'meaningZh'],
        propertyOrdering: ['word', 'partOfSpeech', 'meaningZh'],
      },
    },
    synonyms: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 useful synonyms.',
    },
    confusables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          differenceZh: { type: Type.STRING, description: 'Concise difference <= 45 chars.' },
        },
        required: ['word', 'differenceZh'],
        propertyOrdering: ['word', 'differenceZh'],
      },
    },
    examTipZh: {
      type: Type.STRING,
      description: 'One concise GSAT exam tip in Traditional Chinese (<= 65 chars).',
    },
  },
  required: [
    'word',
    'phoneticUS',
    'phoneticUK',
    'cefrLevel',
    'twHighSchoolLevel',
    'coreSummaryZh',
    'definitions',
    'memoryHook',
    'examples',
    'wordFamily',
    'synonyms',
    'confusables',
    'examTipZh',
  ],
  propertyOrdering: [
    'word',
    'queryMatchedFrom',
    'phoneticUS',
    'phoneticUK',
    'cefrLevel',
    'twHighSchoolLevel',
    'coreSummaryZh',
    'definitions',
    'memoryHook',
    'examples',
    'wordFamily',
    'synonyms',
    'confusables',
    'examTipZh',
  ],
};

const batchDictionarySchema = {
  type: Type.ARRAY,
  items: dictionarySchema,
};

const SYSTEM_INSTRUCTION = `你是台灣高中英文名師與雙語辭典主編，服務準備學測 GSAT、分科測驗的高中生。
規則（務必精簡快速，零廢話）：
1. 一律使用「台灣繁體中文」。
2. 若輸入中文或變化形（went, better），還原代表性英文原形詞條於 word，並於 queryMatchedFrom 標註原查詢。
3. 欄位極簡化以提升速度：
   - definitions：精選 1–2 個最常考詞性，每個附 2 個常用搭配詞，nuanceNote 限 45 字內。
   - examples：提供 2 句精煉道地學測語境例句。
   - wordFamily：2–3 個核心衍生字；synonyms：3 個；confusables：1–2 個大考易混淆字。
   - examTipZh：1 句精準大考考點或寫作升級建議。
4. 字根字首拆解須符合真實詞源學，不可杜撰。`;

const SERVER_LOOKUP_CACHE = new Map<string, DictionaryEntry>();
const MAX_SERVER_CACHE_SIZE = 1000;

function setServerCache(key: string, entry: DictionaryEntry) {
  if (!key) return;
  if (SERVER_LOOKUP_CACHE.size >= MAX_SERVER_CACHE_SIZE) {
    const oldestKey = SERVER_LOOKUP_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      SERVER_LOOKUP_CACHE.delete(oldestKey);
    }
  }
  SERVER_LOOKUP_CACHE.set(key, entry);
}

function finalizeDictionaryEntry(parsed: DictionaryEntry, fallbackQuery?: string): DictionaryEntry {
  const officialMatch =
    findCeecEntry(parsed.word) ?? (fallbackQuery ? findCeecEntry(fallbackQuery) : null);
  if (officialMatch) {
    parsed.twHighSchoolLevel = formatCeecLevelLabel(officialMatch.level);
  }
  return {
    ...parsed,
    queryMatchedFrom: parsed.queryMatchedFrom?.trim() || undefined,
    examples: Array.isArray(parsed.examples) ? parsed.examples : [],
    wordFamily: Array.isArray(parsed.wordFamily) ? parsed.wordFamily : [],
    synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms : [],
    confusables: Array.isArray(parsed.confusables) ? parsed.confusables : [],
  };
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findStringEnd(text: string, startQuoteIdx: number): number {
  let escaped = false;
  for (let i = startQuoteIdx + 1; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      return i;
    }
  }
  return -1;
}

function findCompositeEnd(text: string, startIdx: number, openChar: '{' | '[', closeChar: '}' | ']'): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

function extractCompletedObjectsFromIncompleteArray<T>(text: string, arrayStartIdx: number): T[] {
  const items: T[] = [];
  let i = arrayStartIdx + 1;
  while (i < text.length) {
    while (i < text.length && /[\s,]/.test(text[i])) i++;
    if (i >= text.length || text[i] === ']') break;
    if (text[i] === '{') {
      const endIdx = findCompositeEnd(text, i, '{', '}');
      if (endIdx === -1) break;
      try {
        items.push(JSON.parse(text.slice(i, endIdx + 1)) as T);
      } catch {
        break;
      }
      i = endIdx + 1;
    } else {
      break;
    }
  }
  return items;
}

/**
 * Safely parses completed top-level fields from a partially streamed JSON object.
 */
export function extractPartialDictionaryEntry(rawBuffer: string): Partial<DictionaryEntry> | null {
  const firstBrace = rawBuffer.indexOf('{');
  if (firstBrace === -1) return null;

  const text = rawBuffer.slice(firstBrace);
  const partial: Partial<DictionaryEntry> = {};
  let i = 1;

  while (i < text.length) {
    while (i < text.length && /[\s,]/.test(text[i])) i++;
    if (i >= text.length || text[i] === '}') break;
    if (text[i] !== '"') break;

    const keyEnd = findStringEnd(text, i);
    if (keyEnd === -1) break;

    let key: string;
    try {
      key = JSON.parse(text.slice(i, keyEnd + 1)) as string;
    } catch {
      break;
    }

    i = keyEnd + 1;
    while (i < text.length && /[\s:]/.test(text[i])) i++;
    if (i >= text.length) break;

    const valChar = text[i];
    if (valChar === '"') {
      const valEnd = findStringEnd(text, i);
      if (valEnd === -1) break;
      try {
        (partial as Record<string, unknown>)[key] = JSON.parse(text.slice(i, valEnd + 1));
      } catch {
        break;
      }
      i = valEnd + 1;
    } else if (valChar === '{') {
      const valEnd = findCompositeEnd(text, i, '{', '}');
      if (valEnd === -1) break;
      try {
        (partial as Record<string, unknown>)[key] = JSON.parse(text.slice(i, valEnd + 1));
      } catch {
        break;
      }
      i = valEnd + 1;
    } else if (valChar === '[') {
      const valEnd = findCompositeEnd(text, i, '[', ']');
      if (valEnd === -1) {
        if (key === 'definitions' || key === 'examples') {
          const completedItems = extractCompletedObjectsFromIncompleteArray(text, i);
          if (completedItems.length > 0) {
            (partial as Record<string, unknown>)[key] = completedItems;
          }
        }
        break;
      }
      try {
        (partial as Record<string, unknown>)[key] = JSON.parse(text.slice(i, valEnd + 1));
      } catch {
        break;
      }
      i = valEnd + 1;
    } else {
      let end = i;
      while (end < text.length && text[end] !== ',' && text[end] !== '}') end++;
      if (end >= text.length) break;
      try {
        (partial as Record<string, unknown>)[key] = JSON.parse(text.slice(i, end).trim());
      } catch {
        break;
      }
      i = end;
    }
  }

  return Object.keys(partial).length > 0 ? partial : null;
}

function buildLookupPrompt(query: string): string {
  const preMatch = findCeecEntry(query);
  const officialNote = preMatch
    ? `\n官方詞彙表：${formatCeecLevelLabel(preMatch.level)}（條目：${preMatch.displayWord} ${preMatch.pos}）。`
    : '';
  return `為台灣高中生整理極簡精準英漢字典條目：「${query}」${officialNote}`;
}

const MODEL_CANDIDATES_FAST_FIRST = [
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
] as const;

export interface GeminiErrorDetails {
  status?: number;
  apiStatus?: string;
  message: string;
  rawMessage: string;
}

export function extractGeminiErrorDetails(error: unknown): GeminiErrorDetails {
  const errObj = (error && typeof error === 'object' ? error : {}) as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    message?: unknown;
    error?: { code?: unknown; status?: unknown; message?: unknown };
  };

  let status: number | undefined;
  for (const candidate of [errObj.status, errObj.statusCode, errObj.code, errObj.error?.code]) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 100) {
      status = candidate;
      break;
    }
  }

  let apiStatus: string | undefined;
  if (typeof errObj.error?.status === 'string') {
    apiStatus = errObj.error.status.toUpperCase();
  }

  const rawMessage =
    typeof errObj.message === 'string'
      ? errObj.message
      : error instanceof Error
        ? error.message
        : String(error ?? '');

  let innerMessage = rawMessage;
  let currentText = rawMessage.trim();

  for (let depth = 0; depth < 3; depth++) {
    if (!currentText.startsWith('{')) break;
    try {
      const parsed = JSON.parse(currentText) as {
        code?: unknown;
        status?: unknown;
        message?: unknown;
        error?: { code?: unknown; status?: unknown; message?: unknown };
      };
      const payload = parsed.error && typeof parsed.error === 'object' ? parsed.error : parsed;
      if (typeof payload.code === 'number' && !status) {
        status = payload.code;
      }
      if (typeof payload.status === 'string' && !apiStatus) {
        apiStatus = payload.status.toUpperCase();
      }
      if (typeof payload.message === 'string') {
        innerMessage = payload.message;
        currentText = payload.message.trim();
        continue;
      }
    } catch {
      break;
    }
    break;
  }

  if (!status) {
    const codeMatch = rawMessage.match(/"code"\s*:\s*(\d{3})/);
    if (codeMatch) {
      status = Number(codeMatch[1]);
    }
  }

  if (!apiStatus) {
    const statusMatch = rawMessage.match(
      /"status"\s*:\s*"(UNAVAILABLE|RESOURCE_EXHAUSTED|PERMISSION_DENIED|INVALID_ARGUMENT|NOT_FOUND|DEADLINE_EXCEEDED|INTERNAL|ABORTED|Service Unavailable)"/i
    );
    if (statusMatch) {
      apiStatus = statusMatch[1].toUpperCase();
    }
  }

  return {
    status,
    apiStatus,
    message: innerMessage,
    rawMessage,
  };
}

export function isTransientGeminiError(error: unknown): boolean {
  const { status, apiStatus, message, rawMessage } = extractGeminiErrorDetails(error);
  if (
    status === 408 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return true;
  }
  if (
    apiStatus === 'UNAVAILABLE' ||
    apiStatus === 'RESOURCE_EXHAUSTED' ||
    apiStatus === 'DEADLINE_EXCEEDED' ||
    apiStatus === 'INTERNAL' ||
    apiStatus === 'ABORTED' ||
    apiStatus === 'SERVICE UNAVAILABLE'
  ) {
    return true;
  }
  const combined = `${message} ${rawMessage}`.toLowerCase();
  return (
    combined.includes('high demand') ||
    combined.includes('service unavailable') ||
    combined.includes('temporarily') ||
    combined.includes('overloaded') ||
    combined.includes('rate limit') ||
    combined.includes('quota') ||
    combined.includes('timed out') ||
    combined.includes('timeout') ||
    combined.includes('econnreset') ||
    combined.includes('etimedout') ||
    combined.includes('fetch failed') ||
    combined.includes('socket') ||
    combined.includes('ai 未回傳') ||
    combined.includes('回傳格式不完整')
  );
}

export function shouldFallbackToNextModel(error: unknown): boolean {
  const { status, apiStatus } = extractGeminiErrorDetails(error);
  if (
    status === 403 ||
    status === 404 ||
    apiStatus === 'PERMISSION_DENIED' ||
    apiStatus === 'NOT_FOUND'
  ) {
    return true;
  }
  return isTransientGeminiError(error);
}

function getRetryDelayMs(attempt: number): number {
  const base = attempt === 0 ? 450 : 900;
  return base + Math.floor(Math.random() * 250);
}

export async function runWithGeminiModelFallback<T>(
  candidates: readonly { model: string; thinkingLevel: ThinkingLevel }[],
  operation: (candidate: { model: string; thinkingLevel: ThinkingLevel }) => Promise<T>
): Promise<T> {
  let lastError: unknown;
  let preferredTransientError: unknown;

  for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
    const candidate = candidates[cIdx];
    const maxAttempts = 2;
    let tryNextModel = false;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await operation(candidate);
      } catch (error) {
        lastError = error;
        const { status, apiStatus } = extractGeminiErrorDetails(error);

        if (isTransientGeminiError(error)) {
          preferredTransientError = error;
          if (attempt + 1 < maxAttempts) {
            await sleep(getRetryDelayMs(attempt));
            continue;
          }
          tryNextModel = true;
          break;
        }

        if (
          status === 403 ||
          status === 404 ||
          apiStatus === 'PERMISSION_DENIED' ||
          apiStatus === 'NOT_FOUND'
        ) {
          tryNextModel = true;
          break;
        }

        if (shouldFallbackToNextModel(error)) {
          tryNextModel = true;
        }
        break;
      }
    }

    if (!tryNextModel) {
      break;
    }

    if (cIdx + 1 < candidates.length) {
      await sleep(250);
    }
  }

  throw mapGeminiError(preferredTransientError ?? lastError);
}

export async function lookupWordWithAI(
  rawQuery: string,
  forceRefresh = false
): Promise<DictionaryEntry> {
  const query = rawQuery.trim();
  if (!query) {
    const err = new Error('請輸入要查詢的英文單字或中文詞彙。') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  if (query.length > 80) {
    const err = new Error('查詢字數過長，請輸入單一單字或簡短片語（80 字元以內）。') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = query.toLowerCase();
  if (!forceRefresh) {
    const cached = SERVER_LOOKUP_CACHE.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const prompt = buildLookupPrompt(query);

  try {
    const ai = getGeminiClient();
    return await runWithGeminiModelFallback(MODEL_CANDIDATES_FAST_FIRST, async (candidate) => {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: dictionarySchema,
          thinkingConfig: {
            thinkingLevel: candidate.thinkingLevel,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('AI 未回傳有效內容，請稍後再試。');
      }

      const parsed = finalizeDictionaryEntry(JSON.parse(rawText) as DictionaryEntry, query);
      if (!parsed.word || !Array.isArray(parsed.definitions) || parsed.definitions.length === 0) {
        throw new Error('AI 回傳格式不完整，請重新查詢。');
      }

      setServerCache(cacheKey, parsed);
      setServerCache(parsed.word.trim().toLowerCase(), parsed);

      return parsed;
    });
  } catch (aiError) {
    const fallbackEntry = await lookupOpenSourceDictionaryFallback(query);
    if (fallbackEntry) {
      return fallbackEntry;
    }
    throw aiError;
  }
}

export async function streamLookupWordWithAI(
  rawQuery: string,
  forceRefresh: boolean,
  onPartial: (partial: Partial<DictionaryEntry>) => void
): Promise<DictionaryEntry> {
  const query = rawQuery.trim();
  if (!query) {
    const err = new Error('請輸入要查詢的英文單字或中文詞彙。') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  if (query.length > 80) {
    const err = new Error('查詢字數過長，請輸入單一單字或簡短片語（80 字元以內）。') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const cacheKey = query.toLowerCase();
  if (!forceRefresh) {
    const cached = SERVER_LOOKUP_CACHE.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const prompt = buildLookupPrompt(query);
  const preMatch = findCeecEntry(query);

  try {
    const ai = getGeminiClient();
    return await runWithGeminiModelFallback(MODEL_CANDIDATES_FAST_FIRST, async (candidate) => {
      const stream = await ai.models.generateContentStream({
        model: candidate.model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: dictionarySchema,
          thinkingConfig: {
            thinkingLevel: candidate.thinkingLevel,
          },
        },
      });

      let accumulated = '';
      let lastEmittedFingerprint = '';

      for await (const chunk of stream) {
        const piece = chunk.text;
        if (!piece) continue;
        accumulated += piece;

        const partial = extractPartialDictionaryEntry(accumulated);
        if (partial && partial.word) {
          if (preMatch) {
            partial.twHighSchoolLevel = formatCeecLevelLabel(preMatch.level);
          }
          const fingerprint = `${partial.word}|${partial.coreSummaryZh ?? ''}|${partial.definitions?.length ?? 0}|${partial.examples?.length ?? 0}|${partial.memoryHook ? 1 : 0}`;
          if (fingerprint !== lastEmittedFingerprint) {
            lastEmittedFingerprint = fingerprint;
            onPartial(partial);
          }
        }
      }

      const rawText = accumulated.trim();
      if (!rawText) {
        throw new Error('AI 未回傳有效內容，請稍後再試。');
      }

      const parsed = finalizeDictionaryEntry(JSON.parse(rawText) as DictionaryEntry, query);
      if (!parsed.word || !Array.isArray(parsed.definitions) || parsed.definitions.length === 0) {
        throw new Error('AI 回傳格式不完整，請重新查詢。');
      }

      setServerCache(cacheKey, parsed);
      setServerCache(parsed.word.trim().toLowerCase(), parsed);

      return parsed;
    });
  } catch (aiError) {
    const fallbackEntry = await lookupOpenSourceDictionaryFallback(query);
    if (fallbackEntry) {
      return fallbackEntry;
    }
    throw aiError;
  }
}

/**
 * Merges up to 12 uncached words into batched single-call Gemini requests (max 8 per API call).
 */
export async function batchLookupWordsWithAI(rawWords: string[]): Promise<{
  entries: DictionaryEntry[];
  failedWords: string[];
}> {
  const uniqueWords = Array.from(
    new Set(rawWords.map((w) => w.trim()).filter((w) => w.length > 0 && w.length <= 80))
  ).slice(0, 12);

  if (uniqueWords.length === 0) {
    return { entries: [], failedWords: [] };
  }

  const resolvedMap = new Map<string, DictionaryEntry>();
  const uncached: string[] = [];

  for (const w of uniqueWords) {
    const cached = SERVER_LOOKUP_CACHE.get(w.toLowerCase());
    if (cached) {
      resolvedMap.set(w.toLowerCase(), cached);
    } else {
      uncached.push(w);
    }
  }

  if (uncached.length === 0) {
    return {
      entries: uniqueWords.map((w) => resolvedMap.get(w.toLowerCase())!).filter(Boolean),
      failedWords: [],
    };
  }

  let ai: GoogleGenAI | null = null;
  let clientInitError: unknown = null;
  try {
    ai = getGeminiClient();
  } catch (err) {
    clientInitError = err;
  }

  const failedWords: string[] = [];

  // Process up to 8 words in a single merged AI call
  for (let i = 0; i < uncached.length; i += 8) {
    const chunk = uncached.slice(i, i + 8);
    const wordHints = chunk
      .map((w, idx) => {
        const official = findCeecEntry(w);
        return official
          ? `${idx + 1}. ${w}（${formatCeecLevelLabel(official.level)}）`
          : `${idx + 1}. ${w}`;
      })
      .join('\n');

    const prompt = `請一次為以下 ${chunk.length} 個單字各產出一筆精簡高效率的高中英漢字典條目（依順序回傳 JSON 陣列，共 ${chunk.length} 筆）：\n${wordHints}`;

    let chunkSuccess = false;
    let chunkError: unknown = clientInitError;

    if (ai) {
      try {
        const parsedList = await runWithGeminiModelFallback(
          MODEL_CANDIDATES_FAST_FIRST,
          async (candidate) => {
            const response = await ai.models.generateContent({
              model: candidate.model,
              contents: prompt,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: 'application/json',
                responseSchema: batchDictionarySchema,
                thinkingConfig: {
                  thinkingLevel: candidate.thinkingLevel,
                },
              },
            });

            const rawText = response.text?.trim();
            if (!rawText) {
              throw new Error('AI 未回傳批次查詢結果。');
            }
            const list = JSON.parse(rawText) as DictionaryEntry[];
            if (!Array.isArray(list) || list.length === 0) {
              throw new Error('批次查詢回傳格式不正確。');
            }
            return list;
          }
        );

        parsedList.forEach((rawEntry, idx) => {
          if (!rawEntry?.word || !Array.isArray(rawEntry.definitions) || rawEntry.definitions.length === 0) {
            return;
          }
          const originalWord = chunk[idx] ?? rawEntry.word;
          const finalized = finalizeDictionaryEntry(rawEntry, originalWord);
          const wordKey = finalized.word.trim().toLowerCase();
          setServerCache(wordKey, finalized);
          setServerCache(originalWord.toLowerCase(), finalized);
          resolvedMap.set(wordKey, finalized);
          resolvedMap.set(originalWord.toLowerCase(), finalized);
        });

        chunkSuccess = true;
      } catch (error) {
        chunkError = error;
      }
    }

    if (!chunkSuccess) {
      const fallbackEntries = await Promise.all(
        chunk.map(async (w) => ({
          original: w,
          entry: await lookupOpenSourceDictionaryFallback(w),
        }))
      );
      let anyFallbackResolved = false;
      for (const item of fallbackEntries) {
        if (item.entry) {
          anyFallbackResolved = true;
          resolvedMap.set(item.original.toLowerCase(), item.entry);
          resolvedMap.set(item.entry.word.trim().toLowerCase(), item.entry);
        }
      }
      if (!anyFallbackResolved && chunkError && resolvedMap.size === 0) {
        throw chunkError;
      }
    }

    for (const w of chunk) {
      if (!resolvedMap.has(w.toLowerCase())) {
        failedWords.push(w);
      }
    }
  }

  const entries: DictionaryEntry[] = [];
  const seen = new Set<string>();
  for (const w of uniqueWords) {
    const entry = resolvedMap.get(w.toLowerCase());
    if (entry) {
      const id = entry.word.trim().toLowerCase();
      if (!seen.has(id)) {
        seen.add(id);
        entries.push(entry);
      }
    }
  }

  return { entries, failedWords };
}

/**
 * Generates validated AI dictionary entries strictly from Gemini (no open-source fallback)
 * for off-peak static CEEC word-bank pre-generation scripts.
 */
export async function generateStrictBatchEntriesWithAI(
  rawWords: string[]
): Promise<Array<{ originalWord: string; entry: DictionaryEntry }>> {
  const chunk = rawWords
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && w.length <= 80)
    .slice(0, 8);

  if (chunk.length === 0) return [];

  const ai = getGeminiClient();
  const wordHints = chunk
    .map((w, idx) => {
      const official = findCeecEntry(w);
      return official
        ? `${idx + 1}. ${w}（${formatCeecLevelLabel(official.level)}，官方詞性：${official.pos}）`
        : `${idx + 1}. ${w}`;
    })
    .join('\n');

  const prompt = `請一次為以下 ${chunk.length} 個單字各產出一筆精簡高效率的高中英漢字典條目（依順序回傳 JSON 陣列，共 ${chunk.length} 筆，word 欄位請盡量保持對應原形字）：\n${wordHints}`;

  const parsedList = await runWithGeminiModelFallback(
    MODEL_CANDIDATES_FAST_FIRST,
    async (candidate) => {
      const response = await ai.models.generateContent({
        model: candidate.model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: batchDictionarySchema,
          thinkingConfig: {
            thinkingLevel: candidate.thinkingLevel,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('AI 未回傳批次查詢結果。');
      }
      const list = JSON.parse(rawText) as DictionaryEntry[];
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error('批次查詢回傳格式不正確。');
      }
      return list;
    }
  );

  const results: Array<{ originalWord: string; entry: DictionaryEntry }> = [];
  const usedIndices = new Set<number>();

  parsedList.forEach((rawEntry, idx) => {
    if (
      !rawEntry?.word ||
      !rawEntry.coreSummaryZh ||
      !Array.isArray(rawEntry.definitions) ||
      rawEntry.definitions.length === 0 ||
      !rawEntry.memoryHook
    ) {
      return;
    }

    const normalizedGenerated = rawEntry.word.trim().toLowerCase();
    let matchedIdx = chunk.findIndex(
      (w, cIdx) => !usedIndices.has(cIdx) && w.trim().toLowerCase() === normalizedGenerated
    );
    if (matchedIdx === -1 && idx < chunk.length && !usedIndices.has(idx)) {
      matchedIdx = idx;
    }
    if (matchedIdx !== -1) {
      usedIndices.add(matchedIdx);
    }

    const originalWord = matchedIdx !== -1 ? chunk[matchedIdx] : rawEntry.word;
    const finalized = finalizeDictionaryEntry(rawEntry, originalWord);
    results.push({ originalWord, entry: finalized });
  });

  return results;
}

export function mapGeminiError(lastError: unknown): Error & { statusCode?: number } {
  const { status, apiStatus, message, rawMessage } = extractGeminiErrorDetails(lastError);
  const combined = `${message} ${rawMessage}`;
  const err = new Error('AI 查詢暫時無法完成，請稍後再試。') as Error & { statusCode?: number };

  if (status === 403 || apiStatus === 'PERMISSION_DENIED' || combined.includes('PERMISSION_DENIED')) {
    err.statusCode = 403;
    err.message = 'AI 服務權限遭拒，請檢查系統環境變數設定。';
  } else if (
    status === 429 ||
    apiStatus === 'RESOURCE_EXHAUSTED' ||
    combined.includes('RESOURCE_EXHAUSTED')
  ) {
    err.statusCode = 429;
    err.message = '目前 AI 請求頻率較高，請稍候幾秒後再試。';
  } else if (
    status === 503 ||
    apiStatus === 'UNAVAILABLE' ||
    apiStatus === 'SERVICE UNAVAILABLE' ||
    /high demand|service unavailable|UNAVAILABLE/i.test(combined)
  ) {
    err.statusCode = 503;
    err.message =
      'Gemini AI 服務目前處於使用尖峰而暫時壅塞，已自動重試並切換備援模型仍忙碌中，請稍候幾秒後再試。';
  } else if (
    status === 504 ||
    status === 408 ||
    apiStatus === 'DEADLINE_EXCEEDED' ||
    /timeout|timed out/i.test(combined)
  ) {
    err.statusCode = 504;
    err.message = 'AI 回應時間逾時，請稍候再試一次。';
  } else if (status === 400 && combined.includes('API_KEY')) {
    err.statusCode = 400;
    err.message = 'API 金鑰格式無效，請確認設定是否正確。';
  } else if (status === 404 || apiStatus === 'NOT_FOUND') {
    err.statusCode = 502;
    err.message = '目前 AI 模型暫時無法使用，請稍後再試。';
  } else if (status === 500 || status === 502 || apiStatus === 'INTERNAL') {
    err.statusCode = 502;
    err.message = 'Gemini AI 服務暫時異常，請稍候再試一次。';
  } else if ((lastError as { statusCode?: number })?.statusCode) {
    err.statusCode = (lastError as { statusCode?: number }).statusCode;
    err.message =
      message && !message.trim().startsWith('{') && !combined.includes('"error"')
        ? message
        : 'AI 查詢暫時無法完成，請稍後再試。';
  } else {
    err.statusCode = 502;
    err.message =
      message && !message.trim().startsWith('{') && !combined.includes('"error"')
        ? message
        : 'AI 查詢暫時無法完成，請稍後再試。';
  }

  return err;
}
