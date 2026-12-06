import type { DictionaryEntry } from '../types/vocabulary';

export const STARTER_VOCABULARY: DictionaryEntry[] = [
  {
    word: 'resilient',
    phoneticUS: '/rɪˈzɪljənt/',
    phoneticUK: '/rɪˈzɪliənt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: 'Level 5 (學測高頻)',
    coreSummaryZh: '形容人在面對挫折、壓力或災難後能迅速恢復並保持韌性，或物質具有彈性。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '有韌性的；能迅速恢復的；有彈性的',
        nuanceNote: '學測閱讀最常考「心理抗壓」與「生態系／經濟復原力」的正向語氣形容詞。',
        collocations: [
          'be resilient to + N（對…有復原力）',
          'a resilient economy（具韌性的經濟體）',
          'resilient spirit（堅韌的精神）',
        ],
      },
    ],
    examples: [
      {
        english: 'Young athletes often prove remarkably resilient even after suffering a painful defeat.',
        chinese: '年輕運動員即使在經歷慘痛敗仗後，往往仍展現出驚人的韌性。',
        contextTag: '學測閱讀語境',
      },
      {
        english: 'Coral reefs are becoming less resilient to rising ocean temperatures caused by climate change.',
        chinese: '珊瑚礁對氣候變遷所引起的海水升溫，復原能力正逐漸下降。',
        contextTag: '科普文章常見',
      },
      {
        english: 'Building a resilient mindset helps high school students cope with academic pressure.',
        chinese: '培養具韌性的心態有助於高中生應對課業壓力。',
        contextTag: '英文作文佳句',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 're- (向後、再次) + sili (跳躍，同 leap) + -ent (形容詞字尾)',
      mnemonicZh: '被壓下去之後又「再次跳起來」→ 比喻彈性十足、遇挫能迅速復原的韌性。',
    },
    wordFamily: [
      { word: 'resilience', partOfSpeech: 'n.', meaningZh: '韌性；恢復力；彈性' },
      { word: 'resiliently', partOfSpeech: 'adv.', meaningZh: '有韌性地；有彈性地' },
    ],
    synonyms: ['tough', 'adaptable', 'flexible', 'hardy'],
    confusables: [
      {
        word: 'resistant',
        differenceZh: 'resistant 指「抵抗、抗拒某事物（如抗藥性、防水）」；resilient 強調「受衝擊後能彈回恢復」。',
      },
      {
        word: 'reluctant',
        differenceZh: 'reluctant 意為「不情願的、勉強的」，字首相似但字義完全不同。',
      },
    ],
    examTipZh: '大考克漏字若上下文出現 recover quickly 或 bounce back，通常就是考 resilient 或名詞 resilience。',
  },
  {
    word: 'mitigate',
    phoneticUS: '/ˈmɪtɪɡeɪt/',
    phoneticUK: '/ˈmɪtɪɡeɪt/',
    cefrLevel: 'C1',
    twHighSchoolLevel: 'Level 6 (分科進階)',
    coreSummaryZh: '使嚴重、痛苦或有害的狀況獲得「緩和、減輕」，常見於環保、政策與風險議題。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '減輕；緩和；緩解',
        nuanceNote: '及物動詞，受詞通常是負面事物（risk, impact, pain, climate change）。',
        collocations: [
          'mitigate the effects of（減輕…的影響）',
          'mitigate risks（降低風險）',
          'mitigating factors（減輕情節的因素）',
        ],
      },
    ],
    examples: [
      {
        english: 'Planting more urban trees is an effective strategy to mitigate the heat island effect.',
        chinese: '在都市種植更多樹木是減緩熱島效應的有效策略。',
        contextTag: '環境議題寫作',
      },
      {
        english: 'Emergency measures were introduced immediately to mitigate the economic damage.',
        chinese: '當局立即推出緊急措施，以減輕經濟損失。',
        contextTag: '新聞與閱讀測驗',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'mit- (溫和、柔軟，同 mild) + -ig- (做) + -ate (動詞字尾)',
      mnemonicZh: '聯想 mild（溫和的）：把尖銳嚴重的危機變得「溫和」下來，就是緩和、減輕。',
    },
    wordFamily: [
      { word: 'mitigation', partOfSpeech: 'n.', meaningZh: '減輕；緩和' },
      { word: 'mitigating', partOfSpeech: 'adj.', meaningZh: '使緩和的；情有可原的' },
    ],
    synonyms: ['alleviate', 'ease', 'lessen', 'relieve'],
    confusables: [
      {
        word: 'migrate',
        differenceZh: 'migrate 是「遷徙、移居」（bird migration）；mitigate 則是「減輕、緩和」，拼法極像務必看仔細。',
      },
      {
        word: 'militate',
        differenceZh: 'militate against 意為「對…產生不利影響」，字根為 military，與緩和無關。',
      },
    ],
    examTipZh: '在學測英文作文提出解決方案時，用 mitigate the problem 取代簡單的 make the problem smaller，能顯著提升用字層次。',
  },
  {
    word: 'ubiquitous',
    phoneticUS: '/juːˈbɪkwɪtəs/',
    phoneticUK: '/juːˈbɪkwɪtəs/',
    cefrLevel: 'C1',
    twHighSchoolLevel: 'Level 6 (分科進階)',
    coreSummaryZh: '形容事物彷彿「無所不在、隨處可見」，常見於科技產品或文化現象的描述。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '無所不在的；隨處可見的；極為普遍的',
        nuanceNote: '比 common 或 everywhere 更正式精準，常帶有一種「已經全面滲透日常」的語氣。',
        collocations: [
          'become ubiquitous（變得無所不在）',
          'ubiquitous presence（無處不在的存在）',
          'ubiquitous smartphones（隨處可見的智慧型手機）',
        ],
      },
    ],
    examples: [
      {
        english: 'Smartphones have become so ubiquitous that it is rare to see commuters without one.',
        chinese: '智慧型手機已變得無所不在，通勤族幾乎人手一機。',
        contextTag: '科技與生活寫作',
      },
      {
        english: 'Plastic packaging is virtually ubiquitous in modern supermarkets.',
        chinese: '塑膠包裝在現代超市中幾乎隨處可見。',
        contextTag: '學測閱讀語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ubique (拉丁文：到處 everywhere) + -ous (形容詞字尾)',
      mnemonicZh: '想像 U-bi-quit-ous →「有(U)比(bi)快(quit)的網路，所以到處(ous)都連得到」→ 無所不在。',
    },
    wordFamily: [{ word: 'ubiquity', partOfSpeech: 'n.', meaningZh: '無所不在；普遍存在' }],
    synonyms: ['omnipresent', 'pervasive', 'widespread', 'universal'],
    confusables: [
      {
        word: 'ambiguous',
        differenceZh: 'ambiguous 意為「模稜兩可的、含糊不清的」，兩者字尾皆為 -uous，閱讀時勿混淆。',
      },
    ],
    examTipZh: '高頻出現於科技、AI、社群媒體主題文章，常與 everywhere 或 seen in every corner 做同義改寫。',
  },
  {
    word: 'persevere',
    phoneticUS: '/ˌpɜːrsəˈvɪr/',
    phoneticUK: '/ˌpɜːsɪˈvɪə(r)/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '指面對困難或阻礙時仍「堅持不懈、鍥而不捨」，不及物動詞常接 in 或 with。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '堅持不懈；孜孜不倦；不屈不撓',
        nuanceNote: '不及物動詞（vi.），不可直接加受詞！必須搭配介系詞 in / with 或不定詞 to V。',
        collocations: [
          'persevere in + V-ing/N（堅持做某事）',
          'persevere with + N（持續進行某計畫）',
          'persevere despite obstacles（不畏阻礙堅持下去）',
        ],
      },
    ],
    examples: [
      {
        english: 'Although the experiment failed three times, the research team persevered in searching for a cure.',
        chinese: '儘管實驗失敗了三次，研究團隊仍堅持不懈地尋找治療方法。',
        contextTag: '人物傳記閱讀',
      },
      {
        english: 'If you persevere with your daily vocabulary review, your reading speed will improve.',
        chinese: '只要你持續堅持每日複習單字，你的閱讀速度就會提升。',
        contextTag: '學習與激勵語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'per- (自始至終、貫穿) + severe (嚴格、認真)',
      mnemonicZh: '「自始至終(per-)都嚴格(severe)要求自己」不放棄，就是堅持不懈。',
    },
    wordFamily: [
      { word: 'perseverance', partOfSpeech: 'n.', meaningZh: '毅力；堅持不懈' },
      { word: 'persevering', partOfSpeech: 'adj.', meaningZh: '有毅力的；不屈不撓的' },
    ],
    synonyms: ['persist', 'endure', 'hang on', 'keep at it'],
    confusables: [
      {
        word: 'preserve',
        differenceZh: 'preserve 是「保存、保護（古蹟、生態）」；persevere 才是「堅持不懈」，字母 e 與 r 的位置不同！',
      },
    ],
    examTipZh: '名詞 perseverance 是台灣學測英文作文萬用加分字，務必記熟動詞為不及物，搭配介系詞 in 或 with。',
  },
  {
    word: 'ambiguous',
    phoneticUS: '/æmˈbɪɡjuəs/',
    phoneticUK: '/æmˈbɪɡjuəs/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容語意、立場或結果「模稜兩可、有兩種以上解釋」，容易造成誤會。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '模稜兩可的；含糊不清的；有歧義的',
        nuanceNote: '常修飾 statement, wording, answer, attitude 等抽象名詞。',
        collocations: [
          'an ambiguous answer（含糊的回答）',
          'remain ambiguous about（對…態度不明確）',
          'ambiguous wording（有歧義的措辭）',
        ],
      },
    ],
    examples: [
      {
        english: 'The ending of the novel is deliberately ambiguous, leaving readers to draw their own conclusions.',
        chinese: '這部小說的結局刻意寫得模稜兩可，讓讀者自行推敲結論。',
        contextTag: '文學與藝術閱讀',
      },
      {
        english: 'Because the exam question was ambiguous, several students interpreted it differently.',
        chinese: '由於這道考題敘述含糊不清，幾位學生做出了不同的解讀。',
        contextTag: '校園生活對話',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ambi- (兩邊、雙重，同 amphibian 兩棲類) + agere (驅動) + -ous',
      mnemonicZh: '字首 ambi- 代表「兩邊都可能」，一句話能往「兩邊」解釋，就是模稜兩可、有歧義。',
    },
    wordFamily: [
      { word: 'ambiguity', partOfSpeech: 'n.', meaningZh: '含糊；歧義；不明確' },
      { word: 'unambiguous', partOfSpeech: 'adj.', meaningZh: '明確無誤的；毫不含糊的' },
    ],
    synonyms: ['vague', 'unclear', 'equivocal', 'cryptic'],
    confusables: [
      {
        word: 'ambitious',
        differenceZh: 'ambitious 意為「有野心的、有抱負的」，字首雖同為 ambi-，但意義完全不同。',
      },
    ],
    examTipZh: '反義字為 explicit（明確的）或 unambiguous（毫不含糊的），常在閱讀測驗推論作者語氣題出現。',
  },
  {
    word: 'allocate',
    phoneticUS: '/ˈæləkeɪt/',
    phoneticUK: '/ˈæləkeɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指有計畫地將時間、金錢、資源或空間「分配、撥給」特定用途或對象。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '分配；撥出；配給',
        nuanceNote: '常用句型為 allocate + 資源 + to + 對象/用途，強調有目的、系統性地安排資源。',
        collocations: [
          'allocate funds to（撥款給…）',
          'allocate time for（撥出時間做…）',
          'resource allocation（資源分配）',
        ],
      },
    ],
    examples: [
      {
        english: 'The city council decided to allocate more funds to public libraries and youth sports centers.',
        chinese: '市議會決定撥出更多經費給公共圖書館與青少年運動中心。',
        contextTag: '社會與政策議題',
      },
      {
        english: 'To prepare well for finals, you should allocate at least thirty minutes daily to English reading.',
        chinese: '為了妥善準備期末考，你每天應該至少撥出三十分鐘進行英文閱讀。',
        contextTag: '學習規劃建議',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'al- (= ad- 去、朝向) + loc (地方，同 location) + -ate (動詞字尾)',
      mnemonicZh: '把每筆錢或資源送到「各自的地方(loc)」，就是「分配、配置」。',
    },
    wordFamily: [{ word: 'allocation', partOfSpeech: 'n.', meaningZh: '分配；配給額' }],
    synonyms: ['distribute', 'assign', 'allot', 'earmark'],
    confusables: [
      {
        word: 'relocate',
        differenceZh: 'relocate 指「搬遷、重新安置地點」，字根同樣是 loc（地點），但不是分配資源。',
      },
    ],
    examTipZh: '注意固定介系詞搭配：allocate A to B（把 A 分配給 B），在文意選填與克漏字極為常見。',
  },
  {
    word: 'feasible',
    phoneticUS: '/ˈfiːzəbl/',
    phoneticUK: '/ˈfiːzəbl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '形容計畫、方案或構想在現實條件下「切實可行的、辦得到的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '可行的；切實可行的；行得通的',
        nuanceNote: '不只代表「理論上可能」，而是考慮成本、時間與人力後「實務上做得到」。',
        collocations: [
          'economically feasible（經濟上可行的）',
          'a feasible solution（可行的解決方案）',
          'it is feasible to + V（做某事是可行的）',
        ],
      },
    ],
    examples: [
      {
        english: 'While the proposal sounds exciting, it may not be financially feasible for a small school.',
        chinese: '雖然這項提案聽起來很棒，但對一所規模較小的學校而言，在財務上可能不可行。',
        contextTag: '校園與議論文',
      },
      {
        english: 'Engineers are testing whether solar-powered buses are feasible in rainy coastal cities.',
        chinese: '工程師正在測試太陽能公車在多雨的沿海城市是否可行。',
        contextTag: '科技與交通閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'feas- (做，源自法文 faire / 拉丁文 facere) + -ible (能夠…的)',
      mnemonicZh: '「能夠做得出來(-ible)的事」→ 可行的、行得通的。',
    },
    wordFamily: [
      { word: 'feasibility', partOfSpeech: 'n.', meaningZh: '可行性（常見：feasibility study 可行性評估）' },
      { word: 'infeasible', partOfSpeech: 'adj.', meaningZh: '不可行的；行不通的' },
    ],
    synonyms: ['viable', 'practical', 'workable', 'achievable'],
    confusables: [
      {
        word: 'plausible',
        differenceZh: 'plausible 指「聽起來合情合理、似乎可信（論點）」；feasible 指「實務上做得到（計畫）」。',
      },
    ],
    examTipZh: '在英文議論文或翻譯題中，形容「實務上可行」優先使用 feasible 或 viable，比 possible 更精確。',
  },
  {
    word: 'deteriorate',
    phoneticUS: '/dɪˈtɪriəreɪt/',
    phoneticUK: '/dɪˈtɪəriəreɪt/',
    cefrLevel: 'C1',
    twHighSchoolLevel: 'Level 5 (學測高頻)',
    coreSummaryZh: '描述健康、關係、建築或環境品質隨著時間「逐漸惡化、變壞」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '惡化；變壞；退化',
        nuanceNote: '通常作不及物動詞（vi.），主詞多為 health, weather, relations, condition, air quality。',
        collocations: [
          'deteriorate rapidly（迅速惡化）',
          'deteriorating health（日益惡化的健康狀況）',
          'relations deteriorated（關係惡化）',
        ],
      },
    ],
    examples: [
      {
        english: 'Because of prolonged drought, soil quality in the region began to deteriorate rapidly.',
        chinese: '由於長期乾旱，該地區的土壤品質開始迅速惡化。',
        contextTag: '自然與環境科學',
      },
      {
        english: 'The patient was rushed to the hospital after her condition deteriorated overnight.',
        chinese: '該名病患在夜間病情惡化後被緊急送往醫院。',
        contextTag: '新聞與醫療閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'de- (向下) + terior (較差的，源自拉丁文 deterior) + -ate (動詞字尾)',
      mnemonicZh: 'de- 代表「往下走」，狀態一直往下掉、變得更差，就是「惡化」。',
    },
    wordFamily: [{ word: 'deterioration', partOfSpeech: 'n.', meaningZh: '惡化；退化；變質' }],
    synonyms: ['worsen', 'decline', 'degrade', 'decay'],
    confusables: [
      {
        word: 'alleviate',
        differenceZh: '反義詞辨析：deteriorate 是狀況「惡化」，alleviate / ameliorate 則是「減輕、改善」。',
      },
    ],
    examTipZh: '學測常與 get worse 同義替換；注意其多作不及物動詞，不可寫成 deteriorate the environment（可用 damage / worsen）。',
  },
];
