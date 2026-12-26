import type { Question, Subject } from '../types';
import { generateGKQuestion } from './gkEngine';
import { generateEnglishQuestion } from './englishEngine';
import { generateHindiQuestion } from './hindiEngine';
import {
  genMathAlgebra,
  genMathTrigonometry,
  genMathGeometry,
  genMathMensuration,
  genMathCompoundInterest,
  genMathDiscount,
  genReasoningClock,
  genReasoningCalendar,
  genReasoningBloodRelations,
  genReasoningSyllogism,
} from './advancedTopicsEngine';

/**
 * Infinite Procedural PYQ Generator for SSC CGL, CHSL, Steno,
 * Allahabad High Court (Group C & D), and DSSSB.
 *
 * Every Maths & Reasoning question is generated mathematically with
 * 100% verified answers, plausible distractors, natural English + Hindi
 * Devanagari text, a 1-line hint, and a crisp 2-line exam shortcut.
 *
 * STRICTLY EXCLUDES Banking / IBPS / SBI style puzzles & lengthy DI sets.
 */

const EXAM_TAGS = ['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C', 'AHC Group D', 'DSSSB'];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildOptions(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = [...new Set([correct, ...distractors])].slice(0, 4);
  while (unique.length < 4) {
    unique.push(`${correct} `);
  }
  // Fisher-Yates shuffle
  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  return { options: unique, correctIndex: unique.indexOf(correct) };
}

function buildNumericOptions(correctNum: number, stepCandidates: number[], suffix = ''): { options: string[]; correctIndex: number } {
  const vals = new Set<number>([correctNum]);
  const shuffledSteps = [...stepCandidates].sort(() => Math.random() - 0.5);
  for (const s of shuffledSteps) {
    if (vals.size >= 4) break;
    if (correctNum + s > 0) vals.add(correctNum + s);
    if (vals.size < 4 && correctNum - s > 0) vals.add(correctNum - s);
  }
  let bump = 1;
  while (vals.size < 4) {
    vals.add(correctNum + bump * 2);
    bump++;
  }
  const arr = [...vals].sort((a, b) => a - b);
  return {
    options: arr.map((v) => `${v}${suffix}`),
    correctIndex: arr.indexOf(correctNum),
  };
}

// =========================================================
// MATHS PROCEDURAL PYQ TEMPLATES (8 infinite families)
// =========================================================

function genMathPercentageConsumption(): Question {
  const cases = [
    { inc: 25, red: 20, frac: '1/4', resFrac: '1/5' },
    { inc: 20, red: 16.67, label: '16⅔%', frac: '1/5', resFrac: '1/6' },
    { inc: 50, red: 33.33, label: '33⅓%', frac: '1/2', resFrac: '1/3' },
    { inc: 100, red: 50, frac: '1/1', resFrac: '1/2' },
    { inc: 10, red: 9.09, label: '9⅟₁₁%', frac: '1/10', resFrac: '1/11' },
  ];
  const item = pick([
    { en: 'sugar', hi: 'चीनी' },
    { en: 'petrol', hi: 'पेट्रोल' },
    { en: 'cooking oil', hi: 'खाद्य तेल' },
    { en: 'rice', hi: 'चावल' },
    { en: 'tea', hi: 'चाय' },
  ]);
  const c = pick(cases);
  const exactLabel = c.label || `${c.red}%`;
  const otherLabels = ['10%', '12½%', '15%', '20%', '25%', '30%', '33⅓%', '40%', '50%', '16⅔%', '9⅟₁₁%'].filter((x) => x !== exactLabel);
  const pickedDistractors = otherLabels.sort(() => Math.random() - 0.5).slice(0, 3);
  const { options, correctIndex } = buildOptions(exactLabel, pickedDistractors);

  return {
    id: uid('q-gen-m-pct'),
    subject: 'Maths',
    topic: 'Percentage',
    exam_tag: pick(EXAM_TAGS),
    question_en: `If the price of ${item.en} increases by ${c.inc}%, by what percentage must consumption be reduced so that expenditure stays unchanged?`,
    question_hi: `यदि ${item.hi} के मूल्य में ${c.inc}% की वृद्धि हो जाए, तो खपत में कितने प्रतिशत की कमी करनी चाहिए ताकि खर्च समान रहे?`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint: `Fraction rule: +${c.frac} increase needs -${c.resFrac} decrease.`,
    explanation: `${c.inc}% = +${c.frac}. Keep spend equal by cutting ${c.resFrac} = ${exactLabel}. Formula: [R/(100+R)]×100.`,
    source: 'endless',
  };
}

