import type { Question } from '../types';
import { EXPANDED_HINDI_FAMILIES } from './syllabusExpansionEngine';

const EXAM_TAGS = ['AHC Group C', 'AHC Group D', 'DSSSB'];
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function buildFour(correct: string, pool: string[]): { options: string[]; correctIndex: number } {
  const distractors = [...new Set(pool.filter((x) => x !== correct))]
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const combined = [correct, ...distractors].sort(() => Math.random() - 0.5);
  return { options: combined, correctIndex: combined.indexOf(correct) };
}

// =========================================================
// VERIFIED DSSSB / ALLAHABAD HC HINDI DATASETS
// =========================================================

const SANDHI_LIST = [
  { word: 'विद्यालय', split: 'विद्या + आलय', type: 'दीर्घ स्वर संधि', rule: 'आ + आ = आ' },
  { word: 'हिमालय', split: 'हिम + आलय', type: 'दीर्घ स्वर संधि', rule: 'अ + आ = आ' },
  { word: 'देवालय', split: 'देव + आलय', type: 'दीर्घ स्वर संधि', rule: 'अ + आ = आ' },
  { word: 'रवींद्र', split: 'रवि + इंद्र', type: 'दीर्घ स्वर संधि', rule: 'इ + इ = ई' },
  { word: 'सूर्योदय', split: 'सूर्य + उदय', type: 'गुण स्वर संधि', rule: 'अ + उ = ओ' },
  { word: 'महेश', split: 'महा + ईश', type: 'गुण स्वर संधि', rule: 'आ + ई = ए' },
  { word: 'गणेश', split: 'गण + ईश', type: 'गुण स्वर संधि', rule: 'अ + ई = ए' },
  { word: 'नरेंद्र', split: 'नर + इंद्र', type: 'गुण स्वर संधि', rule: 'अ + इ = ए' },
  { word: 'महोत्सव', split: 'महा + उत्सव', type: 'गुण स्वर संधि', rule: 'आ + उ = ओ' },
  { word: 'सदैव', split: 'सदा + एव', type: 'वृद्धि स्वर संधि', rule: 'आ + ए = ऐ' },
  { word: 'तथैव', split: 'तथा + एव', type: 'वृद्धि स्वर संधि', rule: 'आ + ए = ऐ' },
  { word: 'एकैक', split: 'एक + एक', type: 'वृद्धि स्वर संधि', rule: 'अ + ए = ऐ' },
  { word: 'स्वागत', split: 'सु + आगत', type: 'यण स्वर संधि', rule: 'उ + आ = वा' },
  { word: 'इत्यादि', split: 'इति + आदि', type: 'यण स्वर संधि', rule: 'इ + आ = या' },
  { word: 'प्रत्येक', split: 'प्रति + एक', type: 'यण स्वर संधि', rule: 'इ + ए = ये' },
  { word: 'अत्याचार', split: 'अति + आचार', type: 'यण स्वर संधि', rule: 'इ + आ = या' },
  { word: 'पवन', split: 'पो + अन', type: 'अयादि स्वर संधि', rule: 'ओ + अ = अव्' },
  { word: 'पावन', split: 'पौ + अन', type: 'अयादि स्वर संधि', rule: 'औ + अ = आव्' },
  { word: 'नयन', split: 'ने + अन', type: 'अयादि स्वर संधि', rule: 'ए + अ = अय्' },
  { word: 'संसार', split: 'सम् + सार', type: 'व्यंजन संधि', rule: 'म् + स = ंस' },
  { word: 'संयोग', split: 'सम् + योग', type: 'व्यंजन संधि', rule: 'म् + य = ंय' },
  { word: 'सज्जन', split: 'सत् + जन', type: 'व्यंजन संधि', rule: 'त् + ज = ज्ज' },
  { word: 'उज्ज्वल', split: 'उत् + ज्वल', type: 'व्यंजन संधि', rule: 'त् + ज = ज्ज' },
  { word: 'नमस्ते', split: 'नमः + ते', type: 'विसर्ग संधि', rule: 'ः + त = स्त' },
  { word: 'निस्तेज', split: 'निः + तेज', type: 'विसर्ग संधि', rule: 'ः + त = स्त' },
  { word: 'मनोरथ', split: 'मनः + रथ', type: 'विसर्ग संधि', rule: 'ः + र = ओ' },
];

