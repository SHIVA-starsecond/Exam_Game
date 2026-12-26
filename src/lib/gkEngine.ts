import type { Question } from '../types';
import { EXPANDED_GK_FAMILIES } from './syllabusExpansionEngine';

const EXAM_TAGS = ['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C', 'AHC Group D', 'DSSSB'];
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function buildFour<T>(correct: T, pool: T[], label: (x: T) => string): { options: string[]; correctIndex: number } {
  const cLabel = label(correct);
  const distractors = [...new Set(pool.map(label).filter((x) => x !== cLabel))]
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const combined = [cLabel, ...distractors].sort(() => Math.random() - 0.5);
  return { options: combined, correctIndex: combined.indexOf(cLabel) };
}

function buildFourBilingual<T>(
  correct: T,
  pool: T[],
  enLabel: (x: T) => string,
  hiLabel: (x: T) => string
): { en: string[]; hi: string[]; correctIndex: number } {
  const cEn = enLabel(correct);
  const uniqueOthers: T[] = [];
  const seenEn = new Set<string>([cEn]);
  for (const item of [...pool].sort(() => Math.random() - 0.5)) {
    const k = enLabel(item);
    if (!seenEn.has(k)) {
      seenEn.add(k);
      uniqueOthers.push(item);
    }
    if (uniqueOthers.length >= 3) break;
  }
  const combined = [correct, ...uniqueOthers].sort(() => Math.random() - 0.5);
  return {
    en: combined.map(enLabel),
    hi: combined.map(hiLabel),
    correctIndex: combined.findIndex((x) => enLabel(x) === cEn),
  };
}

// =========================================================
// VERIFIED SSC / DSSSB / AHC FACT GRAPHS
// =========================================================

const ARTICLES = [
  { art: 'Article 14', artHi: 'अनुच्छेद 14', en: 'Equality before Law', hi: 'विधि के समक्ष समता', tag: 'Fundamental Rights' },
  { art: 'Article 15', artHi: 'अनुच्छेद 15', en: 'Prohibition of discrimination', hi: 'भेदभाव का निषेध', tag: 'Fundamental Rights' },
  { art: 'Article 16', artHi: 'अनुच्छेद 16', en: 'Equality of opportunity in public employment', hi: 'लोक नियोजन में अवसर की समता', tag: 'Fundamental Rights' },
  { art: 'Article 17', artHi: 'अनुच्छेद 17', en: 'Abolition of Untouchability', hi: 'अस्पृश्यता का उन्मूलन', tag: 'Fundamental Rights' },
  { art: 'Article 18', artHi: 'अनुच्छेद 18', en: 'Abolition of Titles', hi: 'उपाधियों का अंत', tag: 'Fundamental Rights' },
  { art: 'Article 19', artHi: 'अनुच्छेद 19', en: 'Freedom of Speech and Expression', hi: 'वाक् एवं अभिव्यक्ति की स्वतंत्रता', tag: 'Fundamental Rights' },
  { art: 'Article 21', artHi: 'अनुच्छेद 21', en: 'Right to Life and Personal Liberty', hi: 'प्राण और दैहिक स्वतंत्रता का अधिकार', tag: 'Fundamental Rights' },
  { art: 'Article 21A', artHi: 'अनुच्छेद 21A', en: 'Right to Free Education (ages 6–14)', hi: 'निःशुल्क शिक्षा का अधिकार (6–14 वर्ष)', tag: 'Fundamental Rights' },
  { art: 'Article 23', artHi: 'अनुच्छेद 23', en: 'Prohibition of human trafficking & forced labour', hi: 'मानव दुर्व्यापार और बलात् श्रम का निषेध', tag: 'Fundamental Rights' },
  { art: 'Article 24', artHi: 'अनुच्छेद 24', en: 'Prohibition of child labour in factories', hi: 'कारखानों में बाल श्रम का निषेध', tag: 'Fundamental Rights' },
  { art: 'Article 32', artHi: 'अनुच्छेद 32', en: 'Right to Constitutional Remedies (Writs)', hi: 'संवैधानिक उपचारों का अधिकार', tag: 'Fundamental Rights' },
  { art: 'Article 40', artHi: 'अनुच्छेद 40', en: 'Organisation of Village Panchayats', hi: 'ग्राम पंचायतों का गठन', tag: 'Polity' },
  { art: 'Article 44', artHi: 'अनुच्छेद 44', en: 'Uniform Civil Code (UCC)', hi: 'समान नागरिक संहिता (UCC)', tag: 'Polity' },
  { art: 'Article 50', artHi: 'अनुच्छेद 50', en: 'Separation of Judiciary from Executive', hi: 'कार्यपालिका से न्यायपालिका का पृथक्करण', tag: 'Polity' },
  { art: 'Article 51A', artHi: 'अनुच्छेद 51A', en: 'Fundamental Duties (11 duties)', hi: 'मौलिक कर्तव्य (11 कर्तव्य)', tag: 'Polity' },
  { art: 'Article 52', artHi: 'अनुच्छेद 52', en: 'President of India', hi: 'भारत के राष्ट्रपति का पद', tag: 'Polity' },
  { art: 'Article 61', artHi: 'अनुच्छेद 61', en: 'Impeachment of the President', hi: 'राष्ट्रपति पर महाभियोग', tag: 'Polity' },
  { art: 'Article 72', artHi: 'अनुच्छेद 72', en: 'Pardoning power of the President', hi: 'राष्ट्रपति की क्षमादान शक्ति', tag: 'Polity' },
  { art: 'Article 76', artHi: 'अनुच्छेद 76', en: 'Attorney General of India', hi: 'भारत का महान्यायवादी', tag: 'Polity' },
  { art: 'Article 108', artHi: 'अनुच्छेद 108', en: 'Joint Sitting of Parliament', hi: 'संसद का संयुक्त अधिवेशन', tag: 'Polity' },
  { art: 'Article 110', artHi: 'अनुच्छेद 110', en: 'Definition of Money Bill', hi: 'धन विधेयक की परिभाषा', tag: 'Polity' },
  { art: 'Article 123', artHi: 'अनुच्छेद 123', en: 'Ordinance-making power of the President', hi: 'राष्ट्रपति की अध्यादेश शक्ति', tag: 'Polity' },
  { art: 'Article 124', artHi: 'अनुच्छेद 124', en: 'Establishment of the Supreme Court', hi: 'सर्वोच्च न्यायालय की स्थापना', tag: 'Polity' },
  { art: 'Article 148', artHi: 'अनुच्छेद 148', en: 'Comptroller and Auditor General (CAG)', hi: 'नियंत्रक एवं महालेखा परीक्षक (CAG)', tag: 'Polity' },
  { art: 'Article 226', artHi: 'अनुच्छेद 226', en: 'Writ jurisdiction of High Courts', hi: 'उच्च न्यायालयों की रिट शक्ति', tag: 'Polity' },
  { art: 'Article 280', artHi: 'अनुच्छेद 280', en: 'Finance Commission of India', hi: 'भारत का वित्त आयोग', tag: 'Polity' },
  { art: 'Article 324', artHi: 'अनुच्छेद 324', en: 'Election Commission of India', hi: 'भारत का निर्वाचन आयोग', tag: 'Polity' },
  { art: 'Article 352', artHi: 'अनुच्छेद 352', en: 'National Emergency', hi: 'राष्ट्रीय आपातकाल', tag: 'Polity' },
  { art: 'Article 356', artHi: 'अनुच्छेद 356', en: 'President’s Rule in a State', hi: 'राज्यों में राष्ट्रपति शासन', tag: 'Polity' },
  { art: 'Article 360', artHi: 'अनुच्छेद 360', en: 'Financial Emergency', hi: 'वित्तीय आपातकाल', tag: 'Polity' },
  { art: 'Article 368', artHi: 'अनुच्छेद 368', en: 'Power to amend the Constitution', hi: 'संविधान संशोधन की शक्ति', tag: 'Polity' },
];

