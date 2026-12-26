import type { Question } from '../types';

const EXAM_TAGS = ['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C', 'AHC Group D', 'DSSSB'];
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min: number, max: number): number => Math.floor(Math.random() * (max - min + 1)) + min;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function buildOptions(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = [...new Set([correct, ...distractors.filter((d) => d !== correct)])].slice(0, 4);
  const fallbacks = ['None of these', 'Cannot be determined', '0', '1'];
  for (const fb of fallbacks) {
    if (unique.length >= 4) break;
    if (!unique.includes(fb)) unique.push(fb);
  }
  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  return { options: unique, correctIndex: unique.indexOf(correct) };
}

function buildNumericOptions(correctNum: number, steps: number[], suffix = ''): { options: string[]; correctIndex: number } {
  const vals = new Set<number>([correctNum]);
  const shuffled = [...steps].sort(() => Math.random() - 0.5);
  for (const s of shuffled) {
    if (vals.size >= 4) break;
    if (correctNum + s > 0) vals.add(correctNum + s);
    if (vals.size < 4 && correctNum - s > 0) vals.add(correctNum - s);
  }
  let bump = 1;
  while (vals.size < 4) {
    vals.add(correctNum + bump);
    bump++;
  }
  const sorted = [...vals].sort((a, b) => a - b);
  return { options: sorted.map((v) => `${v}${suffix}`), correctIndex: sorted.indexOf(correctNum) };
}

// =========================================================
// NEW MATHS TOPICS (6 verified infinite families)
// =========================================================

export function genMathAlgebra(): Question {
  const mode = pick(['sqPlus', 'sqMinus', 'cubePlus']);
  const k = mode === 'cubePlus' ? randInt(3, 6) : randInt(3, 12);

  if (mode === 'sqPlus') {
    const ans = k * k - 2;
    const { options, correctIndex } = buildNumericOptions(ans, [2, 4, 1, 6]);
    return {
      id: uid('q-gen-m-alg'), subject: 'Maths', topic: 'Algebra', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
      question_en: `If x + 1/x = ${k}, what is the value of x² + 1/x²?`,
      question_hi: `यदि x + 1/x = ${k} हो, तो x² + 1/x² का मान क्या होगा?`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: 'Shortcut: if x + 1/x = k, then x² + 1/x² = k² − 2.',
      explanation: `x² + 1/x² = ${k}² − 2 = ${k * k} − 2 = ${ans}. (Top SSC CGL identity!)`,
      source: 'endless',
    };
  }

  if (mode === 'sqMinus') {
    const ans = k * k + 2;
    const { options, correctIndex } = buildNumericOptions(ans, [2, 4, 1, 6]);
    return {
      id: uid('q-gen-m-alg'), subject: 'Maths', topic: 'Algebra', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
      question_en: `If x − 1/x = ${k}, what is the value of x² + 1/x²?`,
      question_hi: `यदि x − 1/x = ${k} हो, तो x² + 1/x² का मान क्या होगा?`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: 'Shortcut: if x − 1/x = k, then x² + 1/x² = k² + 2.',
      explanation: `x² + 1/x² = ${k}² + 2 = ${k * k} + 2 = ${ans}. (Notice +2 when given minus!)`,
      source: 'endless',
    };
  }

  const ans = k * k * k - 3 * k;
  const { options, correctIndex } = buildNumericOptions(ans, [3, 6, k, 9, 12]);
  return {
    id: uid('q-gen-m-alg'), subject: 'Maths', topic: 'Algebra', exam_tag: pick(['SSC CGL', 'SSC CHSL']),
    question_en: `If x + 1/x = ${k}, what is the value of x³ + 1/x³?`,
    question_hi: `यदि x + 1/x = ${k} हो, तो x³ + 1/x³ का मान क्या होगा?`,
    options: { en: options, hi: options }, correct_option: correctIndex,
    hint: 'Shortcut: if x + 1/x = k, then x³ + 1/x³ = k³ − 3k.',
    explanation: `x³ + 1/x³ = ${k}³ − 3(${k}) = ${k * k * k} − ${3 * k} = ${ans}.`,
    source: 'endless',
  };
}

