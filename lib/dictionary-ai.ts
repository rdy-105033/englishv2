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

const dictionarySchema = {
  type: Type.OBJECT,
  properties: {
    word: {
      type: Type.STRING,
      description: 'Canonical English headword in base/lemma form (lowercase unless proper noun).',
    },
    queryMatchedFrom: {
      type: Type.STRING,
      description:
        'If the user searched in Chinese or entered an inflected form, note the original query briefly; otherwise empty string.',
    },
    phoneticUS: {
      type: Type.STRING,
      description: 'American English IPA pronunciation enclosed in slashes, e.g. /pərˈsɪst/.',
    },
    phoneticUK: {
      type: Type.STRING,
      description: 'British English IPA pronunciation enclosed in slashes, e.g. /pəˈsɪst/.',
    },
    cefrLevel: {
      type: Type.STRING,
      description: 'CEFR level, one of A1, A2, B1, B2, C1, C2.',
    },
    twHighSchoolLevel: {
      type: Type.STRING,
      description:
        'Taiwan Ministry of Education 7000-word curriculum tier, e.g. Level 3 (基礎進階), Level 4 (學測核心), Level 5 (學測高頻), Level 6 (分科進階).',
    },
    coreSummaryZh: {
      type: Type.STRING,
      description: 'One concise Traditional Chinese sentence summarizing the core meaning and register.',
    },
    definitions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          partOfSpeech: {
            type: Type.STRING,
            description: 'Abbreviated part of speech, e.g. n., v., adj., adv., prep., conj.',
          },
          meaningZh: {
            type: Type.STRING,
            description: 'Clear Traditional Chinese definitions separated by semicolons.',
          },
          nuanceNote: {
            type: Type.STRING,
            description:
              'Practical usage explanation, grammar pattern (e.g. + to V / + V-ing / + prep), or tone note in Traditional Chinese.',
          },
          collocations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 high-frequency collocations with brief Traditional Chinese glosses.',
          },
        },
        required: ['partOfSpeech', 'meaningZh', 'nuanceNote', 'collocations'],
      },
    },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          english: {
            type: Type.STRING,
            description: 'Natural, high-school appropriate English sentence using the target word.',
          },
          chinese: {
            type: Type.STRING,
            description: 'Accurate, idiomatic Traditional Chinese translation.',
          },
          contextTag: {
            type: Type.STRING,
            description: 'Short label such as 學測閱讀語境, 英文作文佳句, or 校園生活對話.',
          },
        },
        required: ['english', 'chinese', 'contextTag'],
      },
    },
    memoryHook: {
      type: Type.OBJECT,
      properties: {
        rootsAndAffixes: {
          type: Type.STRING,
          description:
            'Morphological breakdown (prefix + root + suffix) with Traditional Chinese meanings, or syllable/etymology note if no clear affixes.',
        },
        mnemonicZh: {
          type: Type.STRING,
          description: 'Memorable, accurate Traditional Chinese memory tip linking root/image to meaning.',
        },
      },
      required: ['rootsAndAffixes', 'mnemonicZh'],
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
      },
    },
    synonyms: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 useful English synonyms at high school level.',
    },
    confusables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          differenceZh: { type: Type.STRING },
        },
        required: ['word', 'differenceZh'],
      },
    },
    examTipZh: {
      type: Type.STRING,
      description:
        'Targeted advice for Taiwan GSAT / high school exams (e.g., cloze traps, preposition collocations, or essay upgrade usage) in Traditional Chinese.',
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
    'examples',
    'memoryHook',
    'wordFamily',
    'synonyms',
    'confusables',
    'examTipZh',
  ],
};

const SYSTEM_INSTRUCTION = `你是一位擁有二十年教學經驗的台灣高中英文科名師與雙語辭典主編。
你的任務是為台灣高中生（準備學測 GSAT、分科測驗、全民英檢中級至中高級）整理精準、清晰、利於長期記憶的英漢單字解析。

規範：
1. 所有中文說明一律使用道地「台灣繁體中文」（例如：資訊、軟體、網路、品質、搭配詞），避免簡體字或大陸用語。
2. 如果使用者輸入中文詞彙（例如「毅力」、「環境保護」），請選出最符合高中大考核心的一個代表性英文單字作為主詞條（word），並在 queryMatchedFrom 標註原查詢詞。
3. 如果使用者輸入的是動詞過去式、複數形或比較級（例如 went, better, phenomena），可還原為原形詞條或清楚說明其詞形。
4. 解釋與例句必須貼近高中課綱、學測閱讀理解（科普、人文、環境、科技、校園）與英文寫作實用場景，每個詞條提供 2 句精煉高品質例句。
5. 字根字首拆解（rootsAndAffixes）須符合真實詞源學，不可杜撰錯誤字根；若為單純基礎字無明顯詞綴，請說明音節或語源聯想。
6. 易混淆字（confusables）請挑選學生在大考克漏字與文意選填最常搞混的字詞（例如 adapt / adopt / adept、affect / effect）並一針見血點出差異。
7. 保持精煉簡潔，不要堆砌冗長廢話。`;

const SERVER_LOOKUP_CACHE = new Map<string, DictionaryEntry>();
const MAX_SERVER_CACHE_SIZE = 500;

function setServerCache(key: string, entry: DictionaryEntry) {
  if (SERVER_LOOKUP_CACHE.size >= MAX_SERVER_CACHE_SIZE) {
    const oldestKey = SERVER_LOOKUP_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      SERVER_LOOKUP_CACHE.delete(oldestKey);
    }
  }
  SERVER_LOOKUP_CACHE.set(key, entry);
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
  const preMatch = findCeecEntry(query);
  const officialNote = preMatch
    ? `\n官方參考詞彙表資訊：此字彙列於教育部 111 學年度高中英文參考詞彙表「${formatCeecLevelLabel(preMatch.level)}」（原表條目：${preMatch.displayWord} ${preMatch.pos}）。`
    : '';
  const prompt = `請為台灣高中生整理以下查詢詞彙的完整英漢學習字典條目：「${query}」${officialNote}`;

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

        const parsed = JSON.parse(rawText) as DictionaryEntry;
        if (!parsed.word || !Array.isArray(parsed.definitions) || parsed.definitions.length === 0) {
          throw new Error('AI 回傳格式不完整，請重新查詢。');
        }

        const officialMatch = findCeecEntry(parsed.word) ?? preMatch;
        if (officialMatch) {
          parsed.twHighSchoolLevel = formatCeecLevelLabel(officialMatch.level);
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