function genMathSuccessivePct(): Question {
  const a = pick([10, 20, 25, 30, 40]);
  const b = pick([10, 20, -10, -20, -25]);
  const net = a + b + (a * b) / 100;
  if (!Number.isInteger(net) || net === 0) return genMathPercentageConsumption();

  const dirEn = net > 0 ? 'increase' : 'decrease';
  const dirHi = net > 0 ? 'वृद्धि' : 'कमी';
  const absNet = Math.abs(net);
  const correctEn = `${absNet}% ${dirEn}`;
  const correctHi = `${absNet}% ${dirHi}`;
  const wrongVals = [Math.abs(a + b), absNet + 2, absNet + 5, Math.max(1, absNet - 2), absNet + 4].filter((v) => v !== absNet);
  const distPairs = [...new Set(wrongVals)].slice(0, 3);
  const rawOpts = [
    { en: correctEn, hi: correctHi, ok: true },
    { en: `${absNet}% ${net > 0 ? 'decrease' : 'increase'}`, hi: `${absNet}% ${net > 0 ? 'कमी' : 'वृद्धि'}`, ok: false },
    { en: `${distPairs[0]}% ${dirEn}`, hi: `${distPairs[0]}% ${dirHi}`, ok: false },
    { en: `${distPairs[1]}% ${dirEn}`, hi: `${distPairs[1]}% ${dirHi}`, ok: false },
  ].sort(() => Math.random() - 0.5);

  const bTextEn = b > 0 ? `increased by ${b}%` : `decreased by ${Math.abs(b)}%`;
  const bTextHi = b > 0 ? `${b}% की वृद्धि` : `${Math.abs(b)}% की कमी`;

  return {
    id: uid('q-gen-m-suc'),
    subject: 'Maths',
    topic: 'Percentage',
    exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
    question_en: `A number is first increased by ${a}% and then ${bTextEn}. What is the net percentage change?`,
    question_hi: `किसी संख्या में पहले ${a}% की वृद्धि की जाती है और फिर ${bTextHi} की जाती है। शुद्ध प्रतिशत परिवर्तन क्या होगा?`,
    options: { en: rawOpts.map((o) => o.en), hi: rawOpts.map((o) => o.hi) },
    correct_option: rawOpts.findIndex((o) => o.ok),
    hint: 'Use the classic SSC formula: x + y + (xy)/100.',
    explanation: `Net % = ${a} + (${b}) + (${a}×${b})/100 = ${a + b} + (${(a * b) / 100}) = ${net}% → ${correctEn}.`,
    source: 'endless',
  };
}

function genMathProfitLoss(): Question {
  const cp = pick([200, 250, 400, 500, 600, 800, 1000, 1200, 1500, 2000]);
  const pct = pick([10, 15, 20, 25, 30, 40]);
  const isProfit = Math.random() > 0.35;
  const delta = (cp * pct) / 100;
  const sp = isProfit ? cp + delta : cp - delta;
  const { options, correctIndex } = buildNumericOptions(sp, [delta / 2, pct * 2, 20, 40, 50, 100].map(Math.round));
  const fmtOpts = options.map((v) => `₹${v}`);

  return {
    id: uid('q-gen-m-pl'),
    subject: 'Maths',
    topic: 'Profit & Loss',
    exam_tag: pick(EXAM_TAGS),
    question_en: `An article with cost price ₹${cp} is sold at a ${isProfit ? 'profit' : 'loss'} of ${pct}%. What is the selling price?`,
    question_hi: `₹${cp} क्रय मूल्य वाली एक वस्तु को ${pct}% के ${isProfit ? 'लाभ' : 'हानि'} पर बेचा जाता है। विक्रय मूल्य क्या होगा?`,
    options: { en: fmtOpts, hi: fmtOpts },
    correct_option: correctIndex,
    hint: `Find ${pct}% of ₹${cp} mentally, then ${isProfit ? 'add to' : 'subtract from'} ₹${cp}.`,
    explanation: `${pct}% of ${cp} = ₹${delta}. SP = ${cp} ${isProfit ? '+' : '−'} ${delta} = ₹${sp}.`,
    source: 'endless',
  };
}

