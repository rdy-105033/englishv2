import type { DictionaryEntry } from '../types/vocabulary';
import { findCeecEntry, formatCeecLevelLabel } from '../utils/ceecIndex';
import { STARTER_VOCABULARY } from './starterVocabulary';

function normalizeEntry(entry: DictionaryEntry): DictionaryEntry {
  const official = findCeecEntry(entry.word);
  return official
    ? { ...entry, twHighSchoolLevel: formatCeecLevelLabel(official.level) }
    : entry;
}

const CURATED_OFFLINE_ENTRIES: DictionaryEntry[] = [
  ...STARTER_VOCABULARY,
  {
    word: 'significant',
    phoneticUS: '/sɪɡˈnɪfɪkənt/',
    phoneticUK: '/sɪɡˈnɪfɪkənt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 3 級 (Level 3 · 基礎核心)',
    coreSummaryZh: '形容影響、差異或數量「重大的、顯著的、有意義的」，寫作與閱讀高頻核心字。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '重大的；顯著的；相當大的；有意義的',
        nuanceNote: '可取代簡單的 big 或 important，常用於學術報告、統計數據與學測議論文。',
        collocations: ['play a significant role in（扮演重要角色）', 'significant progress（顯著進步）'],
      },
    ],
    examples: [
      {
        english: 'Regular sleep has a significant impact on students’ memory and focus during exams.',
        chinese: '規律的睡眠對學生在考試期間的記憶力與專注力有顯著影響。',
        contextTag: '健康與學習寫作',
      },
      {
        english: 'There has been a significant increase in the use of renewable energy over the past decade.',
        chinese: '過去十年間，再生能源的使用量出現了顯著成長。',
        contextTag: '學測閱讀語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'sign (記號、標誌) + -ific- (做) + -ant (形容詞字尾)',
      mnemonicZh: '重要到必須做個「記號(sign)」標註出來 → 重大的、顯著的。',
    },
    wordFamily: [
      { word: 'significance', partOfSpeech: 'n.', meaningZh: '重要性；意義' },
      { word: 'significantly', partOfSpeech: 'adv.', meaningZh: '顯著地；大幅地' },
    ],
    synonyms: ['crucial', 'notable', 'substantial', 'remarkable'],
    confusables: [
      { word: 'magnificent', differenceZh: 'magnificent 指「壯麗的、宏偉的」；significant 指「重大的、顯著的」。' },
    ],
    examTipZh: '英文作文常用「play a significant role in + N/V-ing」或「a significant improvement」替換 very important。',
  },
  {
    word: 'essential',
    phoneticUS: '/ɪˈsenʃl/',
    phoneticUK: '/ɪˈsenʃl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '指事物「不可或缺的、極為重要的」或「本質的、基本的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '不可或缺的；極重要的；基本的',
        nuanceNote: '常用句型：It is essential to V / It is essential that S + (should) V（假設語氣常考！）。',
        collocations: ['be essential to/for（對…不可或缺）', 'essential skills（必備技能）'],
      },
      {
        partOfSpeech: 'n.',
        meaningZh: '必需品；要素（常用複數 essentials）',
        nuanceNote: 'daily essentials 指日常生活必需品。',
        collocations: ['daily essentials（日用品）'],
      },
    ],
    examples: [
      {
        english: 'Critical thinking is essential for evaluating news articles in the digital age.',
        chinese: '在數位時代，批判性思考對於評估新聞文章不可或缺。',
        contextTag: '媒體素養寫作',
      },
      {
        english: 'Water and food are the basic essentials every hiker must carry.',
        chinese: '水與食物是每位登山客都必須攜帶的基本必需品。',
        contextTag: '生活閱讀語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ess- (存在，源自拉丁文 esse) + -ent + -ial',
      mnemonicZh: '關乎「本質存在(essence)」的事物 → 絕對必要、不可或缺的。',
    },
    wordFamily: [
      { word: 'essence', partOfSpeech: 'n.', meaningZh: '本質；精髓' },
      { word: 'essentially', partOfSpeech: 'adv.', meaningZh: '本質上；基本上' },
    ],
    synonyms: ['vital', 'indispensable', 'crucial', 'fundamental'],
    confusables: [
      { word: 'potential', differenceZh: 'potential 是「潛在的、有潛力的」；essential 是「必要的、本質的」。' },
    ],
    examTipZh: '學測文法常考「It is essential that + 主詞 + (should) + 原形動詞」的虛擬語氣句型。',
  },
  {
    word: 'consequence',
    phoneticUS: '/ˈkɑːnsɪkwəns/',
    phoneticUK: '/ˈkɒnsɪkwəns/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '指某行為或決定所導致的「結果、後果」（通常偏負面或嚴肅）。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '結果；後果；影響',
        nuanceNote: '常搭配 face / suffer / bear the consequences（承擔後果），以及轉承片語 as a consequence（因此）。',
        collocations: ['as a consequence（因此；結果）', 'face the consequences（承擔後果）'],
      },
    ],
    examples: [
      {
        english: 'Skipping sleep before an exam often has serious consequences for concentration.',
        chinese: '考前熬夜不睡往往會對專注力造成嚴重後果。',
        contextTag: '校園與寫作',
      },
      {
        english: 'Global warming has led to rising sea levels; as a consequence, coastal cities face greater flood risks.',
        chinese: '全球暖化導致海平面上升；因此，沿海城市面臨更大的淹水風險。',
        contextTag: '環境議題閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'con- (一起) + sequ (跟隨，同 sequence) + -ence (名詞字尾)',
      mnemonicZh: '事情發生後「緊跟在後面(sequ)」來的 → 結果、後果。',
    },
    wordFamily: [
      { word: 'consequent', partOfSpeech: 'adj.', meaningZh: '隨之發生的；作為結果的' },
      { word: 'consequently', partOfSpeech: 'adv.', meaningZh: '因此；結果' },
    ],
    synonyms: ['outcome', 'result', 'aftermath', 'impact'],
    confusables: [
      { word: 'sequence', differenceZh: 'sequence 指「順序、一連串」；consequence 則是「後果、影響」。' },
    ],
    examTipZh: '克漏字與作文轉承詞常考「as a consequence (of)」，等同於 therefore / as a result (of)。',
  },
  {
    word: 'furthermore',
    phoneticUS: '/ˌfɜːrðərˈmɔːr/',
    phoneticUK: '/ˌfɜːðəˈmɔː(r)/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '正式轉承副詞，用於「此外、再者、而且」，補充更進一步的重要論點。',
    definitions: [
      {
        partOfSpeech: 'adv.',
        meaningZh: '此外；而且；更進一步地',
        nuanceNote: '屬於副詞（非連接詞！），不可直接用逗號連接兩個獨立子句，須放在句首加逗號，或前接分號。',
        collocations: ['Furthermore, ...（此外，…）', '; furthermore, ...（；而且，…）'],
      },
    ],
    examples: [
      {
        english: 'Public transit reduces traffic congestion. Furthermore, it lowers carbon emissions.',
        chinese: '大眾運輸能減少交通壅塞。此外，它還能降低碳排放。',
        contextTag: '英文作文佳句',
      },
      {
        english: 'The course is affordable; furthermore, students can watch recorded lessons anytime.',
        chinese: '這門課程價格親民；再者，學生隨時都可以觀看錄影課程。',
        contextTag: '論說文轉承語',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'further (更進一步) + more (更多)',
      mnemonicZh: '比前面講的「更進一步(further)再加更多(more)」論點 → 此外、再者。',
    },
    wordFamily: [{ word: 'further', partOfSpeech: 'adv./adj./v.', meaningZh: '進一步地；促進' }],
    synonyms: ['moreover', 'besides', 'in addition', 'additionally'],
    confusables: [
      { word: 'nevertheless', differenceZh: 'nevertheless 表「轉折：然而」；furthermore 表「遞進：此外」。' },
    ],
    examTipZh: '英文寫作切忌逗號連接句錯誤（Comma Splice）：不可寫 ..., furthermore, ...，應改為句號或分號！',
  },
  {
    word: 'perspective',
    phoneticUS: '/pərˈspektɪv/',
    phoneticUK: '/pəˈspektɪv/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指看待事情的「觀點、角度、視角」，亦指繪畫中的透視法。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '觀點；看法；角度；透視法',
        nuanceNote: '常見片語 from one’s perspective（從某人的角度來看）與 put things in perspective（客觀看待）。',
        collocations: ['from a ... perspective（從…的角度）', 'gain a new perspective（獲得新視角）'],
      },
    ],
    examples: [
      {
        english: 'Studying abroad helps students view cultural differences from a broader perspective.',
        chinese: '出國留學有助於學生以更寬廣的視角看待文化差異。',
        contextTag: '文化與教育寫作',
      },
      {
        english: 'From an economic perspective, investing in green jobs benefits the whole society.',
        chinese: '從經濟角度來看，投資綠能工作對整體社會有益。',
        contextTag: '學測閱讀語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'per- (穿透) + spect (看，同 inspect) + -ive',
      mnemonicZh: '「穿透去看(per-spect)」事情的方式 → 視角、觀點。',
    },
    wordFamily: [{ word: 'prospective', partOfSpeech: 'adj.', meaningZh: '未來的；預期的（注意拼法差異）' }],
    synonyms: ['viewpoint', 'standpoint', 'angle', 'outlook'],
    confusables: [
      { word: 'prospective', differenceZh: 'perspective 是名詞「觀點」；prospective 是形容詞「未來的、潛在的」。' },
    ],
    examTipZh: '閱讀測驗問作者態度或「從誰的角度」時常出現 perspective；作文可用 From my perspective, ... 替換 In my opinion。',
  },
  {
    word: 'crucial',
    phoneticUS: '/ˈkruːʃl/',
    phoneticUK: '/ˈkruːʃl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容事情「至關重要的、決定性的」，語氣比 important 更強。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '至關重要的；關鍵的；決定性的',
        nuanceNote: '常搭配介系詞 to / for（be crucial to success 對成功至關重要）。',
        collocations: ['be crucial to/for（對…至關重要）', 'a crucial factor（關鍵因素）'],
      },
    ],
    examples: [
      {
        english: 'Clear communication is crucial to building trust within any team.',
        chinese: '清晰的溝通對於建立任何團隊的信任都至關重要。',
        contextTag: '人際與團隊寫作',
      },
      {
        english: 'The final quarter proved crucial in deciding the winner of the championship.',
        chinese: '最後一節成為決定冠軍誰屬的關鍵時刻。',
        contextTag: '新聞與生活語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'cruc- (十字路口 crux / cross) + -ial',
      mnemonicZh: '站在「十字路口(cross)」的抉擇 → 最關鍵的、決定性的。',
    },
    wordFamily: [{ word: 'crucially', partOfSpeech: 'adv.', meaningZh: '關鍵地；極重要地' }],
    synonyms: ['vital', 'critical', 'essential', 'decisive'],
    confusables: [
      { word: 'cruel', differenceZh: 'cruel 意為「殘酷的」；crucial 意為「關鍵的」，切勿看錯字尾。' },
    ],
    examTipZh: '作文寫「…對…至關重要」時，用「be crucial to + N」能立刻展現高階詞彙實力。',
  },
  {
    word: 'digital',
    phoneticUS: '/ˈdɪdʒɪtl/',
    phoneticUK: '/ˈdɪdʒɪtl/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容與電子電腦資訊相關的「數位的、電子顯示的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '數位的；電子顯示的',
        nuanceNote: '常見搭配包含 digital literacy（數位素養）、digital divide（數位落差）、digital footprint（數位足跡）。',
        collocations: ['digital literacy（數位素養）', 'digital divide（數位落差）'],
      },
    ],
    examples: [
      {
        english: 'Schools are teaching digital literacy to help teenagers spot online misinformation.',
        chinese: '學校正教授數位素養，幫助青少年辨識網路假訊息。',
        contextTag: '科技與媒體閱讀',
      },
      {
        english: 'Many readers now prefer digital books because they are easy to carry.',
        chinese: '許多讀者現在偏好數位電子書，因為方便攜帶。',
        contextTag: '生活科技語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'digit (手指／阿拉伯數字 0–9) + -al',
      mnemonicZh: '用「0 與 1 的數字(digit)」來儲存與傳輸資訊 → 數位的。',
    },
    wordFamily: [{ word: 'digitally', partOfSpeech: 'adv.', meaningZh: '以數位方式' }],
    synonyms: ['electronic', 'cyber', 'online'],
    confusables: [
      { word: 'virtual', differenceZh: 'digital 強調「數位格式」；virtual 強調「虛擬模擬、幾乎實質的」。' },
    ],
    examTipZh: '近年 108 課綱素養題極常考 digital divide（數位落差）與 digital footprint（數位足跡）。',
  },
  {
    word: 'artificial',
    phoneticUS: '/ˌɑːrtɪˈfɪʃl/',
    phoneticUK: '/ˌɑːtɪˈfɪʃl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容非自然生成、由人類製造的「人造的、人工的」或「矯揉造作的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '人工的；人造的；不自然的',
        nuanceNote: '反義字為 natural（自然的）或 genuine（真誠的），Artificial Intelligence (AI) 即人工智慧。',
        collocations: ['artificial intelligence（人工智慧）', 'artificial flavors（人工香料）'],
      },
    ],
    examples: [
      {
        english: 'Artificial intelligence is transforming how students practice languages and organize notes.',
        chinese: '人工智慧正在改變學生練習語言與整理筆記的方式。',
        contextTag: '科技主題寫作',
      },
      {
        english: 'This juice contains no artificial colors or preservatives.',
        chinese: '這款果汁不含任何人工色素或防腐劑。',
        contextTag: '生活飲食語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'art (技藝) + -i- + fic (製造，同 factory) + -ial',
      mnemonicZh: '用人類「技藝(art)做出來(fic)」而非天然長出來的 → 人工的、人造的。',
    },
    wordFamily: [{ word: 'artificially', partOfSpeech: 'adv.', meaningZh: '人為地；人工地' }],
    synonyms: ['synthetic', 'man-made', 'fabricated'],
    confusables: [
      { word: 'authentic', differenceZh: 'authentic 是「真實的、道地的」，常作為 artificial 的對比概念。' },
    ],
    examTipZh: '閱讀測驗看到 AI 或人造材料文章時，常與 natural / genuine 形成對比考題。',
  },
  {
    word: 'authentic',
    phoneticUS: '/ɔːˈθentɪk/',
    phoneticUK: '/ɔːˈθentɪk/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容文件、食物或情感「真實可信的、真跡的、道地的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '真實的；真品的；道地的；可靠的',
        nuanceNote: '可用於真跡鑑定、新聞查證（authentic source），也常用於形容道地美食。',
        collocations: ['authentic Taiwanese cuisine（道地台灣美食）', 'authentic documents（真實文件）'],
      },
    ],
    examples: [
      {
        english: 'Visitors lined up outside the night market stall for authentic beef noodle soup.',
        chinese: '遊客在夜市攤位外排隊，只為品嚐道地的牛肉麵。',
        contextTag: '文化與飲食語境',
      },
      {
        english: 'Fact-checkers verify whether viral photos are authentic before sharing reports.',
        chinese: '事實查核人員會在轉發報導前確認瘋傳照片是否真實。',
        contextTag: '數位資訊素養',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'authent- (希臘文：親手所作、原作者的) + -ic',
      mnemonicZh: '聯想 author（原作者）：「原作者親筆出品」→ 貨真價實的、道地的。',
    },
    wordFamily: [
      { word: 'authenticity', partOfSpeech: 'n.', meaningZh: '真實性；可靠性；道地' },
      { word: 'authentically', partOfSpeech: 'adv.', meaningZh: '真實地；道地地' },
    ],
    synonyms: ['genuine', 'real', 'original', 'credible'],
    confusables: [
      { word: 'aesthetic', differenceZh: 'aesthetic 意為「美學的、審美的」，和 authentic（真實的）拼寫與意義不同。' },
    ],
    examTipZh: '在資訊判讀與深偽技術（deepfake）相關閱測中，authentic 與 genuine 常為正解選項。',
  },
  {
    word: 'innovation',
    phoneticUS: '/ˌɪnəˈveɪʃn/',
    phoneticUK: '/ˌɪnəˈveɪʃn/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指提出新想法、新技術或新方法的「創新、革新」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '創新；革新；新發明',
        nuanceNote: '作不可數名詞表「創新精神／概念」；作可數名詞則指「具體的新發明或革新措施」。',
        collocations: ['technological innovation（科技創新）', 'foster innovation（促進創新）'],
      },
    ],
    examples: [
      {
        english: 'Technological innovation has made remote learning possible for students worldwide.',
        chinese: '科技創新讓全球學生都能進行遠距學習。',
        contextTag: '科技與教育閱讀',
      },
      {
        english: 'Companies that encourage creativity and innovation adapt faster to market changes.',
        chinese: '鼓勵創意與創新的企業能更快適應市場變化。',
        contextTag: '商業與社會寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'in- (進入) + nov (新，同 novel / novice) + -ation (名詞字尾)',
      mnemonicZh: '注入「新的(nov)」點子與做法 → 創新、革新。',
    },
    wordFamily: [
      { word: 'innovate', partOfSpeech: 'v.', meaningZh: '創新；改革' },
      { word: 'innovative', partOfSpeech: 'adj.', meaningZh: '創新的；富革新的' },
    ],
    synonyms: ['breakthrough', 'invention', 'modernization', 'creativity'],
    confusables: [
      { word: 'renovation', differenceZh: 'renovation 指「老屋翻新、整修」；innovation 指「突破性的創新」。' },
    ],
    examTipZh: '注意字根 nov = new（新），衍生字 novel（新奇的／小說）、novice（新手）常在字彙題連動出現。',
  },
  {
    word: 'virtual',
    phoneticUS: '/ˈvɜːrtʃuəl/',
    phoneticUK: '/ˈvɜːtʃuəl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指透過電腦模擬的「虛擬的」，或事實上幾乎相等的「實質上的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '虛擬的；實質上的；幾乎…的',
        nuanceNote: '名詞型幾乎不單獨考；副詞 virtually（幾乎、實質上）在閱讀測驗出現頻率極高！',
        collocations: ['virtual reality (VR)（虛擬實境）', 'virtual classroom（線上虛擬教室）'],
      },
    ],
    examples: [
      {
        english: 'Virtual reality allows medical students to practice surgeries safely.',
        chinese: '虛擬實境讓醫學生能安全地練習手術。',
        contextTag: '科技與醫療閱讀',
      },
      {
        english: 'Because of the typhoon, the outdoor concert was held in a virtual format instead.',
        chinese: '因為颱風來襲，這場戶外音樂會改以線上虛擬形式舉辦。',
        contextTag: '生活新聞語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'virtu- (力量、潛能，同 virtue) + -al',
      mnemonicZh: '擁有接近真實的「效力(virtue)」，雖非實體卻彷彿真實存在 → 虛擬的。',
    },
    wordFamily: [{ word: 'virtually', partOfSpeech: 'adv.', meaningZh: '幾乎；實質上（= almost）' }],
    synonyms: ['simulated', 'digital', 'online'],
    confusables: [
      { word: 'virtue', differenceZh: 'virtue 是名詞「美德、優點」，別和 virtual（虛擬的）搞混。' },
    ],
    examTipZh: '閱讀測驗遇到副詞 virtually，90% 的語境都是「almost（幾乎）」，例如 virtually impossible（幾乎不可能）。',
  },
  {
    word: 'computerize',
    phoneticUS: '/kəmˈpjuːtəraɪz/',
    phoneticUK: '/kəmˈpjuːtəraɪz/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '將傳統人工流程「電腦化、數位化」以提升處理速度與精準度。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '使電腦化；以電腦處理',
        nuanceNote: '常用被動語態 be computerized，形容圖書館借還書、病歷或票務系統全面電腦化。',
        collocations: ['computerize the system（將系統電腦化）', 'a fully computerized library（全面電腦化的圖書館）'],
      },
    ],
    examples: [
      {
        english: 'Once the hospital computerized patient records, doctors could access medical histories in seconds.',
        chinese: '醫院將病歷電腦化後，醫師幾秒內就能調閱過往病史。',
        contextTag: '科技與生活閱讀',
      },
      {
        english: 'Many bookstores have computerized their inventory to track which titles sell fastest.',
        chinese: '許多書店已將庫存管理電腦化，以追蹤哪些書賣得最快。',
        contextTag: '職場與效率語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'computer (電腦) + -ize (動詞字尾：使…化)',
      mnemonicZh: '在 computer 後面加上動詞字尾 -ize（「使…化」）→ 使電腦化。',
    },
    wordFamily: [
      { word: 'computer', partOfSpeech: 'n.', meaningZh: '電腦' },
      { word: 'computerization', partOfSpeech: 'n.', meaningZh: '電腦化' },
    ],
    synonyms: ['digitize', 'automate'],
    confusables: [
      { word: 'compute', differenceZh: 'compute 是「計算、估算」；computerize 是「將作業流程電腦化」。' },
    ],
    examTipZh: '注意動詞字尾 -ize 表「使成為…」，如 modernize（現代化）、globalize（全球化），是詞彙擴充好幫手。',
  },
  {
    word: 'pollution',
    phoneticUS: '/pəˈluːʃn/',
    phoneticUK: '/pəˈluːʃn/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 3 級 (Level 3 · 基礎核心)',
    coreSummaryZh: '指人類活動對空氣、水或土壤造成的「污染、公害」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '污染；污染物',
        nuanceNote: '不可數名詞（不可加 -s）！各種污染可用 air/water/noise/plastic pollution 表示。',
        collocations: ['air pollution（空氣污染）', 'curb/reduce pollution（抑制／減少污染）'],
      },
    ],
    examples: [
      {
        english: 'Switching to electric buses can noticeably reduce air pollution in crowded cities.',
        chinese: '改用電動公車能明顯減少擁擠城市的空氣污染。',
        contextTag: '環保與交通寫作',
      },
      {
        english: 'Plastic pollution threatens marine wildlife across every ocean.',
        chinese: '塑膠污染正威脅全球各大洋的海洋野生動物。',
        contextTag: '學測閱讀語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'pol- + lut (沖洗弄髒) + -ion (名詞字尾)',
      mnemonicZh: '污水沖進河川把環境弄髒 → 污染（動詞為 pollute）。',
    },
    wordFamily: [
      { word: 'pollute', partOfSpeech: 'v.', meaningZh: '污染' },
      { word: 'pollutant', partOfSpeech: 'n.', meaningZh: '污染物（可數！）' },
    ],
    synonyms: ['contamination', 'smog', 'toxic waste'],
    confusables: [
      { word: 'population', differenceZh: 'population 是「人口」；pollution 是「污染」，寫作文千萬別拼錯！' },
    ],
    examTipZh: 'pollution 不可數，但「污染物」pollutant 可數（air pollutants）。作文避免把 pollution 拼成 population。',
  },
  {
    word: 'ecosystem',
    phoneticUS: '/ˈiːkoʊsɪstəm/',
    phoneticUK: '/ˈiːkəʊsɪstəm/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指生物群落與非生物環境相互依存構成的「生態系統、生態系」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '生態系統；生態系',
        nuanceNote: '也可引申為商業或科技領域互相依存的「生態圈」（如 app ecosystem）。',
        collocations: ['marine ecosystem（海洋生態系）', 'disrupt the ecosystem（破壞生態系統）'],
      },
    ],
    examples: [
      {
        english: 'Wetlands form a delicate ecosystem that filters water and shelters migrating birds.',
        chinese: '濕地構成了脆弱而精妙的生態系統，能過濾水質並庇護候鳥。',
        contextTag: '自然生態閱讀',
      },
      {
        english: 'Introducing invasive species can severely upset the balance of a local ecosystem.',
        chinese: '引進外來入侵種會嚴重破壞當地生態系統的平衡。',
        contextTag: '環境教育議題',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'eco- (家園、環境，源自希臘文 oikos) + system (系統)',
      mnemonicZh: '生物共同居住的「環境家園(eco)運作系統(system)」→ 生態系統。',
    },
    wordFamily: [
      { word: 'ecology', partOfSpeech: 'n.', meaningZh: '生態學' },
      { word: 'ecological', partOfSpeech: 'adj.', meaningZh: '生態的；生態學的' },
    ],
    synonyms: ['biosphere', 'habitat', 'environment'],
    confusables: [
      { word: 'economy', differenceZh: 'eco- 在 economy 指「理家理財＝經濟」；在 ecosystem 指「自然家園＝生態」。' },
    ],
    examTipZh: '學測科普閱讀常考 balance of the ecosystem（生態平衡）與 food chain（食物鏈）的因果關係。',
  },
  {
    word: 'sustainable',
    phoneticUS: '/səˈsteɪnəbl/',
    phoneticUK: '/səˈsteɪnəbl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指兼顧環境保育與長期發展、不耗竭資源的「永續的、可持續的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '永續的；可持續的；能長期維持的',
        nuanceNote: '108 課綱 SDGs 議題最核心詞彙：sustainable development（永續發展）、sustainable energy（永續能源）。',
        collocations: ['sustainable development（永續發展）', 'sustainable lifestyle（永續生活方式）'],
      },
    ],
    examples: [
      {
        english: 'Using reusable bags and bottles is a simple step toward a more sustainable lifestyle.',
        chinese: '使用環保袋與水壺是邁向更永續生活方式的簡單一步。',
        contextTag: '環保作文佳句',
      },
      {
        english: 'Farmers are adopting sustainable methods to protect soil fertility for future generations.',
        chinese: '農民正採用永續耕作方法，為後代保護土壤肥力。',
        contextTag: 'SDGs 閱讀理解',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'sus- (= sub- 在下方) + tain (握住、支撐，同 maintain) + -able (能夠…的)',
      mnemonicZh: '在下方穩穩「一直撐得住(sus-tain)」的 → 可持續的、永續的。',
    },
    wordFamily: [
      { word: 'sustain', partOfSpeech: 'v.', meaningZh: '維持；支撐；承受' },
      { word: 'sustainability', partOfSpeech: 'n.', meaningZh: '永續性；可持續性' },
    ],
    synonyms: ['eco-friendly', 'renewable', 'viable', 'long-term'],
    confusables: [
      { word: 'attainable', differenceZh: 'attainable 是「可達成的」；sustainable 是「可長久維持的、永續的」。' },
    ],
    examTipZh: '只要大考考環境、能源、綠色消費或 SDGs 主題，sustainable 與 sustainability 幾乎必出現。',
  },
  {
    word: 'emission',
    phoneticUS: '/ɪˈmɪʃn/',
    phoneticUK: '/ɪˈmɪʃn/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指氣體、熱量或光線的「排放、散發」（常用複數指廢氣或碳排放量）。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '排放（物）；散發（常用複數 emissions）',
        nuanceNote: '談論溫室氣體排放時多用複數 carbon / greenhouse gas emissions。',
        collocations: ['carbon emissions（碳排放）', 'cut/reduce emissions（減少排放）'],
      },
    ],
    examples: [
      {
        english: 'Many nations have pledged to reach net-zero carbon emissions by 2050.',
        chinese: '許多國家承諾在 2050 年前達成淨零碳排放。',
        contextTag: '氣候變遷新聞',
      },
      {
        english: 'Stricter factory regulations have helped lower harmful chemical emissions.',
        chinese: '更嚴格的工廠法規有助於降低有害化學物質的排放。',
        contextTag: '環境政策閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'e- (= ex- 向外) + miss (送出，同 transmit / mission) + -ion',
      mnemonicZh: '從煙囪或排氣管「向外(e-)送出(miss)」的氣體 → 排放物。',
    },
    wordFamily: [{ word: 'emit', partOfSpeech: 'v.', meaningZh: '排放；發出（光、熱、聲音）' }],
    synonyms: ['discharge', 'release', 'exhaust'],
    confusables: [
      { word: 'permission', differenceZh: '字根同樣是 miss，但 per-mission 是「允許」；e-mission 是「排放」。' },
    ],
    examTipZh: '動詞 emit 過去式與分詞須重複字尾 t（emitted / emitting），常搭配 carbon emissions 考字彙搭配。',
  },
  {
    word: 'drought',
    phoneticUS: '/draʊt/',
    phoneticUK: '/draʊt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指長時間缺乏降雨導致土地乾裂與缺水的「乾旱、旱災」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '乾旱；旱災；長期缺乏',
        nuanceNote: '發音為 /draʊt/（押韻 out），注意不要與 draft（草稿／氣流）混淆。',
        collocations: ['prolonged drought（長期乾旱）', 'drought-resistant crops（抗旱作物）'],
      },
    ],
    examples: [
      {
        english: 'A severe drought forced local reservoirs to limit agricultural water supplies.',
        chinese: '嚴重的乾旱迫使當地水庫限制農業用水供應。',
        contextTag: '氣候與水資源閱讀',
      },
      {
        english: 'Scientists are developing drought-tolerant rice to safeguard future harvests.',
        chinese: '科學家正研發耐旱稻米，以保障未來的收成。',
        contextTag: '科普新聞語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: '源自古英語 drugath（與 dry 乾燥同源）',
      mnemonicZh: '開頭 dr- 聯想 dry（乾燥）：長期 dry 到龜裂 → 乾旱、旱災。',
    },
    wordFamily: [{ word: 'dry', partOfSpeech: 'adj./v.', meaningZh: '乾燥的；使變乾' }],
    synonyms: ['dry spell', 'water shortage'],
    confusables: [
      { word: 'flood', differenceZh: '反義詞是 flood（水災）；拼寫相似字 draft（草稿）與 draught 亦勿混淆。' },
    ],
    examTipZh: '氣災題組常把 drought（旱災）、flood（水災）、famine（饑荒）一起比較考驗語意判讀。',
  },
  {
    word: 'conserve',
    phoneticUS: '/kənˈsɜːrv/',
    phoneticUK: '/kənˈsɜːv/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '有意識地「節約、保育」自然資源、能源或體力，避免浪費與耗盡。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '節約；保護；保存（能源、水資源、生態）',
        nuanceNote: '與 preserve 略有不同：conserve 側重「節省使用、避免浪費（水電、體力）」；preserve 側重「完好保存防受損」。',
        collocations: ['conserve water/energy（節約用水／能源）', 'wildlife conservation（野生動物保育）'],
      },
    ],
    examples: [
      {
        english: 'Turning off lights when leaving a room is an easy habit to conserve electricity.',
        chinese: '離開房間時隨手關燈是節約用電的簡單習慣。',
        contextTag: '節能減碳生活',
      },
      {
        english: 'Marathon runners pace themselves carefully early on to conserve energy for the final miles.',
        chinese: '馬拉松跑者在前期會謹慎配速，為最後幾英里保留體力。',
        contextTag: '運動與生活語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'con- (完全) + serv (保留、守護，同 preserve) ',
      mnemonicZh: '把水、電與資源「好好保留下來(serv)」→ 節約、保育。',
    },
    wordFamily: [
      { word: 'conservation', partOfSpeech: 'n.', meaningZh: '保育；節約' },
      { word: 'conservative', partOfSpeech: 'adj./n.', meaningZh: '保守的；保守派（注意語意轉變）' },
    ],
    synonyms: ['save', 'preserve', 'protect', 'economize'],
    confusables: [
      { word: 'conversation', differenceZh: 'conversation 是「對話、交談」；conservation 才是「保育、節約」，只差兩個字母的位置！' },
    ],
    examTipZh: '大考克漏字經典陷阱：conversation（談話）vs. conservation（保育），看到自然資源要選 conservation！',
  },
  {
    word: 'motivate',
    phoneticUS: '/ˈmoʊtɪveɪt/',
    phoneticUK: '/ˈməʊtɪveɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '「激勵、促使」某人產生動力去行動或追求目標。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '激勵；促使；給予動機',
        nuanceNote: '常見句型為 motivate + 人 + to V，或過去分詞形容詞 motivated（有動力的、積極的）。',
        collocations: ['motivate students to learn（激勵學生學習）', 'stay motivated（保持動力）'],
      },
    ],
    examples: [
      {
        english: 'Setting small, achievable goals can motivate students to keep practicing every day.',
        chinese: '設定可達成的小目標能激勵學生每天持續練習。',
        contextTag: '學習成長寫作',
      },
      {
        english: 'Her coach’s encouragement motivated her to train harder after the setback.',
        chinese: '教練的鼓勵促使她在挫折後更加努力訓練。',
        contextTag: '校園人物故事',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'mot (移動，同 motion / motive) + -iv + -ate (動詞字尾)',
      mnemonicZh: '讓一個人的內心「動(mot)」起來去行動 → 激勵、驅動。',
    },
    wordFamily: [
      { word: 'motivation', partOfSpeech: 'n.', meaningZh: '動機；動力；積極性' },
      { word: 'motive', partOfSpeech: 'n.', meaningZh: '動機（常用於行為或犯罪動機）' },
    ],
    synonyms: ['inspire', 'encourage', 'drive', 'stimulate'],
    confusables: [
      { word: 'cultivate', differenceZh: 'cultivate 指「培養（習慣、能力）、耕作」；motivate 指「激勵某人產生動力」。' },
    ],
    examTipZh: '注意「motivate + 受詞 + to V」不定詞補語結構，名詞 motivation 不可數。',
  },
  {
    word: 'anxiety',
    phoneticUS: '/æŋˈzaɪəti/',
    phoneticUK: '/æŋˈzaɪəti/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '面對未知、考試或壓力時產生的「焦慮、憂慮、不安」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '焦慮；憂慮；渴望',
        nuanceNote: '形容詞為 anxious，常見片語 relieve/ease anxiety（緩解焦慮）、test anxiety（考試焦慮）。',
        collocations: ['relieve anxiety（緩解焦慮）', 'exam anxiety（考試焦慮）'],
      },
    ],
    examples: [
      {
        english: 'Deep breathing exercises can help high schoolers ease anxiety before major exams.',
        chinese: '深呼吸練習有助於高中生在大考前緩解焦慮。',
        contextTag: '心理與健康寫作',
      },
      {
        english: 'Constant comparison on social media often triggers feelings of anxiety among teens.',
        chinese: '社群媒體上不斷的比較往往引發青少年的焦慮感。',
        contextTag: '青少年心理閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'anxi- (緊縮、窒息感，源自拉丁文 angere) + -ety (名詞字尾)',
      mnemonicZh: '胸口覺得緊緊悶悶的不安感 → 焦慮（形容詞為 anxious）。',
    },
    wordFamily: [
      { word: 'anxious', partOfSpeech: 'adj.', meaningZh: '焦慮的；急切渴望的' },
      { word: 'anxiously', partOfSpeech: 'adv.', meaningZh: '焦急地；憂慮地' },
    ],
    synonyms: ['worry', 'unease', 'stress', 'apprehension'],
    confusables: [
      { word: 'eager', differenceZh: 'be anxious to V 有時也表「渴望」，但 anxious 含擔憂感，eager 則偏正向期待。' },
    ],
    examTipZh: '搭配詞常考 be anxious about + 擔心的事（焦慮）vs. be anxious for + 渴望的事。',
  },
  {
    word: 'compassion',
    phoneticUS: '/kəmˈpæʃn/',
    phoneticUK: '/kəmˈpæʃn/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '看見他人受苦時內心湧出的「同情心、憐憫、同理關懷」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '同情；憐憫；慈悲關懷',
        nuanceNote: '比 pity 更溫暖尊重，常搭配 show compassion for / toward。',
        collocations: ['show compassion for（對…展現同情與關懷）', 'act out of compassion（出於同理心而行動）'],
      },
    ],
    examples: [
      {
        english: 'Volunteers showed remarkable compassion while helping families recover after the earthquake.',
        chinese: '志工在協助地震受災家庭重建時展現了令人敬佩的同理關懷。',
        contextTag: '品格與社會寫作',
      },
      {
        english: 'True leadership requires both clear judgment and genuine compassion for others.',
        chinese: '真正的領導力既需要清晰判斷，也需要對他人真誠的關懷。',
        contextTag: '人物與論說文',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'com- (共同) + pass (感受、受苦，同 passion) + -ion',
      mnemonicZh: '和別人「共同(com-)感受(pass)痛苦」進而伸出援手 → 同情心、同理關懷。',
    },
    wordFamily: [{ word: 'compassionate', partOfSpeech: 'adj.', meaningZh: '有同情心的；仁慈的' }],
    synonyms: ['empathy', 'sympathy', 'kindness', 'mercy'],
    confusables: [
      { word: 'passion', differenceZh: 'passion 是「熱情、熱愛」；compassion 是「對他人的同情關懷」。' },
    ],
    examTipZh: '英文作文描寫助人、志工或品格教育時，compassion 與 empathy 是極佳的高分抽象名詞。',
  },
  {
    word: 'overwhelm',
    phoneticUS: '/ˌoʊvərˈwelm/',
    phoneticUK: '/ˌəʊvəˈwelm/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指情緒、工作量或壓力大到讓人「不知所措、壓垮、淹沒」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '壓垮；使不知所措；淹沒；壓倒',
        nuanceNote: '極常以被動語態「feel/be overwhelmed by + N（被…壓得喘不過氣）」出現。',
        collocations: ['feel overwhelmed by（因…感到不知所措）', 'overwhelming majority（壓倒性多數）'],
      },
    ],
    examples: [
      {
        english: 'Freshmen sometimes feel overwhelmed by the sudden increase in homework.',
        chinese: '高一新生有時會因作業量突然增加而感到不知所措。',
        contextTag: '校園生活寫作',
      },
      {
        english: 'Instead of letting stress overwhelm you, break big tasks into small steps.',
        chinese: '與其讓壓力壓垮自己，不如把大任務拆解成小步驟。',
        contextTag: '心理調適建議',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'over- (超過、蓋過) + whelm (覆蓋、淹沒)',
      mnemonicZh: '浪頭「從頭上蓋過去(over-whelm)」→ 把人淹沒、壓垮、不知所措。',
    },
    wordFamily: [
      { word: 'overwhelming', partOfSpeech: 'adj.', meaningZh: '壓倒性的；令人招架不住的' },
      { word: 'overwhelmingly', partOfSpeech: 'adv.', meaningZh: '壓倒性地；極度地' },
    ],
    synonyms: ['overload', 'swamp', 'devastate'],
    confusables: [
      { word: 'overcome', differenceZh: 'overcome 是主動「克服困難」；overwhelm 是壓力「把人壓垮」。' },
    ],
    examTipZh: '記住情緒分詞用法：人 feel overwhelmed（感到不知所措）；事情是 overwhelming（壓倒性的／讓人喘不過氣的）。',
  },
  {
    word: 'persistence',
    phoneticUS: '/pərˈsɪstəns/',
    phoneticUK: '/pəˈsɪstəns/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '形容面對困難或延遲仍持續不放棄的「堅持、毅力、執著」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '堅持；毅力；持續存在',
        nuanceNote: '名詞不可數，常用於勵志人物傳記與成功要素論說文。',
        collocations: ['quiet persistence（沉穩的毅力）', 'pay off through persistence（透過堅持獲得回報）'],
      },
    ],
    examples: [
      {
        english: 'Through patience and persistence, she finally mastered the difficult piano piece.',
        chinese: '憑藉耐心與毅力，她終於掌握了這首高難度的鋼琴曲。',
        contextTag: '學習成長寫作',
      },
      {
        english: 'Scientific breakthroughs often depend more on persistence than on sudden luck.',
        chinese: '科學突破往往取決於堅持不懈，而非一時的運氣。',
        contextTag: '學測閱讀語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'per- (貫穿到底) + sist (站立，同 resist / assist) + -ence',
      mnemonicZh: '自始至終(per-)一直穩穩「站著(sist)」不退場 → 堅持、毅力。',
    },
    wordFamily: [
      { word: 'persist', partOfSpeech: 'v.', meaningZh: '堅持；持續存在（+ in）' },
      { word: 'persistent', partOfSpeech: 'adj.', meaningZh: '堅持不懈的；持續的' },
    ],
    synonyms: ['perseverance', 'determination', 'tenacity'],
    confusables: [
      { word: 'resistance', differenceZh: 'resistance 是「抵抗、阻力」；persistence 是「堅持不懈」。' },
    ],
    examTipZh: '動詞 persist 與 persevere 都是不及物，後面都要接介系詞 in（persist in doing something）。',
  },
  {
    word: 'procrastinate',
    phoneticUS: '/prəˈkræstɪneɪt/',
    phoneticUK: '/prəˈkræstɪneɪt/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '大學／進階高頻字彙 (TOEFL / 作文熱門)',
    coreSummaryZh: '明知該做某事卻一再拖延、推遲到明天再做的「拖延、耽擱」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '拖延；耽擱；延遲行動',
        nuanceNote: '多作不及物動詞，特別指因為懶散、逃避壓力或追求完美而拖延正事（如寫報告、背單字）。',
        collocations: ['stop procrastinating（停止拖延）', 'procrastinate on assignments（拖延作業）'],
      },
    ],
    examples: [
      {
        english: 'Students often procrastinate on long essays because they do not know where to start.',
        chinese: '學生常拖延撰寫長篇報告，因為不知道該從何下手。',
        contextTag: '校園學習語境',
      },
      {
        english: 'If you procrastinate until the night before the test, stress will hurt your performance.',
        chinese: '如果你拖延到考前最後一晚才念書，壓力會影響你的表現。',
        contextTag: '時間管理寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'pro- (向前、往後推) + crastin (明天，源自拉丁文 cras) + -ate',
      mnemonicZh: '什麼事都往「明天(cras)」推(pro-) → 拖延症發作！',
    },
    wordFamily: [
      { word: 'procrastination', partOfSpeech: 'n.', meaningZh: '拖延（行為）；拖延症' },
      { word: 'procrastinator', partOfSpeech: 'n.', meaningZh: '愛拖延的人' },
    ],
    synonyms: ['delay', 'postpone', 'put off', 'stall'],
    confusables: [
      { word: 'postpone', differenceZh: 'postpone 是客觀「延期會議／活動（及物）」；procrastinate 是個人心態上「拖延正事」。' },
    ],
    examTipZh: '時間管理、抗壓與學習習慣是台灣高中英文作文熱門題型，procrastination 非常實用。',
  },
  {
    word: 'empathy',
    phoneticUS: '/ˈempəθi/',
    phoneticUK: '/ˈempəθi/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '進階閱讀與 108 課綱核心概念',
    coreSummaryZh: '設身處地站進別人立場、深刻理解他人感受的「同理心、共情能力」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '同理心；感同身受',
        nuanceNote: '強調「感同身受、站在對方鞋子裡思考」，比 sympathy（同情）更有深度的連結。',
        collocations: ['have empathy for（對…懷有同理心）', 'foster/build empathy（培養同理心）'],
      },
    ],
    examples: [
      {
        english: 'Reading novels from diverse cultures helps young people develop empathy for others.',
        chinese: '閱讀來自多元文化的小說有助於年輕人培養對他人的同理心。',
        contextTag: '人文素養閱讀',
      },
      {
        english: 'Listening without interrupting is one of the clearest ways to show empathy.',
        chinese: '不打斷對方地傾聽，是展現同理心最明確的方式之一。',
        contextTag: '人際溝通寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'em- (= in 進入) + path (感受、情感，同 sympathy) + -y',
      mnemonicZh: '「走進(em-)別人的內心去感受(path)」→ 感同身受的同理心。',
    },
    wordFamily: [
      { word: 'empathize', partOfSpeech: 'v.', meaningZh: '產生同理心（+ with）' },
      { word: 'empathetic', partOfSpeech: 'adj.', meaningZh: '有同理心的' },
    ],
    synonyms: ['compassion', 'understanding', 'sympathy'],
    confusables: [
      { word: 'sympathy', differenceZh: 'sympathy 是「同情、慰問（站在旁邊難過）」；empathy 是「感同身受（進入對方視角）」。' },
    ],
    examTipZh: '閱讀測驗與寫作最常拿 empathy（同理）對比 indifference（冷漠）。',
  },
  {
    word: 'abandon',
    phoneticUS: '/əˈbændən/',
    phoneticUK: '/əˈbændən/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '徹底「拋棄、遺棄」某人或某地，或「放棄」原訂的計畫、信念或習慣。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '遺棄；拋棄；放棄（計畫、希望）',
        nuanceNote: '及物動詞，常用於放棄計畫/研究或棄養動物（abandoned pets）。',
        collocations: ['abandon a plan（放棄計畫）', 'abandoned buildings（廢棄建築）'],
      },
    ],
    examples: [
      {
        english: 'Rescuers cared for dozens of pets that were abandoned after the storm.',
        chinese: '救援人員照顧了數十隻在暴風雨後遭遺棄的寵物。',
        contextTag: '動物與社會新聞',
      },
      {
        english: 'Despite early failures, the inventor refused to abandon his dream.',
        chinese: '儘管早期遭遇失敗，這位發明家仍拒絕放棄他的夢想。',
        contextTag: '人物成長語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'a- (= ad-) + ban (禁令、控制) + -don',
      mnemonicZh: '對一個人或計畫下達「不再管轄(ban)」的決定 → 拋棄、放棄。',
    },
    wordFamily: [{ word: 'abandoned', partOfSpeech: 'adj.', meaningZh: '被遺棄的；廢棄的' }],
    synonyms: ['desert', 'forsake', 'give up', 'discard'],
    confusables: [
      { word: 'abundant', differenceZh: 'abundant 是形容詞「豐富的」；abandon 是動詞「放棄、遺棄」，別看混！' },
    ],
    examTipZh: 'abandoned 常用作過去分詞形容詞修飾名詞，如 an abandoned house（廢棄屋）。',
  },
  {
    word: 'abundant',
    phoneticUS: '/əˈbʌndənt/',
    phoneticUK: '/əˈbʌndənt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容資源、資訊、雨水或機會「大量的、充沛的、豐富的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '豐富的；充沛的；大量的',
        nuanceNote: '常用搭配：abundant evidence（充分證據）、be abundant in（富含…）。',
        collocations: ['abundant resources（豐富資源）', 'be abundant in（富含…）'],
      },
    ],
    examples: [
      {
        english: 'The island enjoys abundant sunshine throughout the year, making solar power ideal.',
        chinese: '這座島嶼終年享有充沛陽光，非常適合發展太陽能。',
        contextTag: '地理與能源閱讀',
      },
      {
        english: 'Researchers found abundant evidence that bilingual learning sharpens attention.',
        chinese: '研究人員找到充分證據，顯示雙語學習能提升專注力。',
        contextTag: '科普研究語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ab- (滿溢而出) + und (波浪，如 wave) + -ant',
      mnemonicZh: '水量像「波浪(und)般滿溢出來」→ 充沛的、豐富的。',
    },
    wordFamily: [
      { word: 'abundance', partOfSpeech: 'n.', meaningZh: '豐富；充裕（an abundance of）' },
      { word: 'abundantly', partOfSpeech: 'adv.', meaningZh: '豐富地；充分地' },
    ],
    synonyms: ['plentiful', 'ample', 'rich', 'abounding'],
    confusables: [
      { word: 'abandon', differenceZh: 'abandon 是動詞「放棄」；abundant 是形容詞「豐富的」。' },
    ],
    examTipZh: '反義字為 scarce（稀缺的）或 insufficient（不足的），學測閱讀常作同反義對照。',
  },
  {
    word: 'acknowledge',
    phoneticUS: '/əkˈnɑːlɪdʒ/',
    phoneticUK: '/əkˈnɒlɪdʒ/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '公開「承認」事實或錯誤，或向他人的貢獻、來信表達「致謝、確認收到」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '承認；認可；致謝；確認收到',
        nuanceNote: '後接名詞、動名詞 V-ing 或 that 子句（acknowledge that... / acknowledge making a mistake）。',
        collocations: ['acknowledge a mistake（承認錯誤）', 'widely acknowledged as（被公認為…）'],
      },
    ],
    examples: [
      {
        english: 'The company publicly acknowledged the software bug and promised an immediate fix.',
        chinese: '該公司公開承認了軟體漏洞，並承諾立即修復。',
        contextTag: '新聞與科技語境',
      },
      {
        english: 'It is important to acknowledge the effort of behind-the-scenes volunteers.',
        chinese: '肯定並感謝幕後志工的付出是很重要的。',
        contextTag: '人物與品格寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ac- (= ad-) + knowledge (知識、認知)',
      mnemonicZh: '把一件事納入「已知的事實(knowledge)」中 → 承認、認可。',
    },
    wordFamily: [
      { word: 'acknowledgment', partOfSpeech: 'n.', meaningZh: '承認；致謝；回執' },
    ],
    synonyms: ['admit', 'recognize', 'accept', 'credit'],
    confusables: [
      { word: 'ignore', differenceZh: '反義詞為 ignore（忽略）或 deny（否認）。' },
    ],
    examTipZh: '常見被動高階句型：It is widely acknowledged that...（眾所公認…），很適合用來開啟議論文。',
  },
  {
    word: 'adapt',
    phoneticUS: '/əˈdæpt/',
    phoneticUK: '/əˈdæpt/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '調整自己去「適應」新環境，或把小說、教材「改編」為電影或新版本。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '適應（+ to）；改編；調整',
        nuanceNote: '大考必考搭配：adapt to + 新環境（適應）、adapt A from B（把 B 改編成 A）。',
        collocations: ['adapt to new environments（適應新環境）', 'be adapted from a novel（改編自小說）'],
      },
    ],
    examples: [
      {
        english: 'Wild animals must quickly adapt to changing climates to survive.',
        chinese: '野生動物必須快速適應變遷的氣候才能生存。',
        contextTag: '生態閱讀語境',
      },
      {
        english: 'The popular animated film was adapted from a classic Taiwanese comic.',
        chinese: '這部熱門動畫電影是改編自經典台灣漫畫。',
        contextTag: '藝文與娛樂新聞',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ad- (朝向) + apt (適合的)',
      mnemonicZh: '朝向讓自己變得「適合(apt)」環境 → 適應、改編。',
    },
    wordFamily: [
      { word: 'adaptation', partOfSpeech: 'n.', meaningZh: '適應；改編作品' },
      { word: 'adaptable', partOfSpeech: 'adj.', meaningZh: '適應力強的' },
    ],
    synonyms: ['adjust', 'acclimate', 'modify'],
    confusables: [
      { word: 'adopt', differenceZh: '「三胞胎必考」：adapt 適應（a=adjust）；adopt 領養／採用（o=option）；adept 熟練的（e=expert）！' },
    ],
    examTipZh: '學測單字經典三胞胎：adapt（適應/改編）、adopt（領養/採納）、adept（熟練的）幾乎年年輪流考。',
  },
  {
    word: 'adopt',
    phoneticUS: '/əˈdɑːpt/',
    phoneticUK: '/əˈdɒpt/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '「領養、收養」孩子或寵物，或正式「採納、採用」新的政策、方法或習慣。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '採納；採用；領養；收養',
        nuanceNote: '及物動詞，受詞可以是制度/策略（adopt a strategy）或寵物/小孩（adopt a stray dog）。',
        collocations: ['adopt a new policy（採納新政策）', 'adopt a stray pet（領養流浪寵物）'],
      },
    ],
    examples: [
      {
        english: 'Several high schools have adopted flexible schedules to support student sleep.',
        chinese: '多所高中已採用彈性作息，以支持學生充足睡眠。',
        contextTag: '教育制度閱讀',
      },
      {
        english: 'Her family decided to adopt an older dog from the local animal shelter.',
        chinese: '她的家人決定從當地動物收容所領養一隻成犬。',
        contextTag: '生活溫馨語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ad- (向) + opt (選擇，同 option)',
      mnemonicZh: '中間的 o 聯想 option（選擇）→ 選進來當作自己的方案或家人 → 採納、領養。',
    },
    wordFamily: [{ word: 'adoption', partOfSpeech: 'n.', meaningZh: '領養；採納' }],
    synonyms: ['embrace', 'implement', 'take up'],
    confusables: [
      { word: 'adapt', differenceZh: 'adapt 是「適應／改編」，adopt 才是「採納／領養」；記法：o = option 選擇採用。' },
    ],
    examTipZh: '遇到政策、習慣或流浪動物話題時，克漏字常把 adapt 與 adopt 同時放進選項考辨析。',
  },
  {
    word: 'advocate',
    phoneticUS: '/ˈædvəkeɪt/',
    phoneticUK: '/ˈædvəkeɪt/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '作動詞指公開「提倡、主張、擁護」某理念；作名詞指「提倡者、擁護者」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '提倡；主張；擁護',
        nuanceNote: '作及物動詞時直接加名詞或 V-ing（advocate banning plastic straws），發音結尾為 /-keɪt/。',
        collocations: ['strongly advocate（極力提倡）', 'advocate for equal rights（倡議平權）'],
      },
      {
        partOfSpeech: 'n.',
        meaningZh: '提倡者；倡議者；支持者',
        nuanceNote: '作名詞時發音結尾為 /-kət/，例如 an advocate of green energy。',
        collocations: ['an advocate of/for（…的倡議者）'],
      },
    ],
    examples: [
      {
        english: 'Health experts advocate limiting sugary drinks in school cafeterias.',
        chinese: '健康專家提倡限制校園合作社販售含糖飲料。',
        contextTag: '健康政策寫作',
      },
      {
        english: 'She has been a passionate advocate for youth mental health awareness.',
        chinese: '她一直是青少年心理健康意識的熱情倡議者。',
        contextTag: '人物傳記閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ad- (向) + voc (聲音，同 voice) + -ate',
      mnemonicZh: '為某個理念大聲「發聲(voc)」→ 提倡、倡議（者）。',
    },
    wordFamily: [{ word: 'advocacy', partOfSpeech: 'n.', meaningZh: '倡議；公開支持' }],
    synonyms: ['promote', 'support', 'champion', 'proponent'],
    confusables: [
      { word: 'evacuate', differenceZh: 'evacuate 是「撤離、疏散」；advocate 是「提倡、倡議」。' },
    ],
    examTipZh: '學測作文寫主張立場時，用「Many educators advocate + V-ing」比用 support 更具說服力。',
  },
  {
    word: 'alternative',
    phoneticUS: '/ɔːlˈtɜːrnətɪv/',
    phoneticUK: '/ɔːlˈtɜːnətɪv/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '作名詞指「替代方案、另一種選擇」；作形容詞指「替代性的、非傳統的」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '替代方案；另一種選擇',
        nuanceNote: '常搭配介系詞 to：have no alternative but to V（別無選擇只好…）與 an alternative to + N。',
        collocations: ['an alternative to（…的替代方案）', 'have no alternative but to V（別無選擇只好…）'],
      },
      {
        partOfSpeech: 'adj.',
        meaningZh: '替代的；另類的；非傳統的',
        nuanceNote: '常見搭配：alternative energy（替代能源）。',
        collocations: ['alternative energy（替代能源）'],
      },
    ],
    examples: [
      {
        english: 'Solar and wind power offer clean alternatives to fossil fuels.',
        chinese: '太陽能與風力為化石燃料提供了乾淨的替代方案。',
        contextTag: '能源轉型閱讀',
      },
      {
        english: 'Because the bridge was closed, drivers had no alternative but to take a detour.',
        chinese: '由於橋樑封閉，駕駛人別無選擇只好改道。',
        contextTag: '句型與生活語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'alter (另一個) + -n + -ative',
      mnemonicZh: 'alter 代表「另一個」→ 另一個備選方案、替代的。',
    },
    wordFamily: [
      { word: 'alter', partOfSpeech: 'v.', meaningZh: '改變；修改' },
      { word: 'alternatively', partOfSpeech: 'adv.', meaningZh: '作為替代地；或者' },
    ],
    synonyms: ['option', 'substitute', 'replacement'],
    confusables: [
      { word: 'alternate', differenceZh: 'alternate 指「輪流、交替（A 與 B 輪流）」；alternative 指「二選一的替代方案」。' },
    ],
    examTipZh: '必背轉折／無奈句型：have no alternative/choice but to + 原形 V（別無選擇只好…）。',
  },
  {
    word: 'analyze',
    phoneticUS: '/ˈænəlaɪz/',
    phoneticUK: '/ˈænəlaɪz/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '仔細拆解結構、數據或原因，進行系統性的「分析、剖析」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '分析；解析；研究',
        nuanceNote: '英式拼法為 analyse，美式拼法為 analyze；名詞為 analysis（複數 analyses）。',
        collocations: ['analyze data（分析數據）', 'analyze the cause（分析原因）'],
      },
    ],
    examples: [
      {
        english: 'Scientists analyze ice cores to learn what Earth’s climate was like thousands of years ago.',
        chinese: '科學家分析冰芯，以了解數千年前地球的氣候樣貌。',
        contextTag: '自然科學閱讀',
      },
      {
        english: 'Before writing an essay, analyze the prompt carefully so you stay on topic.',
        chinese: '寫作文前先仔細分析題目要求，才不會離題。',
        contextTag: '學習策略建議',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ana- (分開、向上) + lyze (解開、分解)',
      mnemonicZh: '把複雜問題「拆開來解(lyze)」看個究竟 → 分析。',
    },
    wordFamily: [
      { word: 'analysis', partOfSpeech: 'n.', meaningZh: '分析（複數 analyses）' },
      { word: 'analytical', partOfSpeech: 'adj.', meaningZh: '分析的；善於剖析的' },
    ],
    synonyms: ['examine', 'evaluate', 'investigate', 'break down'],
    confusables: [
      { word: 'paralyze', differenceZh: 'paralyze 意為「使癱瘓、使麻痺」，同樣以 -lyze 結尾但意思完全不同。' },
    ],
    examTipZh: '注意名詞單複數變化：analysis（單）→ analyses（複，唸 /əˈnælɪsiːz/），與 crisis / thesis 同規則。',
  },
  {
    word: 'anticipate',
    phoneticUS: '/ænˈtɪsɪpeɪt/',
    phoneticUK: '/ænˈtɪsɪpeɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '事先「預期、預料」某事發生，或帶著興奮心情「期待」即將到來的事。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '預期；預料；期待；提前防範',
        nuanceNote: '後接名詞、that 子句或「動名詞 V-ing」（不可接 to V！常考文法陷阱）。',
        collocations: ['anticipate problems（預料問題）', 'eagerly anticipated（備受期待的）'],
      },
    ],
    examples: [
      {
        english: 'Event organizers anticipated heavy rain and set up covered tents in advance.',
        chinese: '活動主辦單位預料到會下大雨，提前搭設了遮雨棚。',
        contextTag: '新聞與生活語境',
      },
      {
        english: 'Fans are eagerly anticipating the release of the author’s final volume.',
        chinese: '書迷正熱切期待這位作家最終卷的出版。',
        contextTag: '藝文生活語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'anti- (= ante- 在前) + cip (拿取，同 capture) + -ate',
      mnemonicZh: '在事情還沒發生前就「先拿起來想(anti-cip)」→ 預料、期待。',
    },
    wordFamily: [{ word: 'anticipation', partOfSpeech: 'n.', meaningZh: '預期；期盼' }],
    synonyms: ['expect', 'foresee', 'predict', 'await'],
    confusables: [
      { word: 'participate', differenceZh: 'participate 是「參與（+ in）」；anticipate 是「預料、期待」。' },
    ],
    examTipZh: '文法考點：anticipate + V-ing（不可接不定詞 to V），例如 anticipate seeing you。',
  },
  {
    word: 'appreciate',
    phoneticUS: '/əˈpriːʃieɪt/',
    phoneticUK: '/əˈpriːʃieɪt/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 3 級 / 第 4 級名詞 (高頻核心)',
    coreSummaryZh: '「感謝」他人的協助、「欣賞」藝術或優點，以及充分「理解、體會」某事的價值。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '感謝；欣賞；體會；理解',
        nuanceNote: '表「感謝」時受詞只能是「事／物」（I appreciate your help），不可寫成 I appreciate you！',
        collocations: ['deeply appreciate（深表感謝）', 'appreciate art/music（欣賞藝術／音樂）'],
      },
    ],
    examples: [
      {
        english: 'I would really appreciate it if you could review my draft before tomorrow.',
        chinese: '如果您能在明天前幫我看看草稿，我會非常感激。',
        contextTag: '書信與作文必背句',
      },
      {
        english: 'Living alone in college taught him to appreciate his parents’ daily efforts.',
        chinese: '大學獨自生活讓他學會體會父母平日的辛勞。',
        contextTag: '成長與感恩寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ap- (= ad-) + preci (價值，同 price) + -ate',
      mnemonicZh: '看見一個人或作品的「價值(price)」→ 欣賞、感激、體會。',
    },
    wordFamily: [
      { word: 'appreciation', partOfSpeech: 'n.', meaningZh: '感謝；欣賞；理解' },
      { word: 'appreciative', partOfSpeech: 'adj.', meaningZh: '感激的；賞識的' },
    ],
    synonyms: ['value', 'admire', 'cherish', 'be grateful for'],
    confusables: [
      { word: 'approach', differenceZh: 'approach 是「接近／方法」；appreciate 是「感謝／欣賞」。' },
    ],
    examTipZh: '英文書信神級禮貌句型：I would appreciate it if you could...（切記中間要有虛受詞 it！）。',
  },
  {
    word: 'benefit',
    phoneticUS: '/ˈbenɪfɪt/',
    phoneticUK: '/ˈbenɪfɪt/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 3 級 (Level 3 · 基礎核心)',
    coreSummaryZh: '作名詞指「好處、利益、福利」；作動詞指「使受益」或「從…獲益（benefit from）」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '好處；益處；福利；津貼',
        nuanceNote: 'for the benefit of + N（為了…的利益）；複數 benefits 常指「員工福利」。',
        collocations: ['for the benefit of（為了…的利益）', 'reap the benefits of（收穫…的好處）'],
      },
      {
        partOfSpeech: 'v.',
        meaningZh: '使受益；獲益（+ from）',
        nuanceNote: 'A benefits B（A 使 B 受益）；B benefits from A（B 從 A 獲益），方向別搞反！',
        collocations: ['benefit from（從…中獲益）'],
      },
    ],
    examples: [
      {
        english: 'Daily walking benefits both physical health and mental clarity.',
        chinese: '每天散步對身體健康與思緒清晰都有益處。',
        contextTag: '健康寫作語境',
      },
      {
        english: 'All students can benefit from practicing active recall when reviewing notes.',
        chinese: '所有學生在複習筆記時都能從主動回想練習中獲益。',
        contextTag: '學習方法閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'bene (好，同 benevolent) + fit (做)',
      mnemonicZh: '做出「好事(bene)」帶來正面幫助 → 益處、受益。',
    },
    wordFamily: [{ word: 'beneficial', partOfSpeech: 'adj.', meaningZh: '有益的；有利的（+ to）' }],
    synonyms: ['advantage', 'profit', 'gain', 'aid'],
    confusables: [
      { word: 'beneficial', differenceZh: '注意動詞是 benefit from，而形容詞是 be beneficial to！介系詞不同。' },
    ],
    examTipZh: '大考克漏字必考介系詞搭配：benefit from...（從…獲益）vs. be beneficial to...（對…有益）。',
  },
  {
    word: 'capable',
    phoneticUS: '/ˈkeɪpəbl/',
    phoneticUK: '/ˈkeɪpəbl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 3 級 (Level 3 · 基礎核心)',
    coreSummaryZh: '形容人「有能力的、勝任的」，或事物「有能力做到某事的（capable of）」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '有能力的；能幹的；足以勝任的',
        nuanceNote: '固定搭配 be capable of + N / V-ing（不可接 to V！常考與 be able to V 比較）。',
        collocations: ['be capable of + V-ing（有能力做…）', 'a capable leader（能幹的領袖）'],
      },
    ],
    examples: [
      {
        english: 'With proper training, teenagers are capable of managing their own study schedules.',
        chinese: '只要經過適當訓練，青少年完全有能力管理自己的讀書計畫。',
        contextTag: '教育成長寫作',
      },
      {
        english: 'Modern weather satellites are capable of tracking typhoons days before landfall.',
        chinese: '現代氣象衛星能在颱風登陸前數天就進行追蹤。',
        contextTag: '科學與氣象閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'cap (抓取、容納，同 capacity) + -able (能夠…的)',
      mnemonicZh: '有足夠「容量與手腕(cap)」能掌握任務 → 有能力的。',
    },
    wordFamily: [
      { word: 'capability', partOfSpeech: 'n.', meaningZh: '能力；才能' },
      { word: 'incapable', partOfSpeech: 'adj.', meaningZh: '無能力的；無法勝任的' },
    ],
    synonyms: ['competent', 'able', 'qualified', 'skilled'],
    confusables: [
      { word: 'able', differenceZh: '文法關鍵：be able to + 原形 V vs. be capable of + V-ing！' },
    ],
    examTipZh: '克漏字看見空格後是 V-ing 且前面是 is ___ of，幾乎就是考 capable！',
  },
  {
    word: 'collaborate',
    phoneticUS: '/kəˈlæbəreɪt/',
    phoneticUK: '/kəˈlæbəreɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '高頻核心字（名詞 collaboration 列於第 5 級）',
    coreSummaryZh: '為了共同目標而與他人「合作、協作」，特別常見於專題研究與團隊任務。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '合作；協作；共同創作',
        nuanceNote: '不及物動詞，常搭配介系詞 with（對象）與 on（計畫／專案）。',
        collocations: ['collaborate with（與…合作）', 'collaborate on a project（合作進行專題）'],
      },
    ],
    examples: [
      {
        english: 'Students from two schools collaborated on an environmental research project.',
        chinese: '來自兩所學校的學生合作進行了一項環境研究專題。',
        contextTag: '校園學習語境',
      },
      {
        english: 'Doctors and engineers often collaborate to design safer medical devices.',
        chinese: '醫師與工程師經常合作設計更安全的醫療器材。',
        contextTag: '跨領域閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'col- (= com- 共同) + labor (勞動、工作) + -ate',
      mnemonicZh: '大家聚在一起「共同(col-)出力工作(labor)」→ 合作、協作。',
    },
    wordFamily: [
      { word: 'collaboration', partOfSpeech: 'n.', meaningZh: '合作；協作' },
      { word: 'collaborative', partOfSpeech: 'adj.', meaningZh: '合作的；共同努力的' },
    ],
    synonyms: ['cooperate', 'team up', 'partner'],
    confusables: [
      { word: 'elaborate', differenceZh: 'elaborate 是「詳細說明／精緻的」；collaborate 是「共同合作」。' },
    ],
    examTipZh: '搭配介系詞記法：collaborate with 人 on 事（與某人合作某事），名詞 collaboration 則列為教育部第 5 級。',
  },
  {
    word: 'comprehensive',
    phoneticUS: '/ˌkɑːmprɪˈhensɪv/',
    phoneticUK: '/ˌkɒmprɪˈhensɪv/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '形容報告、規劃或調查「全面周詳的、包羅萬象的、綜合性的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '全面的；詳盡的；綜合性的',
        nuanceNote: '常修飾 guide, review, plan, insurance, report 等名詞，意指涵蓋所有重點、無所遺漏。',
        collocations: ['a comprehensive guide（全面指南）', 'comprehensive understanding（全面理解）'],
      },
    ],
    examples: [
      {
        english: 'The report provides a comprehensive overview of Taiwan’s renewable energy progress.',
        chinese: '這份報告提供了台灣再生能源進展的全面概覽。',
        contextTag: '新聞與政策閱讀',
      },
      {
        english: 'Reading both sides of an issue leads to a more comprehensive perspective.',
        chinese: '閱讀議題的正反雙方論點能帶來更全面的觀點。',
        contextTag: '議論文寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'com- (全部) + prehend (抓住) + -sive',
      mnemonicZh: '把所有重點「全部抓進來(com-prehend)」→ 全面周詳的。',
    },
    wordFamily: [
      { word: 'comprehend', partOfSpeech: 'v.', meaningZh: '理解；領悟' },
      { word: 'comprehension', partOfSpeech: 'n.', meaningZh: '理解力（如 reading comprehension）' },
    ],
    synonyms: ['thorough', 'complete', 'exhaustive', 'all-inclusive'],
    confusables: [
      { word: 'comprehensible', differenceZh: '重要區分：comprehensible 是「容易理解的」；comprehensive 是「全面詳盡的」！' },
    ],
    examTipZh: '分科與模考超愛考辨析：comprehensive（全面詳盡的）vs. comprehensible（可理解的）。',
  },
  {
    word: 'concentrate',
    phoneticUS: '/ˈkɑːnsntreɪt/',
    phoneticUK: '/ˈkɒnsntreɪt/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '把精神或資源「專注、集中」在單一事物上，或指液體「濃縮」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '專心；集中注意力；濃縮（+ on）',
        nuanceNote: '表「專心於某事」時是不及物動詞，必搭介系詞 on（concentrate on studying）。',
        collocations: ['concentrate on（專注於…）', 'lose concentration（分心）'],
      },
    ],
    examples: [
      {
        english: 'Putting your phone in another room makes it much easier to concentrate on homework.',
        chinese: '把手機放到另一個房間，會讓寫作業時更容易專心。',
        contextTag: '學習習慣寫作',
      },
      {
        english: 'Most tech companies in the region are concentrated in a single science park.',
        chinese: '該地區多數科技公司都集中在同一個科學園區內。',
        contextTag: '經濟地理閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'con- (共同) + centr (中心，同 center) + -ate',
      mnemonicZh: '把所有思緒收攏到「同一個中心點(center)」→ 專心、集中。',
    },
    wordFamily: [
      { word: 'concentration', partOfSpeech: 'n.', meaningZh: '專注力；集中；濃度' },
      { word: 'concentrated', partOfSpeech: 'adj.', meaningZh: '全神貫注的；濃縮的' },
    ],
    synonyms: ['focus', 'center on', 'devote attention to'],
    confusables: [
      { word: 'concern', differenceZh: 'concern 是「關心／擔憂」；concentrate 是「專心集中」。' },
    ],
    examTipZh: '固定搭配：concentrate on = focus on（專注於…）。',
  },
  {
    word: 'consistent',
    phoneticUS: '/kənˈsɪstənt/',
    phoneticUK: '/kənˈsɪstənt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容表現、說法或品質「始終如一的、持續穩定的、與…一致的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '一致的；持續穩定的；始終如一的',
        nuanceNote: '表「與…一致」用 be consistent with；形容讀書習慣持之以恆用 consistent effort。',
        collocations: ['be consistent with（與…一致）', 'consistent effort（持續不斷的努力）'],
      },
    ],
    examples: [
      {
        english: 'Consistent daily practice matters far more than cramming right before the exam.',
        chinese: '每天持之以恆的練習遠比考前臨時抱佛腳重要得多。',
        contextTag: '學習建議寫作',
      },
      {
        english: 'The witness’s testimony was completely consistent with the security camera footage.',
        chinese: '證人的證詞與監視器畫面完全一致。',
        contextTag: '閱讀推理語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'con- (共同) + sist (站立) + -ent',
      mnemonicZh: '前後一直「站在同一邊(con-sist)」不變卦 → 一致的、始終如一的。',
    },
    wordFamily: [
      { word: 'consistency', partOfSpeech: 'n.', meaningZh: '一致性；連貫性；濃稠度' },
      { word: 'consistently', partOfSpeech: 'adv.', meaningZh: '一貫地；持續地' },
    ],
    synonyms: ['steady', 'constant', 'coherent', 'reliable'],
    confusables: [
      { word: 'persistent', differenceZh: 'persistent 強調「不屈不撓的執著」；consistent 強調「前後一致、穩定不變」。' },
    ],
    examTipZh: '記住介系詞搭配：be consistent with（與…相符／一致），反義字為 inconsistent。',
  },
  {
    word: 'contribute',
    phoneticUS: '/kənˈtrɪbjuːt/',
    phoneticUK: '/kənˈtrɪbjuːt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '「貢獻、捐助」心力金錢，或指某因素「促成、導致（contribute to）」某結果。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '貢獻；捐獻；投稿；促成（+ to）',
        nuanceNote: '大考陷阱：contribute to 的 to 是「介系詞」，後面一定要加名詞或 V-ing！且可指促成好或壞的結果。',
        collocations: ['contribute to + N/V-ing（貢獻於／促成…）', 'make a contribution to（對…做出貢獻）'],
      },
    ],
    examples: [
      {
        english: 'Poor sleep and high screen time both contribute to daytime fatigue.',
        chinese: '睡眠不足與長時間盯著螢幕都會導致白天的疲勞。',
        contextTag: '因果說明閱讀',
      },
      {
        english: 'Every member contributed creative ideas to the class exhibition.',
        chinese: '每位成員都為班級展覽貢獻了創意點子。',
        contextTag: '校園生活寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'con- (共同) + tribut (給予，同 distribute) ',
      mnemonicZh: '大家「共同給予(tribut)」一份心力或因素 → 貢獻、促成。',
    },
    wordFamily: [
      { word: 'contribution', partOfSpeech: 'n.', meaningZh: '貢獻；捐款；投稿' },
      { word: 'contributor', partOfSpeech: 'n.', meaningZh: '貢獻者；促成因素；撰稿人' },
    ],
    synonyms: ['donate', 'lead to', 'result in', 'add to'],
    confusables: [
      { word: 'attribute', differenceZh: '大考超級常考對比：attribute A to B（把 A 歸因於 B）vs. A contributes to B（A 促成／貢獻於 B）！' },
    ],
    examTipZh: '100% 必背：contribute to + V-ing（to 是介系詞！），並且務必分清 attribute（歸因）與 distribute（分發）。',
  },
  {
    word: 'controversial',
    phoneticUS: '/ˌkɑːntrəˈvɜːrʃl/',
    phoneticUK: '/ˌkɒntrəˈvɜːʃl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容議題、政策或言論容易引發正反雙方激烈討論的「有爭議的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '有爭議的；引起爭論的',
        nuanceNote: '幾乎每篇正反論辯型學測閱讀或作文題（如 AI 寫作、手機禁令）都會用到的核心字。',
        collocations: ['a controversial issue（具爭議性的議題）', 'spark controversy（引發爭議）'],
      },
    ],
    examples: [
      {
        english: 'Banning smartphones on campus remains a controversial issue among teachers and parents.',
        chinese: '校園全面禁用手機在師長與家長之間仍是具爭議性的議題。',
        contextTag: '議論文開頭金句',
      },
      {
        english: 'The film director’s latest documentary touched on several controversial topics.',
        chinese: '這位導演最新的紀錄片觸及了數個極具爭議的話題。',
        contextTag: '藝文與媒體閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'contro- (相反) + vers (轉向，同 reverse) + -ial',
      mnemonicZh: '大家意見「轉向相反(contro-vers)」兩邊吵起來 → 有爭議的。',
    },
    wordFamily: [{ word: 'controversy', partOfSpeech: 'n.', meaningZh: '爭議；論戰' }],
    synonyms: ['debatable', 'disputed', 'contentious'],
    confusables: [
      { word: 'conventional', differenceZh: 'conventional 意為「傳統的、常規的」，拼法相近但意義完全不同。' },
    ],
    examTipZh: '議論文開頭超萬用句：「... has become a controversial issue in recent years.」',
  },
  {
    word: 'convince',
    phoneticUS: '/kənˈvɪns/',
    phoneticUK: '/kənˈvɪns/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '用理由或證據讓別人相信某個想法的「說服、使信服」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '說服；使確信；使信服',
        nuanceNote: '文法結構要記牢：convince + 人 + of + 事 / convince + 人 + that 子句；過去分詞 convinced 表「深信的」。',
        collocations: ['convince sb of sth（使某人相信某事）', 'be convinced that（深信…）'],
      },
    ],
    examples: [
      {
        english: 'Clear data helped convince the committee to fund the new science lab.',
        chinese: '清楚的數據幫助說服委員會資助新的科學實驗室。',
        contextTag: '說服與職場語境',
      },
      {
        english: 'I am convinced that steady reading is the best way to grow vocabulary.',
        chinese: '我深信穩定閱讀是累積字彙量的最佳方式。',
        contextTag: '英文作文立場句',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'con- (完全) + vinc (征服，同 victory) ',
      mnemonicZh: '用道理把對方的懷疑「徹底征服(vinc)」→ 使信服、說服。',
    },
    wordFamily: [{ word: 'convincing', partOfSpeech: 'adj.', meaningZh: '有說服力的；令人信服的' }],
    synonyms: ['persuade', 'assure', 'win over'],
    confusables: [
      { word: 'persuade', differenceZh: 'convince 重「讓對方心裡相信」；persuade 偏「勸對方採取行動（persuade sb to V）」。' },
    ],
    examTipZh: '「說服力」常用形容詞是 convincing（如 a convincing argument），表「我深信」則是 I am convinced that...。',
  },
  {
    word: 'cultivate',
    phoneticUS: '/ˈkʌltɪveɪt/',
    phoneticUK: '/ˈkʌltɪveɪt/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '本義是「耕作、栽種」作物，引申為花時間耐心「培養」習慣、品格或人脈。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '培養（習慣、能力、友誼）；耕作；栽種',
        nuanceNote: '作文加分神字！用 cultivate a habit / cultivate curiosity 取代簡單的 build 或 develop。',
        collocations: ['cultivate a habit of（培養…的習慣）', 'cultivate creativity（培養創造力）'],
      },
    ],
    examples: [
      {
        english: 'Schools should cultivate students’ curiosity rather than focusing only on test scores.',
        chinese: '學校應該培養學生的好奇心，而非只著重考試分數。',
        contextTag: '教育作文佳句',
      },
      {
        english: 'Local farmers have cultivated tea in these misty mountains for generations.',
        chinese: '當地農民世世代代都在這片雲霧繚繞的山區種茶。',
        contextTag: '地理與文化閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'cult (耕種、照料，同 culture / agriculture) + -iv + -ate',
      mnemonicZh: '像「種田(agriculture)」一樣細心澆灌 → 耕作、培養。',
    },
    wordFamily: [{ word: 'cultivation', partOfSpeech: 'n.', meaningZh: '耕作；培養' }],
    synonyms: ['nurture', 'foster', 'develop', 'grow'],
    confusables: [
      { word: 'motivate', differenceZh: 'motivate 是「激勵某人」；cultivate 是「培養能力／耕作」。' },
    ],
    examTipZh: '寫教育或自我成長作文時，「cultivate critical thinking / reading habits」非常道地加分。',
  },
  {
    word: 'demonstrate',
    phoneticUS: '/ˈdemənstreɪt/',
    phoneticUK: '/ˈdemənstreɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '用證據或實作「證明、展示、示範」，在新聞中亦指群眾「示威抗議」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '證明；展示；示範；示威遊行',
        nuanceNote: '閱讀研究文章高頻動詞：Studies demonstrate that...（研究證明…）。',
        collocations: ['clearly demonstrate（清楚證明）', 'demonstrate how to（示範如何…）'],
      },
    ],
    examples: [
      {
        english: 'Recent studies demonstrate that taking short breaks improves long-term retention.',
        chinese: '近期研究證明，適度短暫休息能提升長期記憶保留率。',
        contextTag: '科普研究閱讀',
      },
      {
        english: 'The chemistry teacher demonstrated how to safely handle the experiment.',
        chinese: '化學老師示範了如何安全操作這項實驗。',
        contextTag: '校園課堂語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'de- (完全) + monstr (展示、指出，同 monster) + -ate',
      mnemonicZh: '把事實整個「擺出來給你看(monstr)」→ 展示、證明、示威。',
    },
    wordFamily: [{ word: 'demonstration', partOfSpeech: 'n.', meaningZh: '示範；證明；示威活動' }],
    synonyms: ['prove', 'illustrate', 'show', 'display'],
    confusables: [
      { word: 'dominate', differenceZh: 'dominate 是「支配、佔優勢」；demonstrate 是「展示、證明」。' },
    ],
    examTipZh: '新聞英文看到 thousands of people demonstrated in the square，此處指「示威抗議」。',
  },
  {
    word: 'dilemma',
    phoneticUS: '/dɪˈlemə/',
    phoneticUK: '/dɪˈlemə/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '指在兩個同樣棘手或不理想選項間進退兩難的「困境、兩難抉擇」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '進退兩難的困境；兩難抉擇',
        nuanceNote: '固定動詞搭配：face a dilemma（面臨兩難）、be in a dilemma（陷入兩難）。',
        collocations: ['face a moral dilemma（面臨道德兩難）', 'be caught in a dilemma（陷入兩難）'],
      },
    ],
    examples: [
      {
        english: 'Many graduates face the dilemma of choosing between a stable job and pursuing a passion.',
        chinese: '許多畢業生都面臨在穩定工作與追逐熱情之間抉擇的兩難困境。',
        contextTag: '生涯規劃寫作',
      },
      {
        english: 'Self-driving cars raise tough ethical dilemmas for engineers and lawmakers.',
        chinese: '自駕車為工程師與立法者帶來了棘手的倫理兩難。',
        contextTag: 'AI 與倫理閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'di- (二、雙) + lemma (命題、假設)',
      mnemonicZh: '字首 di- 是「兩個」：同時遇到兩個很難選的條件 → 進退兩難！',
    },
    wordFamily: [],
    synonyms: ['predicament', 'quandary', 'catch-22'],
    confusables: [
      { word: 'diploma', differenceZh: 'diploma 是「畢業證書、文憑」；dilemma 是「兩難困境」。' },
    ],
    examTipZh: '寫作遇「兩難困境」不可只寫 problem，用 face a dilemma between A and B 精準又地道！',
  },
  {
    word: 'diverse',
    phoneticUS: '/daɪˈvɜːrs/',
    phoneticUK: '/daɪˈvɜːs/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容種類、文化或背景「多元的、多樣化的、各不相同的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '多元的；多樣化的；形形色色的',
        nuanceNote: '常用於文化多元、生物多樣性（biodiversity）與多元觀點。',
        collocations: ['culturally diverse（文化多元的）', 'diverse backgrounds（多元背景）'],
      },
    ],
    examples: [
      {
        english: 'Taiwan’s night markets offer a diverse range of snacks from different cultures.',
        chinese: '台灣的夜市提供來自不同文化的多元小吃選擇。',
        contextTag: '在地文化介紹',
      },
      {
        english: 'Working with people from diverse backgrounds encourages fresh thinking.',
        chinese: '與來自多元背景的人合作能激發嶄新思維。',
        contextTag: '社會與團隊寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'di- (分開) + vers (轉向) + -e',
      mnemonicZh: '各自「轉向不同(di-vers)」方向發展 → 各式各樣、多元的。',
    },
    wordFamily: [
      { word: 'diversity', partOfSpeech: 'n.', meaningZh: '多樣性；多元文化' },
      { word: 'diversify', partOfSpeech: 'v.', meaningZh: '使多樣化；多元化經營' },
    ],
    synonyms: ['various', 'varied', 'multifaceted'],
    confusables: [
      { word: 'reverse', differenceZh: 'reverse 是「相反的／倒轉」；diverse 是「多元的」。' },
    ],
    examTipZh: '名詞 diversity 頻頻出現於生物多樣性（biodiversity）及多元文化閱讀測驗。',
  },
  {
    word: 'efficient',
    phoneticUS: '/ɪˈfɪʃnt/',
    phoneticUK: '/ɪˈfɪʃnt/',
    cefrLevel: 'B1',
    twHighSchoolLevel: '教育部第 3 級 (Level 3 · 基礎核心)',
    coreSummaryZh: '形容人、方法或機器能用最少時間或能源達成目標的「有效率的、高效能的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '有效率的；省時省力的；高效能的',
        nuanceNote: '與 effective（有效的、能達成結果的）區分：efficient 強調「省時、省力、不浪費成本」。',
        collocations: ['energy-efficient（節能高效的）', 'time-efficient（省時有效率的）'],
      },
    ],
    examples: [
      {
        english: 'Spaced repetition is a highly efficient method for remembering large sets of words.',
        chinese: '間隔重複是一種記憶大量單字極為有效率的方法。',
        contextTag: '學習方法語境',
      },
      {
        english: 'Upgrading to energy-efficient appliances helps households cut electricity bills.',
        chinese: '換用節能家電有助於家庭降低電費。',
        contextTag: '環保與生活閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ef- (= ex-) + fic (做，同 fact) + -ient',
      mnemonicZh: '做事「做得快又省力(fic)」→ 有效率的。',
    },
    wordFamily: [
      { word: 'efficiency', partOfSpeech: 'n.', meaningZh: '效率；效能' },
      { word: 'efficiently', partOfSpeech: 'adv.', meaningZh: '有效率地' },
    ],
    synonyms: ['productive', 'streamlined', 'economical'],
    confusables: [
      { word: 'effective', differenceZh: 'effective 強調「有效、有效果（達成目的）」；efficient 強調「高效率、省時省資源」。' },
    ],
    examTipZh: '常見複合字 energy-efficient（節能高效的）在科普與能源題組極高頻。',
  },
  {
    word: 'eliminate',
    phoneticUS: '/ɪˈlɪmɪneɪt/',
    phoneticUK: '/ɪˈlɪmɪneɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '徹底「消除、根除」問題或障礙，或在比賽中「淘汰」對手。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '消除；排除；淘汰',
        nuanceNote: '語氣比 remove 強，帶有「徹底根除、一個不留」的意思。',
        collocations: ['eliminate distractions（排除干擾）', 'be eliminated from（從比賽中被淘汰）'],
      },
    ],
    examples: [
      {
        english: 'Silencing notifications helps students eliminate distractions while studying.',
        chinese: '關閉通知有助於學生在讀書時排除干擾。',
        contextTag: '讀書專注力語境',
      },
      {
        english: 'The school team played hard but was eliminated in the semifinal round.',
        chinese: '校隊表現拚命，但仍在四強賽遭到淘汰。',
        contextTag: '運動競賽新聞',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'e- (= ex- 向外) + limin (門檻 limit) + -ate',
      mnemonicZh: '把不要的東西趕出「門檻(limin)」之外 → 消除、淘汰。',
    },
    wordFamily: [{ word: 'elimination', partOfSpeech: 'n.', meaningZh: '消除；淘汰' }],
    synonyms: ['remove', 'eradicate', 'get rid of', 'rule out'],
    confusables: [
      { word: 'illuminate', differenceZh: 'illuminate（i 開頭）是「照亮、闡明」；eliminate（e 開頭）才是「消除、淘汰」！' },
    ],
    examTipZh: '拼寫辨析常考：eliminate（消除）vs. illuminate（照亮／闡釋），記法：e = exit 趕出去＝消除！',
  },
  {
    word: 'emerge',
    phoneticUS: '/ɪˈmɜːrdʒ/',
    phoneticUK: '/ɪˈmɜːdʒ/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '從水下、陰影或幕後「浮現、顯現」，或新趨勢、新問題「興起、出現」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '浮現；出現；顯露（+ from）',
        nuanceNote: '不及物動詞！不可寫成 emerge a problem，須寫 a problem emerged。',
        collocations: ['emerge from（從…浮現／擺脫）', 'emerging technologies（新興科技）'],
      },
    ],
    examples: [
      {
        english: 'New evidence emerged during the investigation, changing everyone’s view of the case.',
        chinese: '調查過程中浮現了新證據，改變了所有人對案件的看法。',
        contextTag: '推理與新聞閱讀',
      },
      {
        english: 'After months of practice, she emerged as one of the top debaters in the city.',
        chinese: '經過數月練習，她脫穎而出成為全市頂尖辯士之一。',
        contextTag: '校園成就故事',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'e- (= ex- 向上／出) + merge (沉入水裡，同 submerge)',
      mnemonicZh: '從「沉入水中(merge)」浮出來(e-) → 浮現、出現、興起。',
    },
    wordFamily: [
      { word: 'emergence', partOfSpeech: 'n.', meaningZh: '出現；興起' },
      { word: 'emerging', partOfSpeech: 'adj.', meaningZh: '新興的（如 emerging markets）' },
    ],
    synonyms: ['appear', 'surface', 'arise', 'come to light'],
    confusables: [
      { word: 'emergency', differenceZh: 'emergency 是「緊急情況」；emergence 才是「浮現、興起」的名詞。' },
    ],
    examTipZh: 'emerging technologies（新興科技）是科技閱測高頻片語；記住名詞是 emergence，而非 emergency！',
  },
  {
    word: 'enhance',
    phoneticUS: '/ɪnˈhæns/',
    phoneticUK: '/ɪnˈhɑːns/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '在原有基礎上進一步「提升、增進、強化」品質、價值、表現或外觀。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '提升；增強；改善（品質、效果、形象）',
        nuanceNote: '作文寫作極佳替代字：用 enhance learning efficiency 取代 improve / make better。',
        collocations: ['enhance quality of life（提升生活品質）', 'enhance memory（增強記憶）'],
      },
    ],
    examples: [
      {
        english: 'Interactive maps and audio tools can significantly enhance students’ reading experience.',
        chinese: '互動地圖與語音工具能顯著提升學生的閱讀體驗。',
        contextTag: '數位學習寫作',
      },
      {
        english: 'Adding fresh herbs enhances the flavor of simple home-cooked dishes.',
        chinese: '加入新鮮香草能提升簡單家常菜的風味。',
        contextTag: '生活飲食語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'en- (使) + hance (提高，源自拉丁文 inaltare 高舉)',
      mnemonicZh: '想像把分數或品質「往上抬高(en-hance)」→ 提升、增進。',
    },
    wordFamily: [{ word: 'enhancement', partOfSpeech: 'n.', meaningZh: '提升；增強' }],
    synonyms: ['improve', 'boost', 'strengthen', 'elevate'],
    confusables: [
      { word: 'enforce', differenceZh: 'enforce 是「強制執行（法律）」；enhance 是「提升品質／效果」。' },
    ],
    examTipZh: '英文作文最萬用升級動詞之一：enhance performance / creativity / mutual understanding。',
  },
  {
    word: 'evaluate',
    phoneticUS: '/ɪˈvæljueɪt/',
    phoneticUK: '/ɪˈvæljueɪt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '經過仔細檢視標準後，對品質、價值、表現或資訊真偽進行「評估、評價」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '評估；評價；估量',
        nuanceNote: '常搭配名詞：evaluate performance（評估表現）、evaluate the reliability of sources（評估來源可信度）。',
        collocations: ['evaluate the impact of（評估…的影響）', 'critically evaluate（批判性評估）'],
      },
    ],
    examples: [
      {
        english: 'Students are encouraged to evaluate online sources before citing them in reports.',
        chinese: '學生被鼓勵在報告引用前，先評估網路資料來源的可信度。',
        contextTag: '資訊素養閱讀',
      },
      {
        english: 'Teachers use quizzes to evaluate how well the class understands each unit.',
        chinese: '老師透過小考評估全班對每個單元的理解程度。',
        contextTag: '校園教學語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'e- (出) + valu (價值，同 value) + -ate',
      mnemonicZh: '把一個東西真正的「價值(value)」給評出來 → 評估、評價。',
    },
    wordFamily: [{ word: 'evaluation', partOfSpeech: 'n.', meaningZh: '評估；評價' }],
    synonyms: ['assess', 'appraise', 'judge', 'rate'],
    confusables: [
      { word: 'evacuate', differenceZh: 'evacuate 是「撤離疏散」；evaluate（中有 value）才是「評估價值」！' },
    ],
    examTipZh: '看到單字中間藏著 valu (value)，立刻就能確定意思是「評估價值」，不會和 evacuate 搞混。',
  },
  {
    word: 'facilitate',
    phoneticUS: '/fəˈsɪlɪteɪt/',
    phoneticUK: '/fəˈsɪlɪteɪt/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '讓一個流程、溝通或學習變得更順暢輕鬆的「促進、使便利、有助於」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '促進；使便利；使更容易進行',
        nuanceNote: '受詞通常是「事情／過程」（facilitate communication / learning），不可直接加人當受詞！',
        collocations: ['facilitate communication（促進溝通）', 'facilitate learning（促進學習）'],
      },
    ],
    examples: [
      {
        english: 'Bilingual subtitles can facilitate vocabulary learning for intermediate learners.',
        chinese: '雙語字幕能幫助中級學習者更順暢地學習單字。',
        contextTag: '語言學習語境',
      },
      {
        english: 'High-speed rail has greatly facilitated business travel between northern and southern Taiwan.',
        chinese: '高鐵大幅便利了台灣南北之間的商務往來。',
        contextTag: '交通與社會閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'facil (容易的，同 facility / facile) + -it + -ate',
      mnemonicZh: '把事情變得「容易好辦(facil)」→ 促進、使便利。',
    },
    wordFamily: [
      { word: 'facility', partOfSpeech: 'n.', meaningZh: '設施；設備；（做事的）便利與天分' },
      { word: 'facilitator', partOfSpeech: 'n.', meaningZh: '引導者；促進者' },
    ],
    synonyms: ['ease', 'promote', 'aid', 'streamline'],
    confusables: [
      { word: 'fascinate', differenceZh: 'fascinate 是「使著迷、吸引」；facilitate 是「促進、使便利」，拼法差幾個字母！' },
    ],
    examTipZh: '常考混淆：facilitate（使便利）vs. fascinate（使著迷）；且記住 facilitate 的受詞是「事件」而非「人」。',
  },
  {
    word: 'fragile',
    phoneticUS: '/ˈfrædʒl/',
    phoneticUK: '/ˈfrædʒaɪl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容玻璃、生態系或關係「易碎的、脆弱的、經不起衝擊的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '易碎的；脆弱的；虛弱的',
        nuanceNote: '寄包裹箱子上常見的警語「FRAGILE（易碎品）」，也常用於形容脆弱的生態系或和平。',
        collocations: ['fragile ecosystem（脆弱的生態系）', 'handle fragile items（輕拿易碎物品）'],
      },
    ],
    examples: [
      {
        english: 'High-mountain ecosystems are especially fragile and easily damaged by litter.',
        chinese: '高山生態系統特別脆弱，容易受到垃圾破壞。',
        contextTag: '自然保育閱讀',
      },
      {
        english: 'Please wrap the ceramic bowl carefully because it is extremely fragile.',
        chinese: '請小心包好這只陶瓷碗，因為它非常易碎。',
        contextTag: '生活實用英文',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'frag (打碎，同 fragment / fracture) + -ile (容易…的)',
      mnemonicZh: '字根 frag 就是「碎裂(fragment 碎片)」→ 一碰就碎、脆弱的。',
    },
    wordFamily: [{ word: 'fragility', partOfSpeech: 'n.', meaningZh: '脆弱性；易碎性' }],
    synonyms: ['delicate', 'breakable', 'vulnerable', 'frail'],
    confusables: [
      { word: 'fragrant', differenceZh: 'fragrant 是「芳香的、香噴噴的」；fragile 才是「易碎的、脆弱的」。' },
    ],
    examTipZh: '環境閱讀與 resilient（具韌性）常成反義對比：fragile ecosystem（脆弱生態）vs. resilient ecosystem。',
  },
  {
    word: 'genuine',
    phoneticUS: '/ˈdʒenjuɪn/',
    phoneticUK: '/ˈdʒenjuɪn/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容情感、微笑、善意「真誠的、發自內心的」，或物品「真正的、非仿冒的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '真誠的；真正的；貨真價實的',
        nuanceNote: '既可形容情感態度真摯（genuine concern），也可形容真品非贗品（genuine leather）。',
        collocations: ['genuine interest（真誠的興趣）', 'genuine leather（真皮）'],
      },
    ],
    examples: [
      {
        english: 'Good teachers show genuine care for both their students’ grades and well-being.',
        chinese: '好老師對學生的成績與身心健康都展現出真誠的關心。',
        contextTag: '校園人物寫作',
      },
      {
        english: 'Only authorized museums can confirm whether an ancient painting is genuine.',
        chinese: '只有經授權的博物館能確認一幅古畫是否為真跡。',
        contextTag: '藝文與歷史閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'genu- (出生、天然本質，同 gene) + -ine',
      mnemonicZh: '從「根源本質(gene)」自然流露出來的 → 貨真價實的、真誠的。',
    },
    wordFamily: [{ word: 'genuinely', partOfSpeech: 'adv.', meaningZh: '真誠地；真正地' }],
    synonyms: ['authentic', 'sincere', 'real', 'honest'],
    confusables: [
      { word: 'genius', differenceZh: 'genius 是「天才」；genuine 是「真誠的、真正的」，字尾拼法不同。' },
    ],
    examTipZh: '反義字為 fake（假的）或 artificial（人工造作的），閱讀語氣題常出現 genuinely grateful（衷心感謝）。',
  },
  {
    word: 'inevitable',
    phoneticUS: '/ɪnˈevɪtəbl/',
    phoneticUK: '/ɪnˈevɪtəbl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容變化、錯誤或後果無論如何努力都「不可避免的、必然發生的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '不可避免的；必然發生的',
        nuanceNote: '副詞 inevitably（不可避免地、難免地）常出現在閱測推論句中。',
        collocations: ['an inevitable result（必然結果）', 'become inevitable（變得不可避免）'],
      },
    ],
    examples: [
      {
        english: 'Making mistakes is an inevitable part of learning any foreign language.',
        chinese: '犯錯是學習任何外語過程中不可避免的一部分。',
        contextTag: '學習成長作文',
      },
      {
        english: 'With rapid urbanization, changes in traditional neighborhoods became inevitable.',
        chinese: '隨著快速都市化，傳統社區的改變變得不可避免。',
        contextTag: '社會變遷閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'in- (不) + e- (出) + vit (避開，同 avoid) + -able',
      mnemonicZh: '「沒辦法(in-)閃避(vit)掉」的 → 不可避免的、必然發生的。',
    },
    wordFamily: [{ word: 'inevitably', partOfSpeech: 'adv.', meaningZh: '不可避免地；必然地' }],
    synonyms: ['unavoidable', 'certain', 'inescapable'],
    confusables: [
      { word: 'invaluable', differenceZh: 'invaluable 不是「無價值的」，而是「極其寶貴的、無價的」！別和 inevitable 搞混。' },
    ],
    examTipZh: '大考高頻必備名詞化寫法：the inevitable（不可避免的事），以及諺語級句子 Mistakes are inevitable.。',
  },
  {
    word: 'implement',
    phoneticUS: '/ˈɪmplɪment/',
    phoneticUK: '/ˈɪmplɪment/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '將計畫、法律或政策真正落實到行動上的「實施、執行、貫徹」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '實施；執行；落實（計畫、政策）',
        nuanceNote: '比 carry out 更正式精準，常見搭配為 implement a policy / reform / measure。',
        collocations: ['implement a policy（實施政策）', 'implement safety measures（落實安全措施）'],
      },
    ],
    examples: [
      {
        english: 'The city will implement a plastic-bag ban starting next semester.',
        chinese: '該市將從下學期起實施塑膠袋禁令。',
        contextTag: '政策與環保新聞',
      },
      {
        english: 'Even the best study plan fails if you do not implement it consistently.',
        chinese: '就算是最好的讀書計畫，如果沒有持續落實也會失敗。',
        contextTag: '學習方法寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'im- (= in-) + ple (裝滿、完成，同 complete) + -ment',
      mnemonicZh: '把空頭計畫「裝滿並完成(ple)」變成現實 → 實施、落實。',
    },
    wordFamily: [{ word: 'implementation', partOfSpeech: 'n.', meaningZh: '實施；執行' }],
    synonyms: ['carry out', 'execute', 'enforce', 'put into practice'],
    confusables: [
      { word: 'supplement', differenceZh: 'supplement 是「補充、營養補充品」；implement 才是「實施、執行」。' },
    ],
    examTipZh: '英文作文提出改善對策時，寫「The government should implement strict rules...」非常道地有份量。',
  },
  {
    word: 'obstacle',
    phoneticUS: '/ˈɑːbstəkl/',
    phoneticUK: '/ˈɒbstəkl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '擋在路上的實體「障礙物」，或比喻阻礙成功與進步的「障礙、阻礙」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '障礙；阻礙；絆腳石（+ to）',
        nuanceNote: '搭配動詞 overcome / remove obstacles（克服／排除障礙），後接介系詞 to（an obstacle to success）。',
        collocations: ['overcome obstacles（克服障礙）', 'an obstacle to + N（…的阻礙）'],
      },
    ],
    examples: [
      {
        english: 'Limited vocabulary is often the biggest obstacle to reading English novels smoothly.',
        chinese: '字彙量有限往往是順暢閱讀英文小說的最大阻礙。',
        contextTag: '學習經驗寫作',
      },
      {
        english: 'With teamwork, the club overcame financial obstacles and hosted the concert.',
        chinese: '透過團隊合作，社團克服了財務障礙並成功舉辦音樂會。',
        contextTag: '校園故事語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'ob- (迎面、阻擋) + sta (站立，同 stand) + -cle (物體)',
      mnemonicZh: '「站在正前方擋住(ob-sta)」你去路的東西 → 障礙、阻礙。',
    },
    wordFamily: [],
    synonyms: ['barrier', 'hurdle', 'hindrance', 'setback'],
    confusables: [
      { word: 'observe', differenceZh: 'observe 是「觀察、遵守」；obstacle（中有 sta 站立擋路）是「障礙」。' },
    ],
    examTipZh: '考介系詞必背：an obstacle to success（成功路上的阻礙），to 是介系詞後接名詞或 V-ing！',
  },
  {
    word: 'overcome',
    phoneticUS: '/ˌoʊvərˈkʌm/',
    phoneticUK: '/ˌəʊvəˈkʌm/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '成功戰勝恐懼、難題或弱點的「克服、戰勝、解決」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '克服；戰勝；解決（困難、恐懼）',
        nuanceNote: '不規則三態要記牢：overcome – overcame – overcome！常接 fear, difficulty, obstacle, shyness。',
        collocations: ['overcome difficulties（克服困難）', 'overcome stage fright（克服怯場）'],
      },
    ],
    examples: [
      {
        english: 'By practicing aloud every morning, Jason gradually overcame his fear of public speaking.',
        chinese: '透過每天早上大聲練習，Jason 逐漸克服了公開演講的恐懼。',
        contextTag: '自我突破寫作',
      },
      {
        english: 'Engineers found a clever way to overcome the battery limit in cold weather.',
        chinese: '工程師找到了聰明的方法，克服低溫下電池續航的限制。',
        contextTag: '科技新聞閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'over- (越過、勝過) + come (來)',
      mnemonicZh: '走「過來(come)」並且「跨過去(over)」難關 → 克服、戰勝。',
    },
    wordFamily: [],
    synonyms: ['conquer', 'get over', 'defeat', 'surmount'],
    confusables: [
      { word: 'overwhelm', differenceZh: 'overcome 是人「克服困難」；overwhelm 是困難「把人壓垮」。' },
    ],
    examTipZh: '文法注意三態變化是 overcome / overcame / overcome（不是 overcomed），和 come 一樣。',
  },
  {
    word: 'potential',
    phoneticUS: '/pəˈtenʃl/',
    phoneticUK: '/pəˈtenʃl/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '作名詞指尚未完全發揮的「潛力、潛能」；作形容詞指「潛在的、有發展可能的」。',
    definitions: [
      {
        partOfSpeech: 'n.',
        meaningZh: '潛力；潛能；可能性',
        nuanceNote: '不可數名詞，常用片語 unlock/reach one’s full potential（發揮全部潛力）。',
        collocations: ['reach one’s full potential（發揮全部潛能）', 'have the potential to V（有潛力做…）'],
      },
      {
        partOfSpeech: 'adj.',
        meaningZh: '潛在的；可能的（只放名詞前作定語）',
        nuanceNote: '例如 potential risks（潛在風險）、potential customers（潛在顧客）。',
        collocations: ['potential risks（潛在風險）'],
      },
    ],
    examples: [
      {
        english: 'Artificial intelligence has the potential to personalize learning for every student.',
        chinese: '人工智慧有潛力為每位學生打造個人化的學習體驗。',
        contextTag: '教育科技閱讀',
      },
      {
        english: 'Before launching the app, the team carefully listed all potential privacy risks.',
        chinese: '在推出應用程式前，團隊仔細列出了所有潛在的隱私風險。',
        contextTag: '數位素養寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'pot- (力量、能力，同 potent) + -ential',
      mnemonicZh: '體內蘊藏著等待爆發的「力量(pot)」→ 潛力、潛在的。',
    },
    wordFamily: [{ word: 'potentially', partOfSpeech: 'adv.', meaningZh: '潛在地；可能地' }],
    synonyms: ['capability', 'possibility', 'promising', 'latent'],
    confusables: [
      { word: 'essential', differenceZh: 'essential 是「必要的」；potential 是「潛在的／潛力」。' },
    ],
    examTipZh: '作文極佳句型：「have the potential to + V」（有潛力…）或「unlock one’s potential」（釋放潛力）。',
  },
  {
    word: 'prioritize',
    phoneticUS: '/praɪˈɔːrətaɪz/',
    phoneticUK: '/praɪˈɒrətaɪz/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '衍生自第 4 級 priority 與第 5 級 prior',
    coreSummaryZh: '依照重要或急迫程度安排順序，把某件事「列為優先、優先處理」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '優先處理；按輕重緩急排序',
        nuanceNote: '名詞 priority（優先事項）列為教育部第 4 級，動詞常用於時間管理與政策取捨。',
        collocations: ['prioritize tasks（排定任務優先順序）', 'top priority（首要之務）'],
      },
    ],
    examples: [
      {
        english: 'During finals week, it helps to prioritize weaker subjects first.',
        chinese: '在期末考週，先優先複習較弱的科目很有幫助。',
        contextTag: '讀書計畫寫作',
      },
      {
        english: 'City planners must prioritize pedestrian safety when redesigning busy streets.',
        chinese: '都市規劃者在重新設計繁忙街道時，必須把行人安全列為優先。',
        contextTag: '公共議題閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'prior (在前的) + -ity + -ize (動詞字尾)',
      mnemonicZh: '把最重要的事放到「最前面(prior)」先做 → 優先處理。',
    },
    wordFamily: [
      { word: 'priority', partOfSpeech: 'n.', meaningZh: '優先事項；優先權（第 4 級）' },
      { word: 'prior', partOfSpeech: 'adj.', meaningZh: '先前的；優先的（prior to 在…之前）' },
    ],
    synonyms: ['put first', 'rank', 'give priority to'],
    confusables: [
      { word: 'privacy', differenceZh: 'privacy 是「隱私」；priority 是「優先順序」，別看錯！' },
    ],
    examTipZh: '高頻介系詞片語：prior to + N/V-ing（在…之前，= before），to 同樣是介系詞！',
  },
  {
    word: 'relevant',
    phoneticUS: '/ˈreləvənt/',
    phoneticUK: '/ˈreləvənt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容資訊、經驗或話題「與當前主題密切相關的、切題的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '相關的；切題的；有意義的（+ to）',
        nuanceNote: '固定搭配 be relevant to（與…相關），反義字為 irrelevant（不相關的、離題的）。',
        collocations: ['be relevant to（與…相關）', 'relevant experience（相關經驗）'],
      },
    ],
    examples: [
      {
        english: 'Make sure every example in your paragraph is directly relevant to your topic sentence.',
        chinese: '務必確保段落中的每個例子都與你的主題句直接相關。',
        contextTag: '英文作文技巧',
      },
      {
        english: 'The museum offers workshops relevant to high school history courses.',
        chinese: '這座博物館提供與高中歷史課程相關的工作坊。',
        contextTag: '校園學習語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 're- + lev (舉起、支撐，同 elevate) + -ant',
      mnemonicZh: '能把你的論點「撐起來(lev)互相呼應」的資料 → 相關的、切題的。',
    },
    wordFamily: [
      { word: 'relevance', partOfSpeech: 'n.', meaningZh: '關聯性；切題性' },
      { word: 'irrelevant', partOfSpeech: 'adj.', meaningZh: '不相關的；離題的' },
    ],
    synonyms: ['related', 'pertinent', 'applicable', 'connected'],
    confusables: [
      { word: 'reluctant', differenceZh: 'reluctant 是「不情願的」；relevant 是「相關的」。' },
    ],
    examTipZh: '克漏字考「與…相關」除了 related to，最常考的就是 relevant to！',
  },
  {
    word: 'reluctant',
    phoneticUS: '/rɪˈlʌktənt/',
    phoneticUK: '/rɪˈlʌktənt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '形容內心猶豫、不甘願或害怕而「不情願的、勉強的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '不情願的；勉強的；猶豫的',
        nuanceNote: '固定句型：be reluctant to + 原形動詞（不情願做某事）。',
        collocations: ['be reluctant to + V（不願做…）', 'reluctant consent（勉強同意）'],
      },
    ],
    examples: [
      {
        english: 'At first, Leo was reluctant to join the debate club, but he soon grew to love it.',
        chinese: '起初 Leo 不太情願加入辯論社，但很快就愛上了它。',
        contextTag: '校園人物故事',
      },
      {
        english: 'Consumers are often reluctant to pay more for eco-friendly packaging.',
        chinese: '消費者往往不情願為環保包裝多付錢。',
        contextTag: '經濟與環保閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 're- (向後退) + luct (掙扎) + -ant',
      mnemonicZh: '一邊「向後退(re-)一邊掙扎」不肯往前 → 不情願的、勉強的。',
    },
    wordFamily: [
      { word: 'reluctance', partOfSpeech: 'n.', meaningZh: '不情願；勉強' },
      { word: 'reluctantly', partOfSpeech: 'adv.', meaningZh: '不情願地；勉強地' },
    ],
    synonyms: ['unwilling', 'hesitant', 'disinclined'],
    confusables: [
      { word: 'resilient', differenceZh: 'resilient 是「有韌性的」，正向字；reluctant 是「不情願的」。' },
    ],
    examTipZh: '閱測人物心理題看到 reluctant，代表主角「內心不願意（= unwilling / hesitant）」。',
  },
  {
    word: 'skeptical',
    phoneticUS: '/ˈskeptɪkl/',
    phoneticUK: '/ˈskeptɪkl/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 6 級 (Level 6 · 分科進階)',
    coreSummaryZh: '對某個說法或承諾不輕易相信、保持問號與保留態度的「懷疑的、持疑的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '懷疑的；持保留態度的；不輕信的',
        nuanceNote: '固定介系詞搭配：be skeptical about / of（對…抱持懷疑態度），閱讀測驗「作者語氣題」必備單字！',
        collocations: ['be skeptical about/of（對…持懷疑態度）', 'remain skeptical（保持懷疑）'],
      },
    ],
    examples: [
      {
        english: 'Many experts remain skeptical about claims that the new diet pill works overnight.',
        chinese: '許多專家對這種新減肥藥能一夜見效的說法仍抱持懷疑態度。',
        contextTag: '科學查證閱讀',
      },
      {
        english: 'It is healthy to be skeptical when reading anonymous posts on social media.',
        chinese: '在社群媒體上閱讀匿名貼文時，保持適度懷疑態度是健康的。',
        contextTag: '媒體識讀寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'skept- (仔細察看、思考，源自希臘文 skeptesthai) + -ical',
      mnemonicZh: '不盲目相信，凡事都要「仔細查看過」才點頭 → 懷疑的、存疑的。',
    },
    wordFamily: [{ word: 'skepticism', partOfSpeech: 'n.', meaningZh: '懷疑態度；懷疑論' }],
    synonyms: ['doubtful', 'suspicious', 'questioning', 'dubious'],
    confusables: [
      { word: 'optimistic', differenceZh: '作者態度題常成對比選項：skeptical（懷疑）vs. optimistic（樂觀）／supportive（支持）。' },
    ],
    examTipZh: '學測閱讀測驗問「What is the author’s attitude toward...?」最常出現的四個選項之一就是 skeptical！',
  },
  {
    word: 'sophisticated',
    phoneticUS: '/səˈfɪstɪkeɪtɪd/',
    phoneticUK: '/səˈfɪstɪkeɪtɪd/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容科技系統「精密複雜的」，或形容人談吐見識「世故練達的、高雅有品味的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '精密的；複雜先進的；世故練達的；高雅的',
        nuanceNote: '用於科技＝高度精密先進；用於人＝見多識廣、有品味不幼稚。',
        collocations: ['sophisticated technology（精密先進的科技）', 'a sophisticated taste（高雅的品味）'],
      },
    ],
    examples: [
      {
        english: 'Modern smartphones pack sophisticated cameras into a pocket-sized device.',
        chinese: '現代智慧型手機將精密先進的相機放進了口袋大小的裝置裡。',
        contextTag: '科技說明閱讀',
      },
      {
        english: 'The novel offers a sophisticated look at how peer pressure shapes teenagers.',
        chinese: '這部小說細膩深入地探討了同儕壓力如何塑造青少年。',
        contextTag: '書評與文學語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'sophist (希臘文：智者、哲人) + -icated',
      mnemonicZh: '經過「智者(sophist)」反覆推敲打磨過的 → 精密的、有深度的。',
    },
    wordFamily: [{ word: 'sophistication', partOfSpeech: 'n.', meaningZh: '精密；世故；高雅' }],
    synonyms: ['advanced', 'complex', 'refined', 'cultured'],
    confusables: [
      { word: 'complicated', differenceZh: 'complicated 偏向「複雜難搞」；sophisticated 偏向「精密先進、有深度」的正向感。' },
    ],
    examTipZh: '注意雙義考法：在 AI／晶片文章指「精密先進」，在人物文章指「成熟練達」。',
  },
  {
    word: 'sufficient',
    phoneticUS: '/səˈfɪʃnt/',
    phoneticUK: '/səˈfɪʃnt/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 3 級 (Level 3 · 基礎核心)',
    coreSummaryZh: '形容數量、時間或證據達到需求標準的「足夠的、充分的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '足夠的；充分的（= enough）',
        nuanceNote: '正式程度高於 enough，可用於「be sufficient for + N」或「be sufficient to + V」。',
        collocations: ['sufficient evidence（充分證據）', 'be sufficient for（足夠用於…）'],
      },
    ],
    examples: [
      {
        english: 'Without sufficient sleep, even the smartest student struggles to stay alert in class.',
        chinese: '沒有充足的睡眠，再聰明的學生上課也很難保持清醒。',
        contextTag: '校園健康寫作',
      },
      {
        english: 'Please make sure you have sufficient time to double-check your answer sheet.',
        chinese: '請確保你有足夠的時間仔細檢查答案卡。',
        contextTag: '考試提醒語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'suf- (= sub- 在下) + fic (做，同 satisfy) + -ient',
      mnemonicZh: '做到「足以應付需求(satisfy)」→ 足夠的、充分的（反義 insufficient）。',
    },
    wordFamily: [
      { word: 'sufficiency', partOfSpeech: 'n.', meaningZh: '充足；足夠' },
      { word: 'insufficient', partOfSpeech: 'adj.', meaningZh: '不足的；不夠的' },
    ],
    synonyms: ['enough', 'adequate', 'ample'],
    confusables: [
      { word: 'efficient', differenceZh: '「三胞胎辨析」：sufficient 足夠的；efficient 有效率的；deficient 缺乏的！' },
    ],
    examTipZh: '英文作文把 enough 換成 sufficient（如 sufficient time / funds），立刻提升正式感！',
  },
  {
    word: 'transform',
    phoneticUS: '/trænsˈfɔːrm/',
    phoneticUK: '/trænsˈfɔːm/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 4 級 (Level 4 · 學測核心)',
    coreSummaryZh: '徹底改變外觀、性質或結構的「徹底改變、轉變、改造」。',
    definitions: [
      {
        partOfSpeech: 'v.',
        meaningZh: '徹底改變；轉型；改造（+ into）',
        nuanceNote: '程度比 change 更劇烈完整，固定搭配：transform A into B（把 A 徹底改造成 B）。',
        collocations: ['transform A into B（把 A 改造成 B）', 'digital transformation（數位轉型）'],
      },
    ],
    examples: [
      {
        english: 'Volunteers transformed the empty lot into a lively community garden.',
        chinese: '志工把這塊空地改造成了一座生氣蓬勃的社區花園。',
        contextTag: '社區改造閱讀',
      },
      {
        english: 'Generative AI is transforming how designers prototype new products.',
        chinese: '生成式 AI 正徹底改變設計師製作新產品原型的方式。',
        contextTag: '科技趨勢寫作',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'trans- (跨越、改變) + form (形狀)',
      mnemonicZh: '跨過去變成另一種「形狀(form)」→ 徹底改造、轉變。',
    },
    wordFamily: [{ word: 'transformation', partOfSpeech: 'n.', meaningZh: '轉變；變革；轉型' }],
    synonyms: ['revolutionize', 'convert', 'reshape', 'alter'],
    confusables: [
      { word: 'transfer', differenceZh: 'transfer 是「轉移、轉學、轉帳」；transform 是「徹底改變形態」。' },
    ],
    examTipZh: '小心「trans- 家族」混考：transform（改造）、transfer（轉移）、transmit（傳輸）、translate（翻譯）。',
  },
  {
    word: 'vulnerable',
    phoneticUS: '/ˈvʌlnərəbl/',
    phoneticUK: '/ˈvʌlnərəbl/',
    cefrLevel: 'C1',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容身體、心理或系統毫無防備、「容易受傷的、脆弱的、易受攻擊的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '脆弱的；易受傷的；易受影響的（+ to）',
        nuanceNote: '大考必考介系詞 to！be vulnerable to + N（容易受到…傷害／影響），如 be vulnerable to scams。',
        collocations: ['be vulnerable to（易受…傷害／影響）', 'vulnerable groups（弱勢族群）'],
      },
    ],
    examples: [
      {
        english: 'Elderly people living alone are often more vulnerable to online and phone scams.',
        chinese: '獨居長者往往更容易受到網路與電話詐騙的傷害。',
        contextTag: '社會關懷閱讀',
      },
      {
        english: 'Without regular updates, computers become vulnerable to security threats.',
        chinese: '如果不定期更新，電腦就會變得容易遭受資安威脅。',
        contextTag: '資訊安全語境',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'vulner (傷口，源自拉丁文 vulnus) + -able (容易…的)',
      mnemonicZh: '很容易留下「傷口(vulner)」→ 脆弱的、易受傷害的。',
    },
    wordFamily: [{ word: 'vulnerability', partOfSpeech: 'n.', meaningZh: '脆弱性；弱點；系統漏洞' }],
    synonyms: ['fragile', 'defenseless', 'susceptible', 'exposed'],
    confusables: [
      { word: 'valuable', differenceZh: '拼法像但意思完全不同：valuable 是「有價值的」；vulnerable 是「脆弱易傷的」！' },
    ],
    examTipZh: '介系詞必背：be vulnerable to + N（易受…傷害）；新聞中「弱勢族群」即 vulnerable groups。',
  },
  {
    word: 'widespread',
    phoneticUS: '/ˈwaɪdspred/',
    phoneticUK: '/ˈwaɪdspred/',
    cefrLevel: 'B2',
    twHighSchoolLevel: '教育部第 5 級 (Level 5 · 學測高頻)',
    coreSummaryZh: '形容現象、疾病、支持或擔憂在廣大範圍內「普遍的、廣泛流傳的」。',
    definitions: [
      {
        partOfSpeech: 'adj.',
        meaningZh: '廣泛的；普遍的；蔓延甚廣的',
        nuanceNote: '複合形容詞（wide + spread），常見搭配有 widespread concern / support / adoption。',
        collocations: ['widespread concern（普遍擔憂）', 'gain widespread support（獲得廣泛支持）'],
      },
    ],
    examples: [
      {
        english: 'The proposal to add more bike lanes received widespread support from students.',
        chinese: '增設更多自行車道的提案獲得了學生的廣泛支持。',
        contextTag: '校園與公共議題',
      },
      {
        english: 'Misleading headlines can cause widespread panic on social media.',
        chinese: '誤導性的標題可能在社群媒體上引發廣泛恐慌。',
        contextTag: '媒體素養閱讀',
      },
    ],
    memoryHook: {
      rootsAndAffixes: 'wide (寬廣地) + spread (散播、傳開)',
      mnemonicZh: '在寬廣的範圍內「傳播開來(wide-spread)」→ 普遍的、廣泛的。',
    },
    wordFamily: [],
    synonyms: ['common', 'prevalent', 'universal', 'ubiquitous'],
    confusables: [
      { word: 'outbreak', differenceZh: 'outbreak 是名詞「（疾病／戰爭）突然爆發」；widespread 是形容詞「廣泛流傳的」。' },
    ],
    examTipZh: '形容問題「非常普遍」時，用 widespread 比常見的 very common 更具新聞與學術感。',
  },
];

