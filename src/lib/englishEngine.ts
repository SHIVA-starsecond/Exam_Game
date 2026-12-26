import type { Question } from '../types';
import { EXPANDED_ENG_FAMILIES } from './syllabusExpansionEngine';

const EXAM_TAGS = ['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C', 'AHC Group D', 'DSSSB'];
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
// VERIFIED SSC / DSSSB / STENO / AHC ENGLISH DATASETS
// =========================================================

const VOCAB_SETS = [
  { word: 'CANDID', syn: 'Frank', ant: 'Secretive', note: 'Truthful and straightforward.' },
  { word: 'ABUNDANT', syn: 'Plentiful', ant: 'Scarce', note: 'Existing in large quantities.' },
  { word: 'PRUDENT', syn: 'Wise & cautious', ant: 'Reckless', note: 'Showing careful good judgment.' },
  { word: 'BENEVOLENT', syn: 'Generous', ant: 'Malevolent', note: 'Kind and well-meaning ("bene" = good).' },
  { word: 'OPTIMISTIC', syn: 'Hopeful', ant: 'Pessimistic', note: 'Expecting the best outcome.' },
  { word: 'FRAGILE', syn: 'Delicate', ant: 'Sturdy', note: 'Easily broken or damaged.' },
  { word: 'TRANSPARENT', syn: 'Clear', ant: 'Opaque', note: 'Allowing light to pass through.' },
  { word: 'BRIEF', syn: 'Concise', ant: 'Lengthy', note: 'Short in duration or words.' },
  { word: 'ANCIENT', syn: 'Archaic', ant: 'Modern', note: 'Belonging to the distant past.' },
  { word: 'DILIGENT', syn: 'Hardworking', ant: 'Lazy', note: 'Showing steady, careful effort.' },
  { word: 'VIGILANT', syn: 'Alert', ant: 'Careless', note: 'Keeping careful watch for danger.' },
  { word: 'RELUCTANT', syn: 'Unwilling', ant: 'Eager', note: 'Hesitant or disinclined.' },
  { word: 'GENUINE', syn: 'Authentic', ant: 'Fake', note: 'Real, not counterfeit.' },
  { word: 'HOSTILE', syn: 'Unfriendly', ant: 'Cordial', note: 'Showing opposition or dislike.' },
  { word: 'HUMBLE', syn: 'Modest', ant: 'Arrogant', note: 'Free from pride or vanity.' },
  { word: 'OBSTINATE', syn: 'Stubborn', ant: 'Flexible', note: 'Refusing to change one’s opinion.' },
  { word: 'TRANQUIL', syn: 'Peaceful', ant: 'Chaotic', note: 'Calm and free from disturbance.' },
  { word: 'ELOQUENT', syn: 'Articulate', ant: 'Inarticulate', note: 'Fluent and persuasive in speaking.' },
  { word: 'FRUGAL', syn: 'Thrifty', ant: 'Extravagant', note: 'Economical with money and resources.' },
  { word: 'MANDATORY', syn: 'Compulsory', ant: 'Optional', note: 'Required by law or rules.' },
  { word: 'TIMID', syn: 'Shy', ant: 'Bold', note: 'Lacking courage or confidence.' },
  { word: 'VIVID', syn: 'Bright & clear', ant: 'Dull', note: 'Producing strong, clear images.' },
  { word: 'AMBIGUOUS', syn: 'Unclear', ant: 'Explicit', note: 'Open to more than one interpretation.' },
  { word: 'CORDIAL', syn: 'Warm & friendly', ant: 'Hostile', note: 'Polite, sincere, and warm.' },
  { word: 'FEEBLE', syn: 'Weak', ant: 'Robust', note: 'Lacking physical strength.' },
  { word: 'HASTY', syn: 'Rushed', ant: 'Deliberate', note: 'Done with excessive speed.' },
  { word: 'LUCID', syn: 'Clear', ant: 'Obscure', note: 'Expressed clearly; easy to understand.' },
  { word: 'NOVICE', syn: 'Beginner', ant: 'Veteran', note: 'New to a field or activity.' },
  { word: 'PROSPEROUS', syn: 'Wealthy', ant: 'Impoverished', note: 'Successful financially.' },
  { word: 'SOLITARY', syn: 'Lonely / Alone', ant: 'Sociable', note: 'Existing alone.' },
  { word: 'VERSATILE', syn: 'Adaptable', ant: 'Limited', note: 'Able to adapt to many functions.' },
  { word: 'ZEAL', syn: 'Enthusiasm', ant: 'Apathy', note: 'Great energy or passion.' },
  { word: 'MITIGATE', syn: 'Lessen', ant: 'Aggravate', note: 'Make less severe or painful.' },
  { word: 'ADEPT', syn: 'Skilled', ant: 'Clumsy', note: 'Very skilled at something.' },
  { word: 'BARREN', syn: 'Infertile', ant: 'Fertile', note: 'Unable to produce vegetation.' },
  { word: 'CONCEAL', syn: 'Hide', ant: 'Reveal', note: 'Keep from being seen or known.' },
  { word: 'DWINDLE', syn: 'Shrink', ant: 'Expand', note: 'Gradually diminish in size or amount.' },
  { word: 'EXPLICIT', syn: 'Direct & clear', ant: 'Vague', note: 'Stated clearly in full detail.' },
  { word: 'FUTILE', syn: 'Useless', ant: 'Effective', note: 'Incapable of producing any useful result.' },
  { word: 'GIGANTIC', syn: 'Enormous', ant: 'Miniature', note: 'Of very great size.' },
];