function genMathTimeWork(): Question {
  const pairs: [number, number][] = [
    [6, 12], [8, 24], [10, 15], [10, 40], [12, 24], [15, 30], [20, 30],
    [12, 36], [18, 36], [24, 48], [16, 48], [15, 60], [20, 60], [30, 60],
    [12, 60], [9, 18], [21, 42], [18, 9], [30, 20],
  ];
  const [a, b] = pick(pairs);
  const together = (a * b) / (a + b);
  if (!Number.isInteger(together)) {
    // fallback exact pair
    return genMathProfitLoss();
  }
  const { options, correctIndex } = buildNumericOptions(together, [1, 2, 3, 4, 5]);
  return {
    id: uid('q-gen-m-tw'),
    subject: 'Maths',
    topic: 'Time & Work',
    exam_tag: pick(EXAM_TAGS),
    question_en: `A can complete a work in ${a} days and B can complete it in ${b} days. Working together, in how many days will they finish it?`,
    question_hi: `A किसी कार्य को ${a} दिनों में और B उसे ${b} दिनों में पूरा कर सकता है। दोनों मिलकर उसे कितने दिनों में पूरा करेंगे?`,
    options: { en: options.map((o) => `${o} days`), hi: options.map((o) => `${o} दिन`) },
    correct_option: correctIndex,
    hint: `Shortcut: (a × b) ÷ (a + b), or assume total work = LCM(${a}, ${b}).`,
    explanation: `Together = (${a} × ${b}) ÷ (${a} + ${b}) = ${a * b} ÷ ${a + b} = ${together} days.`,
    source: 'endless',
  };
}

function genMathRatioMerge(): Question {
  const a = randInt(1, 5);
  const b1 = randInt(2, 5);
  const b2 = randInt(2, 5);
  const c = randInt(1, 5);
  if (a === b1 || b2 === c) return genMathRatioMerge();
  const rA = a * b2;
  const rB = b1 * b2;
  const rC = b1 * c;
  const g = gcd(gcd(rA, rB), rC);
  const fa = rA / g;
  const fb = rB / g;
  const fc = rC / g;
  const correct = `${fa} : ${fb} : ${fc}`;
  const distractors = [
    `${a * c} : ${fb} : ${fc}`,
    `${fa} : ${b1 + b2} : ${fc}`,
    `${a} : ${fb} : ${fc}`,
    `${fa + 1} : ${fb} : ${fc}`,
    `${fa} : ${fb} : ${fc + 2}`,
  ].filter((d) => d !== correct);
  const { options, correctIndex } = buildOptions(correct, distractors);

  return {
    id: uid('q-gen-m-rat'),
    subject: 'Maths',
    topic: 'Ratio & Proportion',
    exam_tag: pick(EXAM_TAGS),
    question_en: `If A : B = ${a} : ${b1} and B : C = ${b2} : ${c}, then what is A : B : C?`,
    question_hi: `यदि A : B = ${a} : ${b1} और B : C = ${b2} : ${c} हो, तो A : B : C क्या होगा?`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint: `Inverted-N trick: (A×B₂) : (B₁×B₂) : (B₁×C), then simplify.`,
    explanation: `Raw ratio = ${rA} : ${rB} : ${rC}${g > 1 ? ` → divide by ${g}` : ''} = ${correct}.`,
    source: 'endless',
  };
}

