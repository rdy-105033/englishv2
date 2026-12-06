import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DictionaryEntry } from '../src/types/vocabulary.ts';
import { findCeecEntry, formatCeecLevelLabel } from '../src/utils/ceecIndex.ts';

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

  const ai = getGeminiClient();
  const prompt = buildLookupPrompt(query);

  const modelCandidates = [
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ] as const;

  let lastError: unknown;
  for (const candidate of modelCandidates) {
    let shouldTryNextModel = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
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
      } catch (error) {
        lastError = error;
        const status = (error as { status?: number })?.status;
        if (status === 403 || status === 404) {
          shouldTryNextModel = true;
          break;
        }
        if (status === 400) {
          break;
        }
        if (attempt === 0) {
          await sleep(400);
        }
      }
    }
    if (!shouldTryNextModel) {
      break;
    }
  }

  throw mapGeminiError(lastError);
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

  const ai = getGeminiClient();
  const prompt = buildLookupPrompt(query);
  const preMatch = findCeecEntry(query);

  const modelCandidates = [
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ] as const;

  let lastError: unknown;
  for (const candidate of modelCandidates) {
    let shouldTryNextModel = false;
    try {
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
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      if (status === 403 || status === 404) {
        shouldTryNextModel = true;
      }
      if (!shouldTryNextModel) {
        break;
      }
    }
  }

  throw mapGeminiError(lastError);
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

  const ai = getGeminiClient();
  const modelCandidates = [
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ] as const;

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
    let lastError: unknown;

    for (const candidate of modelCandidates) {
      let shouldTryNextModel = false;
      try {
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
        const parsedList = JSON.parse(rawText) as DictionaryEntry[];
        if (!Array.isArray(parsedList) || parsedList.length === 0) {
          throw new Error('批次查詢回傳格式不正確。');
        }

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
        break;
      } catch (error) {
        lastError = error;
        const status = (error as { status?: number })?.status;
        if (status === 403 || status === 404) {
          shouldTryNextModel = true;
        }
        if (!shouldTryNextModel) {
          break;
        }
      }
    }

    if (!chunkSuccess && lastError && resolvedMap.size === 0) {
      throw mapGeminiError(lastError);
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

export function mapGeminiError(lastError: unknown): Error & { statusCode?: number } {
  const message = lastError instanceof Error ? lastError.message : 'AI 處理時發生未知錯誤，請稍後再試。';
  const err = new Error(message) as Error & { statusCode?: number };
  const upstreamStatus = (lastError as { status?: number })?.status;
  if (upstreamStatus === 403 || message.includes('PERMISSION_DENIED')) {
    err.statusCode = 403;
    err.message = 'AI 服務權限遭拒，請檢查系統環境變數設定。';
  } else if (upstreamStatus === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    err.statusCode = 429;
    err.message = '目前 AI 請求頻率較高，請稍候幾秒後再試。';
  } else if (upstreamStatus === 400 && message.includes('API_KEY')) {
    err.statusCode = 400;
    err.message = 'API 金鑰格式無效，請確認設定是否正確。';
  } else if ((lastError as { statusCode?: number })?.statusCode) {
    err.statusCode = (lastError as { statusCode?: number }).statusCode;
  } else {
    err.statusCode = 502;
  }
  return err;
}
