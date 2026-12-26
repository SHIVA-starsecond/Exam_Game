import type { GoalSubject, RoadmapChapter, RoadmapTask, StudyRoadmap } from '../types';

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDaysKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function daysBetweenInclusive(startKey: string, endKey: string): number {
  const [y1, m1, d1] = startKey.split('-').map(Number);
  const [y2, m2, d2] = endKey.split('-').map(Number);
  const ms1 = Date.UTC(y1, m1 - 1, d1);
  const ms2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((ms2 - ms1) / 86400000) + 1);
}

export function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function toReadableTitle(text: string): string {
  // Only convert ALL-CAPS English headings to crisp Title Case; leave Hindi Devanagari & mixed-case untouched
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 4 && letters === letters.toUpperCase()) {
    const minor = new Set(['and', 'or', 'of', 'the', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from']);
    return text
      .toLowerCase()
      .split(' ')
      .map((w, i) => (i > 0 && minor.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
  }
  return text;
}

function isLikelyGarbage(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 4) return true;
  // Count readable letters (English + Hindi Devanagari) vs junk symbols/digits
  const alpha = (trimmed.match(/[A-Za-z\u0900-\u097F]/g) || []).length;
  const digits = (trimmed.match(/\d/g) || []).length;
  const junk = (trimmed.match(/[[\]{}|\\~^`_=+*<>]/g) || []).length;

  if (alpha < 3) return true;
  if (junk >= 2) return true;
  if (digits > alpha * 0.85) return true;

  const words = trimmed.split(/\s+/).filter(Boolean);

  // Reject OCR digit-letter mashed tokens like "B60", "S770", "A91agriculture", "50ci0", "7175"
  const mashedTokens = words.filter(
    (w) => /[A-Za-z]/.test(w) && /\d/.test(w) && !/^\d+(st|nd|rd|th|s)$/i.test(w) && !/^(G20|G7|CO2|O2|B12|NH\d+)$/i.test(w)
  );
  if (mashedTokens.length >= 2) return true;
  if (mashedTokens.length >= 1 && words.length <= 2) return true;

  // Reject short 2-3 word random fragments with no real vowel-bearing word >= 4 chars (e.g. "Ts Sore SB")
  const hasRealWord = words.some((w) => {
    const clean = w.replace(/[^A-Za-z\u0900-\u097F]/g, '');
    if (/[\u0900-\u097F]{2,}/.test(clean)) return true; // Hindi word
    return clean.length >= 4 && /[aeiouy]/i.test(clean);
  });
  if (!hasRealWord) return true;

  // Reject OCR soup like "Ts Sore SB Fd edged ater 6 od ub rd me oi" (many 1-2 char fragments)
  if (words.length >= 3) {
    const tinyWords = words.filter(
      (w) => w.length <= 2 && !/^(of|in|to|on|at|by|or|is|vs|की|का|के|से|में|पर|और|एवं)$/i.test(w)
    ).length;
    if (tinyWords / words.length > 0.4) return true;
    // Also reject lines ending with a trail of stray uppercase/short OCR fragments (e.g. "Ts Sore SB")
    if (words.length <= 3 && tinyWords >= 1 && words.every((w) => w.length <= 4)) return true;
  }

  return false;
}

/**
 * Smartly parses OCR text (from English or Hindi book index photos)
 * into clean, readable chapters with optional page-count weights.
 * Splits accidentally merged multi-column bars (`|`) and drops OCR noise lines.
 */
export function parseIndexText(rawText: string): RoadmapChapter[] {
  // Split on newlines AND vertical column dividers (`|`, `||`, even when touching text like `|g`)
  const lines = rawText
    .split(/\r?\n|\s*\|+\s*/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3);

  const ignorePatterns = [
    /^(contents|table of contents|index|syllabus|chapter|unit|page|pages|sr\.?\s*no|s\.?\s*no|विषय[\s-]*सूची|अनुक्रमणिका|अध्याय|पृष्ठ|क्र\.?\s*सं)\b[:.\s-]*$/i,
    /^[-=*]{2,}\s*(page|p\.?|पृष्ठ)\s*\d*[-=*.\s]*$/i,
    /^\d+$/,
    /^[\W_]+$/,
  ];

  const parsed: RoadmapChapter[] = [];
  const seen = new Set<string>();

  for (const rawLine of lines) {
    if (ignorePatterns.some((re) => re.test(rawLine))) continue;

    // Reject severely corrupted raw segments (e.g. "[02 [] vanrmiongd") BEFORE stripping brackets
    const rawJunk = (rawLine.match(/[[\]{}\\~^`_=+*<>]/g) || []).length;
    if (rawJunk >= 2) continue;

    // Extract page range like "12-28", "12–28", space-separated "150 151", or trailing page number
    let pages: number | undefined;
    const rangeMatch = rawLine.match(/(\d{1,4})\s*[-–—]+\s*(\d{1,4})\s*\.?$/);
    const pairMatch = rawLine.match(/\s+(\d{1,4})\s+(\d{1,4})\s*\.?$/);
    const singlePageMatch = rawLine.match(/\.{2,}\s*\d{1,4}\s*\.?$|\s+\d{1,4}\s*\.?$/);

    let cleaned = rawLine;
    if (rangeMatch) {
      const p1 = Number(rangeMatch[1]);
      const p2 = Number(rangeMatch[2]);
      if (p2 >= p1 && p2 - p1 <= 150) {
        pages = Math.max(1, p2 - p1 + 1);
      }
      cleaned = rawLine.slice(0, rangeMatch.index).trim();
    } else if (pairMatch) {
      const p1 = Number(pairMatch[1]);
      const p2 = Number(pairMatch[2]);
      if (p2 >= p1 && p2 - p1 <= 150) {
        pages = Math.max(1, p2 - p1 + 1);
      }
      cleaned = rawLine.slice(0, pairMatch.index).trim();
    } else if (singlePageMatch) {
      cleaned = rawLine.slice(0, singlePageMatch.index).trim();
    }

    // Strip leading numbering & stray brackets/bars left by OCR
    cleaned = cleaned
      .replace(/^[\s[\]|•*—–\-_=:]+/, '')
      .replace(/^(chapter|ch\.?|unit|module|lesson|अध्याय)\s*\d+[a-z]?[:.)\s-]*/i, '')
      .replace(/^\d{1,2}\s*[.):\-–—]\s*/, '')
      .replace(/^\d{1,2}\s+(?=[A-Z\u0900-\u097F])/, '') // e.g. "4 INDIAN NATIONAL CONGRESS" or "6 GANDHIAN ERA"
      .replace(/^[gG]\s+(?=[A-Z]{3,})/, '') // OCR misreading separator bullet as leading "g "
      .replace(/[._·•…]{2,}/g, ' ')
      .replace(/[[\]|\\]+/g, ' ')
      .replace(/\s+\d{4,}\s*$/g, '') // strip concatenated page numbers like "173175"
      .replace(/[.,;:\-]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length < 3 || cleaned.length > 85) continue;
    if (isLikelyGarbage(cleaned)) continue;

    cleaned = toReadableTitle(cleaned);

    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    parsed.push({
      id: uid('ch'),
      title: cleaned,
      pages,
    });
  }

  return parsed;
}