function genMathSimpleInterest(): Question {
  const p = pick([1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000]);
  const r = pick([4, 5, 6, 8, 10, 12]);
  const t = pick([2, 3, 4, 5]);
  const si = (p * r * t) / 100;
  const askAmount = Math.random() > 0.6;
  const ans = askAmount ? p + si : si;
  const { options, correctIndex } = buildNumericOptions(ans, [50, 100, 150, 200, Math.round(si / 2)]);
  const fmt = options.map((v) => `₹${v}`);

  return {
    id: uid('q-gen-m-si'),
    subject: 'Maths',
    topic: 'Simple Interest',
    exam_tag: pick(EXAM_TAGS),
    question_en: askAmount
      ? `What total amount will ₹${p} become in ${t} years at ${r}% per annum simple interest?`
      : `What is the simple interest on ₹${p} at ${r}% per annum for ${t} years?`,
    question_hi: askAmount
      ? `₹${p} की राशि ${r}% वार्षिक साधारण ब्याज की दर से ${t} वर्षों में कुल कितनी हो जाएगी?`
      : `₹${p} पर ${r}% वार्षिक दर से ${t} वर्षों का साधारण ब्याज क्या होगा?`,
    options: { en: fmt, hi: fmt },
    correct_option: correctIndex,
    hint: `Total SI% = Rate × Time = ${r * t}%. ${askAmount ? 'Add it to principal.' : 'Apply directly to principal.'}`,
    explanation: `SI = ${r * t}% of ${p} = ₹${si}.${askAmount ? ` Total Amount = ${p} + ${si} = ₹${ans}.` : ''}`,
    source: 'endless',
  };
}

function genMathSpeedDistance(): Question {
  const kmhChoices = [18, 36, 54, 72, 90, 108, 126];
  const speedKmh = pick(kmhChoices);
  const speedMs = (speedKmh * 5) / 18;
  const seconds = pick([5, 8, 10, 12, 15, 20]);
  const askTrainLength = Math.random() > 0.4;

  if (askTrainLength) {
    const length = speedMs * seconds;
    const { options, correctIndex } = buildNumericOptions(length, [10, 20, 25, 40, 50]);
    return {
      id: uid('q-gen-m-spd'),
      subject: 'Maths',
      topic: 'Time, Speed & Distance',
      exam_tag: pick(['SSC CGL', 'SSC CHSL', 'AHC Group C']),
      question_en: `A train running at ${speedKmh} km/h crosses an electric pole in ${seconds} seconds. What is the length of the train?`,
      question_hi: `${speedKmh} किमी/घंटा की चाल से चलती हुई एक रेलगाड़ी एक बिजली के खंभे को ${seconds} सेकंड में पार करती है। रेलगाड़ी की लंबाई क्या है?`,
      options: { en: options.map((o) => `${o} m`), hi: options.map((o) => `${o} मी`) },
      correct_option: correctIndex,
      hint: 'Convert km/h to m/s by multiplying by 5/18, then multiply by time.',
      explanation: `Speed = ${speedKmh} × 5/18 = ${speedMs} m/s. Length = ${speedMs} × ${seconds} = ${length} m.`,
      source: 'endless',
    };
  }

  const { options, correctIndex } = buildNumericOptions(speedMs, [2, 3, 5, 6, 10]);
  return {
    id: uid('q-gen-m-spd'),
    subject: 'Maths',
    topic: 'Time, Speed & Distance',
    exam_tag: pick(EXAM_TAGS),
    question_en: `Convert a speed of ${speedKmh} km/h into m/s.`,
    question_hi: `${speedKmh} किमी/घंटा की चाल को मीटर/सेकंड (m/s) में बदलिए।`,
    options: { en: options.map((o) => `${o} m/s`), hi: options.map((o) => `${o} मी/से`) },
    correct_option: correctIndex,
    hint: 'km/h → m/s: multiply by 5/18!',
    explanation: `${speedKmh} × (5/18) = ${speedMs} m/s. (Reverse trick: m/s → km/h multiplies by 18/5.)`,
    source: 'endless',
  };
}