export function genMathTrigonometry(): Question {
  const verified = [
    { expr: 'sin 30° + cos 60°', ans: '1', dist: ['0', '1/2', '2', '√3'], trick: 'sin 30° = 1/2 and cos 60° = 1/2 → 1/2 + 1/2 = 1.' },
    { expr: 'tan 45° + cot 45°', ans: '2', dist: ['0', '1', '√2', '3'], trick: 'tan 45° = 1 and cot 45° = 1 → 1 + 1 = 2.' },
    { expr: 'sec² 45° − tan² 45°', ans: '1', dist: ['0', '2', '1/2', '√2'], trick: 'Standard identity: sec²θ − tan²θ = 1 for all θ!' },
    { expr: 'sin² 30° + cos² 30°', ans: '1', dist: ['0', '1/2', '√3/2', '2'], trick: 'Pythagorean identity: sin²θ + cos²θ = 1 always!' },
    { expr: 'cosec² 60° − cot² 60°', ans: '1', dist: ['0', '2', '3', '1/3'], trick: 'Standard identity: cosec²θ − cot²θ = 1 always!' },
    { expr: 'tan² 45° + sec² 60°', ans: '5', dist: ['3', '4', '6', '2'], trick: 'tan 45° = 1 (sq = 1), sec 60° = 2 (sq = 4) → 1 + 4 = 5.' },
    { expr: '2 sin 30° + cos 0°', ans: '2', dist: ['0', '1', '3', '√3'], trick: '2(1/2) + 1 = 1 + 1 = 2.' },
    { expr: 'sin 60° × cos 30° + cos 60° × sin 30°', ans: '1', dist: ['0', '1/2', '√3/2', '2'], trick: 'sin(A + B) = sin(60° + 30°) = sin 90° = 1!' },
    { expr: 'tan 30° × tan 60°', ans: '1', dist: ['0', '√3', '1/√3', '2'], trick: 'Complementary identity: tan A × tan(90° − A) = 1!' },
    { expr: 'sin 90° + cos 0° + tan 45°', ans: '3', dist: ['1', '2', '0', '4'], trick: '1 + 1 + 1 = 3.' },
    { expr: '4 sin² 30° + 3 tan² 45°', ans: '4', dist: ['2', '3', '5', '6'], trick: '4(1/4) + 3(1) = 1 + 3 = 4.' },
    { expr: 'sec 60° + cosec 30°', ans: '4', dist: ['2', '3', '1', '√2'], trick: 'sec 60° = 2 and cosec 30° = 2 → 2 + 2 = 4.' },
  ];
  const item = pick(verified);
  const { options, correctIndex } = buildOptions(item.ans, item.dist);

  return {
    id: uid('q-gen-m-trig'), subject: 'Maths', topic: 'Trigonometry', exam_tag: pick(['SSC CGL', 'SSC CHSL']),
    question_en: `Find the exact value of: ${item.expr}`,
    question_hi: `${item.expr} का मान ज्ञात कीजिए।`,
    options: { en: options, hi: options }, correct_option: correctIndex,
    hint: 'Substitute standard values for 0°, 30°, 45°, 60°, 90° or use an identity!',
    explanation: item.trick,
    source: 'endless',
  };
}