const SAMAS_LIST = [
  { word: 'नीलकमल', vigrah: 'नीला है जो कमल', type: 'कर्मधारय समास' },
  { word: 'महात्मा', vigrah: 'महान है जो आत्मा', type: 'कर्मधारय समास' },
  { word: 'पीतांबर', vigrah: 'पीला है अंबर जिसका (कृष्ण)', type: 'बहुव्रीहि समास' },
  { word: 'दशानन', vigrah: 'दस हैं आनन जिसके (रावण)', type: 'बहुव्रीहि समास' },
  { word: 'गजानन', vigrah: 'गज के समान आनन वाला (गणेश)', type: 'बहुव्रीहि समास' },
  { word: 'लंबोदर', vigrah: 'लंबा है उदर जिसका (गणेश)', type: 'बहुव्रीहि समास' },
  { word: 'चौराहा', vigrah: 'चार राहों का समूह', type: 'द्विगु समास' },
  { word: 'तिरंगा', vigrah: 'तीन रंगों का समाहार', type: 'द्विगु समास' },
  { word: 'पंचवटी', vigrah: 'पाँच वटों का समूह', type: 'द्विगु समास' },
  { word: 'त्रिभुज', vigrah: 'तीन भुजाओं का समाहार', type: 'द्विगु समास' },
  { word: 'नवरत्न', vigrah: 'नौ रत्नों का समूह', type: 'द्विगु समास' },
  { word: 'माता-पिता', vigrah: 'माता और पिता', type: 'द्वंद्व समास' },
  { word: 'भाई-बहन', vigrah: 'भाई और बहन', type: 'द्वंद्व समास' },
  { word: 'पाप-पुण्य', vigrah: 'पाप और पुण्य', type: 'द्वंद्व समास' },
  { word: 'रात-दिन', vigrah: 'रात और दिन', type: 'द्वंद्व समास' },
  { word: 'यथाशक्ति', vigrah: 'शक्ति के अनुसार', type: 'अव्ययीभाव समास' },
  { word: 'प्रतिदिन', vigrah: 'प्रत्येक दिन', type: 'अव्ययीभाव समास' },
  { word: 'आजीवन', vigrah: 'जीवन भर', type: 'अव्ययीभाव समास' },
  { word: 'भरपेट', vigrah: 'पेट भरकर', type: 'अव्ययीभाव समास' },
  { word: 'राजपुत्र', vigrah: 'राजा का पुत्र', type: 'तत्पुरुष समास' },
  { word: 'देशभक्ति', vigrah: 'देश के लिए भक्ति', type: 'तत्पुरुष समास' },
  { word: 'रसोईघर', vigrah: 'रसोई के लिए घर', type: 'तत्पुरुष समास' },
  { word: 'गंगाजल', vigrah: 'गंगा का जल', type: 'तत्पुरुष समास' },
  { word: 'सूर्यपुत्र', vigrah: 'सूर्य का पुत्र', type: 'तत्पुरुष समास' },
];

const VILOM_PAIRS: [string, string][] = [
  ['अनुराग', 'विराग'], ['उत्थान', 'पतन'], ['आलोक', 'अंधकार'], ['जंगम', 'स्थावर'],
  ['अर्वाचीन', 'प्राचीन'], ['अल्पज्ञ', 'सर्वज्ञ'], ['उदय', 'अस्त'], ['आकाश', 'पाताल'],
  ['उन्नति', 'अवनति'], ['आदान', 'प्रदान'], ['सगुण', 'निर्गुण'], ['साक्षर', 'निरक्षर'],
  ['हर्ष', 'विषाद'], ['सुगम', 'दुर्गम'], ['सत्कार', 'तिरस्कार'], ['अनुकूल', 'प्रतिकूल'],
  ['आदर', 'अनादर'], ['आदि', 'अंत'], ['आशा', 'निराशा'], ['इहलोक', 'परलोक'],
  ['उग्र', 'सौम्य'], ['उदार', 'कृपण'], ['एकता', 'अनेकता'], ['कठोर', 'कोमल'],
  ['कृतज्ञ', 'कृतघ्न'], ['क्रय', 'विक्रय'], ['गहरा', 'उथला'], ['चंचल', 'स्थिर'],
  ['चेतन', 'जड़'], ['जय', 'पराजय'], ['जीवित', 'मृत'], ['तीव्र', 'मंद'],
  ['धनी', 'निर्धन'], ['नवीन', 'प्राचीन'], ['निर्माण', 'ध्वंस'], ['प्रत्यक्ष', 'परोक्ष'],
  ['मूक', 'वाचाल'], ['यश', 'अपयश'], ['लाभ', 'हानि'], ['वरदान', 'अभिशाप'],
  ['विस्तार', 'संक्षेप'], ['शुभ', 'अशुभ'], ['सत्य', 'असत्य'], ['स्वाधीन', 'पराधीन'],
];