function genMathAverage(): Question {
  const n = pick([4, 5, 6]);
  const avg = randInt(12, 30);
  const bump = randInt(2, 6);
  const newAvg = avg + bump;
  const newVal = newAvg * (n + 1) - avg * n;
  const { options, correctIndex } = buildNumericOptions(newVal, [2, 3, 4, 5, 6]);

  return {
    id: uid('q-gen-m-avg'),
    subject: 'Maths',
    topic: 'Average',
    exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB', 'AHC Group C']),
    question_en: `The average of ${n} numbers is ${avg}. When a new number is included, the average becomes ${newAvg}. Find the new number.`,
    question_hi: `${n} संख्याओं का औसत ${avg} है। एक नई संख्या शामिल करने पर औसत ${newAvg} हो जाता है। नई संख्या ज्ञात कीजिए।`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint: `Shortcut: Old average + (${n + 1} × increase in average)!`,
    explanation: `New number = ${avg} + (${n + 1} × ${bump}) = ${avg} + ${(n + 1) * bump} = ${newVal}.`,
    source: 'endless',
  };
}

const MATH_GENERATORS = [
  { topic: 'Percentage', fn: genMathPercentageConsumption },
  { topic: 'Percentage', fn: genMathSuccessivePct },
  { topic: 'Profit & Loss', fn: genMathProfitLoss },
  { topic: 'Discount', fn: genMathDiscount },
  { topic: 'Time & Work', fn: genMathTimeWork },
  { topic: 'Ratio & Proportion', fn: genMathRatioMerge },
  { topic: 'Simple Interest', fn: genMathSimpleInterest },
  { topic: 'Compound Interest', fn: genMathCompoundInterest },
  { topic: 'Time, Speed & Distance', fn: genMathSpeedDistance },
  { topic: 'Average', fn: genMathAverage },
  { topic: 'Algebra', fn: genMathAlgebra },
  { topic: 'Trigonometry', fn: genMathTrigonometry },
  { topic: 'Geometry', fn: genMathGeometry },
  { topic: 'Mensuration', fn: genMathMensuration },
];

// =========================================================
// REASONING PROCEDURAL PYQ TEMPLATES (6 infinite families — NO banking puzzles!)
// =========================================================

function genReasoningSeries(): Question {
  const kind = randInt(1, 4);
  let seq: number[] = [];
  let ans = 0;
  let hint = '';
  let explanation = '';

  if (kind === 1) {
    // x2 + k
    const start = randInt(2, 6);
    const k = randInt(1, 3);
    seq = [start];
    for (let i = 0; i < 4; i++) seq.push(seq[i] * 2 + k);
    ans = seq[4];
    hint = 'Try doubling each term and checking the constant added!';
    explanation: `Pattern is ×2 + ${k}: ${seq[3]}×2 + ${k} = ${ans}.`;
  } else if (kind === 2) {
    // Increasing gaps: +d, +2d, +3d, +4d
    const start = randInt(3, 15);
    const d = pick([2, 3, 4, 5]);
    seq = [start];
    for (let i = 1; i <= 4; i++) seq.push(seq[i - 1] + d * i);
    ans = seq[4];
    hint = 'Check the difference between consecutive terms!';
    explanation: `Differences grow by +${d} each time (+${d}, +${2 * d}, +${3 * d}, +${4 * d}) → ${seq[3]} + ${4 * d} = ${ans}.`;
  } else if (kind === 3) {
    // n² + c
    const base = randInt(1, 5);
    const c = pick([-1, 1, 2]);
    seq = [0, 1, 2, 3, 4].map((i) => (base + i) ** 2 + c);
    ans = seq[4];
    hint = `Compare each term with nearby perfect squares (${base}², ${base + 1}², ...).`;
    explanation: `Pattern is n² ${c >= 0 ? '+' : '−'} ${Math.abs(c)}: (${base + 4})² ${c >= 0 ? '+' : '−'} ${Math.abs(c)} = ${ans}.`;
  } else {
    // Geometric x r
    const start = randInt(2, 5);
    const r = pick([2, 3]);
    seq = [start, start * r, start * r ** 2, start * r ** 3, start * r ** 4];
    ans = seq[4];
    hint = 'Each term is a fixed multiple of the previous term!';
    explanation: `Geometric pattern ×${r}: ${seq[3]} × ${r} = ${ans}.`;
  }

  const display = `${seq[0]}, ${seq[1]}, ${seq[2]}, ${seq[3]}, ?`;
  const { options, correctIndex } = buildNumericOptions(ans, [1, 2, 4, 6, 8, 10]);

  return {
    id: uid('q-gen-r-ser'),
    subject: 'Reasoning',
    topic: 'Number Series',
    exam_tag: pick(EXAM_TAGS),
    question_en: `Find the missing number in the series: ${display}`,
    question_hi: `श्रृंखला में लुप्त संख्या ज्ञात कीजिए: ${display}`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint,
    explanation,
    source: 'endless',
  };
}

