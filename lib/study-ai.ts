import { ThinkingLevel, Type } from '@google/genai';
import type {
  ClozeQuizData,
  ImageScanResult,
  WritingGradeResult,
  WritingPromptData,
} from '../src/types/vocabulary.ts';
import { findCeecEntry, formatCeecLevelLabel } from '../src/utils/ceecIndex.ts';
import { getGeminiClient, runWithGeminiModelFallback } from './dictionary-ai.ts';

const STUDY_MODEL_CANDIDATES = [
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
] as const;

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const imageScanSchema = {
  type: Type.OBJECT,
  properties: {
    detectedSummaryZh: {
      type: Type.STRING,
      description:
        'A brief Traditional Chinese summary describing the text/topic in the image and how many words were extracted.',
    },
    words: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: {
            type: Type.STRING,
            description: 'Base/lemma English word in lowercase (unless proper noun).',
          },
          partOfSpeech: {
            type: Type.STRING,
            description: 'Abbreviated part of speech as used in the image context, e.g. n., v., adj., adv.',
          },
          meaningZh: {
            type: Type.STRING,
            description: 'Concise Traditional Chinese meaning matching the image context.',
          },
          twHighSchoolLevel: {
            type: Type.STRING,
            description: 'Estimated Taiwan MOE 7000-word level, e.g. Level 4 (學測核心) or Level 5 (學測高頻).',
          },
          contextSentence: {
            type: Type.STRING,
            description: 'The exact or lightly cleaned sentence from the image containing this word.',
          },
          reasonZh: {
            type: Type.STRING,
            description: 'Short note explaining why this word is worth memorizing for high school exams.',
          },
        },
        required: [
          'word',
          'partOfSpeech',
          'meaningZh',
          'twHighSchoolLevel',
          'contextSentence',
          'reasonZh',
        ],
      },
    },
  },
  required: ['detectedSummaryZh', 'words'],
};

const clozeQuizSchema = {
  type: Type.OBJECT,
  properties: {
    titleEn: { type: Type.STRING },
    titleZh: { type: Type.STRING },
    topicTag: { type: Type.STRING, description: 'e.g. 科技與社會, 環境永續, 心理與教育' },
    passageWithBlanks: {
      type: Type.STRING,
      description:
        'A cohesive 130-180 word GSAT-style English passage with numbered placeholders {{1}}, {{2}}, ... up to the number of blanks.',
    },
    translationZh: {
      type: Type.STRING,
      description: 'Full fluent Traditional Chinese translation of the completed passage.',
    },
    wordBank: {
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
    blanks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          blankNumber: { type: Type.INTEGER },
          answerWord: { type: Type.STRING },
          partOfSpeech: { type: Type.STRING },
          explanationZh: {
            type: Type.STRING,
            description:
              'Clear GSAT-style explanation in Traditional Chinese covering context clue and grammar/part-of-speech.',
          },
        },
        required: ['blankNumber', 'answerWord', 'partOfSpeech', 'explanationZh'],
      },
    },
  },
  required: [
    'titleEn',
    'titleZh',
    'topicTag',
    'passageWithBlanks',
    'translationZh',
    'wordBank',
    'blanks',
  ],
};