/**
 * Core takeUforward/Zenkai-style scheduler:
 * Distributes chapters proportionally by page weight across target days,
 * splits large chapters cleanly into Part 1/2/..., and inserts milestone Revision days.
 */
export function buildRoadmapSchedule({
  subject,
  bookTitle,
  hoursPerDay,
  totalDays,
  startDate,
  chapters,
}: {
  subject: GoalSubject;
  bookTitle: string;
  hoursPerDay: number;
  totalDays: number;
  startDate: string;
  chapters: RoadmapChapter[];
}): StudyRoadmap {
  const safeDays = Math.max(2, Math.min(365, Math.round(totalDays)));
  const dailyMinutes = Math.max(20, Math.round(hoursPerDay * 60));
  const endDate = addDaysKey(startDate, safeDays - 1);

  const revisionDayOffsets = new Set<number>();
  if (safeDays >= 7) {
    revisionDayOffsets.add(safeDays - 1);
  }
  if (safeDays >= 14) {
    for (let d = 6; d < safeDays - 2; d += 7) {
      revisionDayOffsets.add(d);
    }
  }

  const studyDayOffsets: number[] = [];
  for (let d = 0; d < safeDays; d++) {
    if (!revisionDayOffsets.has(d)) studyDayOffsets.push(d);
  }
  if (studyDayOffsets.length === 0) studyDayOffsets.push(0);

  const totalStudyMinutes = studyDayOffsets.length * dailyMinutes;

  const hasAnyPages = chapters.some((c) => typeof c.pages === 'number' && c.pages > 0);
  const avgPages = hasAnyPages
    ? Math.max(
        1,
        chapters.reduce((s, c) => s + (c.pages || 0), 0) /
          Math.max(1, chapters.filter((c) => c.pages).length)
      )
    : 1;

  const weights = chapters.map((c) => (hasAnyPages ? c.pages || avgPages : 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  interface Slice {
    chapterId: string;
    title: string;
    minutes: number;
  }
  const slices: Slice[] = [];
  chapters.forEach((ch, idx) => {
    const chMinutes = Math.max(20, Math.round((weights[idx] / totalWeight) * totalStudyMinutes));
    const parts = Math.max(1, Math.ceil(chMinutes / dailyMinutes));
    const perPart = Math.round(chMinutes / parts);
    for (let p = 1; p <= parts; p++) {
      slices.push({
        chapterId: ch.id,
        title: parts > 1 ? `${ch.title} (Part ${p}/${parts})` : ch.title,
        minutes: perPart,
      });
    }
  });

  const tasks: RoadmapTask[] = [];
  let sliceIdx = 0;
  for (let i = 0; i < studyDayOffsets.length; i++) {
    const dayDate = addDaysKey(startDate, studyDayOffsets[i]);
    const remainingDays = studyDayOffsets.length - i;
    const remainingSlices = slices.length - sliceIdx;
    if (remainingSlices <= 0) break;

    const targetToday = Math.max(1, Math.ceil(remainingSlices / remainingDays));
    let usedMin = 0;
    let added = 0;

    while (sliceIdx < slices.length && (added < targetToday || (remainingDays === 1 && sliceIdx < slices.length))) {
      const sl = slices[sliceIdx];
      if (added > 0 && remainingDays > 1 && usedMin + sl.minutes > dailyMinutes * 1.25) break;
      tasks.push({
        id: uid('rt'),
        date: dayDate,
        title: sl.title,
        chapterId: sl.chapterId,
        minutes: sl.minutes,
        kind: 'study',
        completed: false,
      });
      usedMin += sl.minutes;
      added += 1;
      sliceIdx += 1;
    }
  }

  const sortedRev = [...revisionDayOffsets].sort((a, b) => a - b);
  sortedRev.forEach((offset, idx) => {
    const isFinal = idx === sortedRev.length - 1;
    tasks.push({
      id: uid('rt'),
      date: addDaysKey(startDate, offset),
      title: isFinal
        ? `Final Full Revision & Mock Test (${subject})`
        : `Weekly Revision & Weak Spots Check (${subject})`,
      chapterId: 'revision',
      minutes: dailyMinutes,
      kind: 'revision',
      completed: false,
    });
  });

  tasks.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.kind === b.kind ? 0 : a.kind === 'revision' ? 1 : -1)
  );

  return {
    id: uid('rm'),
    subject,
    bookTitle: bookTitle.trim() || `${subject} Complete Plan`,
    hoursPerDay,
    totalDays: safeDays,
    startDate,
    endDate,
    chapters,
    tasks,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function rebalanceRoadmap(
  roadmap: StudyRoadmap,
  todayKey: string,
  mode: 'keep_deadline' | 'extend_deadline' = 'keep_deadline'
): { updated: StudyRoadmap; movedCount: number } {
  const completedTasks = roadmap.tasks.filter((t) => t.completed);
  const unfinishedTasks = roadmap.tasks
    .filter((t) => !t.completed)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.kind === b.kind ? 0 : a.kind === 'revision' ? 1 : -1)
    );

  const movedCount = unfinishedTasks.filter((t) => t.date < todayKey).length;
  if (unfinishedTasks.length === 0) {
    return { updated: roadmap, movedCount: 0 };
  }

  const dailyMinutes = Math.max(20, Math.round(roadmap.hoursPerDay * 60));
  let newEndDate = roadmap.endDate;

  let availableDays: number;
  if (mode === 'extend_deadline' || roadmap.endDate < todayKey) {
    const totalPendingMin = unfinishedTasks.reduce((sum, t) => sum + t.minutes, 0);
    const neededByPace = Math.max(1, Math.ceil(totalPendingMin / dailyMinutes));
    const currentRemaining = roadmap.endDate >= todayKey ? daysBetweenInclusive(todayKey, roadmap.endDate) : 1;
    availableDays = mode === 'extend_deadline' ? Math.max(neededByPace, currentRemaining) : Math.max(1, neededByPace);
    newEndDate = addDaysKey(todayKey, availableDays - 1);
  } else {
    availableDays = daysBetweenInclusive(todayKey, roadmap.endDate);
  }

  const studyPending = unfinishedTasks.filter((t) => t.kind === 'study');
  const revPending = unfinishedTasks.filter((t) => t.kind === 'revision');
  const ordered = [...studyPending, ...revPending];

  const redistributed: RoadmapTask[] = [];
  let idx = 0;
  for (let d = 0; d < availableDays; d++) {
    const targetDate = addDaysKey(todayKey, d);
    const remDays = availableDays - d;
    const remTasks = ordered.length - idx;
    if (remTasks <= 0) break;

    const perDay = Math.max(1, Math.ceil(remTasks / remDays));
    for (let k = 0; k < perDay && idx < ordered.length; k++) {
      redistributed.push({
        ...ordered[idx],
        date: targetDate,
      });
      idx += 1;
    }
  }

  const merged = [...completedTasks, ...redistributed].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.kind === b.kind ? 0 : a.kind === 'revision' ? 1 : -1)
  );

  return {
    movedCount,
    updated: {
      ...roadmap,
      endDate: newEndDate,
      totalDays: daysBetweenInclusive(roadmap.startDate, newEndDate),
      tasks: merged,
      updatedAt: new Date().toISOString(),
    },
  };
}