function genReasoningCoding(): Question {
  const words = ['CAT', 'DOG', 'PEN', 'MAP', 'SUN', 'TOP', 'RED', 'BOX', 'CUP', 'HAT', 'FAN', 'KEY', 'BUS', 'CAR', 'BAT', 'NET', 'INK', 'JOB', 'RUN', 'SIT', 'WIN'];
  const w1 = pick(words);
  let w2 = pick(words);
  while (w2 === w1) w2 = pick(words);
  const shift = pick([1, 2, 3, -1, -2]);
  const enc = (word: string, s: number) =>
    word
      .split('')
      .map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + s + 26) % 26) + 65))
      .join('');

  const exCode = enc(w1, shift);
  const ansCode = enc(w2, shift);
  const distractors = [enc(w2, shift + 1), enc(w2, shift - 1), enc(w2, shift + 2), enc(w2, -shift)].filter((d) => d !== ansCode);
  const { options, correctIndex } = buildOptions(ansCode, distractors);
  const shiftLabel = shift > 0 ? `+${shift}` : `${shift}`;

  return {
    id: uid('q-gen-r-cod'),
    subject: 'Reasoning',
    topic: 'Coding-Decoding',
    exam_tag: pick(EXAM_TAGS),
    question_en: `In a certain code language, ${w1} is written as ${exCode}. How will ${w2} be written in that code?`,
    question_hi: `एक निश्चित कूट भाषा में ${w1} को ${exCode} लिखा जाता है। उसी कूट भाषा में ${w2} को कैसे लिखा जाएगा?`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint: `Check the letter shift from ${w1[0]} → ${exCode[0]}.`,
    explanation: `Every letter shifts by ${shiftLabel} in the alphabet! Applying ${shiftLabel} to ${w2} gives ${ansCode}.`,
    source: 'endless',
  };
}

function genReasoningDirection(): Question {
  const triples: [number, number, number][] = [
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [9, 12, 15],
  ];
  const usePythagoras = Math.random() > 0.45;
  const nameEn = pick(['Ravi', 'Priya', 'Amit', 'Neha', 'Karan', 'Pooja']);
  const nameHiMap: Record<string, string> = { Ravi: 'रवि', Priya: 'प्रिया', Amit: 'अमित', Neha: 'नेहा', Karan: 'करण', Pooja: 'पूजा' };
  const nameHi = nameHiMap[nameEn];

  if (usePythagoras) {
    const [a, b, c] = pick(triples);
    const { options, correctIndex } = buildNumericOptions(c, [1, 2, 3, a + b - c]);
    return {
      id: uid('q-gen-r-dir'),
      subject: 'Reasoning',
      topic: 'Direction Sense',
      exam_tag: pick(EXAM_TAGS),
      question_en: `${nameEn} walks ${a} km North, then turns right and walks ${b} km. How far is ${nameEn} from the starting point (shortest distance)?`,
      question_hi: `${nameHi} ${a} किमी उत्तर चलता/चलती है, फिर दाएँ मुड़कर ${b} किमी चलता/चलती है। प्रारंभिक बिंदु से न्यूनतम दूरी कितनी है?`,
      options: { en: options.map((o) => `${o} km`), hi: options.map((o) => `${o} किमी`) },
      correct_option: correctIndex,
      hint: 'Form a right triangle and use the Pythagorean triple!',
      explanation: `Shortest distance = √(${a}² + ${b}²) = √(${a * a} + ${b * b}) = √${c * c} = ${c} km. (Classic triple: ${a}-${b}-${c}!)`,
      source: 'endless',
    };
  }

  const n = randInt(3, 9);
  const e = randInt(2, 8);
  const { options, correctIndex } = buildNumericOptions(e, [1, 2, 3, n]);
  return {
    id: uid('q-gen-r-dir'),
    subject: 'Reasoning',
    topic: 'Direction Sense',
    exam_tag: pick(EXAM_TAGS),
    question_en: `${nameEn} walks ${n} km North, turns right and walks ${e} km, then turns right again and walks ${n} km. How far is ${nameEn} from the starting point?`,
    question_hi: `${nameHi} ${n} किमी उत्तर चलता/चलती है, दाएँ मुड़कर ${e} किमी चलता/चलती है, और फिर दाएँ मुड़कर ${n} किमी चलता/चलती है। प्रारंभिक बिंदु से दूरी क्या है?`,
    options: { en: options.map((o) => `${o} km`), hi: options.map((o) => `${o} किमी`) },
    correct_option: correctIndex,
    hint: `North ${n} km and South ${n} km cancel each other out!`,
    explanation: `Path: N${n} → E${e} → S${n}. Opposite walks cancel out, leaving exactly ${e} km East of start.`,
    source: 'endless',
  };
}