const PARYAYVACHI_GROUPS = [
  { word: 'कमल', syns: ['पंकज', 'जलज', 'नीरज', 'सरोज', 'अरविंद', 'राजीव'] },
  { word: 'बादल', syns: ['जलद', 'नीरद', 'मेघ', 'घन', 'वारिद', 'पयोधर'] },
  { word: 'सूर्य', syns: ['दिवाकर', 'दिनकर', 'भास्कर', 'आदित्य', 'रवि', 'भानु'] },
  { word: 'चंद्रमा', syns: ['राकेश', 'मयंक', 'शशि', 'इंदु', 'सुधाकर', 'चाँद'] },
  { word: 'जल', syns: ['नीर', 'तोय', 'अंबु', 'सलिल', 'वारि', 'पानी'] },
  { word: 'पृथ्वी', syns: ['धरा', 'वसुधा', 'अवनि', 'भूमि', 'भू', 'धरती'] },
  { word: 'अग्नि', syns: ['अनल', 'पावक', 'ज्वाला', 'दहन', 'कृशानु', 'आग'] },
  { word: 'वायु', syns: ['अनिल', 'पवन', 'समीर', 'मारुत', 'बयार', 'हवा'] },
  { word: 'आकाश', syns: ['नभ', 'गगन', 'अंबर', 'व्योम', 'आसमान'] },
  { word: 'आँख', syns: ['नेत्र', 'नयन', 'चक्षु', 'लोचन', 'दृष्टि'] },
  { word: 'घर', syns: ['गृह', 'आलय', 'निकेतन', 'भवन', 'सदन'] },
  { word: 'राजा', syns: ['नृप', 'भूप', 'नरेश', 'महीप', 'सम्राट'] },
  { word: 'घोड़ा', syns: ['अश्व', 'तुरंग', 'घोटक', 'हय', 'वाजि'] },
  { word: 'फूल', syns: ['पुष्प', 'सुमन', 'कुसुम', 'प्रसून'] },
  { word: 'नदी', syns: ['सरिता', 'तटिनी', 'तरंगिणी', 'प्रवाहिनी'] },
  { word: 'पर्वत', syns: ['गिरि', 'नग', 'पहाड़', 'शैल', 'अचल'] },
  { word: 'समुद्र', syns: ['सागर', 'जलधि', 'सिंधु', 'रत्नाकर', 'पयोधि'] },
  { word: 'रात्रि', syns: ['निशा', 'रजनी', 'यामिनी', 'विभावरी', 'रात'] },
];

