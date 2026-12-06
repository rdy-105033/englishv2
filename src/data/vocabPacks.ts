import type { VocabPack } from '../types/vocabulary';

export const VOCAB_PACKS: VocabPack[] = [
  {
    id: 'level3-writing-core',
    title: 'Level 3 基礎寫作萬用核心',
    levelLabel: 'Level 3 · 基礎穩固 (B1)',
    topicLabel: '日常寫作與轉承結構',
    descriptionZh: '涵蓋高一必備與英文作文最常用的核心動詞與形容詞，建立穩定閱讀語感。',
    entries: [
      {
        word: 'essential',
        phoneticUS: '/ɪˈsenʃl/',
        phoneticUK: '/ɪˈsenʃl/',
        cefrLevel: 'B1',
        twHighSchoolLevel: 'Level 3 (基礎核心)',
        coreSummaryZh: '表示事物極為重要、不可或缺的，是取代 very important 的高分用字。',
        definitions: [
          {
            partOfSpeech: 'adj.',
            meaningZh: '極其重要的；不可或缺的；基本的',
            nuanceNote: '常用句型：It is essential for sb to V / It is essential that S (should) V。',
            collocations: [
              'play an essential role in（在…扮演關鍵角色）',
              'essential nutrients（必需營養素）',
              'be essential to/for（對…不可或缺）',
            ],
          },
        ],
        examples: [
          {
            english: 'Regular sleep is essential for high school students to maintain concentration in class.',
            chinese: '規律的睡眠對高中生維持課堂專注力至關重要。',
            contextTag: '英文作文佳句',
          },
          {
            english: 'Effective communication is essential to building trust within a team.',
            chinese: '有效溝通對於在團隊中建立信任是不可或缺的。',
            contextTag: '學測閱讀語境',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'ess- (存在，源自拉丁文 esse) + -ential (形容詞字尾)',
          mnemonicZh: '關係到事物「本質與存在」的，就是最核心、不可或缺的。',
        },
        wordFamily: [
          { word: 'essentially', partOfSpeech: 'adv.', meaningZh: '本質上；基本上' },
          { word: 'essence', partOfSpeech: 'n.', meaningZh: '本質；精華' },
        ],
        synonyms: ['vital', 'crucial', 'indispensable', 'necessary'],
        confusables: [
          {
            word: 'potential',
            differenceZh: 'potential 是「潛在的、有潛力的」；essential 則是「必要的、不可或缺的」。',
          },
        ],
        examTipZh: '遇到 It is essential that + 主詞 + (should) + 原形動詞 的假設語氣文法題時，常考原形動詞填空。',
      },
      {
        word: 'perspective',
        phoneticUS: '/pərˈspektɪv/',
        phoneticUK: '/pəˈspektɪv/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 4 (學測核心)',
        coreSummaryZh: '指看待問題的「觀點、角度」或對事物輕重緩急的客觀判斷力。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '觀點；思考角度；透視法',
            nuanceNote: '可數名詞，常搭配介系詞 from（從某個角度）。',
            collocations: [
              'from my perspective（以我的觀點來看）',
              'gain a new perspective on（對…獲得新視角）',
              'put things into perspective（客觀全面地看待事情）',
            ],
          },
        ],
        examples: [
          {
            english: 'Traveling abroad allows students to view global issues from a broader perspective.',
            chinese: '出國旅遊能讓學生從更寬廣的角度看待全球議題。',
            contextTag: '英文作文佳句',
          },
          {
            english: 'Listening to classmates with different backgrounds helped me gain a fresh perspective.',
            chinese: '傾聽不同背景同學的想法，幫助我獲得全新的視角。',
            contextTag: '校園生活對話',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'per- (穿透) + spect (看，同 inspect) + -ive',
          mnemonicZh: '「看穿(per-spect)」事物的方向，就是一個人的「觀點、角度」。',
        },
        wordFamily: [{ word: 'perspectively', partOfSpeech: 'adv.', meaningZh: '從某角度而言' }],
        synonyms: ['viewpoint', 'standpoint', 'angle', 'outlook'],
        confusables: [
          {
            word: 'prospective',
            differenceZh: 'prospective 指「未來的、有望成為…的」（prospective students 準學生）；perspective 才是「觀點」。',
          },
        ],
        examTipZh: '作文開頭或表達立場時，用 From my perspective 替換單調的 In my opinion 更顯成熟。',
      },
      {
        word: 'consequence',
        phoneticUS: '/ˈkɑːnsɪkwəns/',
        phoneticUK: '/ˈkɒnsɪkwəns/',
        cefrLevel: 'B1',
        twHighSchoolLevel: 'Level 3 (基礎核心)',
        coreSummaryZh: '指某項行為或決定所導致的「後果、結果」，通常帶有些微負面或嚴肅意味。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '結果；後果；重要性',
            nuanceNote: '常與動詞 face, suffer, bear 搭配，表示「承擔後果」。',
            collocations: [
              'as a consequence（因此；結果）',
              'face the consequences（承擔後果）',
              'serious consequences（嚴重後果）',
            ],
          },
        ],
        examples: [
          {
            english: 'Ignoring climate warnings today may lead to severe consequences for future generations.',
            chinese: '今日忽視氣候警訊，可能為未來世代帶來嚴重後果。',
            contextTag: '環境議題閱讀',
          },
          {
            english: 'He stayed up late playing games and, as a consequence, overslept on exam day.',
            chinese: '他熬夜玩遊戲，結果在考試當天睡過頭了。',
            contextTag: '轉承詞應用',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'con- (共同、緊接著) + sequ (跟隨，同 sequence) + -ence',
          mnemonicZh: '做完一件事後「緊跟(sequ)而來」的，就是它的「後果」。',
        },
        wordFamily: [
          { word: 'consequent', partOfSpeech: 'adj.', meaningZh: '隨之發生的；作為結果的' },
          { word: 'consequently', partOfSpeech: 'adv.', meaningZh: '因此；所以' },
        ],
        synonyms: ['outcome', 'result', 'aftermath', 'repercussion'],
        confusables: [
          {
            word: 'sequence',
            differenceZh: 'sequence 指「順序、一連串事件」；consequence 指「因果中的後果」。',
          },
        ],
        examTipZh: '副詞 consequently 與片語 as a consequence of (+ N) 都是學測克漏字轉承語考題的常客。',
      },
      {
        word: 'significant',
        phoneticUS: '/sɪɡˈnɪfɪkənt/',
        phoneticUK: '/sɪɡˈnɪfɪkənt/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 3 (基礎進階)',
        coreSummaryZh: '形容數量、差異或影響力「顯著的、重大的、有意義的」。',
        definitions: [
          {
            partOfSpeech: 'adj.',
            meaningZh: '顯著的；重大的；有深遠意義的',
            nuanceNote: '圖表寫作與科普文章中形容「明顯增加／差異」的核心形容詞。',
            collocations: [
              'a significant increase（顯著增加）',
              'play a significant part（扮演重要角色）',
              'statistically significant（統計上顯著的）',
            ],
          },
        ],
        examples: [
          {
            english: 'After switching to active recall, Mia noticed a significant improvement in her test scores.',
            chinese: '改用主動回想複習後，Mia 注意到她的考試成績有顯著進步。',
            contextTag: '學習與成長',
          },
          {
            english: 'There has been a significant drop in single-use plastic bags since the policy took effect.',
            chinese: '自該政策生效以來，一次性塑膠袋的使用量已顯著下降。',
            contextTag: '圖表作文語境',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'sign (記號、標誌) + -ific (產生) + -ant',
          mnemonicZh: '大到足以「留下明顯記號(sign)」的變化，就是「顯著的、重大的」。',
        },
        wordFamily: [
          { word: 'significance', partOfSpeech: 'n.', meaningZh: '重要性；意義' },
          { word: 'significantly', partOfSpeech: 'adv.', meaningZh: '顯著地；大幅地' },
        ],
        synonyms: ['notable', 'considerable', 'substantial', 'remarkable'],
        confusables: [
          {
            word: 'magnificent',
            differenceZh: 'magnificent 形容建築、風景「壯麗宏偉的」；significant 則是數據或意義上「顯著重要的」。',
          },
        ],
        examTipZh: '看圖說故事或圖表作文中，描述數據上升或下降時使用 a significant rise/drop 會非常加分。',
      },
    ],
  },
  {
    id: 'level4-tech-ai',
    title: 'Level 4 AI 科技與數位素養',
    levelLabel: 'Level 4 · 學測核心 (B2)',
    topicLabel: '科技趨勢與資訊判讀',
    descriptionZh: '精選近年學測閱讀與英文寫作最熱門的 AI、演算法與數位隱私高頻詞彙。',
    entries: [
      {
        word: 'algorithm',
        phoneticUS: '/ˈælɡərɪðəm/',
        phoneticUK: '/ˈælɡərɪðəm/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '指電腦與社群平台用來排序推薦內容、分析資料或解決問題的一套「演算法」。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '演算法；計算規則',
            nuanceNote: '可數名詞，探討社群成癮、同溫層或 AI 推薦機制時的必備詞彙。',
            collocations: [
              'social media algorithm（社群媒體演算法）',
              'algorithmic bias（演算法偏見）',
              'driven by algorithms（由演算法驅動）',
            ],
          },
        ],
        examples: [
          {
            english: 'Video platforms use recommendation algorithms to keep users watching for hours.',
            chinese: '影音平台利用推薦演算法讓使用者持續觀看數小時。',
            contextTag: '科技與媒體閱讀',
          },
          {
            english: 'Engineers are working to reduce bias in hiring algorithms.',
            chinese: '工程師正致力於減少徵才演算法中的偏見。',
            contextTag: 'AI 倫理議題',
          },
        ],
        memoryHook: {
          rootsAndAffixes: '源自波斯數學家 Al-Khwarizmi（花剌子密）的拉丁化名字',
          mnemonicZh: '聯想數學與程式中「一步一步解題的規則公式」→ 演算法。',
        },
        wordFamily: [{ word: 'algorithmic', partOfSpeech: 'adj.', meaningZh: '演算法的；依演算法運作的' }],
        synonyms: ['formula', 'procedure', 'computation', 'logic'],
        confusables: [
          {
            word: 'rhythm',
            differenceZh: 'rhythm 是音樂「節奏」；algorithm 雖然字尾拼法相近，但意為「演算法」。',
          },
        ],
        examTipZh: '近年學測常考網路「回音室效應（echo chamber）」與演算法推薦，看到 feed/recommend 通常會出現本字。',
      },
      {
        word: 'innovation',
        phoneticUS: '/ˌɪnəˈveɪʃn/',
        phoneticUK: '/ˌɪnəˈveɪʃn/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 4 (學測核心)',
        coreSummaryZh: '指科技、商業模式或教育制度上突破傳統的「創新、革新」。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '創新；革新；新發明',
            nuanceNote: '指抽象概念時不可數（technological innovation）；指具體新事物時可數（an innovation）。',
            collocations: [
              'technological innovation（科技創新）',
              'foster innovation（促進創新）',
              'breakthrough innovation（突破性創新）',
            ],
          },
        ],
        examples: [
          {
            english: 'Continuous innovation has enabled renewable energy to become much more affordable.',
            chinese: '持續的創新讓再生能源變得更加平價實惠。',
            contextTag: '科技與環保閱讀',
          },
          {
            english: 'Schools should encourage curiosity and innovation rather than pure memorization.',
            chinese: '學校應該鼓勵好奇心與創新精神，而非單純死記硬背。',
            contextTag: '教育議論文',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'in- (向內、進入) + nov (新，同 novel 新奇的) + -ation',
          mnemonicZh: '字根 nov 就是「新」：把新的想法帶進來，就是「創新」。',
        },
        wordFamily: [
          { word: 'innovate', partOfSpeech: 'v.', meaningZh: '創新；改革' },
          { word: 'innovative', partOfSpeech: 'adj.', meaningZh: '具創新性的；創新的' },
        ],
        synonyms: ['breakthrough', 'invention', 'modernization', 'novelty'],
        confusables: [
          {
            word: 'renovation',
            differenceZh: 'renovation 指「老舊建築的翻新修繕」；innovation 則是「概念或技術的創新」。',
          },
        ],
        examTipZh: '注意字根 nov = new（如 novel, novice），在閱讀測驗中看到字根 nov 可快速推測與「新」有關。',
      },
      {
        word: 'authentic',
        phoneticUS: '/ɔːˈθentɪk/',
        phoneticUK: '/ɔːˈθentɪk/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '形容資訊、畫作、文化體驗或表達「真實可信的、原汁原味的、非偽造的」。',
        definitions: [
          {
            partOfSpeech: 'adj.',
            meaningZh: '真實的；道地的；真跡的',
            nuanceNote: '在數位時代與 AI 生成內容（deepfake）議題中，常用來與 fake / fabricated 對比。',
            collocations: [
              'authentic voice（真誠的聲音）',
              'authentic cuisine（道地美食）',
              'verify whether it is authentic（查證是否屬實）',
            ],
          },
        ],
        examples: [
          {
            english: 'With AI-generated images spreading online, checking whether a photo is authentic has become harder.',
            chinese: '隨著 AI 生成影像在網路流傳，查證一張照片是否真實變得更加困難。',
            contextTag: '媒體識讀議題',
          },
          {
            english: 'The night market offers visitors an authentic taste of Taiwanese street food.',
            chinese: '夜市讓遊客能品嚐到最道地的台灣街頭美食。',
            contextTag: '台灣文化寫作',
          },
        ],
        memoryHook: {
          rootsAndAffixes: '源自希臘文 authentes（親自做的、原創作者）+ -ic',
          mnemonicZh: '作者(author)「親手做的」東西，就是「真跡、貨真價實的」。',
        },
        wordFamily: [
          { word: 'authenticity', partOfSpeech: 'n.', meaningZh: '真實性；道地性' },
          { word: 'authenticate', partOfSpeech: 'v.', meaningZh: '驗證…的真實性' },
        ],
        synonyms: ['genuine', 'real', 'original', 'credible'],
        confusables: [
          {
            word: 'authoritative',
            differenceZh: 'authoritative 指「具權威性的」；authentic 則是「真實非偽造、道地的」。',
          },
        ],
        examTipZh: '介紹台灣小吃或文化體驗時，用 authentic Taiwanese food 比 traditional 更道地自然。',
      },
      {
        word: 'automate',
        phoneticUS: '/ˈɔːtəmeɪt/',
        phoneticUK: '/ˈɔːtəmeɪt/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '將原本需要人力執行的流程或工作轉由機器或軟體「自動化運作」。',
        definitions: [
          {
            partOfSpeech: 'v.',
            meaningZh: '使自動化；自動運作',
            nuanceNote: '常用被動語態 be automated，探討未來就業與人工智慧取代人力時的關鍵動詞。',
            collocations: [
              'automated systems（自動化系統）',
              'automate repetitive tasks（使重複性工作自動化）',
            ],
          },
        ],
        examples: [
          {
            english: 'Many factories have automated repetitive assembly tasks to improve efficiency and safety.',
            chinese: '許多工廠已將重複性的組裝工作自動化，以提升效率與安全性。',
            contextTag: '產業與 AI 閱讀',
          },
          {
            english: 'While some routine jobs can be automated, roles requiring empathy remain deeply human.',
            chinese: '雖然部分例行性工作可自動化，但需要同理心的職位仍仰賴人類。',
            contextTag: '思辨型作文佳句',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'auto- (自己、自動，同 autobiography) + -mate (動作)',
          mnemonicZh: '字首 auto- 代表「自己動起來」→ 讓流程自己運作，就是「自動化」。',
        },
        wordFamily: [
          { word: 'automation', partOfSpeech: 'n.', meaningZh: '自動化' },
          { word: 'automatic', partOfSpeech: 'adj.', meaningZh: '自動的；無意識的' },
        ],
        synonyms: ['mechanize', 'streamline', 'computerize'],
        confusables: [
          {
            word: 'autonomy',
            differenceZh: 'autonomy 是「自主權、自治」（字根 nom = 法律/管理）；automation 是「機械或程式自動化」。',
          },
        ],
        examTipZh: '科技雙面刃作文題中，automation（自動化）與 job displacement（工作替代）常成對出現。',
      },
    ],
  },
  {
    id: 'level5-sustainability',
    title: 'Level 5 環境永續與氣候變遷',
    levelLabel: 'Level 5 · 學測高頻 (B2-C1)',
    topicLabel: '108課綱環境教育核心字',
    descriptionZh: '學測歷年考頻最高的自然生態與淨零永續議題字彙，附環境科學語境例句。',
    entries: [
      {
        word: 'sustainable',
        phoneticUS: '/səˈsteɪnəbl/',
        phoneticUK: '/səˈsteɪnəbl/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '指在不過度消耗資源的前提下，能夠「長期維持、永續發展的」。',
        definitions: [
          {
            partOfSpeech: 'adj.',
            meaningZh: '永續的；可持續的；能長期維持的',
            nuanceNote: '環保、農業、能源、都市規劃議題最核心形容詞，對應聯合國 SDGs 概念。',
            collocations: [
              'sustainable development（永續發展）',
              'sustainable energy（永續能源）',
              'environmentally sustainable（對環境永續的）',
            ],
          },
        ],
        examples: [
          {
            english: 'Switching from disposable tableware to reusable containers is a simple step toward a sustainable lifestyle.',
            chinese: '將免洗餐具改為可重複使用的容器，是邁向永續生活形態的簡單一步。',
            contextTag: '生活減塑寫作',
          },
          {
            english: 'Experts warn that current groundwater extraction rates are no longer sustainable.',
            chinese: '專家警告，目前的地下水抽取速度已不再具永續性。',
            contextTag: '學測科普閱讀',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'sus- (= sub- 在下方) + tain (握住、支撐，同 maintain) + -able',
          mnemonicZh: '在下方「一直撐住(tain)」不讓它垮掉 →「可長期維持的、永續的」。',
        },
        wordFamily: [
          { word: 'sustain', partOfSpeech: 'v.', meaningZh: '維持；支撐；承受' },
          { word: 'sustainability', partOfSpeech: 'n.', meaningZh: '永續性；可持續發展' },
        ],
        synonyms: ['viable', 'renewable', 'eco-friendly', 'maintainable'],
        confusables: [
          {
            word: 'substantial',
            differenceZh: 'substantial 意為「大量的、實質的」；sustainable 則是「可長期維持的、永續的」。',
          },
        ],
        examTipZh: '看到字根 tain = hold（contain, maintain, retain, sustain），記住 sustain 強調「撐住並延續下去」。',
      },
      {
        word: 'biodiversity',
        phoneticUS: '/ˌbaɪoʊdaɪˈvɜːrsəti/',
        phoneticUK: '/ˌbaɪəʊdaɪˈvɜːsəti/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '指自然界中物種、基因與生態系統豐富多變的「生物多樣性」。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '生物多樣性',
            nuanceNote: '不可數名詞，常與 preserve / protect / loss of 搭配。',
            collocations: [
              'protect biodiversity（保護生物多樣性）',
              'loss of biodiversity（生物多樣性流失）',
              'marine biodiversity（海洋生物多樣性）',
            ],
          },
        ],
        examples: [
          {
            english: 'Wetlands play a vital role in preserving local biodiversity and preventing floods.',
            chinese: '濕地在維護當地生物多樣性與防洪方面扮演關鍵角色。',
            contextTag: '生態保育閱讀',
          },
          {
            english: 'Deforestation threatens biodiversity by destroying the habitats of thousands of species.',
            chinese: '濫伐森林破壞數千種物種的棲息地，進而威脅生物多樣性。',
            contextTag: '環境議題寫作',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'bio- (生命、生物，同 biology) + diversity (多樣性)',
          mnemonicZh: '直譯組合字：bio（生物）+ diversity（多樣性）＝ 生物多樣性。',
        },
        wordFamily: [{ word: 'diverse', partOfSpeech: 'adj.', meaningZh: '多元的；多樣化的' }],
        synonyms: ['ecological variety', 'species richness'],
        confusables: [
          {
            word: 'adversity',
            differenceZh: 'adversity 意為「逆境、困境」（ad- 反對 + vers 轉）；diversity 才是「多樣性」。',
          },
        ],
        examTipZh: '科普閱讀提到 habitat loss 或 endangered species 時，主旨句經常圍繞在 biodiversity 的重要性。',
      },
      {
        word: 'emission',
        phoneticUS: '/ɪˈmɪʃn/',
        phoneticUK: '/ɪˈmɪʃn/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '指汽車、工廠或發電廠向大氣釋放氣體或廢熱的「排放（物）」。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '排放；排放物（尤指溫室氣體）',
            nuanceNote: '談論「碳排放」時通常用複數形 carbon emissions。',
            collocations: [
              'carbon emissions（碳排放）',
              'cut greenhouse gas emissions（減少溫室氣體排放）',
              'zero-emission vehicles（零排放交通工具）',
            ],
          },
        ],
        examples: [
          {
            english: 'Taking public transportation helps reduce carbon emissions per person.',
            chinese: '搭乘大眾運輸工具有助於降低人均碳排放量。',
            contextTag: '生活減碳寫作',
          },
          {
            english: 'Many nations have pledged to reach net-zero emissions by 2050.',
            chinese: '許多國家已承諾在 2050 年前達成淨零排放。',
            contextTag: '國際新聞閱讀',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'e- (= ex- 向外) + miss (送出，同 transmit) + -ion',
          mnemonicZh: '把廢氣「向外(e-)送出去(miss)」→ 排放（物）。',
        },
        wordFamily: [{ word: 'emit', partOfSpeech: 'v.', meaningZh: '排放；發出（光、熱、氣體）' }],
        synonyms: ['discharge', 'release', 'exhaust'],
        confusables: [
          {
            word: 'omission',
            differenceZh: 'omission（動詞 omit）是「遺漏、省略」；emission（動詞 emit）是「排放、散發」。',
          },
        ],
        examTipZh: '動詞 emit 過去式與過去分詞需重複 t：emitted，拼寫測驗與中譯英特別容易漏寫一個 t。',
      },
      {
        word: 'conserve',
        phoneticUS: '/kənˈsɜːrv/',
        phoneticUK: '/kənˈsɜːv/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 4 (學測核心)',
        coreSummaryZh: '強調「節約使用、妥善保育」，避免水、電或自然資源被浪費耗盡。',
        definitions: [
          {
            partOfSpeech: 'v.',
            meaningZh: '節約；保育；保存（資源或能量）',
            nuanceNote: '及物動詞，常搭配 water, energy, electricity, wildlife。',
            collocations: [
              'conserve energy（節約能源）',
              'wildlife conservation（野生動物保育）',
              'water conservation（節約用水）',
            ],
          },
        ],
        examples: [
          {
            english: 'Turning off lights when leaving a room is an easy way to conserve electricity.',
            chinese: '離開房間時隨手關燈是節約用電的簡便方法。',
            contextTag: '校園與生活日常',
          },
          {
            english: 'National parks were established to conserve endangered forests and native animals.',
            chinese: '設立國家公園是為了保育瀕危森林與原生動物。',
            contextTag: '生態保育閱讀',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'con- (完全、一起) + serv (保留、守護，同 preserve) + -e',
          mnemonicZh: '把珍貴的水電與自然資源「一起守護(serv)下來」不浪費，就是節約、保育。',
        },
        wordFamily: [
          { word: 'conservation', partOfSpeech: 'n.', meaningZh: '保育；節約' },
          { word: 'conservative', partOfSpeech: 'adj.', meaningZh: '保守的；謹慎的' },
        ],
        synonyms: ['preserve', 'save', 'safeguard', 'protect'],
        confusables: [
          {
            word: 'conversation',
            differenceZh: 'conversation 是「對話、交談」；conservation 是「資源保育、節約」，拼法極相似千萬別看錯！',
          },
        ],
        examTipZh: '注意名詞 conservation（保育）與 conversation（對話）只差幾個字母順序，是閱讀與克漏字經典陷阱。',
      },
    ],
  },
  {
    id: 'level5-psychology-growth',
    title: 'Level 5 心理健康與學習成長',
    levelLabel: 'Level 5 · 學測高頻 (B2)',
    topicLabel: '情緒管理、拖延與學習動機',
    descriptionZh: '貼近高中生學習壓力的心理學與自律相關字彙，寫自傳與反思類作文極為實用。',
    entries: [
      {
        word: 'procrastinate',
        phoneticUS: '/prəˈkræstɪneɪt/',
        phoneticUK: '/prəˈkræstɪneɪt/',
        cefrLevel: 'C1',
        twHighSchoolLevel: 'Level 6 (分科進階)',
        coreSummaryZh: '指明知應該完成某事，卻不斷藉故「拖延、延後到明天再做」。',
        definitions: [
          {
            partOfSpeech: 'v.',
            meaningZh: '拖延；耽擱；延宕',
            nuanceNote: '多作不及物動詞，可搭配 on + 任務（procrastinate on assignments）。',
            collocations: [
              'stop procrastinating（停止拖延）',
              'procrastinate on homework（拖延作業）',
              'overcome procrastination（克服拖延症）',
            ],
          },
        ],
        examples: [
          {
            english: 'Students often procrastinate on difficult essays when they feel overwhelmed by perfectionism.',
            chinese: '當學生因完美主義而感到壓力過大時，往往會拖延撰寫困難的作文。',
            contextTag: '學習心理閱讀',
          },
          {
            english: 'Breaking a large project into small steps makes you less likely to procrastinate.',
            chinese: '把大型專題拆解成小步驟，會讓你比較不容易拖延。',
            contextTag: '時間管理建議',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'pro- (推向前面) + crastinus (明天的，源自拉丁文 cras 明天) + -ate',
          mnemonicZh: '把今天該做的事一直「推到(pro-)明天(cras)」→ 拖延、犯拖延症。',
        },
        wordFamily: [{ word: 'procrastination', partOfSpeech: 'n.', meaningZh: '拖延；拖延症' }],
        synonyms: ['delay', 'postpone', 'put off', 'stall'],
        confusables: [
          {
            word: 'postpone',
            differenceZh: 'postpone 通常指「正式安排將會議或比賽延期」；procrastinate 強調心理逃避而「習慣性拖延」。',
          },
        ],
        examTipZh: '心理科普文章常探討 procrastination 並非懶惰，而是情緒調節問題（emotional regulation）。',
      },
      {
        word: 'empathy',
        phoneticUS: '/ˈempəθi/',
        phoneticUK: '/ˈempəθi/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '指能夠設身處地站到他人立場、感同身受理解他人情緒的「同理心」。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '同理心；感同身受',
            nuanceNote: '不可數名詞，常搭配 feel empathy for / show empathy toward。',
            collocations: [
              'develop empathy（培養同理心）',
              'show empathy for others（對他人展現同理心）',
              'lack empathy（缺乏同理心）',
            ],
          },
        ],
        examples: [
          {
            english: 'Reading fiction helps teenagers develop empathy by experiencing the world through diverse characters.',
            chinese: '閱讀小說能讓青少年透過不同角色體驗世界，進而培養同理心。',
            contextTag: '教育與人文閱讀',
          },
          {
            english: 'True empathy means listening quietly without rushing to judge another person.',
            chinese: '真正的同理心意味著靜靜傾聽，而非急著評斷對方。',
            contextTag: '品格寫作佳句',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'em- (= en- 進入) + pathy (感受、情感，同 sympathy)',
          mnemonicZh: '走「進(em-)」別人的內心「感受(pathy)」他人的處境 → 同理心。',
        },
        wordFamily: [
          { word: 'empathetic', partOfSpeech: 'adj.', meaningZh: '有同理心的' },
          { word: 'empathize', partOfSpeech: 'v.', meaningZh: '產生共鳴；感同身受（+ with）' },
        ],
        synonyms: ['compassion', 'understanding', 'sensitivity'],
        confusables: [
          {
            word: 'sympathy',
            differenceZh: 'sympathy 是「同情（站在旁觀角度替對方難過）」；empathy 是「同理心（站在對方鞋裡感同身受）」。',
          },
          {
            word: 'apathy',
            differenceZh: 'apathy 是「冷漠、無動於衷」（a- 沒有 + pathy 情感），正好是 empathy 的反義。',
          },
        ],
        examTipZh: '大考閱讀常出題辨別 sympathy（同情）與 empathy（同理心）的差別，務必熟記字首 sym- vs em-。',
      },
      {
        word: 'incentive',
        phoneticUS: '/ɪnˈsentɪv/',
        phoneticUK: '/ɪnˈsentɪv/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '指促使人採取某項行動或更努力表現的「誘因、獎勵或動機」。',
        definitions: [
          {
            partOfSpeech: 'n.',
            meaningZh: '誘因；激勵因素；獎勵',
            nuanceNote: '常搭配名詞片語 financial incentive（經濟誘因）或句型 give sb an incentive to V。',
            collocations: [
              'provide an incentive to + V（提供…的誘因）',
              'tax incentives（稅務優惠誘因）',
              'a strong incentive（強烈的動機）',
            ],
          },
        ],
        examples: [
          {
            english: 'Offering small rewards for returning bottles gives consumers a financial incentive to recycle.',
            chinese: '為回收空瓶提供小額獎勵，能給予消費者進行回收的經濟誘因。',
            contextTag: '經濟與政策閱讀',
          },
          {
            english: 'Curious students often need little external incentive to explore topics they genuinely love.',
            chinese: '充滿好奇心的學生往往不太需要外在誘因，就會主動探索自己熱愛的主題。',
            contextTag: '學習動機議題',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'in- (進入) + cent (唱歌，源自拉丁文 canere) + -ive',
          mnemonicZh: '在軍隊旁「吹奏樂曲激勵士氣」→ 促使人行動的「誘因、激勵」。',
        },
        wordFamily: [{ word: 'incentivize', partOfSpeech: 'v.', meaningZh: '激勵；提供誘因' }],
        synonyms: ['motivation', 'stimulus', 'encouragement', 'inducement'],
        confusables: [
          {
            word: 'initiative',
            differenceZh: 'initiative 指「主動權、新倡議計畫」；incentive 則是「激勵某人行動的誘因」。',
          },
        ],
        examTipZh: '常見搭配動詞為 offer / provide / create an incentive to + 原形動詞。',
      },
      {
        word: 'prioritize',
        phoneticUS: '/praɪˈɔːrətaɪz/',
        phoneticUK: '/praɪˈɒrətaɪz/',
        cefrLevel: 'B2',
        twHighSchoolLevel: 'Level 5 (學測高頻)',
        coreSummaryZh: '在時間或資源有限時，依輕重緩急決定先做哪件事的「優先處理」。',
        definitions: [
          {
            partOfSpeech: 'v.',
            meaningZh: '優先處理；按重要性排列優先順序',
            nuanceNote: '及物動詞，後面直接接最重要的事物（prioritize sleep / prioritize mental health）。',
            collocations: [
              'prioritize tasks（排列任務優先順序）',
              'prioritize health over grades（把健康置於成績之上）',
            ],
          },
        ],
        examples: [
          {
            english: 'During exam week, it is crucial to prioritize weak subjects rather than reviewing what you already know.',
            chinese: '考前一週最重要的是優先補強弱科，而不是只複習原本就會的內容。',
            contextTag: '讀書方法與寫作',
          },
          {
            english: 'Modern companies are learning to prioritize employee well-being alongside productivity.',
            chinese: '現代企業正學習在追求生產力的同時，優先重視員工的身心健康。',
            contextTag: '社會趨勢閱讀',
          },
        ],
        memoryHook: {
          rootsAndAffixes: 'prior (較早的、優先的) + -ity + -ize (動詞字尾：使…)',
          mnemonicZh: '從 prior（在前面的）記起：把最重要的事情排到最前面去處理 → 優先考慮。',
        },
        wordFamily: [
          { word: 'priority', partOfSpeech: 'n.', meaningZh: '優先事項；優先權' },
          { word: 'prior', partOfSpeech: 'adj.', meaningZh: '先前的；優先的（prior to 在…之前）' },
        ],
        synonyms: ['rank', 'put first', 'emphasize'],
        confusables: [
          {
            word: 'postpone',
            differenceZh: '反義對比：prioritize 是「提前優先處理」；postpone 則是「延後處理」。',
          },
        ],
        examTipZh: '名詞搭配 top priority（首要之務）與片語 prior to + N/V-ing（在…之前）皆為大考必考語法點。',
      },
    ],
  },
];