export async function scanImageVocabulary(params: {
  imageBase64: string;
  mimeType: string;
  focusMode?: 'highschool' | 'all';
}): Promise<ImageScanResult> {
  const { imageBase64, mimeType, focusMode = 'highschool' } = params;

  if (!imageBase64 || imageBase64.length < 32) {
    const err = new Error('請選擇或拍攝一張清晰的英文圖片再進行偵測。') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  if (imageBase64.length > 5_000_000) {
    const err = new Error('圖片檔案過大，請裁剪或重新拍攝後再試。') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const safeMime = ALLOWED_IMAGE_MIME_TYPES.has(mimeType) ? mimeType : 'image/jpeg';
  const ai = getGeminiClient();

  const focusInstruction =
    focusMode === 'all'
      ? '請從圖片中的英文內容擷取最多 12 個具學習價值的關鍵單字（含片語或重要動詞／名詞／形容詞）。'
      : '請從圖片中的英文課文、試題或雜誌內容，優先篩選台灣高中 7000 單字 Level 3 至 Level 6 的大考高頻核心單字（最多 10 個，略過 the, is, make 等過於基礎的字）。';

  const textPart = {
    text: `你是一位台灣高中英文老師。請辨識這張圖片中的英文文字內容，並完成以下任務：
1. ${focusInstruction}
2. 將單字還原為原形（lemma，例如動詞去掉 -ed/-ing，名詞轉單數），並附上圖片語境中的詞性、道地台灣繁體中文解釋、大考級數預估，以及該字在圖片中出現的句子（若圖片只有單字表沒有例句，請寫一句符合高中程度的使用例句）。
3. 如果圖片完全沒有可辨識的英文文字，請在 detectedSummaryZh 說明原因並回傳空的 words 陣列。`,
  };

  const imagePart = {
    inlineData: {
      mimeType: safeMime,
      data: imageBase64,
    },
  };

  return runWithGeminiModelFallback(STUDY_MODEL_CANDIDATES, async (candidate) => {
    const response = await ai.models.generateContent({
      model: candidate.model,
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: imageScanSchema,
        thinkingConfig: {
          thinkingLevel: candidate.thinkingLevel,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('AI 未能辨識圖片內容，請確認照片對焦清晰後再試。');
    }

    const parsed = JSON.parse(rawText) as ImageScanResult;
    const words = Array.isArray(parsed.words)
      ? parsed.words.map((item) => {
          const officialMatch = findCeecEntry(item.word);
          return officialMatch
            ? { ...item, twHighSchoolLevel: formatCeecLevelLabel(officialMatch.level) }
            : item;
        })
      : [];
    return {
      detectedSummaryZh: parsed.detectedSummaryZh || '已完成圖片單字掃描。',
      words,
    };
  });
}

export async function generateClozeQuiz(params: {
  targetWords: { word: string; partOfSpeech: string; meaningZh: string }[];
  topicHint?: string;
}): Promise<ClozeQuizData> {
  const cleanWords = params.targetWords
    .filter((w) => w.word.trim().length > 0)
    .slice(0, 8);

  if (cleanWords.length < 4) {
    const err = new Error('請至少準備 4 個單字才能生成文意選填測驗。') as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const ai = getGeminiClient();
  const wordListText = cleanWords
    .map((w) => `- ${w.word} (${w.partOfSpeech}): ${w.meaningZh}`)
    .join('\n');

  const prompt = `請為台灣高中生設計一題仿學測「文意選填（Cloze / Contextual Vocabulary）」測驗。
目標考驗單字清單（請將其中 ${Math.min(cleanWords.length, 6)} 個單字自然融入文章作為挖空題目）：
${wordListText}
${params.topicHint ? `文章主題偏好：${params.topicHint}` : '文章主題：請挑選貼近學測閱讀測驗的科普、環境、科技或教育成長主題。'}

出題嚴格規則：
1. 文章長度約 140～180 字，文法自然流暢、符合高中 B1–B2/C1 程度。
2. 每個挖空處在 passageWithBlanks 中必須嚴格使用 {{1}}、{{2}}、{{3}} ...（依序編號）標記。
3. wordBank 請包含所有正確答案單字，再額外加入 2 個詞性或語意具誘答力的干擾單字（共 ${Math.min(cleanWords.length, 6) + 2} 個選項），並打亂 wordBank 排列順序（不可照 1, 2, 3 題號排序）。
4. 每個答案在文章中所使用的詞形，必須與 wordBank 裡的字完全一致（讓學生能直接點選填入）。
5. blanks 陣列須依 blankNumber 1 到 N 排列，每個詳解（explanationZh）用繁體中文點出「詞性線索」與「前後文語意」。`;

  return runWithGeminiModelFallback(STUDY_MODEL_CANDIDATES, async (candidate) => {
    const response = await ai.models.generateContent({
      model: candidate.model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: clozeQuizSchema,
        thinkingConfig: {
          thinkingLevel: candidate.thinkingLevel,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('AI 未能生成測驗文章，請稍後再試。');
    }

    const parsed = JSON.parse(rawText) as ClozeQuizData;
    if (!parsed.passageWithBlanks || !Array.isArray(parsed.blanks) || parsed.blanks.length === 0) {
      throw new Error('生成的測驗格式不完整，請重新出題。');
    }
    return parsed;
  });
}

const writingPromptSchema = {
  type: Type.OBJECT,
  properties: {
    exerciseType: { type: Type.STRING, description: 'translation or sentence' },
    topicTag: { type: Type.STRING, description: 'Short Traditional Chinese topic tag.' },
    chinesePrompt: {
      type: Type.STRING,
      description: 'Natural GSAT-style Traditional Chinese translation prompt or sentence-writing instruction.',
    },
    targetWords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'The exact English target words required in the response.',
    },
    grammarHintZh: {
      type: Type.STRING,
      description: 'Concise Traditional Chinese hint on sentence structure or collocation.',
    },
    referenceAnswers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 natural model English sentences using the target words.',
    },
  },
  required: [
    'exerciseType',
    'topicTag',
    'chinesePrompt',
    'targetWords',
    'grammarHintZh',
    'referenceAnswers',
  ],
};

const writingGradeSchema = {
  type: Type.OBJECT,
  properties: {
    overallBandZh: {
      type: Type.STRING,
      description: 'Concise band grade e.g. A（道地佳句）, B+（語意準確）, B（可再精進）, C（需修正文法）.',
    },
    grammarScore: { type: Type.INTEGER, description: 'Integer 0 to 5.' },
    usageScore: { type: Type.INTEGER, description: 'Integer 0 to 5.' },
    usedTargetWords: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          usedCorrectly: { type: Type.BOOLEAN },
          noteZh: { type: Type.STRING },
        },
        required: ['word', 'usedCorrectly', 'noteZh'],
      },
    },
    corrections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          revised: { type: Type.STRING },
          reasonZh: { type: Type.STRING },
        },
        required: ['original', 'revised', 'reasonZh'],
      },
    },
    feedbackZh: {
      type: Type.STRING,
      description: 'Encouraging, specific GSAT writing teacher feedback in Traditional Chinese.',
    },
    upgradedSentenceEn: {
      type: Type.STRING,
      description: 'Polished Band-A GSAT English sentence retaining the student intent.',
    },
    upgradedNoteZh: {
      type: Type.STRING,
      description: 'Short explanation of what made the upgraded sentence more natural/high-scoring.',
    },
  },
  required: [
    'overallBandZh',
    'grammarScore',
    'usageScore',
    'usedTargetWords',
    'corrections',
    'feedbackZh',
    'upgradedSentenceEn',
    'upgradedNoteZh',
  ],
};