export function genMathGeometry(): Question {
  const kind = pick(['extPoly', 'intPoly', 'sumPoly', 'triAngle']);

  if (kind === 'extPoly') {
    const n = pick([3, 4, 5, 6, 8, 9, 10, 12, 15, 18]);
    const ans = 360 / n;
    const { options, correctIndex } = buildNumericOptions(ans, [6, 10, 12, 15, 20], '°');
    return {
      id: uid('q-gen-m-geo'), subject: 'Maths', topic: 'Geometry', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
      question_en: `What is the measure of each exterior angle of a regular ${n}-sided polygon?`,
      question_hi: `एक सम ${n}-भुज (regular polygon) के प्रत्येक बाह्य कोण का मान क्या होगा?`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: 'Sum of all exterior angles of ANY convex polygon is 360°.',
      explanation: `Exterior angle = 360° ÷ n = 360° ÷ ${n} = ${ans}°.`,
      source: 'endless',
    };
  }

  if (kind === 'intPoly') {
    const n = pick([4, 5, 6, 8, 9, 10, 12]);
    const ext = 360 / n;
    const ans = 180 - ext;
    const { options, correctIndex } = buildNumericOptions(ans, [6, 10, 12, 15, 18], '°');
    return {
      id: uid('q-gen-m-geo'), subject: 'Maths', topic: 'Geometry', exam_tag: pick(['SSC CGL', 'SSC CHSL']),
      question_en: `What is each interior angle of a regular ${n}-sided polygon?`,
      question_hi: `एक सम ${n}-भुज के प्रत्येक अंतः कोण का मान कितना होता है?`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: 'Fastest trick: find exterior = 360°/n, then subtract from 180°!',
      explanation: `Exterior = 360°/${n} = ${ext}° → Interior = 180° − ${ext}° = ${ans}°.`,
      source: 'endless',
    };
  }

  if (kind === 'sumPoly') {
    const n = pick([4, 5, 6, 7, 8, 9, 10]);
    const ans = (n - 2) * 180;
    const { options, correctIndex } = buildNumericOptions(ans, [90, 180, 360], '°');
    return {
      id: uid('q-gen-m-geo'), subject: 'Maths', topic: 'Geometry', exam_tag: pick(EXAM_TAGS),
      question_en: `What is the sum of all interior angles of a ${n}-sided polygon?`,
      question_hi: `एक ${n}-भुज के सभी अंतः कोणों का योग कितना होता है?`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: 'Use the formula: (n − 2) × 180°.',
      explanation: `Sum = (${n} − 2) × 180° = ${n - 2} × 180° = ${ans}°.`,
      source: 'endless',
    };
  }

  const a = randInt(35, 75);
  const b = randInt(35, 75);
  const ans = 180 - a - b;
  const { options, correctIndex } = buildNumericOptions(ans, [5, 10, 15, 20], '°');
  return {
    id: uid('q-gen-m-geo'), subject: 'Maths', topic: 'Geometry', exam_tag: pick(EXAM_TAGS),
    question_en: `In a triangle, two angles measure ${a}° and ${b}°. What is the third angle?`,
    question_hi: `एक त्रिभुज के दो कोण ${a}° और ${b}° हैं। तीसरे कोण का मान क्या होगा?`,
    options: { en: options, hi: options }, correct_option: correctIndex,
    hint: 'Sum of all three angles of a triangle is 180°.',
    explanation: `Third angle = 180° − (${a}° + ${b}°) = 180° − ${a + b}° = ${ans}°.`,
    source: 'endless',
  };
}