const IDIOMS = [
  { idiom: 'Once in a blue moon', meaning: 'Very rarely' },
  { idiom: 'Break the ice', meaning: 'Start a friendly conversation' },
  { idiom: 'Burn the midnight oil', meaning: 'Work or study late into the night' },
  { idiom: 'A piece of cake', meaning: 'Something very easy' },
  { idiom: 'Bite the bullet', meaning: 'Face a tough situation bravely' },
  { idiom: 'Beat around the bush', meaning: 'Avoid the main point' },
  { idiom: 'Spill the beans', meaning: 'Reveal a secret accidentally' },
  { idiom: 'Under the weather', meaning: 'Feeling slightly ill' },
  { idiom: 'Hit the nail on the head', meaning: 'Say something exactly right' },
  { idiom: 'Cost an arm and a leg', meaning: 'Be extremely expensive' },
  { idiom: 'A blessing in disguise', meaning: 'Something good that seemed bad at first' },
  { idiom: 'Call it a day', meaning: 'Stop working for the day' },
  { idiom: 'Cry over spilt milk', meaning: 'Regret something that cannot be changed' },
  { idiom: 'Cut corners', meaning: 'Do something cheaply or carelessly' },
  { idiom: 'Face the music', meaning: 'Accept unpleasant consequences' },
  { idiom: 'Let the cat out of the bag', meaning: 'Accidentally expose a secret' },
  { idiom: 'Miss the boat', meaning: 'Miss a great opportunity' },
  { idiom: 'Add fuel to the fire', meaning: 'Make a bad situation worse' },
  { idiom: 'Apple of one’s eye', meaning: 'Someone very dear and cherished' },
  { idiom: 'At the eleventh hour', meaning: 'At the very last moment' },
  { idiom: 'Barking up the wrong tree', meaning: 'Accusing the wrong person or chasing a wrong lead' },
  { idiom: 'Bite off more than you can chew', meaning: 'Take on more than you can handle' },
  { idiom: 'Break a leg', meaning: 'Wish someone good luck' },
  { idiom: 'By hook or by crook', meaning: 'By any means necessary' },
  { idiom: 'Cold feet', meaning: 'Sudden nervousness before a big step' },
  { idiom: 'In hot water', meaning: 'In serious trouble' },
  { idiom: 'Keep an eye on', meaning: 'Watch closely and carefully' },
  { idiom: 'Leave no stone unturned', meaning: 'Try every possible effort' },
  { idiom: 'On cloud nine', meaning: 'Extremely happy' },
  { idiom: 'Read between the lines', meaning: 'Understand the hidden meaning' },
];