const HISTORY_EVENTS = [
  { ev: 'Battle of Plassey', evHi: 'प्लासी का युद्ध', year: '1757', info: 'Robert Clive defeated Siraj-ud-Daulah.' },
  { ev: 'Third Battle of Panipat', evHi: 'पानीपत का तृतीय युद्ध', year: '1761', info: 'Ahmad Shah Abdali defeated the Marathas.' },
  { ev: 'Battle of Buxar', evHi: 'बक्सर का युद्ध', year: '1764', info: 'Hector Munro defeated combined Mughal/Awadh/Bengal forces.' },
  { ev: 'First War of Independence (Revolt)', evHi: 'प्रथम स्वतंत्रता संग्राम (क्रांति)', year: '1857', info: 'Started from Meerut on 10 May 1857.' },
  { ev: 'Formation of Indian National Congress', evHi: 'भारतीय राष्ट्रीय कांग्रेस की स्थापना', year: '1885', info: 'Founded by A.O. Hume in Bombay; first president W.C. Bonnerjee.' },
  { ev: 'Partition of Bengal', evHi: 'बंगाल विभाजन', year: '1905', info: 'Ordered by Lord Curzon; sparked Swadeshi Movement.' },
  { ev: 'Formation of Muslim League', evHi: 'मुस्लिम लीग की स्थापना', year: '1906', info: 'Founded at Dhaka.' },
  { ev: 'Surat Split of Congress', evHi: 'कांग्रेस का सूरत विभाजन', year: '1907', info: 'Split into Moderates and Extremists.' },
  { ev: 'Champaran Satyagraha', evHi: 'चंपारण सत्याग्रह', year: '1917', info: 'Mahatma Gandhi’s first Satyagraha in India (indigo farmers).' },
  { ev: 'Jallianwala Bagh Massacre', evHi: 'जलियांवाला बाग हत्याकांड', year: '1919', info: '13 April 1919 in Amritsar (General Dyer).' },
  { ev: 'Non-Cooperation Movement', evHi: 'असहयोग आंदोलन', year: '1920', info: 'Launched by Mahatma Gandhi; called off after Chauri Chaura.' },
  { ev: 'Chauri Chaura Incident', evHi: 'चौरी-चौरा कांड', year: '1922', info: 'Occurred in Gorakhpur district, Uttar Pradesh.' },
  { ev: 'Kakori Train Action', evHi: 'काकोरी ट्रेन एक्शन', year: '1925', info: 'Led by Ram Prasad Bismil & Ashfaqulla Khan (HRA).' },
  { ev: 'Arrival of Simon Commission', evHi: 'साइमन कमीशन का आगमन', year: '1928', info: 'Protested as "Simon Go Back" due to no Indian member.' },
  { ev: 'Lahore Session (Purna Swaraj)', evHi: 'लाहौर अधिवेशन (पूर्ण स्वराज)', year: '1929', info: 'Chaired by Jawaharlal Nehru on the Ravi river.' },
  { ev: 'Dandi March (Salt Satyagraha)', evHi: 'दांडी मार्च (नमक सत्याग्रह)', year: '1930', info: 'From Sabarmati Ashram to Dandi (12 March – 6 April 1930).' },
  { ev: 'Poona Pact', evHi: 'पूना पैक्ट', year: '1932', info: 'Signed between Mahatma Gandhi and Dr. B.R. Ambedkar.' },
  { ev: 'Quit India Movement', evHi: 'भारत छोड़ो आंदोलन', year: '1942', info: 'Launched on 8 August 1942 with slogan "Do or Die".' },
  { ev: 'Cabinet Mission Plan', evHi: 'कैबिनेट मिशन योजना', year: '1946', info: 'Led to formation of the Constituent Assembly.' },
  { ev: 'First Battle of Panipat', evHi: 'पानीपत का प्रथम युद्ध', year: '1526', info: 'Babur defeated Ibrahim Lodi, founding the Mughal Empire.' },
  { ev: 'Second Battle of Panipat', evHi: 'पानीपत का द्वितीय युद्ध', year: '1556', info: 'Akbar (Bairam Khan) defeated Hemu.' },
  { ev: 'Battle of Haldighati', evHi: 'हल्दीघाटी का युद्ध', year: '1576', info: 'Fought between Maharana Pratap and Mughal forces (Man Singh).' },
];