function genReasoningOddOneOut(): Question {
  const cubes = [8, 27, 64, 125, 216, 343, 512];
  const pureSquares = [49, 81, 100, 121, 144, 169, 196, 225];
  const pickedCubes = [...cubes].sort(() => Math.random() - 0.5).slice(0, 3);
  const odd = pick(pureSquares);
  const all = [...pickedCubes, odd].sort(() => Math.random() - 0.5);

  return {
    id: uid('q-gen-r-odd'),
    subject: 'Reasoning',
    topic: 'Odd One Out',
    exam_tag: pick(EXAM_TAGS),
    question_en: `Pick the odd one out: ${all.join(', ')}`,
    question_hi: `निम्नलिखित में से विषम संख्या चुनिए: ${all.join(', ')}`,
    options: { en: all.map(String), hi: all.map(String) },
    correct_option: all.indexOf(odd),
    hint: 'Compare perfect cubes (n³) vs perfect squares (n²)!',
    explanation: `${pickedCubes.join(', ')} are all perfect cubes, whereas ${odd} = ${Math.round(Math.sqrt(odd))}² is only a square.`,
    source: 'endless',
  };
}

function genReasoningAnalogy(): Question {
  const a = randInt(3, 12);
  let b = randInt(3, 12);
  while (b === a) b = randInt(3, 12);
  const useCube = Math.random() > 0.6;
  const r1 = useCube ? a ** 3 : a ** 2 + a;
  const ans = useCube ? b ** 3 : b ** 2 + b;
  const { options, correctIndex } = buildNumericOptions(ans, [b, 2, 4, 6, 10]);

  return {
    id: uid('q-gen-r-ana'),
    subject: 'Reasoning',
    topic: 'Analogy',
    exam_tag: pick(EXAM_TAGS),
    question_en: `Select the missing number: ${a} : ${r1} :: ${b} : ?`,
    question_hi: `संबंधित संख्या चुनिए: ${a} : ${r1} :: ${b} : ?`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint: useCube ? 'Check the cube of each number (n³)!' : 'Check n² + n (or n × (n+1))!',
    explanation: useCube
      ? `Rule is n³: ${a}³ = ${r1}, so ${b}³ = ${ans}.`
      : `Rule is n × (n+1): ${a}×${a + 1} = ${r1}, so ${b}×${b + 1} = ${ans}.`,
    source: 'endless',
  };
}

function genReasoningLetterSeries(): Question {
  const step = pick([2, 3, 4]);
  const startIdx = randInt(0, 25 - step * 4);
  const letters = [0, 1, 2, 3, 4].map((i) => String.fromCharCode(65 + startIdx + i * step));
  const ansIdx = startIdx + step * 4;
  const ans = letters[4];
  const distractors = [-3, -2, -1, 1, 2, 3]
    .map((offset) => ansIdx + offset)
    .filter((idx) => idx >= 0 && idx <= 25 && idx !== ansIdx)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((idx) => String.fromCharCode(65 + idx));
  const { options, correctIndex } = buildOptions(ans, distractors);

  return {
    id: uid('q-gen-r-let'),
    subject: 'Reasoning',
    topic: 'Number & Letter Series',
    exam_tag: pick(EXAM_TAGS),
    question_en: `Find the next letter in the series: ${letters.slice(0, 4).join(', ')}, ?`,
    question_hi: `श्रृंखला में अगला अक्षर ज्ञात कीजिए: ${letters.slice(0, 4).join(', ')}, ?`,
    options: { en: options, hi: options },
    correct_option: correctIndex,
    hint: `Check the gap between ${letters[0]} and ${letters[1]} in the alphabet.`,
    explanation: `Constant +${step} forward jump each step! ${letters[3]} + ${step} = ${ans}.`,
    source: 'endless',
  };
}

