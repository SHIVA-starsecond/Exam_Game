import type { Question } from '../types';

const EXAM_TAGS_ALL = ['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C', 'AHC Group D', 'DSSSB'];
const EXAM_TAGS_HINDI = ['AHC Group C', 'AHC Group D', 'DSSSB'];
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function buildFour(correct: string, pool: string[]): { options: string[]; correctIndex: number } {
  const distractors = [...new Set(pool.filter((x) => x !== correct))]
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const combined = [correct, ...distractors].sort(() => Math.random() - 0.5);
  return { options: combined, correctIndex: combined.indexOf(correct) };
}

function buildFourBilingual<T>(
  correct: T,
  pool: T[],
  enLabel: (x: T) => string,
  hiLabel: (x: T) => string
): { en: string[]; hi: string[]; correctIndex: number } {
  const cEn = enLabel(correct);
  const others: T[] = [];
  const seen = new Set<string>([cEn]);
  for (const item of [...pool].sort(() => Math.random() - 0.5)) {
    const k = enLabel(item);
    if (!seen.has(k)) {
      seen.add(k);
      others.push(item);
    }
    if (others.length >= 3) break;
  }
  const combined = [correct, ...others].sort(() => Math.random() - 0.5);
  return {
    en: combined.map(enLabel),
    hi: combined.map(hiLabel),
    correctIndex: combined.findIndex((x) => enLabel(x) === cEn),
  };
}

// =========================================================
// 1. GK/GS EXPANSION (UP GK, Ancient/Medieval, Books, Festivals, Economy, Diseases, Schedules)
// =========================================================

const UP_GK = [
  { q: 'State bird of Uttar Pradesh', qHi: 'उत्तर प्रदेश का राजकीय पक्षी', a: 'Sarus Crane', aHi: 'सारस क्रेन' },
  { q: 'State tree of Uttar Pradesh', qHi: 'उत्तर प्रदेश का राजकीय वृक्ष', a: 'Ashoka Tree', aHi: 'अशोक वृक्ष' },
  { q: 'State flower of Uttar Pradesh', qHi: 'उत्तर प्रदेश का राजकीय पुष्प', a: 'Palash (Flame of the Forest)', aHi: 'पलाश (टेसू)' },
  { q: 'State animal of Uttar Pradesh', qHi: 'उत्तर प्रदेश का राजकीय पशु', a: 'Barasingha (Swamp Deer)', aHi: 'बारहसिंगा' },
  { q: 'Permanent bench of Allahabad High Court', qHi: 'इलाहाबाद उच्च न्यायालय की स्थायी खंडपीठ', a: 'Lucknow', aHi: 'लखनऊ' },
  { q: 'City hosting the main Allahabad High Court', qHi: 'इलाहाबाद उच्च न्यायालय का मुख्य स्थान', a: 'Prayagraj', aHi: 'प्रयागराज' },
  { q: 'District where Chauri Chaura incident (1922) happened', qHi: 'चौरी-चौरा कांड (1922) किस जिले में हुआ', a: 'Gorakhpur', aHi: 'गोरखपुर' },
  { q: 'Only National Park in Uttar Pradesh (Dudhwa)', qHi: 'उत्तर प्रदेश का एकमात्र राष्ट्रीय उद्यान (दुधवा)', a: 'Lakhimpur Kheri', aHi: 'लखीमपुर खीरी' },
  { q: 'City known as "Manchester of North India" (UP)', qHi: '"उत्तर भारत का मैनचेस्टर" कहलाने वाला शहर', a: 'Kanpur', aHi: 'कानपुर' },
  { q: 'City of Nawabs in Uttar Pradesh', qHi: 'उत्तर प्रदेश का "नवाबों का शहर"', a: 'Lucknow', aHi: 'लखनऊ' },
];