const ONE_WORDS = [
  { desc: 'One who loves mankind', word: 'Philanthropist' },
  { desc: 'One who hates mankind', word: 'Misanthrope' },
  { desc: 'One who knows many languages', word: 'Polyglot' },
  { desc: 'One who does not believe in God', word: 'Atheist' },
  { desc: 'One who believes in God', word: 'Theist' },
  { desc: 'One who is unsure whether God exists', word: 'Agnostic' },
  { desc: 'Handwriting that cannot be read', word: 'Illegible' },
  { desc: 'A remedy for all diseases', word: 'Panacea' },
  { desc: 'Fear of closed or small spaces', word: 'Claustrophobia' },
  { desc: 'Fear of high places', word: 'Acrophobia' },
  { desc: 'Fear of water', word: 'Hydrophobia' },
  { desc: 'Fear of foreigners or strangers', word: 'Xenophobia' },
  { desc: 'A person who looks at the bright side of life', word: 'Optimist' },
  { desc: 'A person who looks at the dark side of life', word: 'Pessimist' },
  { desc: 'One who eats only plants/vegetables', word: 'Herbivore' },
  { desc: 'One who eats both plants and meat', word: 'Omnivore' },
  { desc: 'A speech delivered without prior preparation', word: 'Extempore' },
  { desc: 'One who is present everywhere', word: 'Omnipresent' },
  { desc: 'One who knows everything', word: 'Omniscient' },
  { desc: 'One who is all-powerful', word: 'Omnipotent' },
  { desc: 'A life story written by oneself', word: 'Autobiography' },
  { desc: 'A life story written by someone else', word: 'Biography' },
  { desc: 'A person who never drinks alcohol', word: 'Teetotaller' },
  { desc: 'A government ruled by the people', word: 'Democracy' },
  { desc: 'A government ruled by one absolute ruler', word: 'Autocracy' },
  { desc: 'A person who collects stamps', word: 'Philatelist' },
  { desc: 'Something that cannot be erased', word: 'Indelible' },
  { desc: 'Something that cannot be heard', word: 'Inaudible' },
  { desc: 'A place where books are kept', word: 'Library' },
  { desc: 'A person who walks in sleep', word: 'Somnambulist' },
];

const PREPOSITIONS = [
  { pre: 'She is fond', post: 'classical music.', ans: 'of', rule: 'fond OF' },
  { pre: 'He congratulated me', post: 'my success.', ans: 'on', rule: 'congratulate ON' },
  { pre: 'She is senior', post: 'me by two years.', ans: 'to', rule: 'senior/junior/prefer TO' },
  { pre: 'I prefer tea', post: 'coffee.', ans: 'to', rule: 'prefer TO' },
  { pre: 'He is afraid', post: 'stray dogs.', ans: 'of', rule: 'afraid OF' },
  { pre: 'She is very good', post: 'mathematics.', ans: 'at', rule: 'good AT a skill' },
  { pre: 'He abstains', post: 'junk food.', ans: 'from', rule: 'abstain FROM' },
  { pre: 'We must comply', post: 'the exam rules.', ans: 'with', rule: 'comply WITH' },
  { pre: 'You can always rely', post: 'your hard work.', ans: 'on', rule: 'rely ON' },
  { pre: 'The team consists', post: 'eleven players.', ans: 'of', rule: 'consist OF' },
  { pre: 'He has been suffering', post: 'fever since Monday.', ans: 'from', rule: 'suffer FROM' },
  { pre: 'Beware', post: 'pickpockets in the crowd.', ans: 'of', rule: 'beware OF' },
  { pre: 'She insisted', post: 'paying the bill.', ans: 'on', rule: 'insist ON' },
  { pre: 'He was accused', post: 'theft.', ans: 'of', rule: 'accused OF' },
  { pre: 'She is proud', post: 'her progress.', ans: 'of', rule: 'proud OF' },
  { pre: 'He is addicted', post: 'social media.', ans: 'to', rule: 'addicted TO' },
  { pre: 'They arrived', post: 'the station on time.', ans: 'at', rule: 'arrive AT a small place/station' },
  { pre: 'She has been studying', post: 'three hours.', ans: 'for', rule: 'FOR a duration (three hours)' },
  { pre: 'He has lived here', post: '2018.', ans: 'since', rule: 'SINCE a starting point (2018)' },
  { pre: 'The cat jumped', post: 'the table.', ans: 'onto', rule: 'ONTO shows movement to a surface' },
];