const FOUNDERS = [
  { org: 'Brahmo Samaj (1828)', orgHi: 'ब्रह्म समाज (1828)', person: 'Raja Ram Mohan Roy', personHi: 'राजा राम मोहन राय' },
  { org: 'Arya Samaj (1875)', orgHi: 'आर्य समाज (1875)', person: 'Swami Dayananda Saraswati', personHi: 'स्वामी दयानंद सरस्वती' },
  { org: 'Ramakrishna Mission (1897)', orgHi: 'रामकृष्ण मिशन (1897)', person: 'Swami Vivekananda', personHi: 'स्वामी विवेकानंद' },
  { org: 'Satyashodhak Samaj (1873)', orgHi: 'सत्यशोधक समाज (1873)', person: 'Jyotirao Phule', personHi: 'ज्योतिराव फुले' },
  { org: 'Prarthana Samaj (1867)', orgHi: 'प्रार्थना समाज (1867)', person: 'Atmaram Pandurang', personHi: 'आत्माराम पांडुरंग' },
  { org: 'Forward Bloc (1939)', orgHi: 'फॉरवर्ड ब्लॉक (1939)', person: 'Subhas Chandra Bose', personHi: 'सुभाष चंद्र बोस' },
  { org: 'Ghadar Party (1913)', orgHi: 'गदर पार्टी (1913)', person: 'Lala Har Dayal', personHi: 'लाला हरदयाल' },
  { org: 'Swaraj Party (1923)', orgHi: 'स्वराज पार्टी (1923)', person: 'C.R. Das & Motilal Nehru', personHi: 'सी.आर. दास व मोतीलाल नेहरू' },
  { org: 'Servants of India Society (1905)', orgHi: 'सर्वेंट्स ऑफ इंडिया सोसाइटी', person: 'Gopal Krishna Gokhale', personHi: 'गोपाल कृष्ण गोखले' },
  { org: 'Indian National Congress (1885)', orgHi: 'भारतीय राष्ट्रीय कांग्रेस (1885)', person: 'A.O. Hume', personHi: 'ए.ओ. ह्यूम' },
  { org: 'Maurya Dynasty', orgHi: 'मौर्य वंश', person: 'Chandragupta Maurya', personHi: 'चंद्रगुप्त मौर्य' },
  { org: 'Mughal Empire in India', orgHi: 'भारत में मुगल साम्राज्य', person: 'Babur', personHi: 'बाबर' },
];

const VITAMINS = [
  { v: 'Vitamin A', vHi: 'विटामिन A', chem: 'Retinol', dis: 'Night Blindness', disHi: 'रतौंधी' },
  { v: 'Vitamin B1', vHi: 'विटामिन B1', chem: 'Thiamine', dis: 'Beriberi', disHi: 'बेरी-बेरी' },
  { v: 'Vitamin B2', vHi: 'विटामिन B2', chem: 'Riboflavin', dis: 'Cracked lips / Ariboflavinosis', disHi: 'होंठ फटना (राइबोफ्लेविनोसिस)' },
  { v: 'Vitamin B3', vHi: 'विटामिन B3', chem: 'Niacin', dis: 'Pellagra', disHi: 'पेलाग्रा' },
  { v: 'Vitamin B12', vHi: 'विटामिन B12', chem: 'Cyanocobalamin', dis: 'Pernicious Anaemia', disHi: 'एनीमिया (रक्त की कमी)' },
  { v: 'Vitamin C', vHi: 'विटामिन C', chem: 'Ascorbic Acid', dis: 'Scurvy', disHi: 'स्कर्वी' },
  { v: 'Vitamin D', vHi: 'विटामिन D', chem: 'Calciferol', dis: 'Rickets', disHi: 'रिकेट्स (सूखा रोग)' },
  { v: 'Vitamin E', vHi: 'विटामिन E', chem: 'Tocopherol', dis: 'Infertility / Muscle weakness', disHi: 'जनन क्षमता में कमी' },
  { v: 'Vitamin K', vHi: 'विटामिन K', chem: 'Phylloquinone', dis: 'Poor blood clotting', disHi: 'रक्त का थक्का न जमना' },
];