const ANCIENT_MEDIEVAL = [
  { q: 'Indus Valley site famous for its ancient dockyard', qHi: 'सिंधु घाटी स्थल जो प्राचीन बंदरगाह (गोदीवाड़ा) के लिए प्रसिद्ध है', a: 'Lothal (Gujarat)', aHi: 'लोथल (गुजरात)' },
  { q: 'Indus Valley site known for the "Great Bath"', qHi: 'सिंधु घाटी स्थल जो "महान स्नानागार" के लिए प्रसिद्ध है', a: 'Mohenjo-daro', aHi: 'मोहनजोदड़ो' },
  { q: 'Where did Gautama Buddha deliver his first sermon?', qHi: 'गौतम बुद्ध ने अपना प्रथम उपदेश कहाँ दिया था?', a: 'Sarnath', aHi: 'सारनाथ' },
  { q: 'Where did Gautama Buddha attain enlightenment (Nirvana)?', qHi: 'गौतम बुद्ध को ज्ञान की प्राप्ति कहाँ हुई थी?', a: 'Bodh Gaya', aHi: 'बोधगया' },
  { q: 'Which Mughal emperor introduced "Din-i-Ilahi"?', qHi: 'किस मुगल सम्राट ने "दीन-ए-इलाही" की शुरुआत की थी?', a: 'Akbar', aHi: 'अकबर' },
  { q: 'Which Delhi Sultan started the Market Control Policy?', qHi: 'किस दिल्ली सुल्तान ने बाजार नियंत्रण प्रणाली शुरू की थी?', a: 'Alauddin Khilji', aHi: 'अलाउद्दीन खिलजी' },
  { q: 'Who started the construction of Qutb Minar?', qHi: 'कुतुब मीनार का निर्माण किसने शुरू करवाया था?', a: 'Qutb-ud-din Aibak', aHi: 'कुतुबुद्दीन ऐबक' },
  { q: 'Which ruler introduced Token Currency in India?', qHi: 'भारत में सांकेतिक मुद्रा (Token Currency) किस शासक ने चलाई थी?', a: 'Muhammad bin Tughlaq', aHi: 'मुहम्मद बिन तुगलक' },
  { q: 'Founder of the Gupta Dynasty', qHi: 'गुप्त वंश के संस्थापक', a: 'Sri Gupta', aHi: 'श्रीगुप्त' },
  { q: 'Who is called the "Napoleon of India"?', qHi: '"भारत का नेपोलियन" किसे कहा जाता है?', a: 'Samudragupta', aHi: 'समुद्रगुप्त' },
];

const BOOKS_AUTHORS = [
  { book: 'Arthashastra', author: 'Chanakya (Kautilya)', authorHi: 'चाणक्य (कौटिल्य)' },
  { book: 'Indica', author: 'Megasthenes', authorHi: 'मेगस्थनीज' },
  { book: 'Gitanjali', author: 'Rabindranath Tagore', authorHi: 'रबींद्रनाथ टैगोर' },
  { book: 'Ain-i-Akbari', author: 'Abul Fazl', authorHi: 'अबुल फज़ल' },
  { book: 'Discovery of India', author: 'Jawaharlal Nehru', authorHi: 'जवाहरलाल नेहरू' },
  { book: 'Satyarth Prakash', author: 'Swami Dayananda Saraswati', authorHi: 'स्वामी दयानंद सरस्वती' },
  { book: 'Anandamath', author: 'Bankim Chandra Chatterjee', authorHi: 'बंकिम चंद्र चटर्जी' },
  { book: 'My Experiments with Truth', author: 'Mahatma Gandhi', authorHi: 'महात्मा गांधी' },
  { book: 'Wings of Fire', author: 'Dr. A.P.J. Abdul Kalam', authorHi: 'डॉ. ए.पी.जे. अब्दुल कलाम' },
  { book: 'Akbarnama', author: 'Abul Fazl', authorHi: 'अबुल फज़ल' },
  { book: 'Meghadutam', author: 'Kalidasa', authorHi: 'कालिदास' },
  { book: 'Panchatantra', author: 'Vishnu Sharma', authorHi: 'विष्णु शर्मा' },
];

const FESTIVALS = [
  { fest: 'Pongal', festHi: 'पोंगल', state: 'Tamil Nadu', stateHi: 'तमिलनाडु' },
  { fest: 'Onam', festHi: 'ओणम', state: 'Kerala', stateHi: 'केरल' },
  { fest: 'Bihu', festHi: 'बिहू', state: 'Assam', stateHi: 'असम' },
  { fest: 'Hornbill Festival', festHi: 'हॉर्नबिल महोत्सव', state: 'Nagaland', stateHi: 'नागालैंड' },
  { fest: 'Chhath Puja', festHi: 'छठ पूजा', state: 'Bihar / UP', stateHi: 'बिहार / उ.प्र.' },
  { fest: 'Lohri', festHi: 'लोहड़ी', state: 'Punjab', stateHi: 'पंजाब' },
  { fest: 'Durga Puja', festHi: 'दुर्गा पूजा', state: 'West Bengal', stateHi: 'पश्चिम बंगाल' },
  { fest: 'Gangaur', festHi: 'गणगौर', state: 'Rajasthan', stateHi: 'राजस्थान' },
  { fest: 'Ugadi', festHi: 'उगादि', state: 'Karnataka / AP / Telangana', stateHi: 'कर्नाटक / आंध्र / तेलंगाना' },
  { fest: 'Losar', festHi: 'लोसर', state: 'Ladakh / Sikkim', stateHi: 'लद्दाख / सिक्किम' },
];