const SPELLINGS = [
  { ok: 'Accommodation', bad: ['Accomodation', 'Acommodation', 'Accommadation'], hook: 'Double C, double M!' },
  { ok: 'Separate', bad: ['Seperate', 'Seperete', 'Separete'], hook: 'There is A RAT in sepARATe!' },
  { ok: 'Calendar', bad: ['Calender', 'Calandar', 'Callendar'], hook: 'Ends with -DAR, not -DER.' },
  { ok: 'Committee', bad: ['Comittee', 'Commitee', 'Commettee'], hook: 'Double M, double T, double E!' },
  { ok: 'Embarrass', bad: ['Embarass', 'Embarras', 'Emberrass'], hook: 'Double R, double S!' },
  { ok: 'Guarantee', bad: ['Garantee', 'Guarentee', 'Guarante'], hook: 'G-U-A-R-A-N-T-E-E.' },
  { ok: 'Maintenance', bad: ['Maintainance', 'Maintenence', 'Maintanance'], hook: 'M-A-I-N-T-E-N-A-N-C-E.' },
  { ok: 'Necessary', bad: ['Necesary', 'Neccessary', 'Necassary'], hook: 'One Collar, two Sleeves (1 C, 2 S)!' },
  { ok: 'Occasion', bad: ['Occassion', 'Ocasion', 'Ocassion'], hook: 'Double C, single S!' },
  { ok: 'Privilege', bad: ['Privelege', 'Priviledge', 'Privilage'], hook: 'No "D" in privilege!' },
  { ok: 'Receive', bad: ['Recieve', 'Receve', 'Recive'], hook: 'I before E, except after C!' },
  { ok: 'Recommend', bad: ['Recomend', 'Reccommend', 'Reccomend'], hook: 'Single C, double M!' },
  { ok: 'Schedule', bad: ['Shedule', 'Scadule', 'Scheduel'], hook: 'Starts with S-C-H.' },
  { ok: 'Successful', bad: ['Succesful', 'Successfull', 'Sucessful'], hook: 'Double C, double S, single L!' },
  { ok: 'Tomorrow', bad: ['Tommorow', 'Tomorow', 'Tommorrow'], hook: 'Single M, double R!' },
  { ok: 'Vacuum', bad: ['Vaccum', 'Vacum', 'Vaccuum'], hook: 'Single C, double U!' },
];

const VOICE_PAIRS = [
  { s: 'Riya', v: 'wrote', v3: 'written', obj: 'a letter' },
  { s: 'Amit', v: 'painted', v3: 'painted', obj: 'the wall' },
  { s: 'The chef', v: 'cooked', v3: 'cooked', obj: 'a delicious meal' },
  { s: 'Neha', v: 'solved', v3: 'solved', obj: 'the puzzle' },
  { s: 'The police', v: 'arrested', v3: 'arrested', obj: 'the thief' },
  { s: 'Karan', v: 'kicked', v3: 'kicked', obj: 'the ball' },
  { s: 'The teacher', v: 'praised', v3: 'praised', obj: 'the student' },
  { s: 'Priya', v: 'cleaned', v3: 'cleaned', obj: 'the room' },
  { s: 'The manager', v: 'signed', v3: 'signed', obj: 'the file' },
  { s: 'Ravi', v: 'broke', v3: 'broken', obj: 'the window' },
];

