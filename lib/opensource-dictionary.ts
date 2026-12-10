import type { DictionaryEntry, ExampleSentence, WordDefinition } from '../src/types/vocabulary.ts';
import { findCeecEntry, formatCeecLevelLabel } from '../src/utils/ceecIndex.ts';

interface FreeDictPhonetic {
  text?: string;
  audio?: string;
}

interface FreeDictDefinition {
  definition?: string;
  example?: string;
  synonyms?: string[];
}

interface FreeDictMeaning {
  partOfSpeech?: string;
  definitions?: FreeDictDefinition[];
  synonyms?: string[];
}

interface FreeDictApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: FreeDictPhonetic[];
  meanings?: FreeDictMeaning[];
}

interface WiktionaryDefinitionItem {
  definition?: string;
  examples?: string[];
  parsedExamples?: Array<{ example?: string }>;
}

interface WiktionaryLanguageSection {
  partOfSpeech?: string;
  definitions?: WiktionaryDefinitionItem[];
}

interface WiktionaryResponse {
  en?: WiktionaryLanguageSection[];
}

const REQUEST_TIMEOUT_MS = 4500;

function isEnglishHeadwordQuery(query: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9'\-\s.]*$/.test(query.trim());
}

function normalizePosAbbrev(rawPos: string | undefined): string {
  const clean = (rawPos ?? '').trim().toLowerCase();
  switch (clean) {
    case 'noun':
    case 'n':
    case 'n.':
      return 'n.';
    case 'verb':
    case 'v':
    case 'v.':
      return 'v.';
    case 'adjective':
    case 'adj':
    case 'adj.':
      return 'adj.';
    case 'adverb':
    case 'adv':
    case 'adv.':
      return 'adv.';
    case 'preposition':
    case 'prep':
    case 'prep.':
      return 'prep.';
    case 'conjunction':
    case 'conj':
    case 'conj.':
      return 'conj.';
    case 'pronoun':
    case 'pron':
    case 'pron.':
      return 'pron.';
    case 'interjection':
    case 'interj':
    case 'interj.':
      return 'interj.';
    default:
      return clean ? `${clean.replace(/\.$/, '')}.` : 'n./v.';
  }
}