export async function generateWritingExercise(params: {
  targetWords: { word: string; partOfSpeech: string; meaningZh: string }[];
  exerciseType?: 'translation' | 'sentence';
}): Promise<WritingPromptData> {
  const cleanWords = params.targetWords.filter((w) => w.word.trim().length > 0).slice(0, 3);
  if (cleanWords.length === 0) {
    const err = new Error('請至少提供 1 個目標單字以建立練習題。') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const exerciseType = params.exerciseType === 'sentence' ? 'sentence' : 'translation';
  const ai = getGeminiClient();
  const wordListText = cleanWords
    .map((w) => `- ${w.word} (${w.partOfSpeech}): ${w.meaningZh}`)
    .join('\n');

  const prompt =
    exerciseType === 'translation'
      ? `請為台灣高中生設計一題仿學測「中譯英」單句練習，必須自然使用以下目標單字：
${wordListText}
規則：
1. chinesePrompt 為一句貼近學測時事、教育或生活議論的流暢繁體中文句子（約 22–38 字），讓學生翻譯成英文時能自然用到上述 targetWords。
2. grammarHintZh 簡短提示核心句型與搭配詞用法（不超過 55 字）。
3. referenceAnswers 提供 2 個正確英文參考答案（第一句精準簡潔、第二句進階高分寫法）。`
      : `請為台灣高中生設計一題「目標字英文造句」練習，要求學生將以下目標單字寫成一句有意義的高中作文級英文句子：
${wordListText}
規則：
1. chinesePrompt 用繁體中文簡述一個情境或寫作要求（約 20–38 字），引導學生把 targetWords 串成完整句子。
2. grammarHintZh 簡短提示句型或搭配詞注意點（不超過 55 字）。
3. referenceAnswers 提供 2 個道地的示範英文造句。`;

  return runWithGeminiModelFallback(STUDY_MODEL_CANDIDATES, async (candidate) => {
    const response = await ai.models.generateContent({
      model: candidate.model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: writingPromptSchema,
        thinkingConfig: {
          thinkingLevel: candidate.thinkingLevel,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('AI 未能產出寫作題目，請稍後再試。');
    }

    const parsed = JSON.parse(rawText) as WritingPromptData;
    if (!parsed.chinesePrompt || !Array.isArray(parsed.referenceAnswers)) {
      throw new Error('寫作題目格式不完整，請重新出題。');
    }

    return {
      ...parsed,
      exerciseType,
      targetWords:
        Array.isArray(parsed.targetWords) && parsed.targetWords.length > 0
          ? parsed.targetWords
          : cleanWords.map((w) => w.word),
    };
  });
}

export async function gradeWritingResponse(params: {
  chinesePrompt: string;
  targetWords: string[];
  userAnswer: string;
}): Promise<WritingGradeResult> {
  const userAnswer = params.userAnswer.trim();
  if (userAnswer.length < 4) {
    const err = new Error('請輸入完整的英文句子再送出批改。') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }
  if (userAnswer.length > 600) {
    const err = new Error('句子過長，請精簡在 600 字元以內。') as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const ai = getGeminiClient();
  const targetsText = params.targetWords.join(', ');

  const prompt = `你是台灣高中學測英文閱卷老師，請批改以下學生的中譯英／造句作答：
中文題目或情境：${params.chinesePrompt}
要求使用的目標單字：${targetsText}
學生作答：${userAnswer}

評分與批改規則（一律使用台灣繁體中文）：
1. grammarScore（0–5 分）與 usageScore（0–5 分）比照大考中心翻譯／句子寫作標準客觀給分。
2. usedTargetWords 逐一檢查每個目標單字（含合理詞形變化）是否正確使用並給一句短評。
3. corrections 列出需要修正的文法、拼字、介系詞或中式英文片段（若完全正確可回傳空陣列）。
4. upgradedSentenceEn 提供保留學生原意但更道地流暢的學測 A 級潤飾例句。`;

  return runWithGeminiModelFallback(STUDY_MODEL_CANDIDATES, async (candidate) => {
    const response = await ai.models.generateContent({
      model: candidate.model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: writingGradeSchema,
        thinkingConfig: {
          thinkingLevel: candidate.thinkingLevel,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('AI 批改未回傳結果，請稍後再試。');
    }

    const parsed = JSON.parse(rawText) as WritingGradeResult;
    if (!parsed.feedbackZh || !parsed.upgradedSentenceEn) {
      throw new Error('批改結果格式不完整，請再試一次。');
    }
    return {
      ...parsed,
      grammarScore: Math.max(0, Math.min(5, Math.round(Number(parsed.grammarScore) || 0))),
      usageScore: Math.max(0, Math.min(5, Math.round(Number(parsed.usageScore) || 0))),
      corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
      usedTargetWords: Array.isArray(parsed.usedTargetWords) ? parsed.usedTargetWords : [],
    };
  });
}