const SI_UNITS = [
  { q: 'Force', qHi: 'बल', unit: 'Newton (N)', unitHi: 'न्यूटन (N)' },
  { q: 'Work & Energy', qHi: 'कार्य और ऊर्जा', unit: 'Joule (J)', unitHi: 'जूल (J)' },
  { q: 'Power', qHi: 'शक्ति', unit: 'Watt (W)', unitHi: 'वाट (W)' },
  { q: 'Pressure', qHi: 'दाब', unit: 'Pascal (Pa)', unitHi: 'पास्कल (Pa)' },
  { q: 'Electric Current', qHi: 'विद्युत धारा', unit: 'Ampere (A)', unitHi: 'एम्पियर (A)' },
  { q: 'Electric Resistance', qHi: 'विद्युत प्रतिरोध', unit: 'Ohm (Ω)', unitHi: 'ओम (Ω)' },
  { q: 'Frequency', qHi: 'आवृत्ति', unit: 'Hertz (Hz)', unitHi: 'हर्ट्ज़ (Hz)' },
  { q: 'Potential Difference', qHi: 'विभवांतर', unit: 'Volt (V)', unitHi: 'वोल्ट (V)' },
  { q: 'Electric Charge', qHi: 'विद्युत आवेश', unit: 'Coulomb (C)', unitHi: 'कूलॉम (C)' },
  { q: 'Sound Intensity Level', qHi: 'ध्वनि तीव्रता स्तर', unit: 'Decibel (dB)', unitHi: 'डेसीबल (dB)' },
  { q: 'Temperature', qHi: 'तापमान', unit: 'Kelvin (K)', unitHi: 'केल्विन (K)' },
  { q: 'Luminous Intensity', qHi: 'ज्योति तीव्रता', unit: 'Candela (cd)', unitHi: 'कैंडेला (cd)' },
];

const CHEMICALS = [
  { common: 'Baking Soda', commonHi: 'बेकिंग सोडा', name: 'Sodium Bicarbonate', formula: 'NaHCO₃' },
  { common: 'Washing Soda', commonHi: 'धोने का सोडा', name: 'Sodium Carbonate', formula: 'Na₂CO₃·10H₂O' },
  { common: 'Bleaching Powder', commonHi: 'ब्लीचिंग पाउडर', name: 'Calcium Oxychloride', formula: 'CaOCl₂' },
  { common: 'Quicklime', commonHi: 'बिना बुझा चूना', name: 'Calcium Oxide', formula: 'CaO' },
  { common: 'Slaked Lime', commonHi: 'बुझा हुआ चूना', name: 'Calcium Hydroxide', formula: 'Ca(OH)₂' },
  { common: 'Laughing Gas', commonHi: 'हास्य गैस', name: 'Nitrous Oxide', formula: 'N₂O' },
  { common: 'Common Salt', commonHi: 'साधारण नमक', name: 'Sodium Chloride', formula: 'NaCl' },
  { common: 'Marble / Chalk', commonHi: 'संगमरमर / चाक', name: 'Calcium Carbonate', formula: 'CaCO₃' },
  { common: 'Dry Ice', commonHi: 'शुष्क बर्फ', name: 'Solid Carbon Dioxide', formula: 'CO₂ (solid)' },
  { common: 'Plaster of Paris', commonHi: 'प्लास्टर ऑफ पेरिस', name: 'Calcium Sulphate Hemihydrate', formula: 'CaSO₄·½H₂O' },
];

const DANCES = [
  { dance: 'Bharatanatyam', danceHi: 'भरतनाट्यम', state: 'Tamil Nadu', stateHi: 'तमिलनाडु' },
  { dance: 'Kuchipudi', danceHi: 'कुचिपुड़ी', state: 'Andhra Pradesh', stateHi: 'आंध्र प्रदेश' },
  { dance: 'Kathakali', danceHi: 'कथकली', state: 'Kerala', stateHi: 'केरल' },
  { dance: 'Mohiniyattam', danceHi: 'मोहिनीअट्टम', state: 'Kerala', stateHi: 'केरल' },
  { dance: 'Kathak', danceHi: 'कथक', state: 'Uttar Pradesh', stateHi: 'उत्तर प्रदेश' },
  { dance: 'Odissi', danceHi: 'ओडिसी', state: 'Odisha', stateHi: 'ओडिशा' },
  { dance: 'Manipuri', danceHi: 'मणिपुरी', state: 'Manipur', stateHi: 'मणिपुर' },
  { dance: 'Sattriya', danceHi: 'सत्रिया', state: 'Assam', stateHi: 'असम' },
  { dance: 'Bihu (folk)', danceHi: 'बिहू (लोकनृत्य)', state: 'Assam', stateHi: 'असम' },
  { dance: 'Garba (folk)', danceHi: 'गरबा (लोकनृत्य)', state: 'Gujarat', stateHi: 'गुजरात' },
  { dance: 'Ghoomar (folk)', danceHi: 'घूमर (लोकनृत्य)', state: 'Rajasthan', stateHi: 'राजस्थान' },
  { dance: 'Lavani (folk)', danceHi: 'लावणी (लोकनृत्य)', state: 'Maharashtra', stateHi: 'महाराष्ट्र' },
  { dance: 'Bhangra (folk)', danceHi: 'भांगड़ा (लोकनृत्य)', state: 'Punjab', stateHi: 'पंजाब' },
  { dance: 'Chhau (folk)', danceHi: 'छऊ (लोकनृत्य)', state: 'Jharkhand / Odisha', stateHi: 'झारखंड / ओडिशा' },
];