const DISEASES = [
  { dis: 'Tuberculosis (TB)', disHi: 'क्षय रोग (टीबी)', cause: 'Bacteria', causeHi: 'जीवाणु (बैक्टीरिया)' },
  { dis: 'Typhoid', disHi: 'टाइफाइड', cause: 'Bacteria', causeHi: 'जीवाणु (बैक्टीरिया)' },
  { dis: 'Cholera', disHi: 'हैजा', cause: 'Bacteria', causeHi: 'जीवाणु (बैक्टीरिया)' },
  { dis: 'Polio', disHi: 'पोलियो', cause: 'Virus', causeHi: 'विषाणु (वायरस)' },
  { dis: 'Dengue', disHi: 'डेंगू', cause: 'Virus', causeHi: 'विषाणु (वायरस)' },
  { dis: 'Rabies', disHi: 'रेबीज', cause: 'Virus', causeHi: 'विषाणु (वायरस)' },
  { dis: 'Measles', disHi: 'खसरा', cause: 'Virus', causeHi: 'विषाणु (वायरस)' },
  { dis: 'Malaria', disHi: 'मलेरिया', cause: 'Protozoa', causeHi: 'प्रोटोजोआ' },
  { dis: 'Kala-azar', disHi: 'काला-अज़ार', cause: 'Protozoa', causeHi: 'प्रोटोजोआ' },
  { dis: 'Ringworm', disHi: 'दाद', cause: 'Fungus', causeHi: 'कवक (फंगस)' },
];

const SCHEDULES_PARTS = [
  { item: '8th Schedule', itemHi: '8वीं अनुसूची', en: '22 Recognized Languages', hi: '22 मान्यता प्राप्त भाषाएँ' },
  { item: '10th Schedule', itemHi: '10वीं अनुसूची', en: 'Anti-Defection Law', hi: 'दल-बदल विरोधी कानून' },
  { item: '11th Schedule', itemHi: '11वीं अनुसूची', en: 'Panchayati Raj (29 subjects)', hi: 'पंचायती राज (29 विषय)' },
  { item: '12th Schedule', itemHi: '12वीं अनुसूची', en: 'Municipalities (18 subjects)', hi: 'नगरपालिकाएँ (18 विषय)' },
  { item: '7th Schedule', itemHi: '7वीं अनुसूची', en: 'Union, State & Concurrent Lists', hi: 'संघ, राज्य एवं समवर्ती सूची' },
  { item: 'Part III', itemHi: 'भाग III', en: 'Fundamental Rights', hi: 'मौलिक अधिकार' },
  { item: 'Part IV', itemHi: 'भाग IV', en: 'Directive Principles (DPSP)', hi: 'राज्य के नीति निदेशक तत्व' },
  { item: 'Part IV-A', itemHi: 'भाग IV-A', en: 'Fundamental Duties', hi: 'मौलिक कर्तव्य' },
];

const ECONOMY_BASICS = [
  { q: 'Which body replaced the Planning Commission in January 2015?', qHi: 'जनवरी 2015 में योजना आयोग के स्थान पर किस संस्था का गठन हुआ?', a: 'NITI Aayog', aHi: 'नीति आयोग', dist: ['Finance Commission', 'SEBI', 'RBI'], distHi: ['वित्त आयोग', 'सेबी', 'आरबीआई'] },
  { q: 'GST was introduced in India through which Constitutional Amendment?', qHi: 'भारत में जीएसटी (GST) किस संविधान संशोधन द्वारा लागू हुआ?', a: '101st Amendment', aHi: '101वाँ संशोधन', dist: ['99th Amendment', '100th Amendment', '102nd Amendment'], distHi: ['99वाँ संशोधन', '100वाँ संशोधन', '102वाँ संशोधन'] },
  { q: 'In which year was the Reserve Bank of India (RBI) established?', qHi: 'भारतीय रिजर्व बैंक (RBI) की स्थापना किस वर्ष हुई थी?', a: '1935', aHi: '1935', dist: ['1930', '1947', '1949'], distHi: ['1930', '1947', '1949'] },
  { q: 'Where is the headquarters of the Reserve Bank of India (RBI)?', qHi: 'भारतीय रिजर्व बैंक (RBI) का मुख्यालय कहाँ स्थित है?', a: 'Mumbai', aHi: 'मुंबई', dist: ['New Delhi', 'Kolkata', 'Chennai'], distHi: ['नई दिल्ली', 'कोलकाता', 'चेन्नई'] },
  { q: 'Who is known as the "Father of the Green Revolution in India"?', qHi: 'भारत में "हरित क्रांति के जनक" किसे कहा जाता है?', a: 'M.S. Swaminathan', aHi: 'एम.एस. स्वामीनाथन', dist: ['Verghese Kurien', 'Norman Borlaug', 'P.C. Mahalanobis'], distHi: ['वर्गीज कुरियन', 'नॉर्मन बोरलॉग', 'पी.सी. महालनोबिस'] },
  { q: 'Who is known as the "Father of the White Revolution" (Operation Flood)?', qHi: 'भारत में "श्वेत क्रांति के जनक" (ऑपरेशन फ्लड) किसे कहा जाता है?', a: 'Verghese Kurien', aHi: 'वर्गीज कुरियन', dist: ['M.S. Swaminathan', 'Amartya Sen', 'Hiralal Chaudhuri'], distHi: ['एम.एस. स्वामीनाथन', 'अमर्त्य सेन', 'हीरालाल चौधरी'] },
];