export function genMathMensuration(): Question {
  const kind = pick(['circleArea', 'circleCirc', 'rectArea', 'cubeVol']);

  if (kind === 'circleArea') {
    const r = pick([7, 14, 21]);
    const ans = (22 * r * r) / 7;
    const { options, correctIndex } = buildNumericOptions(ans, [22, 44, 77, 154], ' cm²');
    return {
      id: uid('q-gen-m-men'), subject: 'Maths', topic: 'Mensuration', exam_tag: pick(EXAM_TAGS),
      question_en: `Find the area of a circle of radius ${r} cm (take π = 22/7).`,
      question_hi: `${r} सेमी त्रिज्या वाले वृत्त का क्षेत्रफल ज्ञात कीजिए (π = 22/7 लें)।`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: `Memorize r=7 → Area=154 cm². For r=7k, Area = 154 × k²!`,
      explanation: `Area = (22/7) × ${r} × ${r} = ${ans} cm².`,
      source: 'endless',
    };
  }

  if (kind === 'circleCirc') {
    const r = pick([7, 14, 21, 28, 35]);
    const ans = (2 * 22 * r) / 7;
    const { options, correctIndex } = buildNumericOptions(ans, [11, 22, 44], ' cm');
    return {
      id: uid('q-gen-m-men'), subject: 'Maths', topic: 'Mensuration', exam_tag: pick(EXAM_TAGS),
      question_en: `Find the circumference of a circle of radius ${r} cm (take π = 22/7).`,
      question_hi: `${r} सेमी त्रिज्या वाले वृत्त की परिधि ज्ञात कीजिए (π = 22/7 लें)।`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: `Use 2πr; quick SSC table: r=7 → C=44 cm, so r=7k → C=44k!`,
      explanation: `Circumference = 2 × (22/7) × ${r} = ${ans} cm.`,
      source: 'endless',
    };
  }

  if (kind === 'cubeVol') {
    const side = pick([3, 4, 5, 6, 7, 8, 9, 10]);
    const askTsa = Math.random() > 0.5;
    if (askTsa) {
      const ans = 6 * side * side;
      const { options, correctIndex } = buildNumericOptions(ans, [6, 12, side * side, 24], ' cm²');
      return {
        id: uid('q-gen-m-men'), subject: 'Maths', topic: 'Mensuration', exam_tag: pick(EXAM_TAGS),
        question_en: `What is the total surface area of a cube with edge ${side} cm?`,
        question_hi: `${side} सेमी भुजा वाले घन का कुल पृष्ठीय क्षेत्रफल क्या होगा?`,
        options: { en: options, hi: options }, correct_option: correctIndex,
        hint: 'A cube has 6 equal square faces → 6a².',
        explanation: `TSA = 6 × ${side}² = 6 × ${side * side} = ${ans} cm².`,
        source: 'endless',
      };
    }
    const ans = side * side * side;
    const { options, correctIndex } = buildNumericOptions(ans, [side * side, 10, 20, 25], ' cm³');
    return {
      id: uid('q-gen-m-men'), subject: 'Maths', topic: 'Mensuration', exam_tag: pick(EXAM_TAGS),
      question_en: `What is the volume of a cube with edge ${side} cm?`,
      question_hi: `${side} सेमी भुजा वाले घन का आयतन क्या होगा?`,
      options: { en: options, hi: options }, correct_option: correctIndex,
      hint: 'Volume of cube = a³.',
      explanation: `Volume = ${side}³ = ${ans} cm³.`,
      source: 'endless',
    };
  }

  const l = randInt(8, 20);
  const b = randInt(5, 14);
  const ans = 2 * (l + b);
  const { options, correctIndex } = buildNumericOptions(ans, [2, 4, 6, 8], ' m');
  return {
    id: uid('q-gen-m-men'), subject: 'Maths', topic: 'Mensuration', exam_tag: pick(EXAM_TAGS),
    question_en: `Find the perimeter of a rectangle of length ${l} m and breadth ${b} m.`,
    question_hi: `${l} मी लंबाई और ${b} मी चौड़ाई वाले आयत का परिमाप ज्ञात कीजिए।`,
    options: { en: options, hi: options }, correct_option: correctIndex,
    hint: 'Perimeter = 2 × (Length + Breadth).',
    explanation: `Perimeter = 2 × (${l} + ${b}) = 2 × ${l + b} = ${ans} m.`,
    source: 'endless',
  };
}

export function genMathCompoundInterest(): Question {
  const cases = [
    { p: 1000, r: 10 }, { p: 2000, r: 10 }, { p: 5000, r: 10 }, { p: 10000, r: 10 },
    { p: 2500, r: 20 }, { p: 5000, r: 20 }, { p: 1000, r: 20 },
    { p: 4000, r: 5 }, { p: 8000, r: 5 }, { p: 10000, r: 5 },
  ];
  const { p, r } = pick(cases);
  const askDiff = Math.random() > 0.45;

  if (askDiff) {
    const diff = (p * r * r) / 10000;
    const { options, correctIndex } = buildNumericOptions(diff, [5, 10, 20, 25, 50]);
    return {
      id: uid('q-gen-m-ci'), subject: 'Maths', topic: 'Compound Interest', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
      question_en: `What is the difference between Compound Interest and Simple Interest on ₹${p} at ${r}% p.a. for 2 years?`,
      question_hi: `₹${p} पर ${r}% वार्षिक दर से 2 वर्षों के चक्रवृद्धि ब्याज और साधारण ब्याज का अंतर क्या होगा?`,
      options: { en: options.map((o) => `₹${o}`), hi: options.map((o) => `₹${o}`) }, correct_option: correctIndex,
      hint: '2-year golden SSC formula: CI − SI = P × (R/100)²!',
      explanation: `CI − SI = ${p} × (${r}/100)² = ₹${diff}.`,
      source: 'endless',
    };
  }

  const effPct = 2 * r + (r * r) / 100;
  const ci = Math.round((p * effPct) / 100);
  const { options, correctIndex } = buildNumericOptions(ci, [10, 20, 50, 100, Math.round(ci / 10)]);
  return {
    id: uid('q-gen-m-ci'), subject: 'Maths', topic: 'Compound Interest', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'AHC Group C']),
    question_en: `Find the Compound Interest on ₹${p} at ${r}% per annum for 2 years (compounded annually).`,
    question_hi: `₹${p} पर ${r}% वार्षिक दर से 2 वर्षों का चक्रवृद्धि ब्याज ज्ञात कीजिए।`,
    options: { en: options.map((o) => `₹${o}`), hi: options.map((o) => `₹${o}`) }, correct_option: correctIndex,
    hint: `Effective 2-year rate = 2R + R²/100 = ${effPct}%!`,
    explanation: `Effective CI% = ${effPct}% → ${effPct}% of ₹${p} = ₹${ci}.`,
    source: 'endless',
  };
}