const MUHAVARE_LIST = [
  { m: 'आँखों का तारा होना', meaning: 'बहुत प्यारा होना' },
  { m: 'नौ दो ग्यारह होना', meaning: 'रफूचक्कर होना (भाग जाना)' },
  { m: 'ईद का चाँद होना', meaning: 'बहुत दिनों बाद दिखाई देना' },
  { m: 'ऊँट के मुँह में जीरा', meaning: 'आवश्यकता से बहुत कम होना' },
  { m: 'नाच न जाने आँगन टेढ़ा', meaning: 'अपनी अयोग्यता छिपाकर बहाना बनाना' },
  { m: 'अक्ल पर पत्थर पड़ना', meaning: 'बुद्धि काम न करना' },
  { m: 'अंगूठा दिखाना', meaning: 'साफ़ इनकार कर देना' },
  { m: 'अपना उल्लू सीधा करना', meaning: 'अपना स्वार्थ निकालना' },
  { m: 'आसमान सिर पर उठाना', meaning: 'बहुत अधिक शोर मचाना' },
  { m: 'ईंट से ईंट बजाना', meaning: 'पूरी तरह नष्ट कर देना' },
  { m: 'कान भरना', meaning: 'चुगली करना' },
  { m: 'गले का हार होना', meaning: 'अत्यंत प्रिय होना' },
  { m: 'गागर में सागर भरना', meaning: 'थोड़े शब्दों में बहुत गहरी बात कहना' },
  { m: 'घी के दीये जलाना', meaning: 'बहुत खुशियाँ मनाना' },
  { m: 'छक्के छुड़ाना', meaning: 'बुरी तरह हराना' },
  { m: 'तिल का ताड़ बनाना', meaning: 'छोटी बात को बहुत बढ़ा-चढ़ाकर कहना' },
  { m: 'दाँतों तले उँगली दबाना', meaning: 'बहुत आश्चर्यचकित होना' },
  { m: 'नाक में दम करना', meaning: 'बहुत परेशान करना' },
  { m: 'पानी-पानी होना', meaning: 'बहुत लज्जित होना' },
  { m: 'हाथ मलना', meaning: 'पछताना' },
  { m: 'लोहे के चने चबाना', meaning: 'बहुत कठिन कार्य करना' },
  { m: 'अंधे की लाठी होना', meaning: 'एकमात्र सहारा होना' },
  { m: 'मुँह की खाना', meaning: 'बुरी तरह हारना' },
  { m: 'लाल-पीला होना', meaning: 'बहुत क्रोधित होना' },
  { m: 'चार चाँद लगाना', meaning: 'शोभा और अधिक बढ़ाना' },
];

const TATSAM_TADBHAV: [string, string][] = [
  ['अग्नि', 'आग'], ['दुग्ध', 'दूध'], ['घृत', 'घी'], ['कर्पूर', 'कपूर'],
  ['घोटक', 'घोड़ा'], ['सूर्य', 'सूरज'], ['चंद्र', 'चाँद'], ['हस्त', 'हाथ'],
  ['पाद', 'पाँव'], ['मुख', 'मुँह'], ['अक्षि', 'आँख'], ['कर्ण', 'कान'],
  ['नासिका', 'नाक'], ['दंत', 'दाँत'], ['सत्य', 'सच'], ['रात्रि', 'रात'],
  ['दिवस', 'दिन'], ['कार्य', 'काज'], ['कर्म', 'काम'], ['मृत्यु', 'मौत'],
  ['नृत्य', 'नाच'], ['आम्र', 'आम'], ['मयूर', 'मोर'], ['काक', 'कौआ'],
  ['गर्दभ', 'गधा'], ['वानर', 'बंदर'], ['सर्प', 'साँप'], ['मक्षिका', 'मक्खी'],
];

const ONE_WORD_HINDI = [
  { desc: 'जो कभी न मरे', word: 'अमर' },
  { desc: 'जो कभी बूढ़ा न हो', word: 'अजर' },
  { desc: 'जिसकी उपमा न हो', word: 'अनुपम' },
  { desc: 'जिसकी तुलना न की जा सके', word: 'अतुलनीय' },
  { desc: 'जिसके समान दूसरा न हो', word: 'अद्वितीय' },
  { desc: 'सब कुछ जानने वाला', word: 'सर्वज्ञ' },
  { desc: 'कम जानने वाला', word: 'अल्पज्ञ' },
  { desc: 'जो ईश्वर में विश्वास रखता हो', word: 'आस्तिक' },
  { desc: 'जो ईश्वर में विश्वास न रखता हो', word: 'नास्तिक' },
  { desc: 'जो दिखाई न दे', word: 'अदृश्य' },
  { desc: 'जिसका कोई शत्रु न जन्मा हो', word: 'अजातशत्रु' },
  { desc: 'जो उपकार को मानता हो', word: 'कृतज्ञ' },
  { desc: 'जो उपकार को न मानता हो', word: 'कृतघ्न' },
  { desc: 'जिसका अंत न हो', word: 'अनंत' },
  { desc: 'जो बहुत बोलता हो', word: 'वाचाल' },
  { desc: 'जो कम बोलता हो', word: 'मितभाषी' },
  { desc: 'जो आँखों के सामने हो', word: 'प्रत्यक्ष' },
  { desc: 'जो आँखों के सामने न हो', word: 'परोक्ष' },
  { desc: 'जिसका पति जीवित हो', word: 'सधवा' },
  { desc: 'जिसने इंद्रियों को जीत लिया हो', word: 'जितेंद्रिय' },
];