export const EXPANDED_GK_FAMILIES: Array<{ topic: string; fn: () => Question }> = [
  {
    topic: 'UP GK',
    fn: () => {
      const item = pick(UP_GK);
      const res = buildFourBilingual(item, UP_GK, (x) => x.a, (x) => x.aHi);
      return {
        id: uid('q-gk-up'), subject: 'GK/GS', topic: 'UP GK', exam_tag: pick(['AHC Group C', 'AHC Group D']),
        question_en: `${item.q}:`,
        question_hi: `${item.qHi}:`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Essential Uttar Pradesh & Allahabad High Court static fact!',
        explanation: `${item.q} = ${item.a} (${item.aHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Ancient & Medieval History',
    fn: () => {
      const item = pick(ANCIENT_MEDIEVAL);
      const res = buildFourBilingual(item, ANCIENT_MEDIEVAL, (x) => x.a, (x) => x.aHi);
      return {
        id: uid('q-gk-am'), subject: 'GK/GS', topic: 'Ancient & Medieval History', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: item.q, question_hi: item.qHi,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'High-frequency SSC & DSSSB History one-liner.',
        explanation: `${item.q} → ${item.a} (${item.aHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Books & Authors',
    fn: () => {
      const item = pick(BOOKS_AUTHORS);
      const res = buildFourBilingual(item, BOOKS_AUTHORS, (x) => x.author, (x) => x.authorHi);
      return {
        id: uid('q-gk-bk'), subject: 'GK/GS', topic: 'Books & Authors', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: `Who wrote the famous book "${item.book}"?`,
        question_hi: `प्रसिद्ध पुस्तक "${item.book}" किसने लिखी है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Classic Static GK Book & Author question!',
        explanation: `"${item.book}" was written by ${item.author} (${item.authorHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Festivals',
    fn: () => {
      const item = pick(FESTIVALS);
      const res = buildFourBilingual(item, FESTIVALS, (x) => x.state, (x) => x.stateHi);
      return {
        id: uid('q-gk-fs'), subject: 'GK/GS', topic: 'Static GK', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: `"${item.fest}" is primarily celebrated in which Indian state/UT?`,
        question_hi: `"${item.festHi}" मुख्य रूप से किस भारतीय राज्य/केंद्र शासित प्रदेश में मनाया जाता है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Popular harvest/cultural festival asked in SSC CGL & CHSL!',
        explanation: `${item.fest} (${item.festHi}) is mainly celebrated in ${item.state}.`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'General Science',
    fn: () => {
      const item = pick(DISEASES);
      const opts = [
        { en: 'Bacteria', hi: 'जीवाणु (बैक्टीरिया)' },
        { en: 'Virus', hi: 'विषाणु (वायरस)' },
        { en: 'Protozoa', hi: 'प्रोटोजोआ' },
        { en: 'Fungus', hi: 'कवक (फंगस)' },
      ].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-gk-ds'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: `"${item.dis}" is caused by which type of pathogen?`,
        question_hi: `"${item.disHi}" रोग किस प्रकार के सूक्ष्मजीव से होता है?`,
        options: { en: opts.map((o) => o.en), hi: opts.map((o) => o.hi) },
        correct_option: opts.findIndex((o) => o.en === item.cause),
        hint: 'Separate Bacterial, Viral, Protozoan & Fungal diseases!',
        explanation: `${item.dis} (${item.disHi}) is caused by ${item.cause} (${item.causeHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Polity',
    fn: () => {
      const item = pick(SCHEDULES_PARTS);
      const res = buildFourBilingual(item, SCHEDULES_PARTS, (x) => x.en, (x) => x.hi);
      return {
        id: uid('q-gk-sc'), subject: 'GK/GS', topic: 'Polity', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: `What does "${item.item}" of the Indian Constitution deal with?`,
        question_hi: `भारतीय संविधान की "${item.itemHi}" किससे संबंधित है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'High-frequency SSC Polity Schedules & Parts question!',
        explanation: `${item.item} (${item.itemHi}) covers ${item.en} (${item.hi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Economy',
    fn: () => {
      const item = pick(ECONOMY_BASICS);
      const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      const enAll = [item.a, ...item.dist];
      const hiAll = [item.aHi, ...item.distHi];
      return {
        id: uid('q-gk-ec'), subject: 'GK/GS', topic: 'Economy', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: item.q, question_hi: item.qHi,
        options: { en: order.map((i) => enAll[i]), hi: order.map((i) => hiAll[i]) },
        correct_option: order.indexOf(0),
        hint: 'Core Indian Economy fact (not banking awareness!).',
        explanation: `${item.q} → ${item.a} (${item.aHi}).`,
        source: 'endless',
      };
    },
  },
];

// =========================================================
// 2. ENGLISH EXPANSION (Narration, Error Spotting, Question Tags, Homonyms)
// =========================================================

const NARRATION_CASES = [
  { direct: 'He said, "I am tired today."', indirect: 'He said that he was tired that day.', bad: ['He said that he is tired today.', 'He said that I was tired that day.', 'He told that he was tired that day.'], rule: 'am → was, today → that day; "told" needs an object.' },
  { direct: 'She said, "I will finish it tomorrow."', indirect: 'She said that she would finish it the next day.', bad: ['She said that she will finish it tomorrow.', 'She said that she would finish it tomorrow.', 'She said she finished it the next day.'], rule: 'will → would, tomorrow → the next day.' },
  { direct: 'Ravi said to me, "You are right."', indirect: 'Ravi told me that I was right.', bad: ['Ravi said me that I was right.', 'Ravi told me that you were right.', 'Ravi told that I was right.'], rule: '"said to me" → "told me", you → I, are → was.' },
  { direct: 'She said, "I can solve this sum."', indirect: 'She said that she could solve that sum.', bad: ['She said that she can solve that sum.', 'She said that she could solve this sum.', 'She told that she could solve that sum.'], rule: 'can → could, this → that.' },
  { direct: 'He said, "The sun rises in the east."', indirect: 'He said that the sun rises in the east.', bad: ['He said that the sun rose in the east.', 'He said that the sun has risen in the east.', 'He asked that the sun rises in the east.'], rule: 'Universal truths NEVER change tense!' },
];

const ERROR_SPOTTING = [
  { parts: ['Each of the boys', 'have done', 'their homework', 'neatly'], bad: 1, fix: '"Each of + plural noun" takes a singular verb → "has done".' },
  { parts: ['Neither Ravi', 'nor his friends', 'was invited', 'to the party'], bad: 2, fix: 'With "neither...nor", verb agrees with the nearest subject ("friends") → "were invited".' },
  { parts: ['No sooner did', 'the train arrived', 'than passengers', 'rushed inside'], bad: 1, fix: 'After "did", always use V1 → "the train arrive".' },
  { parts: ['She is', 'junior than me', 'in the office', 'by two years'], bad: 1, fix: 'Junior/senior/superior/prefer ALWAYS take "to" → "junior to me".' },
  { parts: ['He has been', 'living in Delhi', 'since five years', 'now'], bad: 2, fix: 'Use "for" for a duration ("five years") → "for five years".' },
  { parts: ['One of my', 'best friend', 'cleared the', 'SSC CGL exam'], bad: 1, fix: '"One of + PLURAL noun" → "best friends".' },
  { parts: ['Unless you', 'do not work hard,', 'you cannot', 'pass the test'], bad: 1, fix: '"Unless" is already negative — never add "not" → "Unless you work hard".' },
  { parts: ['Hardly had he', 'stepped out', 'than it started', 'raining heavily'], bad: 2, fix: '"Hardly/Scarcely" pairs with "WHEN", not "than" → "when it started".' },
];

const QUESTION_TAGS = [
  { stem: 'She sings beautifully', ans: "doesn't she?", dist: ["does she?", "isn't she?", "didn't she?"], rule: 'Positive simple present (3rd person singular) → negative tag "doesn’t she?".' },
  { stem: 'They did not attend the class', ans: 'did they?', dist: ["didn't they?", 'do they?', 'were they?'], rule: 'Negative sentence takes a POSITIVE tag → "did they?".' },
  { stem: 'I am ready for the exam', ans: "aren't I?", dist: ["amn't I?", "isn't I?", 'am I?'], rule: 'Classic SSC rule: positive "I am" ALWAYS takes tag "aren’t I?".' },
  { stem: 'Let us start the revision', ans: 'shall we?', dist: ['will we?', "don't we?", 'can we?'], rule: 'Sentences starting with "Let us / Let’s" ALWAYS take "shall we?".' },
  { stem: 'Close the window', ans: 'will you?', dist: ['shall you?', "don't you?", 'are you?'], rule: 'Imperative requests/orders take "will you?".' },
  { stem: 'He can drive a car', ans: "can't he?", dist: ['can he?', "couldn't he?", "doesn't he?"], rule: 'Positive modal "can" → negative tag "can’t he?".' },
];

const HOMONYMS = [
  { sent: 'Please ___ my heartfelt apology.', ok: 'accept', bad: ['except', 'expect', 'aspect'], note: 'accept = receive willingly; except = excluding.' },
  { sent: 'Everyone attended the meeting ___ Rohit.', ok: 'except', bad: ['accept', 'expect', 'adopt'], note: 'except = excluding; accept = agree/receive.' },
  { sent: 'We bought pens and notebooks from a ___ shop.', ok: 'stationery', bad: ['stationary', 'stationer', 'stationed'], note: 'stationERy (E = Envelope/paper); stationARy = still/not moving.' },
  { sent: 'The train remained ___ for ten minutes.', ok: 'stationary', bad: ['stationery', 'stationed', 'stable'], note: 'stationARy = not moving; stationERy = paper & pens.' },
  { sent: 'Honesty is the best ___.', ok: 'principle', bad: ['principal', 'principled', 'province'], note: 'princiPLE = rule/belief; princiPAL = head of school / main.' },
  { sent: 'Heavy rain will ___ the crops badly.', ok: 'affect', bad: ['effect', 'defect', 'infect'], note: 'affect = verb (influence); effect = noun (result).' },
  { sent: 'Thank you for your warm ___.', ok: 'compliment', bad: ['complement', 'compliance', 'complaint'], note: 'compliment = praise; complement = completes/enhances.' },
  { sent: 'Tie your shoelaces or they might come ___.', ok: 'loose', bad: ['lose', 'loss', 'lost'], note: 'loose = not tight; lose = misplace/fail to win.' },
];

export const EXPANDED_ENG_FAMILIES: Array<{ topic: string; fn: () => Question }> = [
  {
    topic: 'Direct-Indirect Speech',
    fn: () => {
      const c = pick(NARRATION_CASES);
      const opts = [c.indirect, ...c.bad].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-eng-nr'), subject: 'English', topic: 'Direct-Indirect Speech', exam_tag: pick(['SSC CGL', 'SSC Steno', 'SSC CHSL']),
        question_en: `Change to indirect speech: ${c.direct}`,
        question_hi: `Change to indirect speech: ${c.direct}`,
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(c.indirect),
        hint: 'Check tense backshift & time-word change!',
        explanation: c.rule, source: 'endless',
      };
    },
  },
  {
    topic: 'Error Spotting',
    fn: () => {
      const c = pick(ERROR_SPOTTING);
      const fullSentence = c.parts.join(' / ');
      return {
        id: uid('q-eng-er'), subject: 'English', topic: 'Error Spotting', exam_tag: pick(['SSC CGL', 'SSC Steno', 'DSSSB', 'AHC Group C']),
        question_en: `Spot the grammatically incorrect part: "${fullSentence}."`,
        question_hi: `Spot the grammatically incorrect part: "${fullSentence}."`,
        options: { en: [...c.parts], hi: [...c.parts] }, correct_option: c.bad,
        hint: 'Check subject-verb agreement, prepositions, and paired conjunctions.',
        explanation: c.fix, source: 'endless',
      };
    },
  },
  {
    topic: 'Question Tags',
    fn: () => {
      const c = pick(QUESTION_TAGS);
      const opts = [c.ans, ...c.dist].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-eng-qt'), subject: 'English', topic: 'Question Tags', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
        question_en: `Add the correct question tag: "${c.stem}, ___"`,
        question_hi: `Add the correct question tag: "${c.stem}, ___"`,
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(c.ans),
        hint: 'Positive statement → negative tag (and vice versa).',
        explanation: c.rule, source: 'endless',
      };
    },
  },
  {
    topic: 'Confusing Words',
    fn: () => {
      const c = pick(HOMONYMS);
      const opts = [c.ok, ...c.bad].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-eng-hm'), subject: 'English', topic: 'Confusing Words', exam_tag: pick(EXAM_TAGS_ALL),
        question_en: `Choose the right word: "${c.sent}"`,
        question_hi: `Choose the right word: "${c.sent}"`,
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(c.ok),
        hint: 'Watch the spelling pair difference carefully!',
        explanation: c.note, source: 'endless',
      };
    },
  },
];

// =========================================================
// 3. HINDI EXPANSION (उपसर्ग-प्रत्यय, कारक, अलंकार, प्रसिद्ध रचनाएँ, वर्तनी शुद्धि)
// =========================================================

const UPSARG_PRATYAY = [
  { word: 'अत्यधिक', kind: 'उपसर्ग', ans: 'अति', rule: 'अति + अधिक = अत्यधिक (यण संधि)' },
  { word: 'स्वागत', kind: 'उपसर्ग', ans: 'सु', rule: 'सु + आगत = स्वागत' },
  { word: 'प्रतिदिन', kind: 'उपसर्ग', ans: 'प्रति', rule: 'प्रति + दिन = प्रतिदिन' },
  { word: 'अधिकार', kind: 'उपसर्ग', ans: 'अधि', rule: 'अधि + कार = अधिकार' },
  { word: 'अनपढ़', kind: 'उपसर्ग', ans: 'अन', rule: 'अन + पढ़ = अनपढ़' },
  { word: 'बेईमान', kind: 'उपसर्ग', ans: 'बे', rule: 'बे + ईमान = बेईमान' },
  { word: 'पराजय', kind: 'उपसर्ग', ans: 'परा', rule: 'परा + जय = पराजय' },
  { word: 'लिखावट', kind: 'प्रत्यय', ans: 'आवट', rule: 'लिख + आवट = लिखावट' },
  { word: 'पढ़ाई', kind: 'प्रत्यय', ans: 'आई', rule: 'पढ़ + आई = पढ़ाई' },
  { word: 'धार्मिक', kind: 'प्रत्यय', ans: 'इक', rule: 'धर्म + इक = धार्मिक' },
  { word: 'बचपन', kind: 'प्रत्यय', ans: 'पन', rule: 'बच्चा + पन = बचपन' },
  { word: 'सुंदरता', kind: 'प्रत्यय', ans: 'ता', rule: 'सुंदर + ता = सुंदरता' },
];

const KARAK_LIST = [
  { name: 'कर्ता कारक', sign: 'ने', ex: 'राम ने पुस्तक पढ़ी।' },
  { name: 'कर्म कारक', sign: 'को', ex: 'शिक्षक ने छात्र को पढ़ाया।' },
  { name: 'करण कारक', sign: 'से / द्वारा (साधन)', ex: 'वह कलम से लिखता है।' },
  { name: 'संप्रदान कारक', sign: 'के लिए', ex: 'माँ ने बच्चों के लिए भोजन बनाया।' },
  { name: 'अपादान कारक', sign: 'से (अलग होने पर)', ex: 'पेड़ से पत्ता गिरा।' },
  { name: 'संबंध कारक', sign: 'का / के / की', ex: 'यह मोहन का घर है।' },
  { name: 'अधिकरण कारक', sign: 'में / पर', ex: 'पुस्तक मेज़ पर रखी है।' },
  { name: 'संबोधन कारक', sign: 'हे / अरे', ex: 'हे प्रभु! रक्षा करो।' },
];

const ALANKAR_LIST = [
  { ex: 'कनक-कनक ते सौ गुनी, मादकता अधिकाय', ans: 'यमक अलंकार', why: "'कनक' शब्द दो बार आया है और अर्थ अलग हैं (सोना और धतूरा)।" },
  { ex: 'रहिमन पानी राखिए, बिन पानी सब सून', ans: 'श्लेष अलंकार', why: "'पानी' एक शब्द के अनेक अर्थ (चमक, प्रतिष्ठा, जल) चिपके हैं।" },
  { ex: 'चारु चंद्र की चंचल किरणें खेल रही हैं जल-थल में', ans: 'अनुप्रास अलंकार', why: "'च' वर्ण की बार-बार आवृत्ति हुई है।" },
  { ex: 'चरण कमल बंदौ हरि राई', ans: 'रूपक अलंकार', why: 'उपमेय (चरण) पर उपमान (कमल) का सीधा अभेद आरोप है।' },
  { ex: 'पीपर पात सरिस मन डोला', ans: 'उपमा अलंकार', why: "'सरिस' (समान) वाचक शब्द से तुलना की गई है।" },
  { ex: 'सोहत ओढ़े पीत पट, श्याम सलोने गात। मनहुँ नीलमणि शैल पर...', ans: 'उत्प्रेक्षा अलंकार', why: "'मनहुँ/मानो/जनु' शब्द से संभावना प्रकट की गई है।" },
  { ex: 'हनुमान की पूँछ में लगन न पाई आग, लंका सगरी जल गई...', ans: 'अतिशयोक्ति अलंकार', why: 'बात को बहुत बढ़ा-चढ़ाकर कहा गया है।' },
];

const HINDI_AUTHORS = [
  { work: 'गोदान', author: 'मुंशी प्रेमचंद' },
  { work: 'गबन', author: 'मुंशी प्रेमचंद' },
  { work: 'कामायनी', author: 'जयशंकर प्रसाद' },
  { work: 'यामा', author: 'महादेवी वर्मा' },
  { work: 'रामचरितमानस', author: 'गोस्वामी तुलसीदास' },
  { work: 'सूरसागर', author: 'सूरदास' },
  { work: 'बीजक', author: 'कबीरदास' },
  { work: 'रश्मिरथी', author: 'रामधारी सिंह दिनकर' },
  { work: 'साकेत', author: 'मैथिलीशरण गुप्त' },
  { work: 'मधुशाला', author: 'हरिवंशराय बच्चन' },
  { work: 'गुनाहों का देवता', author: 'धर्मवीर भारती' },
  { work: 'राग दरबारी', author: 'श्रीलाल शुक्ल' },
];

const HINDI_SPELLING = [
  { ok: 'कवयित्री', bad: ['कवियित्री', 'कवियत्री', 'कवयत्री'] },
  { ok: 'उज्ज्वल', bad: ['उज्वल', 'उज्जवल', 'उजव्वल'] },
  { ok: 'आशीर्वाद', bad: ['आशिर्वाद', 'आशीर्बाद', 'आसिर्वाद'] },
  { ok: 'संन्यासी', bad: ['सन्यासी', 'संयासी', 'सन्यसी'] },
  { ok: 'वाल्मीकि', bad: ['वाल्मिकी', 'बाल्मीकि', 'वालमीकि'] },
  { ok: 'पूजनीय', bad: ['पूज्यनीय', 'पुजनीय', 'पूजनीया'] },
  { ok: 'ज्योत्स्ना', bad: ['ज्योत्सना', 'ज्योतसना', 'जोत्स्ना'] },
  { ok: 'प्रामाणिक', bad: ['प्रमाणिक', 'प्रामानिक', 'प्रामाणीक'] },
];

export const EXPANDED_HINDI_FAMILIES: Array<{ topic: string; fn: () => Question }> = [
  {
    topic: 'उपसर्ग-प्रत्यय',
    fn: () => {
      const item = pick(UPSARG_PRATYAY);
      const pool = UPSARG_PRATYAY.filter((u) => u.kind === item.kind).map((u) => u.ans);
      const res = buildFour(item.ans, pool);
      return {
        id: uid('q-hi-up'), subject: 'Hindi', topic: 'उपसर्ग-प्रत्यय', exam_tag: pick(EXAM_TAGS_HINDI),
        question_en: `'${item.word}' शब्द में कौन सा ${item.kind} लगा है?`,
        question_hi: `'${item.word}' शब्द में कौन सा ${item.kind} लगा है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: item.kind === 'उपसर्ग' ? 'उपसर्ग शब्द के आगे जुड़ता है।' : 'प्रत्यय शब्द के पीछे जुड़ता है।',
        explanation: item.rule, source: 'endless',
      };
    },
  },
  {
    topic: 'कारक',
    fn: () => {
      const item = pick(KARAK_LIST);
      const res = buildFour(item.name, KARAK_LIST.map((k) => k.name));
      return {
        id: uid('q-hi-kr'), subject: 'Hindi', topic: 'कारक', exam_tag: pick(EXAM_TAGS_HINDI),
        question_en: `"${item.ex}" वाक्य में मुख्यतः कौन सा कारक प्रयुक्त हुआ है?`,
        question_hi: `"${item.ex}" वाक्य में मुख्यतः कौन सा कारक प्रयुक्त हुआ है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `विभक्ति चिह्न पहचानिए: "${item.sign}"`,
        explanation: `${item.name} का चिह्न "${item.sign}" होता है। उदाहरण: ${item.ex}`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'अलंकार',
    fn: () => {
      const item = pick(ALANKAR_LIST);
      const res = buildFour(item.ans, ALANKAR_LIST.map((a) => a.ans));
      return {
        id: uid('q-hi-al'), subject: 'Hindi', topic: 'अलंकार', exam_tag: pick(EXAM_TAGS_HINDI),
        question_en: `"${item.ex}" पंक्ति में कौन सा अलंकार है?`,
        question_hi: `"${item.ex}" पंक्ति में कौन सा अलंकार है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: 'शब्द की आवृत्ति, अर्थ की भिन्नता, या तुलना/संभावना पर ध्यान दें!',
        explanation: `${item.ans}: ${item.why}`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'प्रसिद्ध रचनाएँ',
    fn: () => {
      const item = pick(HINDI_AUTHORS);
      const res = buildFour(item.author, HINDI_AUTHORS.map((a) => a.author));
      return {
        id: uid('q-hi-au'), subject: 'Hindi', topic: 'प्रसिद्ध रचनाएँ', exam_tag: pick(EXAM_TAGS_HINDI),
        question_en: `प्रसिद्ध हिंदी रचना '${item.work}' के लेखक/कवि कौन हैं?`,
        question_hi: `प्रसिद्ध हिंदी रचना '${item.work}' के लेखक/कवि कौन हैं?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: 'AHC एवं DSSSB हिंदी साहित्य का अति-महत्वपूर्ण प्रश्न!',
        explanation: `'${item.work}' के रचयिता ${item.author} हैं।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'वर्तनी शुद्धि',
    fn: () => {
      const item = pick(HINDI_SPELLING);
      const opts = [item.ok, ...item.bad].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-hi-vr'), subject: 'Hindi', topic: 'वर्तनी शुद्धि', exam_tag: pick(EXAM_TAGS_HINDI),
        question_en: 'निम्नलिखित में से शुद्ध वर्तनी वाला शब्द चुनिए:',
        question_hi: 'निम्नलिखित में से शुद्ध वर्तनी वाला शब्द चुनिए:',
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(item.ok),
        hint: 'मात्राएँ और आधे अक्षर ध्यान से पढ़ें!',
        explanation: `सही शुद्ध वर्तनी '${item.ok}' है। (अक्सर परीक्षा में पूछा जाने वाला शब्द!)`,
        source: 'endless',
      };
    },
  },
];