const ENG_FAMILIES: Array<{ topic: string; fn: () => Question }> = [
  {
    topic: 'Synonyms',
    fn: () => {
      const item = pick(VOCAB_SETS);
      const res = buildFour(item.syn, VOCAB_SETS.map((v) => v.syn));
      return {
        id: uid('q-eng-syn'), subject: 'English', topic: 'Synonyms', exam_tag: pick(EXAM_TAGS),
        question_en: `Choose the synonym (closest meaning) of: "${item.word}"`,
        question_hi: `Choose the synonym (closest meaning) of: "${item.word}"`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `Opposite clue: "${item.ant}".`,
        explanation: `${item.word} = ${item.syn} (${item.note}) Antonym: ${item.ant}.`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Antonyms',
    fn: () => {
      const item = pick(VOCAB_SETS);
      const res = buildFour(item.ant, VOCAB_SETS.map((v) => v.ant));
      return {
        id: uid('q-eng-ant'), subject: 'English', topic: 'Antonyms', exam_tag: pick(EXAM_TAGS),
        question_en: `Choose the antonym (opposite meaning) of: "${item.word}"`,
        question_hi: `Choose the antonym (opposite meaning) of: "${item.word}"`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `${item.word} means similar to "${item.syn}".`,
        explanation: `Opposite of ${item.word} (${item.syn}) is ${item.ant}. Meaning: ${item.note}`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Idioms & Phrases',
    fn: () => {
      const item = pick(IDIOMS);
      const rev = Math.random() > 0.6;
      if (rev) {
        const res = buildFour(item.idiom, IDIOMS.map((x) => x.idiom));
        return {
          id: uid('q-eng-idr'), subject: 'English', topic: 'Idioms & Phrases', exam_tag: pick(EXAM_TAGS),
          question_en: `Which idiom means: "${item.meaning}"?`,
          question_hi: `Which idiom means: "${item.meaning}"?`,
          options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
          hint: 'Scan the imagery of each idiom literally!',
          explanation: `"${item.idiom}" means "${item.meaning}".`,
          source: 'endless',
        };
      }
      const res = buildFour(item.meaning, IDIOMS.map((x) => x.meaning));
      return {
        id: uid('q-eng-id'), subject: 'English', topic: 'Idioms & Phrases', exam_tag: pick(EXAM_TAGS),
        question_en: `Choose the correct meaning of the idiom: "${item.idiom}"`,
        question_hi: `Choose the correct meaning of the idiom: "${item.idiom}"`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: 'Avoid literal word-for-word traps!',
        explanation: `"${item.idiom}" = ${item.meaning}.`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'One-Word Substitution',
    fn: () => {
      const item = pick(ONE_WORDS);
      const rev = Math.random() > 0.65;
      if (rev) {
        const res = buildFour(item.desc, ONE_WORDS.map((x) => x.desc));
        return {
          id: uid('q-eng-owr'), subject: 'English', topic: 'One-Word Substitution', exam_tag: pick(EXAM_TAGS),
          question_en: `What is the meaning of the word "${item.word}"?`,
          question_hi: `What is the meaning of the word "${item.word}"?`,
          options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
          hint: 'Break the word into its Latin/Greek root parts!',
          explanation: `${item.word} = ${item.desc}.`,
          source: 'endless',
        };
      }
      const res = buildFour(item.word, ONE_WORDS.map((x) => x.word));
      return {
        id: uid('q-eng-ow'), subject: 'English', topic: 'One-Word Substitution', exam_tag: pick(EXAM_TAGS),
        question_en: `One-word substitution for: "${item.desc}"`,
        question_hi: `One-word substitution for: "${item.desc}"`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `Starts with "${item.word.slice(0, 2)}..."`,
        explanation: `${item.desc} = ${item.word}.`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Prepositions',
    fn: () => {
      const item = pick(PREPOSITIONS);
      const res = buildFour(item.ans, ['of', 'on', 'at', 'to', 'with', 'from', 'for', 'since', 'in', 'onto']);
      return {
        id: uid('q-eng-pr'), subject: 'English', topic: 'Prepositions', exam_tag: pick(EXAM_TAGS),
        question_en: `Fill in the blank: "${item.pre} ___ ${item.post}"`,
        question_hi: `Fill in the blank: "${item.pre} ___ ${item.post}"`,
        options: { en: res.options, hi: res.options }, correct_option: res.correctIndex,
        hint: `Fixed preposition rule check!`,
        explanation: `Correct rule: ${item.rule}. Sentence: "${item.pre} ${item.ans} ${item.post}"`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Spelling',
    fn: () => {
      const item = pick(SPELLINGS);
      const opts = [item.ok, ...item.bad].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-eng-sp'), subject: 'English', topic: 'Spelling', exam_tag: pick(EXAM_TAGS),
        question_en: 'Choose the correctly spelt word:',
        question_hi: 'Choose the correctly spelt word:',
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(item.ok),
        hint: item.hook,
        explanation: `Correct spelling: ${item.ok}. Trick: ${item.hook}`,
        source: 'endless',
      };
    },
  },
  {
    topic: 'Active-Passive Voice',
    fn: () => {
      const item = pick(VOICE_PAIRS);
      const capObj = item.obj.charAt(0).toUpperCase() + item.obj.slice(1);
      const correct = `${capObj} was ${item.v3} by ${item.s}.`;
      const opts = [
        correct,
        `${capObj} is ${item.v3} by ${item.s}.`,
        `${capObj} has been ${item.v3} by ${item.s}.`,
        `${capObj} was being ${item.v3} by ${item.s}.`,
      ].sort(() => Math.random() - 0.5);
      return {
        id: uid('q-eng-vo'), subject: 'English', topic: 'Active-Passive Voice', exam_tag: pick(EXAM_TAGS),
        question_en: `Choose the passive form: "${item.s} ${item.v} ${item.obj}."`,
        question_hi: `Choose the passive form: "${item.s} ${item.v} ${item.obj}."`,
        options: { en: opts, hi: opts }, correct_option: opts.indexOf(correct),
        hint: 'Simple past (V2) converts to "was/were + V3".',
        explanation: `"${item.v}" is Simple Past → "${correct}"`,
        source: 'endless',
      };
    },
  },
];

const ALL_ENG_FAMILIES = [...ENG_FAMILIES, ...EXPANDED_ENG_FAMILIES];

export function generateEnglishQuestion(topics: string[] = []): Question {
  if (topics.length > 0) {
    const lower = topics.map((t) => t.toLowerCase());
    const matched = ALL_ENG_FAMILIES.filter((f) =>
      lower.some((t) => f.topic.toLowerCase().includes(t) || t.includes(f.topic.toLowerCase()))
    );
    if (matched.length > 0) return pick(matched).fn();
  }
  return pick(ALL_ENG_FAMILIES).fn();
}