export function genMathDiscount(): Question {
  const pairs: [number, number][] = [
    [10, 10], [20, 10], [20, 20], [30, 10], [30, 20], [25, 20], [40, 10], [40, 25], [50, 20], [20, 5],
  ];
  const [a, b] = pick(pairs);
  const eq = a + b - (a * b) / 100;
  const { options, correctIndex } = buildNumericOptions(eq, [2, 3, 4, 5, Math.abs(a + b - eq)], '%');

  return {
    id: uid('q-gen-m-dis'), subject: 'Maths', topic: 'Discount', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB', 'AHC Group C']),
    question_en: `Two successive discounts of ${a}% and ${b}% are equivalent to a single discount of:`,
    question_hi: `${a}% और ${b}% की दो क्रमिक छूट किस एकल छूट के बराबर होंगी?`,
    options: { en: options, hi: options }, correct_option: correctIndex,
    hint: 'Formula: Equivalent discount = a + b − (ab/100).',
    explanation: `${a} + ${b} − (${a}×${b})/100 = ${a + b} − ${(a * b) / 100} = ${eq}%.`,
    source: 'endless',
  };
}

// =========================================================
// NEW REASONING TOPICS (4 verified infinite families — NO banking puzzles!)
// =========================================================

export function genReasoningClock(): Question {
  const h = randInt(1, 11);
  const m = pick([0, 10, 20, 30, 40, 50]);
  const raw = Math.abs(30 * h - 5.5 * m);
  const ans = Math.min(raw, 360 - raw);
  const ansStr = Number.isInteger(ans) ? `${ans}°` : `${ans.toFixed(1)}°`;
  const distractors = [ans + 15, ans + 30, Math.max(5, ans - 15), Math.max(10, ans - 10)]
    .filter((v) => v !== ans && v <= 180)
    .map((v) => (Number.isInteger(v) ? `${v}°` : `${v.toFixed(1)}°`));
  const { options, correctIndex } = buildOptions(ansStr, distractors);
  const mm = String(m).padStart(2, '0');

  return {
    id: uid('q-gen-r-clk'), subject: 'Reasoning', topic: 'Clock', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB', 'AHC Group C']),
    question_en: `What is the smaller angle between the hour hand and the minute hand at ${h}:${mm}?`,
    question_hi: `${h}:${mm} बजे घड़ी की घंटे और मिनट की सुइयों के बीच छोटा कोण कितना होगा?`,
    options: { en: options, hi: options }, correct_option: correctIndex,
    hint: 'Classic clock formula: |30H − 5.5M| (subtract from 360° if >180°).',
    explanation: `|30(${h}) − 5.5(${m})| = |${30 * h} − ${5.5 * m}| = ${raw}°${raw > 180 ? ` → smaller = 360° − ${raw}° = ${ansStr}` : ` = ${ansStr}`}.`,
    source: 'endless',
  };
}