// Build lookup map (case-insensitive English headwords + common inflections/aliases)
const OFFLINE_ENTRY_MAP = new Map<string, DictionaryEntry>();

for (const rawEntry of CURATED_OFFLINE_ENTRIES) {
  const entry = normalizeEntry(rawEntry);
  OFFLINE_ENTRY_MAP.set(entry.word.toLowerCase(), entry);
  for (const fam of entry.wordFamily) {
    const famKey = fam.word.trim().toLowerCase();
    // Only map close inflections/variants if not already mapped, keeping primary headword authoritative
    if (famKey && !OFFLINE_ENTRY_MAP.has(famKey) && famKey === `${entry.word.toLowerCase()}s`) {
      OFFLINE_ENTRY_MAP.set(famKey, entry);
    }
  }
}

// Common Chinese keyword shortcuts -> canonical English word in offline dictionary (0ms lookup)
const OFFLINE_CHINESE_ALIASES: Record<string, string> = {
  毅力: 'persevere',
  堅持: 'persistence',
  堅持不懈: 'persevere',
  韌性: 'resilient',
  有韌性的: 'resilient',
  緩和: 'mitigate',
  減輕: 'mitigate',
  無所不在: 'ubiquitous',
  模稜兩可: 'ambiguous',
  含糊: 'ambiguous',
  分配: 'allocate',
  可行: 'feasible',
  惡化: 'deteriorate',
  拖延: 'procrastinate',
  拖延症: 'procrastinate',
  同理心: 'empathy',
  永續: 'sustainable',
  永續發展: 'sustainable',
  焦慮: 'anxiety',
  同情: 'compassion',
  不知所措: 'overwhelm',
  創新: 'innovation',
  數位: 'digital',
  人工: 'artificial',
  人工智慧: 'artificial',
  道地: 'authentic',
  真實: 'authentic',
  虛擬: 'virtual',
  電腦化: 'computerize',
  污染: 'pollution',
  生態: 'ecosystem',
  生態系: 'ecosystem',
  碳排放: 'emission',
  排放: 'emission',
  乾旱: 'drought',
  保育: 'conserve',
  節約: 'conserve',
  激勵: 'motivate',
  重要: 'significant',
  顯著: 'significant',
  不可或缺: 'essential',
  後果: 'consequence',
  此外: 'furthermore',
  觀點: 'perspective',
  關鍵: 'crucial',
  適應: 'adapt',
  領養: 'adopt',
  採納: 'adopt',
  提倡: 'advocate',
  倡議: 'advocate',
  替代方案: 'alternative',
  分析: 'analyze',
  預期: 'anticipate',
  感謝: 'appreciate',
  欣賞: 'appreciate',
  好處: 'benefit',
  受益: 'benefit',
  有能力: 'capable',
  合作: 'collaborate',
  全面: 'comprehensive',
  專心: 'concentrate',
  一致: 'consistent',
  貢獻: 'contribute',
  爭議: 'controversial',
  說服: 'convince',
  培養: 'cultivate',
  證明: 'demonstrate',
  兩難: 'dilemma',
  多元: 'diverse',
  效率: 'efficient',
  消除: 'eliminate',
  浮現: 'emerge',
  提升: 'enhance',
  評估: 'evaluate',
  促進: 'facilitate',
  脆弱: 'fragile',
  易碎: 'fragile',
  真誠: 'genuine',
  不可避免: 'inevitable',
  實施: 'implement',
  落實: 'implement',
  障礙: 'obstacle',
  克服: 'overcome',
  潛力: 'potential',
  優先: 'prioritize',
  相關: 'relevant',
  不情願: 'reluctant',
  懷疑: 'skeptical',
  精密: 'sophisticated',
  足夠: 'sufficient',
  徹底改變: 'transform',
  普遍: 'widespread',
  易受傷害: 'vulnerable',
};

export const OFFLINE_DICTIONARY_COUNT = CURATED_OFFLINE_ENTRIES.length;

export function getAllOfflineEntries(): DictionaryEntry[] {
  return CURATED_OFFLINE_ENTRIES.map(normalizeEntry);
}

export function findOfflineDictionaryEntry(rawQuery: string): DictionaryEntry | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const direct = OFFLINE_ENTRY_MAP.get(lower);
  if (direct) {
    return direct;
  }

  const aliasTarget = OFFLINE_CHINESE_ALIASES[trimmed] ?? OFFLINE_CHINESE_ALIASES[lower];
  if (aliasTarget) {
    const matched = OFFLINE_ENTRY_MAP.get(aliasTarget);
    if (matched) {
      return {
        ...matched,
        queryMatchedFrom: trimmed,
      };
    }
  }

  return null;
}