const HINDI_FAMILIES: Array<{ topic: string; fn: () => Question }> = [
  {
    topic: 'Sandhi',
    fn: () => {
      const item = pick(SANDHI_LIST);
      const askType = Math.random() > 0.5;
      if (askType) {
        const res = buildFour(item.type, [
          'दीर्घ स्वर संधि', 'गुण स्वर संधि', 'वृद्धि स्वर संधि',
          'यण स्वर संधि', 'अयादि स्वर संधि', 'व्यंजन संधि', 'विसर्ग संधि',
        ]);
        return {
          id: uid('q-hi-st'), subject: 'Hindi', topic: 'Sandhi', exam_tag: pick(EXAM_TAGS),
          question_en: `'${item.word}' शब्द में कौन सी संधि है?`,
          question_hi: `'${item.word}' शब्द में कौन सी संधि है?`,
          options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
          hint: `संधि-विच्छेद: ${item.split}`,
          explanation: `${item.split} = ${item.word} (${item.rule}) → ${item.type}।`,
          source: 'endless',
        };
      }
      const res = buildFour(item.split, SANDHI_LIST.map((s) => s.split));
      return {
        id: uid('q-hi-sp'), subject: 'Hindi', topic: 'Sandhi', exam_tag: pick(EXAM_TAGS),
        question_en: `'${item.word}' शब्द का सही संधि-विच्छेद क्या है?`,
        question_hi: `'${item.word}' शब्द का सही संधि-विच्छेद क्या है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `यहाँ ${item.type} का नियम (${item.rule}) लग रहा है।`,
        explanation: `${item.split} = ${item.word} (${item.type}: ${item.rule})।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Samas',
    fn: () => {
      const item = pick(SAMAS_LIST);
      const res = buildFour(item.type, [
        'अव्ययीभाव समास', 'तत्पुरुष समास', 'कर्मधारय समास',
        'द्विगु समास', 'द्वंद्व समास', 'बहुव्रीहि समास',
      ]);
      return {
        id: uid('q-hi-sm'), subject: 'Hindi', topic: 'Samas', exam_tag: pick(EXAM_TAGS),
        question_en: `'${item.word}' शब्द में कौन सा समास है?`,
        question_hi: `'${item.word}' शब्द में कौन सा समास है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `विग्रह संकेत: "${item.vigrah}"`,
        explanation: `${item.word} = "${item.vigrah}" → ${item.type}।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Vilom Shabd',
    fn: () => {
      const pair = pick(VILOM_PAIRS);
      const flip = Math.random() > 0.5;
      const ask = flip ? pair[1] : pair[0];
      const ans = flip ? pair[0] : pair[1];
      const allWords = VILOM_PAIRS.flatMap((p) => p);
      const res = buildFour(ans, allWords);
      return {
        id: uid('q-hi-vl'), subject: 'Hindi', topic: 'Vilom Shabd', exam_tag: pick(EXAM_TAGS),
        question_en: `'${ask}' शब्द का सही विलोम शब्द क्या है?`,
        question_hi: `'${ask}' शब्द का सही विलोम शब्द क्या है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: 'शब्द के मूल भाव का ठीक विपरीत अर्थ वाला विकल्प चुनिए।',
        explanation: `'${ask}' का सटीक विलोम शब्द '${ans}' है।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Paryayvachi',
    fn: () => {
      const group = pick(PARYAYVACHI_GROUPS);
      const otherGroups = PARYAYVACHI_GROUPS.filter((g) => g.word !== group.word);
      const askNot = Math.random() > 0.5;

      if (askNot) {
        const threeSame = [...group.syns].sort(() => Math.random() - 0.5).slice(0, 3);
        const oddGroup = pick(otherGroups);
        const oddWord = pick(oddGroup.syns);
        const opts = [...threeSame, oddWord].sort(() => Math.random() - 0.5);
        return {
          id: uid('q-hi-pn'), subject: 'Hindi', topic: 'Paryayvachi', exam_tag: pick(EXAM_TAGS),
          question_en: `निम्नलिखित में से कौन सा शब्द '${group.word}' का पर्यायवाची नहीं है?`,
          question_hi: `निम्नलिखित में से कौन सा शब्द '${group.word}' का पर्यायवाची नहीं है?`,
          options: { en: opts, hi: opts }, correct_option: opts.indexOf(oddWord),
          hint: `इनमें से एक शब्द '${oddGroup.word}' का पर्यायवाची है!`,
          explanation: `${threeSame.join(', ')} सभी '${group.word}' के पर्यायवाची हैं; '${oddWord}' का अर्थ '${oddGroup.word}' है।`,
          source: 'endless',
        };
      }

      const correct = pick(group.syns);
      const distractors = otherGroups.sort(() => Math.random() - 0.5).slice(0, 3).map((g) => pick(g.syns));
      const opts = [correct, ...distractors].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-hi-py'), subject: 'Hindi', topic: 'Paryayvachi', exam_tag: pick(EXAM_TAGS),
        question_en: `निम्नलिखित में से '${group.word}' का सही पर्यायवाची शब्द कौन सा है?`,
        question_hi: `निम्नलिखित में से '${group.word}' का सही पर्यायवाची शब्द कौन सा है?`,
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(correct),
        hint: `'${group.word}' के अन्य समानार्थी शब्द याद कीजिए!`,
        explanation: `'${group.word}' के मुख्य पर्यायवाची: ${group.syns.slice(0, 4).join(', ')}।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Muhavare',
    fn: () => {
      const item = pick(MUHAVARE_LIST);
      const res = buildFour(item.meaning, MUHAVARE_LIST.map((x) => x.meaning));
      return {
        id: uid('q-hi-mh'), subject: 'Hindi', topic: 'Muhavare', exam_tag: pick(EXAM_TAGS),
        question_en: `'${item.m}' मुहावरे/लोकोक्ति का सही अर्थ क्या है?`,
        question_hi: `'${item.m}' मुहावरे/लोकोक्ति का सही अर्थ क्या है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: 'शब्दशः अर्थ नहीं, लक्षणात्मक (छिपा) अर्थ चुनें!',
        explanation: `'${item.m}' = ${item.meaning}।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Tatsam-Tadbhav',
    fn: () => {
      const pair = pick(TATSAM_TADBHAV);
      const askTadbhav = Math.random() > 0.5;
      const ask = askTadbhav ? pair[0] : pair[1];
      const ans = askTadbhav ? pair[1] : pair[0];
      const pool = TATSAM_TADBHAV.map((p) => (askTadbhav ? p[1] : p[0]));
      const res = buildFour(ans, pool);
      return {
        id: uid('q-hi-tt'), subject: 'Hindi', topic: 'Tatsam-Tadbhav', exam_tag: pick(EXAM_TAGS),
        question_en: `'${ask}' शब्द का सही ${askTadbhav ? 'तद्भव' : 'तत्सम'} रूप क्या है?`,
        question_hi: `'${ask}' शब्द का सही ${askTadbhav ? 'तद्भव' : 'तत्सम'} रूप क्या है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: askTadbhav ? 'संस्कृत रूप से आम बोलचाल वाला हिंदी रूप!' : 'हिंदी रूप का मूल संस्कृत रूप!',
        explanation: `तत्सम '${pair[0]}' ↔ तद्भव '${pair[1]}'।`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'वाक्यांश के लिए एक शब्द',
    fn: () => {
      const item = pick(ONE_WORD_HINDI);
      const res = buildFour(item.word, ONE_WORD_HINDI.map((x) => x.word));
      return {
        id: uid('q-hi-ow'), subject: 'Hindi', topic: 'वाक्यांश के लिए एक शब्द', exam_tag: pick(EXAM_TAGS),
        question_en: `'${item.desc}' के लिए सही एक शब्द क्या है?`,
        question_hi: `'${item.desc}' के लिए सही एक शब्द क्या है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: 'उपसर्ग (अ-, अन्-, निर्-) पर ध्यान दें!',
        explanation: `'${item.desc}' = '${item.word}'।`,
        source: 'endless',
      };
    },
  },
];

const ALL_HINDI_FAMILIES = [...HINDI_FAMILIES, ...EXPANDED_HINDI_FAMILIES];

export function generateHindiQuestion(topics: string[] = []): Question {
  if (topics.length > 0) {
    const lower = topics.map((t) => t.toLowerCase());
    const matched = ALL_HINDI_FAMILIES.filter((f) =>
      lower.some((t) => f.topic.toLowerCase().includes(t) || t.includes(f.topic.toLowerCase()))
    );
    if (matched.length > 0) return pick(matched).fn();
  }
  return pick(ALL_HINDI_FAMILIES).fn();
}