export function genReasoningCalendar(): Question {
  const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const daysHi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  const startIdx = randInt(0, 6);
  const offset = pick([15, 22, 25, 30, 38, 45, 50, 61, 72, 100]);
  const odd = offset % 7;
  const endIdx = (startIdx + odd) % 7;

  const wrongIdxs = [0, 1, 2, 3, 4, 5, 6].filter((i) => i !== endIdx).sort(() => Math.random() - 0.5).slice(0, 3);
  const combined = [endIdx, ...wrongIdxs].sort(() => Math.random() - 0.5);

  return {
    id: uid('q-gen-r-cal'), subject: 'Reasoning', topic: 'Calendar', exam_tag: pick(EXAM_TAGS),
    question_en: `If today is ${daysEn[startIdx]}, what day of the week will it be after ${offset} days?`,
    question_hi: `यदि आज ${daysHi[startIdx]} है, तो ${offset} दिनों के बाद सप्ताह का कौन सा दिन होगा?`,
    options: { en: combined.map((i) => daysEn[i]), hi: combined.map((i) => daysHi[i]) },
    correct_option: combined.indexOf(endIdx),
    hint: `Find odd days: divide ${offset} by 7 and add the remainder to ${daysEn[startIdx]}.`,
    explanation: `${offset} ÷ 7 leaves remainder ${odd}. ${daysEn[startIdx]} + ${odd} days = ${daysEn[endIdx]} (${daysHi[endIdx]}).`,
    source: 'endless',
  };
}

export function genReasoningBloodRelations(): Question {
  const cases = [
    {
      en: "Pointing to a boy, Meena said, 'He is the only son of my father's only son.' How is the boy related to Meena?",
      hi: "एक लड़के की ओर इशारा करते हुए मीना ने कहा, 'वह मेरे पिता के इकलौते बेटे का इकलौता बेटा है।' लड़का मीना से किस प्रकार संबंधित है?",
      ansEn: 'Nephew', ansHi: 'भतीजा',
      optsEn: ['Son', 'Brother', 'Nephew', 'Cousin'], optsHi: ['पुत्र', 'भाई', 'भतीजा', 'चचेरा भाई'],
      hint: "Meena's father's only son = Meena's brother!",
      exp: "Brother's only son = Nephew (भतीजा).",
    },
    {
      en: "Pointing to a woman, Ravi said, 'Her mother is the only daughter of my mother.' How is Ravi related to that woman?",
      hi: "एक महिला की ओर इशारा करते हुए रवि ने कहा, 'उसकी माँ मेरी माँ की इकलौती बेटी है।' रवि उस महिला से किस प्रकार संबंधित है?",
      ansEn: 'Maternal Uncle', ansHi: 'मामा',
      optsEn: ['Father', 'Brother', 'Maternal Uncle', 'Grandfather'], optsHi: ['पिता', 'भाई', 'मामा', 'दादा'],
      hint: "Ravi's mother's only daughter = Ravi's sister!",
      exp: "The woman's mother is Ravi's sister → Ravi is her Maternal Uncle (मामा).",
    },
    {
      en: 'A is the brother of B. B is the sister of C. C is the father of D. How is A related to D?',
      hi: 'A, B का भाई है। B, C की बहन है। C, D का पिता है। A का D से क्या संबंध है?',
      ansEn: 'Uncle', ansHi: 'चाचा',
      optsEn: ['Father', 'Uncle', 'Brother', 'Grandfather'], optsHi: ['पिता', 'चाचा', 'भाई', 'दादा'],
      hint: 'A, B, and C are siblings, and C is D’s father!',
      exp: "A is the brother of D's father (C) → A is D's Uncle (चाचा).",
    },
    {
      en: 'P is the mother of Q. Q is the brother of R. R is the daughter of S. How is S related to P?',
      hi: 'P, Q की माँ है। Q, R का भाई है। R, S की बेटी है। S का P से क्या संबंध है?',
      ansEn: 'Husband', ansHi: 'पति',
      optsEn: ['Brother', 'Father', 'Husband', 'Son'], optsHi: ['भाई', 'पिता', 'पति', 'पुत्र'],
      hint: 'Q and R are siblings; P is mother and S is the other parent.',
      exp: 'Since P is the mother of Q & R and S is their father, S is P’s Husband (पति).',
    },
    {
      en: "Pointing to a photograph, Neha said, 'He is the son of the only sister of my father.' How is he related to Neha?",
      hi: "एक तस्वीर की ओर इशारा करते हुए नेहा ने कहा, 'वह मेरे पिता की इकलौती बहन का बेटा है।' वह नेहा से किस प्रकार संबंधित है?",
      ansEn: 'Cousin', ansHi: 'फुफेरा भाई (कज़िन)',
      optsEn: ['Brother', 'Uncle', 'Nephew', 'Cousin'], optsHi: ['भाई', 'चाचा', 'भतीजा', 'फुफेरा भाई (कज़िन)'],
      hint: "Father's sister = Aunt (Bua)!",
      exp: "Son of Aunt (Bua) = Cousin (फुफेरा भाई).",
    },
  ];
  const c = pick(cases);
  const idxOrder = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const enOpts = idxOrder.map((i) => c.optsEn[i]);
  const hiOpts = idxOrder.map((i) => c.optsHi[i]);

  return {
    id: uid('q-gen-r-br'), subject: 'Reasoning', topic: 'Blood Relations', exam_tag: pick(EXAM_TAGS),
    question_en: c.en, question_hi: c.hi,
    options: { en: enOpts, hi: hiOpts }, correct_option: enOpts.indexOf(c.ansEn),
    hint: c.hint, explanation: c.exp, source: 'endless',
  };
}