const REASONING_GENERATORS = [
  { topic: 'Number Series', fn: genReasoningSeries },
  { topic: 'Coding-Decoding', fn: genReasoningCoding },
  { topic: 'Direction Sense', fn: genReasoningDirection },
  { topic: 'Odd One Out', fn: genReasoningOddOneOut },
  { topic: 'Analogy', fn: genReasoningAnalogy },
  { topic: 'Number & Letter Series', fn: genReasoningLetterSeries },
  { topic: 'Clock', fn: genReasoningClock },
  { topic: 'Calendar', fn: genReasoningCalendar },
  { topic: 'Blood Relations', fn: genReasoningBloodRelations },
  { topic: 'Syllogism', fn: genReasoningSyllogism },
];

export function generateProceduralQuestion(subject: 'Maths' | 'Reasoning', topics: string[] = []): Question {
  const catalog = subject === 'Maths' ? MATH_GENERATORS : REASONING_GENERATORS;
  if (topics.length > 0) {
    const lower = topics.map((t) => t.toLowerCase());
    const matched = catalog.filter((g) =>
      lower.some((t) => g.topic.toLowerCase().includes(t) || t.includes(g.topic.toLowerCase()))
    );
    if (matched.length > 0) return pick(matched).fn();
  }
  return pick(catalog).fn();
}

export function generateEndlessBatch({
  subjects,
  topics,
  count,
  staticBank,
  seenIds,
}: {
  subjects: Subject[];
  topics: string[];
  count: number;
  staticBank: Question[];
  seenIds: Set<string>;
}): Question[] {
  const targetSubjects: Subject[] =
    subjects.length > 0 ? subjects : ['Maths', 'English', 'GK/GS', 'Reasoning', 'Hindi'];

  const results: Question[] = [];
  const usedInBatch = new Set<string>();
  const topicLower = topics.map((t) => t.toLowerCase());

  for (let i = 0; i < count; i++) {
    const subj = targetSubjects[i % targetSubjects.length];

    if (subj === 'Maths' || subj === 'Reasoning') {
      const q = generateProceduralQuestion(subj, topics);
      results.push(q);
      usedInBatch.add(q.id);
      continue;
    }

    // GK/GS, English, and Hindi:
    // Blend 65% combinatorial fact-graph/template variations (5,000+ each!)
    // + 35% unseen curated PYQs for maximum variety without repeats.
    let pool = staticBank.filter((q) => q.subject === subj && !usedInBatch.has(q.id));
    if (topicLower.length > 0) {
      const matched = pool.filter((q) =>
        topicLower.some((t) => q.topic.toLowerCase().includes(t) || t.includes(q.topic.toLowerCase()))
      );
      if (matched.length > 0) pool = matched;
    }
    const unseen = pool.filter((q) => !seenIds.has(q.id));

    const preferCurated = unseen.length > 0 && Math.random() < 0.35;
    if (preferCurated) {
      const chosen = pick(unseen);
      results.push(chosen);
      usedInBatch.add(chosen.id);
      seenIds.add(chosen.id);
      continue;
    }

    // Generate a fresh non-repeating question from the subject's combinatorial engine!
    let fresh: Question;
    let attempts = 0;
    do {
      fresh =
        subj === 'GK/GS'
          ? generateGKQuestion(topics)
          : subj === 'English'
          ? generateEnglishQuestion(topics)
          : generateHindiQuestion(topics);
      attempts++;
    } while (
      attempts < 6 &&
      (usedInBatch.has(fresh.question_en) || seenIds.has(fresh.question_en))
    );
    results.push(fresh);
    usedInBatch.add(fresh.question_en);
    seenIds.add(fresh.question_en);
  }

  return results;
}