function estimateCefrFromCeecLevel(level?: 3 | 4 | 5 | 6): string {
  switch (level) {
    case 3:
      return 'B1';
    case 4:
      return 'B1–B2';
    case 5:
      return 'B2';
    case 6:
      return 'C1';
    default:
      return '—';
  }
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function formatIpa(raw?: string): string {
  const clean = (raw ?? '').trim();
  if (!clean) return '';
  if (clean.startsWith('/') || clean.startsWith('[')) return clean;
  return `/${clean}/`;
}

async function fetchFreeDictionaryEntry(word: string): Promise<DictionaryEntry | null> {
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) return null;

  const data = (await res.json()) as FreeDictApiEntry[];
  if (!Array.isArray(data) || data.length === 0) return null;

  const primary = data[0];
  const resolvedWord = (primary.word || word).trim();

  let phoneticUS = '';
  let phoneticUK = '';
  for (const entry of data) {
    for (const p of entry.phonetics ?? []) {
      const text = formatIpa(p.text);
      if (!text) continue;
      const audio = (p.audio ?? '').toLowerCase();
      if (!phoneticUS && (audio.includes('-us') || audio.includes('/us'))) {
        phoneticUS = text;
      } else if (!phoneticUK && (audio.includes('-uk') || audio.includes('-gb'))) {
        phoneticUK = text;
      } else if (!phoneticUS) {
        phoneticUS = text;
      }
    }
    if (!phoneticUS && entry.phonetic) {
      phoneticUS = formatIpa(entry.phonetic);
    }
  }
  if (!phoneticUK) phoneticUK = phoneticUS;

  const definitions: WordDefinition[] = [];
  const examples: ExampleSentence[] = [];
  const synonymSet = new Set<string>();

  for (const entry of data) {
    for (const meaning of entry.meanings ?? []) {
      const pos = normalizePosAbbrev(meaning.partOfSpeech);
      const defs = (meaning.definitions ?? [])
        .map((d) => d.definition?.trim())
        .filter((d): d is string => Boolean(d));

      if (defs.length > 0 && definitions.length < 4) {
        const topDefs = defs.slice(0, 3);
        const formattedMeaning =
          topDefs.length === 1
            ? topDefs[0]
            : topDefs.map((text, idx) => `${idx + 1}. ${text}`).join(' ');

        definitions.push({
          partOfSpeech: pos,
          meaningZh: formattedMeaning,
          nuanceNote: '來源：Free Dictionary 開源英英釋義（AI 離峰後可一鍵升級完整繁中詳解）。',
          collocations: [],
        });
      }

      for (const s of meaning.synonyms ?? []) {
        const cleanSyn = s.trim();
        if (cleanSyn && cleanSyn.toLowerCase() !== resolvedWord.toLowerCase()) {
          synonymSet.add(cleanSyn);
        }
      }

      for (const d of meaning.definitions ?? []) {
        for (const s of d.synonyms ?? []) {
          const cleanSyn = s.trim();
          if (cleanSyn && cleanSyn.toLowerCase() !== resolvedWord.toLowerCase()) {
            synonymSet.add(cleanSyn);
          }
        }
        if (d.example && examples.length < 4) {
          const exText = d.example.trim();
          if (exText && !examples.some((e) => e.english === exText)) {
            examples.push({
              english: exText,
              chinese: '（開源辭典真實英文例句，升級 AI 解析後將補全中文翻譯）',
              contextTag: `Free Dictionary · ${pos}`,
            });
          }
        }
      }
    }
  }

  if (definitions.length === 0) return null;

  const ceecMatch = findCeecEntry(resolvedWord) ?? findCeecEntry(word);
  const posList = Array.from(new Set(definitions.map((d) => d.partOfSpeech))).join(' / ');

  return {
    word: resolvedWord,
    queryMatchedFrom:
      resolvedWord.toLowerCase() !== word.trim().toLowerCase() ? word.trim() : undefined,
    phoneticUS: phoneticUS || '—',
    phoneticUK: phoneticUK || '—',
    cefrLevel: estimateCefrFromCeecLevel(ceecMatch?.level),
    twHighSchoolLevel: ceecMatch
      ? formatCeecLevelLabel(ceecMatch.level)
      : '開源辭典收錄詞彙（無教育部 3–6 級標記）',
    coreSummaryZh: `已透過免費開源辭典載入「${resolvedWord}」（${posList}）之真實音標、英英釋義與例句；待 AI 離峰後可點擊「升級完整 AI 解析」補全繁中解析。`,
    definitions,
    examples,
    memoryHook: {
      rootsAndAffixes: '備援模式暫未提供字根字首拆解',
      mnemonicZh: '待 AI 服務恢復離峰後，點擊上方「升級完整 AI 解析」即可生成字根記憶法。',
    },
    wordFamily: [],
    synonyms: Array.from(synonymSet).slice(0, 6),
    confusables: [],
    examTipZh: ceecMatch
      ? `本字收錄於${formatCeecLevelLabel(ceecMatch.level)}（官方標註詞性：${ceecMatch.pos}），建議先搭配英英釋義記憶，離峰後再升級 AI 取得大考寫作與搭配詞解析。`
      : '目前以開源辭典備援顯示；離峰後可點擊「升級完整 AI 解析」取得學測考點與搭配詞建議。',
    isFallback: true,
    fallbackProvider: 'Free Dictionary API',
  };
}