export function genReasoningSyllogism(): Question {
  const triples = [
    { a: 'roses', aHi: 'गुलाब', b: 'flowers', bHi: 'फूल', c: 'plants', cHi: 'पौधे' },
    { a: 'pens', aHi: 'पेन', b: 'books', bHi: 'किताबें', c: 'items', cHi: 'वस्तुएँ' },
    { a: 'apples', aHi: 'सेब', b: 'fruits', bHi: 'फल', c: 'foods', cHi: 'खाद्य पदार्थ' },
    { a: 'sparrows', aHi: 'गौरैया', b: 'birds', bHi: 'पक्षी', c: 'animals', cHi: 'जीव' },
    { a: 'cars', aHi: 'कारें', b: 'vehicles', bHi: 'वाहन', c: 'machines', cHi: 'मशीनें' },
  ];
  const t = pick(triples);
  const pattern = pick(['allAll', 'allNo']);

  if (pattern === 'allAll') {
    const optsEn = ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither follows'];
    const optsHi = ['केवल I सही है', 'केवल II सही है', 'दोनों I और II सही हैं', 'कोई भी सही नहीं है'];
    return {
      id: uid('q-gen-r-syl'), subject: 'Reasoning', topic: 'Syllogism', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
      question_en: `Statements: All ${t.a} are ${t.b}. All ${t.b} are ${t.c}.\nConclusions: (I) All ${t.a} are ${t.c}. (II) Some ${t.c} are ${t.a}.`,
      question_hi: `कथन: सभी ${t.aHi} ${t.bHi} हैं। सभी ${t.bHi} ${t.cHi} हैं।\nनिष्कर्ष: (I) सभी ${t.aHi} ${t.cHi} हैं। (II) कुछ ${t.cHi} ${t.aHi} हैं।`,
      options: { en: optsEn, hi: optsHi }, correct_option: 2,
      hint: `Draw Venn circles: ${t.a} inside ${t.b} inside ${t.c}.`,
      explanation: `Since ${t.a} ⊂ ${t.b} ⊂ ${t.c}, BOTH "All ${t.a} are ${t.c}" and "Some ${t.c} are ${t.a}" definitely follow!`,
      source: 'endless',
    };
  }

  const optsEn = ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither follows'];
  const optsHi = ['केवल I सही है', 'केवल II सही है', 'दोनों I और II सही हैं', 'कोई भी सही नहीं है'];
  return {
    id: uid('q-gen-r-syl'), subject: 'Reasoning', topic: 'Syllogism', exam_tag: pick(['SSC CGL', 'SSC CHSL', 'DSSSB']),
    question_en: `Statements: All ${t.a} are ${t.b}. No ${t.b} is ${t.c}.\nConclusions: (I) No ${t.a} is ${t.c}. (II) Some ${t.a} are ${t.c}.`,
    question_hi: `कथन: सभी ${t.aHi} ${t.bHi} हैं। कोई ${t.bHi} ${t.cHi} नहीं है।\nनिष्कर्ष: (I) कोई ${t.aHi} ${t.cHi} नहीं है। (II) कुछ ${t.aHi} ${t.cHi} हैं।`,
    options: { en: optsEn, hi: optsHi }, correct_option: 0,
    hint: `Since ${t.a} is completely inside ${t.b}, and ${t.b} cannot touch ${t.c}...`,
    explanation: `Because ${t.a} ⊂ ${t.b} and ${t.b} ∩ ${t.c} = ∅, "No ${t.a} is ${t.c}" (Conclusion I) definitely follows!`,
    source: 'endless',
  };
}