const NATIONAL_PARKS = [
  { park: 'Kaziranga National Park', parkHi: 'काजीरंगा राष्ट्रीय उद्यान', state: 'Assam', stateHi: 'असम', famous: 'One-horned Rhinoceros' },
  { park: 'Gir National Park', parkHi: 'गिर राष्ट्रीय उद्यान', state: 'Gujarat', stateHi: 'गुजरात', famous: 'Asiatic Lion' },
  { park: 'Jim Corbett National Park', parkHi: 'जिम कॉर्बेट राष्ट्रीय उद्यान', state: 'Uttarakhand', stateHi: 'उत्तराखंड', famous: 'India’s first National Park (1936)' },
  { park: 'Ranthambore National Park', parkHi: 'रणथंभौर राष्ट्रीय उद्यान', state: 'Rajasthan', stateHi: 'राजस्थान', famous: 'Bengal Tiger' },
  { park: 'Kanha National Park', parkHi: 'कान्हा राष्ट्रीय उद्यान', state: 'Madhya Pradesh', stateHi: 'मध्य प्रदेश', famous: 'Barasingha (Swamp Deer)' },
  { park: 'Sundarbans National Park', parkHi: 'सुंदरबन राष्ट्रीय उद्यान', state: 'West Bengal', stateHi: 'पश्चिम बंगाल', famous: 'Royal Bengal Tiger & Mangroves' },
  { park: 'Periyar National Park', parkHi: 'पेरियार राष्ट्रीय उद्यान', state: 'Kerala', stateHi: 'केरल', famous: 'Asian Elephant' },
  { park: 'Keibul Lamjao National Park', parkHi: 'केबुल लामजाओ राष्ट्रीय उद्यान', state: 'Manipur', stateHi: 'मणिपुर', famous: 'World’s only floating park (Sangai)' },
  { park: 'Dudhwa National Park', parkHi: 'दुधवा राष्ट्रीय उद्यान', state: 'Uttar Pradesh', stateHi: 'उत्तर प्रदेश', famous: 'Swamp Deer & Tigers (Lakhimpur Kheri)' },
  { park: 'Dachigam National Park', parkHi: 'दाचीगाम राष्ट्रीय उद्यान', state: 'Jammu & Kashmir', stateHi: 'जम्मू और कश्मीर', famous: 'Hangul (Kashmir Stag)' },
  { park: 'Bandipur National Park', parkHi: 'बांदीपुर राष्ट्रीय उद्यान', state: 'Karnataka', stateHi: 'कर्नाटक', famous: 'Tiger Reserve' },
  { park: 'Hemis National Park', parkHi: 'हेमिस राष्ट्रीय उद्यान', state: 'Ladakh', stateHi: 'लद्दाख', famous: 'Snow Leopard' },
];

const IMPORTANT_DAYS = [
  { day: '12 January', dayHi: '12 जनवरी', ev: 'National Youth Day', evHi: 'राष्ट्रीय युवा दिवस' },
  { day: '15 January', dayHi: '15 जनवरी', ev: 'Indian Army Day', evHi: 'भारतीय थल सेना दिवस' },
  { day: '25 January', dayHi: '25 जनवरी', ev: 'National Voters’ Day', evHi: 'राष्ट्रीय मतदाता दिवस' },
  { day: '28 February', dayHi: '28 फरवरी', ev: 'National Science Day', evHi: 'राष्ट्रीय विज्ञान दिवस' },
  { day: '8 March', dayHi: '8 मार्च', ev: 'International Women’s Day', evHi: 'अंतर्राष्ट्रीय महिला दिवस' },
  { day: '22 March', dayHi: '22 मार्च', ev: 'World Water Day', evHi: 'विश्व जल दिवस' },
  { day: '7 April', dayHi: '7 अप्रैल', ev: 'World Health Day', evHi: 'विश्व स्वास्थ्य दिवस' },
  { day: '22 April', dayHi: '22 अप्रैल', ev: 'Earth Day', evHi: 'पृथ्वी दिवस' },
  { day: '5 June', dayHi: '5 जून', ev: 'World Environment Day', evHi: 'विश्व पर्यावरण दिवस' },
  { day: '21 June', dayHi: '21 जून', ev: 'International Yoga Day', evHi: 'अंतर्राष्ट्रीय योग दिवस' },
  { day: '14 September', dayHi: '14 सितंबर', ev: 'Hindi Diwas', evHi: 'हिंदी दिवस' },
  { day: '16 September', dayHi: '16 सितंबर', ev: 'World Ozone Day', evHi: 'विश्व ओजोन दिवस' },
  { day: '31 October', dayHi: '31 अक्टूबर', ev: 'National Unity Day', evHi: 'राष्ट्रीय एकता दिवस' },
  { day: '26 November', dayHi: '26 नवंबर', ev: 'Constitution Day (Samvidhan Diwas)', evHi: 'संविधान दिवस' },
  { day: '1 December', dayHi: '1 दिसंबर', ev: 'World AIDS Day', evHi: 'विश्व एड्स दिवस' },
  { day: '10 December', dayHi: '10 दिसंबर', ev: 'Human Rights Day', evHi: 'मानव अधिकार दिवस' },
];