async function fetchWiktionaryEntry(word: string): Promise<DictionaryEntry | null> {
  const url = `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'LexiAtlas/1.0 (https://aistudio.google.com)',
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) return null;

  const data = (await res.json()) as WiktionaryResponse;
  const sections = Array.isArray(data?.en) ? data.en : [];
  if (sections.length === 0) return null;

  const definitions: WordDefinition[] = [];
  const examples: ExampleSentence[] = [];

  for (const sec of sections) {
    const pos = normalizePosAbbrev(sec.partOfSpeech);
    const cleanedDefs: string[] = [];

    for (const item of sec.definitions ?? []) {
      const defText = stripHtmlTags(item.definition ?? '');
      if (defText && !defText.startsWith('(') && cleanedDefs.length < 3) {
        cleanedDefs.push(defText);
      } else if (defText && cleanedDefs.length < 2) {
        cleanedDefs.push(defText);
      }

      const rawExamples = [
        ...(Array.isArray(item.examples) ? item.examples : []),
        ...(Array.isArray(item.parsedExamples)
          ? item.parsedExamples.map((pe) => pe.example ?? '')
          : []),
      ];
      for (const rawEx of rawExamples) {
        if (examples.length >= 4) break;
        const cleanEx = stripHtmlTags(rawEx);
        if (cleanEx && cleanEx.length > 10 && !examples.some((e) => e.english === cleanEx)) {
          examples.push({
            english: cleanEx,
            chinese: '（Wiktionary 真實英文例句，升級 AI 解析後將補全中文翻譯）',
            contextTag: `Wiktionary · ${pos}`,
          });
        }
      }
    }

    if (cleanedDefs.length > 0 && definitions.length < 4) {
      definitions.push({
        partOfSpeech: pos,
        meaningZh:
          cleanedDefs.length === 1
            ? cleanedDefs[0]
            : cleanedDefs.map((text, idx) => `${idx + 1}. ${text}`).join(' '),
        nuanceNote: '來源：Wiktionary 開源英英釋義（AI 離峰後可一鍵升級完整繁中詳解）。',
        collocations: [],
      });
    }
  }

  if (definitions.length === 0) return null;

  const resolvedWord = word.trim();
  const ceecMatch = findCeecEntry(resolvedWord);
  const posList = Array.from(new Set(definitions.map((d) => d.partOfSpeech))).join(' / ');

  return {
    word: resolvedWord,
    phoneticUS: '—',
    phoneticUK: '—',
    cefrLevel: estimateCefrFromCeecLevel(ceecMatch?.level),
    twHighSchoolLevel: ceecMatch
      ? formatCeecLevelLabel(ceecMatch.level)
      : 'Wiktionary 開源辭典詞彙',
    coreSummaryZh: `已透過 Wiktionary 開源辭典載入「${resolvedWord}」（${posList}）之英英釋義與真實例句；待 AI 離峰後可點擊「升級完整 AI 解析」補全繁中解析。`,
    definitions,
    examples,
    memoryHook: {
      rootsAndAffixes: '備援模式暫未提供字根字首拆解',
      mnemonicZh: '待 AI 服務恢復離峰後，點擊上方「升級完整 AI 解析」即可生成字根記憶法。',
    },
    wordFamily: [],
    synonyms: [],
    confusables: [],
    examTipZh: ceecMatch
      ? `本字收錄於${formatCeecLevelLabel(ceecMatch.level)}（官方標註詞性：${ceecMatch.pos}），建議離峰後點擊「升級完整 AI 解析」取得大考考點與搭配詞。`
      : '目前以開源辭典備援顯示；離峰後可點擊「升級完整 AI 解析」取得學測考點與搭配詞建議。',
    isFallback: true,
    fallbackProvider: 'Wiktionary',
  };
}

function buildCeecOnlyFallbackEntry(query: string): DictionaryEntry | null {
  const ceecMatch = findCeecEntry(query);
  if (!ceecMatch) return null;

  const levelLabel = formatCeecLevelLabel(ceecMatch.level);
  return {
    word: ceecMatch.primaryWord,
    queryMatchedFrom:
      ceecMatch.primaryWord.toLowerCase() !== query.trim().toLowerCase() ? query.trim() : undefined,
    phoneticUS: '—',
    phoneticUK: '—',
    cefrLevel: estimateCefrFromCeecLevel(ceecMatch.level),
    twHighSchoolLevel: levelLabel,
    coreSummaryZh: `「${ceecMatch.primaryWord}」為${levelLabel}官方參考詞彙（詞性：${ceecMatch.pos}）；目前 AI 與外部辭典暫時忙碌，已先顯示官方詞庫基礎卡。`,
    definitions: [
      {
        partOfSpeech: ceecMatch.pos || 'n./v.',
        meaningZh: `教育部大考參考詞彙（${ceecMatch.displayWord}）`,
        nuanceNote: '目前無法連線取得釋義，您可先加入單字卡並於離峰時點「升級完整 AI 解析」。',
        collocations: [],
      },
    ],
    examples: [],
    memoryHook: {
      rootsAndAffixes: '離峰後點擊「升級完整 AI 解析」即可生成字根拆解',
      mnemonicZh: '待 AI 服務恢復後，可一鍵補全中文釋義、例句與記憶法。',
    },
    wordFamily: [],
    synonyms: [],
    confusables: [],
    examTipZh: `本字屬於${levelLabel}，是大考核心參考單字，離峰後請點「升級完整 AI 解析」取得完整考點。`,
    isFallback: true,
    fallbackProvider: '教育部 3–6 級參考詞彙庫',
  };
}

/**
 * Queries free, zero-key open-source English dictionary APIs (Free Dictionary API -> Wiktionary)
 * enriched with the local Taiwan MOE Level 3-6 reference word list.
 */
export async function lookupOpenSourceDictionaryFallback(
  rawQuery: string
): Promise<DictionaryEntry | null> {
  const trimmed = rawQuery.trim();
  if (!trimmed || !isEnglishHeadwordQuery(trimmed)) {
    return null;
  }

  const ceecMatch = findCeecEntry(trimmed);
  const candidates = Array.from(
    new Set(
      [trimmed.toLowerCase(), ceecMatch?.primaryWord.toLowerCase()].filter(
        (w): w is string => Boolean(w)
      )
    )
  );

  for (const candidate of candidates) {
    try {
      const freeDictEntry = await fetchFreeDictionaryEntry(candidate);
      if (freeDictEntry) {
        return freeDictEntry;
      }
    } catch {
      // Try next candidate or provider
    }
  }

  for (const candidate of candidates) {
    try {
      const wikiEntry = await fetchWiktionaryEntry(candidate);
      if (wikiEntry) {
        return wikiEntry;
      }
    } catch {
      // Try next candidate or local MOE fallback
    }
  }

  return buildCeecOnlyFallbackEntry(trimmed);
}
