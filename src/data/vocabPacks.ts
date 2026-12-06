import type { CeecLevel } from './ceecVocab';

export interface CeecTopicPack {
  id: string;
  title: string;
  topicLabel: string;
  levelRangeLabel: string;
  descriptionZh: string;
  items: { word: string; level: CeecLevel }[];
}

// Curated 108-curriculum thematic quick-picks verified 100% against the official 111 MOE Level 3-6 PDF
export const CEEC_TOPIC_PACKS: CeecTopicPack[] = [
  {
    id: 'ceec-writing-core',
    title: '學測作文論述與轉承核心字',
    topicLabel: '議論文結構與因果推論',
    levelRangeLabel: '官方第 3–5 級',
    descriptionZh: '高頻用於英文作文立論、舉例與強調重要性，對應教育部第 3 至 5 級核心詞彙。',
    items: [
      { word: 'significant', level: 3 },
      { word: 'essential', level: 4 },
      { word: 'consequence', level: 4 },
      { word: 'furthermore', level: 4 },
      { word: 'perspective', level: 5 },
      { word: 'crucial', level: 5 },
    ],
  },
  {
    id: 'ceec-tech-literacy',
    title: '科技創新與數位資訊素養',
    topicLabel: 'AI 趨勢與媒體判讀',
    levelRangeLabel: '官方第 4–6 級',
    descriptionZh: '涵蓋近年大考閱讀常見的數位科技、真偽辨識與虛擬實境主題詞彙。',
    items: [
      { word: 'digital', level: 4 },
      { word: 'artificial', level: 4 },
      { word: 'authentic', level: 4 },
      { word: 'innovation', level: 5 },
      { word: 'virtual', level: 5 },
      { word: 'computerize', level: 6 },
    ],
  },
  {
    id: 'ceec-sustainability',
    title: '環境永續與氣候變遷議題',
    topicLabel: '108 課綱環境教育',
    levelRangeLabel: '官方第 3–6 級',
    descriptionZh: '學測科普與環保議題最常考的生態平衡、排放與資源保育官方單字。',
    items: [
      { word: 'pollution', level: 3 },
      { word: 'ecosystem', level: 5 },
      { word: 'sustainable', level: 5 },
      { word: 'emission', level: 5 },
      { word: 'drought', level: 5 },
      { word: 'conserve', level: 6 },
    ],
  },
  {
    id: 'ceec-growth-mindset',
    title: '心理韌性與學習動機成長',
    topicLabel: '情緒調節與自我突破',
    levelRangeLabel: '官方第 4–6 級',
    descriptionZh: '貼近高中生準備大考心境的心理、同理與毅力詞彙，寫作與閱測雙用。',
    items: [
      { word: 'motivate', level: 4 },
      { word: 'anxiety', level: 4 },
      { word: 'compassion', level: 5 },
      { word: 'overwhelm', level: 5 },
      { word: 'persevere', level: 6 },
      { word: 'persistence', level: 6 },
    ],
  },
];