const STATE_CAPITALS = [
  { st: 'Uttar Pradesh', stHi: 'उत्तर प्रदेश', cap: 'Lucknow', capHi: 'लखनऊ' },
  { st: 'Rajasthan', stHi: 'राजस्थान', cap: 'Jaipur', capHi: 'जयपुर' },
  { st: 'Gujarat', stHi: 'गुजरात', cap: 'Gandhinagar', capHi: 'गांधीनगर' },
  { st: 'Assam', stHi: 'असम', cap: 'Dispur', capHi: 'दिसपुर' },
  { st: 'Chhattisgarh', stHi: 'छत्तीसगढ़', cap: 'Raipur', capHi: 'रायपुर' },
  { st: 'Jharkhand', stHi: 'झारखंड', cap: 'Ranchi', capHi: 'रांची' },
  { st: 'Uttarakhand', stHi: 'उत्तराखंड', cap: 'Dehradun', capHi: 'देहरादून' },
  { st: 'Kerala', stHi: 'केरल', cap: 'Thiruvananthapuram', capHi: 'तिरुवनंतपुरम' },
  { st: 'Odisha', stHi: 'ओडिशा', cap: 'Bhubaneswar', capHi: 'भुवनेश्वर' },
  { st: 'Arunachal Pradesh', stHi: 'अरुणाचल प्रदेश', cap: 'Itanagar', capHi: 'ईटानगर' },
  { st: 'Meghalaya', stHi: 'मेघालय', cap: 'Shillong', capHi: 'शिलांग' },
  { st: 'Nagaland', stHi: 'नागालैंड', cap: 'Kohima', capHi: 'कोहिमा' },
  { st: 'Manipur', stHi: 'मणिपुर', cap: 'Imphal', capHi: 'इंफाल' },
  { st: 'Mizoram', stHi: 'मिजोरम', cap: 'Aizawl', capHi: 'आइजोल' },
  { st: 'Tripura', stHi: 'त्रिपुरा', cap: 'Agartala', capHi: 'अगरतला' },
  { st: 'Sikkim', stHi: 'सिक्किम', cap: 'Gangtok', capHi: 'गंगटोक' },
  { st: 'Telangana', stHi: 'तेलंगाना', cap: 'Hyderabad', capHi: 'हैदराबाद' },
  { st: 'Himachal Pradesh', stHi: 'हिमाचल प्रदेश', cap: 'Shimla', capHi: 'शिमला' },
];

const HQ_LIST = [
  { org: 'ISRO', full: 'Indian Space Research Organisation', city: 'Bengaluru', cityHi: 'बेंगलुरु' },
  { org: 'DRDO', full: 'Defence Research & Development Organisation', city: 'New Delhi', cityHi: 'नई दिल्ली' },
  { org: 'Allahabad High Court', full: 'High Court of Uttar Pradesh', city: 'Prayagraj', cityHi: 'प्रयागराज' },
  { org: 'WHO', full: 'World Health Organization', city: 'Geneva', cityHi: 'जिनेवा' },
  { org: 'UNESCO', full: 'UN Educational, Scientific & Cultural Org.', city: 'Paris', cityHi: 'पेरिस' },
  { org: 'UNICEF', full: 'United Nations Children’s Fund', city: 'New York', cityHi: 'न्यूयॉर्क' },
  { org: 'WTO', full: 'World Trade Organization', city: 'Geneva', cityHi: 'जिनेवा' },
  { org: 'UN Headquarters', full: 'United Nations', city: 'New York', cityHi: 'न्यूयॉर्क' },
  { org: 'ICJ', full: 'International Court of Justice', city: 'The Hague', cityHi: 'द हेग' },
  { org: 'ILO', full: 'International Labour Organization', city: 'Geneva', cityHi: 'जिनेवा' },
  { org: 'FAO', full: 'Food and Agriculture Organization', city: 'Rome', cityHi: 'रोम' },
];

const GK_FAMILIES: Array<{ topic: string; fn: () => Question }> = [
  {
    topic: 'Polity',
    fn: () => {
      const item = pick(ARTICLES);
      const reverse = Math.random() > 0.5;
      if (reverse) {
        const res = buildFourBilingual(item, ARTICLES, (x) => x.en, (x) => x.hi);
        return {
          id: uid('q-gk-ar'), subject: 'GK/GS', topic: item.tag, exam_tag: pick(EXAM_TAGS),
          question_en: `What does ${item.art} of the Indian Constitution deal with?`,
          question_hi: `भारतीय संविधान का ${item.artHi} किससे संबंधित है?`,
          options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
          hint: `It falls under ${item.tag}.`,
          explanation: `${item.art} (${item.artHi}) deals with "${item.en}". High-frequency SSC/AHC Polity PYQ!`,
          source: 'endless',
        };
      }
      const res = buildFourBilingual(item, ARTICLES, (x) => x.art, (x) => x.artHi);
      return {
        id: uid('q-gk-af'), subject: 'GK/GS', topic: item.tag, exam_tag: pick(EXAM_TAGS),
        question_en: `Which Article of the Indian Constitution deals with "${item.en}"?`,
        question_hi: `भारतीय संविधान का कौन सा अनुच्छेद "${item.hi}" से संबंधित है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: `Remember this key ${item.tag} Article.`,
        explanation: `${item.art} covers "${item.en}" (${item.hi}). Revise linked nearby Articles together!`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Modern History',
    fn: () => {
      const item = pick(HISTORY_EVENTS);
      const byYear = Math.random() > 0.5;
      if (byYear) {
        const res = buildFourBilingual(item, HISTORY_EVENTS, (x) => x.ev, (x) => x.evHi);
        return {
          id: uid('q-gk-hy'), subject: 'GK/GS', topic: 'Modern History', exam_tag: pick(EXAM_TAGS),
          question_en: `Which major historical event took place in the year ${item.year}?`,
          question_hi: `वर्ष ${item.year} में कौन सी प्रमुख ऐतिहासिक घटना हुई थी?`,
          options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
          hint: item.info.split(';')[0],
          explanation: `${item.ev} happened in ${item.year}. ${item.info}`,
          source: 'endless',
        };
      }
      const res = buildFour(item, HISTORY_EVENTS, (x) => x.year);
      return {
        id: uid('q-gk-he'), subject: 'GK/GS', topic: 'Modern History', exam_tag: pick(EXAM_TAGS),
        question_en: `In which year did "${item.ev}" take place?`,
        question_hi: `"${item.evHi}" किस वर्ष हुआ था?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: item.info.split(';')[0],
        explanation: `${item.ev} = ${item.year}. ${item.info}`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Modern History',
    fn: () => {
      const item = pick(FOUNDERS);
      const res = buildFourBilingual(item, FOUNDERS, (x) => x.person, (x) => x.personHi);
      return {
        id: uid('q-gk-fn'), subject: 'GK/GS', topic: 'Modern History', exam_tag: pick(EXAM_TAGS),
        question_en: `Who founded the "${item.org}"?`,
        question_hi: `"${item.orgHi}" की स्थापना किसने की थी?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Match the reform/political movement with its iconic leader.',
        explanation: `${item.org} was founded by ${item.person} (${item.personHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'General Science',
    fn: () => {
      const item = pick(VITAMINS);
      const mode = pick(['chem', 'dis', 'revDis']);
      if (mode === 'chem') {
        const res = buildFour(item, VITAMINS, (x) => x.chem);
        return {
          id: uid('q-gk-vc'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS),
          question_en: `What is the chemical name of ${item.v}?`,
          question_hi: `${item.vHi} का रासायनिक नाम क्या है?`,
          options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
          hint: `Its deficiency is linked to ${item.dis}.`,
          explanation: `${item.v} = ${item.chem}. Deficiency causes ${item.dis} (${item.disHi}).`,
          source: 'endless',
        };
      }
      if (mode === 'dis') {
        const res = buildFourBilingual(item, VITAMINS, (x) => x.dis, (x) => x.disHi);
        return {
          id: uid('q-gk-vd'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS),
          question_en: `Deficiency of ${item.v} (${item.chem}) causes which disease/condition?`,
          question_hi: `${item.vHi} (${item.chem}) की कमी से कौन सा रोग होता है?`,
          options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
          hint: `Chemical name clue: ${item.chem}.`,
          explanation: `${item.v} (${item.chem}) deficiency → ${item.dis} (${item.disHi}).`,
          source: 'endless',
        };
      }
      const res = buildFourBilingual(item, VITAMINS, (x) => x.v, (x) => x.vHi);
      return {
        id: uid('q-gk-vr'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS),
        question_en: `Which vitamin deficiency causes "${item.dis}"?`,
        question_hi: `किस विटामिन की कमी से "${item.disHi}" होता है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: `Remember its chemical name: ${item.chem}.`,
        explanation: `${item.dis} is caused by lack of ${item.v} (${item.chem}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'General Science',
    fn: () => {
      const item = pick(SI_UNITS);
      const rev = Math.random() > 0.5;
      if (rev) {
        const res = buildFourBilingual(item, SI_UNITS, (x) => x.q, (x) => x.qHi);
        return {
          id: uid('q-gk-sur'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS),
          question_en: `"${item.unit}" is the SI unit of which physical quantity?`,
          question_hi: `"${item.unitHi}" किस भौतिक राशि का SI मात्रक है?`,
          options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
          hint: 'Think of the standard formula connecting this quantity!',
          explanation: `${item.unit} is the SI unit of ${item.q} (${item.qHi}).`,
          source: 'endless',
        };
      }
      const res = buildFourBilingual(item, SI_UNITS, (x) => x.unit, (x) => x.unitHi);
      return {
        id: uid('q-gk-su'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS),
        question_en: `What is the SI unit of ${item.q}?`,
        question_hi: `${item.qHi} का SI मात्रक क्या है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Frequently asked SSC CHSL / Group D Physics one-liner!',
        explanation: `SI unit of ${item.q} (${item.qHi}) = ${item.unit}.`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'General Science',
    fn: () => {
      const item = pick(CHEMICALS);
      const askFormula = Math.random() > 0.5;
      const res = askFormula
        ? buildFour(item, CHEMICALS, (x) => x.formula)
        : buildFour(item, CHEMICALS, (x) => x.name);
      return {
        id: uid('q-gk-ch'), subject: 'GK/GS', topic: 'General Science', exam_tag: pick(EXAM_TAGS),
        question_en: askFormula
          ? `What is the chemical formula of ${item.common}?`
          : `What is the chemical name of ${item.common}?`,
        question_hi: askFormula
          ? `${item.commonHi} का रासायनिक सूत्र क्या है?`
          : `${item.commonHi} का रासायनिक नाम क्या है?`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: askFormula ? `Chemical name: ${item.name}.` : `Formula clue: ${item.formula}.`,
        explanation: `${item.common} (${item.commonHi}) = ${item.name} (${item.formula}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Static GK',
    fn: () => {
      const item = pick(DANCES);
      const res = buildFourBilingual(item, DANCES, (x) => x.state, (x) => x.stateHi);
      return {
        id: uid('q-gk-dn'), subject: 'GK/GS', topic: 'Static GK', exam_tag: pick(EXAM_TAGS),
        question_en: `${item.dance} is associated with which Indian state?`,
        question_hi: `${item.danceHi} किस भारतीय राज्य से संबंधित है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'One of the most repeated SSC Static GK questions!',
        explanation: `${item.dance} belongs to ${item.state} (${item.stateHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Geography',
    fn: () => {
      const item = pick(NATIONAL_PARKS);
      const res = buildFourBilingual(item, NATIONAL_PARKS, (x) => x.state, (x) => x.stateHi);
      return {
        id: uid('q-gk-np'), subject: 'GK/GS', topic: 'Geography', exam_tag: pick(EXAM_TAGS),
        question_en: `In which Indian state/UT is ${item.park} located?`,
        question_hi: `${item.parkHi} किस भारतीय राज्य/केंद्र शासित प्रदेश में स्थित है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: `Famous for: ${item.famous}.`,
        explanation: `${item.park} is in ${item.state} (${item.stateHi}). Key highlight: ${item.famous}.`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Static GK',
    fn: () => {
      const item = pick(IMPORTANT_DAYS);
      const rev = Math.random() > 0.5;
      if (rev) {
        const res = buildFourBilingual(item, IMPORTANT_DAYS, (x) => x.day, (x) => x.dayHi);
        return {
          id: uid('q-gk-dyr'), subject: 'GK/GS', topic: 'Static GK', exam_tag: pick(EXAM_TAGS),
          question_en: `When is "${item.ev}" observed every year?`,
          question_hi: `"${item.evHi}" प्रतिवर्ष कब मनाया जाता है?`,
          options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
          hint: 'Lock the month first to eliminate 2–3 options fast!',
          explanation: `${item.ev} (${item.evHi}) is observed on ${item.day}.`,
          source: 'endless',
        };
      }
      const res = buildFourBilingual(item, IMPORTANT_DAYS, (x) => x.ev, (x) => x.evHi);
      return {
        id: uid('q-gk-dy'), subject: 'GK/GS', topic: 'Static GK', exam_tag: pick(EXAM_TAGS),
        question_en: `Which important day is observed on ${item.day}?`,
        question_hi: `${item.dayHi} को कौन सा महत्वपूर्ण दिवस मनाया जाता है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Frequently asked in SSC Steno, CHSL & DSSSB GK!',
        explanation: `${item.day} = ${item.ev} (${item.evHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Geography',
    fn: () => {
      const item = pick(STATE_CAPITALS);
      const res = buildFourBilingual(item, STATE_CAPITALS, (x) => x.cap, (x) => x.capHi);
      return {
        id: uid('q-gk-cap'), subject: 'GK/GS', topic: 'Geography', exam_tag: pick(EXAM_TAGS),
        question_en: `What is the capital of ${item.st}?`,
        question_hi: `${item.stHi} की राजधानी क्या है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'North-Eastern & newer states are SSC/Group D favorites!',
        explanation: `Capital of ${item.st} (${item.stHi}) is ${item.cap} (${item.capHi}).`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Static GK',
    fn: () => {
      const item = pick(HQ_LIST);
      const res = buildFourBilingual(item, HQ_LIST, (x) => x.city, (x) => x.cityHi);
      return {
        id: uid('q-gk-hq'), subject: 'GK/GS', topic: 'Static GK', exam_tag: pick(EXAM_TAGS),
        question_en: `Where is the headquarters/location of ${item.org} (${item.full})?`,
        question_hi: `${item.org} (${item.full}) का मुख्यालय/स्थान कहाँ स्थित है?`,
        options: { en: res.en, hi: res.hi }, correct_option: res.correctIndex,
        hint: 'Notice UN health/trade/labour agencies cluster in Geneva!',
        explanation: `${item.org} is headquartered in ${item.city} (${item.cityHi}).`,
        source: 'endless',
      };
    },
  },
];

const ALL_GK_FAMILIES = [...GK_FAMILIES, ...EXPANDED_GK_FAMILIES];

export function generateGKQuestion(topics: string[] = []): Question {
  if (topics.length > 0) {
    const lower = topics.map((t) => t.toLowerCase());
    const matched = ALL_GK_FAMILIES.filter((f) =>
      lower.some((t) => f.topic.toLowerCase().includes(t) || t.includes(f.topic.toLowerCase()))
    );
    if (matched.length > 0) return pick(matched).fn();
  }
  return pick(ALL_GK_FAMILIES).fn();
}
