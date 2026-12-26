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

/**
 * Smartly parses messy OCR text (from English or Hindi book index photos)
 * into clean, structured chapters with optional page-count weights.
 */
export function parseIndexText(rawText: string): RoadmapChapter[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3);

  const ignorePatterns = [
    /^(contents|table of contents|index|syllabus|chapter|unit|page|pages|sr\.?\s*no|s\.?\s*no|विषय[\s-]*सूची|अनुक्रमणिका|अध्याय|पृष्ठ|क्र\.?\s*सं)\b[:.\s-]*$/i,
    /^\d+$/,
    /^[\W_]+$/,
  ];

  const parsed: RoadmapChapter[] = [];
  const seen = new Set<string>();

  for (const rawLine of lines) {
    if (ignorePatterns.some((re) => re.test(rawLine))) continue;

    // Extract page range like "12-28", "12 - 28", "12–28" or trailing page number
    let pages: number | undefined;
    const rangeMatch = rawLine.match(/(\d{1,4})\s*[-–—to]+\s*(\d{1,4})\s*$/i);
    const singlePageMatch = rawLine.match(/\.{2,}\s*(\d{1,4})\s*$|\s+(\d{1,4})\s*$/);

    let cleaned = rawLine;
    if (rangeMatch) {
      const p1 = Number(rangeMatch[1]);
      const p2 = Number(rangeMatch[2]);
      if (p2 >= p1 && p2 - p1 <= 150) {
        pages = Math.max(1, p2 - p1 + 1);
      }
      cleaned = rawLine.slice(0, rangeMatch.index).trim();
    } else if (singlePageMatch) {
      cleaned = rawLine.slice(0, singlePageMatch.index).trim();
    }

    // Strip leading numbering like "1.", "02)", "Ch 3:", "Unit IV -"
    cleaned = cleaned
      .replace(/^(chapter|ch\.?|unit|module|lesson|अध्याय)\s*\d+[a-z]?[:.)\s-]*/i, '')
      .replace(/^\d{1,2}\s*[.):\-–—]\s*/, '')
      .replace(/[._·•…]{2,}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length < 3 || cleaned.length > 90) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    parsed.push({
      id: uid('ch'),
      title: cleaned,
      pages,
    });
  }

  // Fallback page estimates from consecutive starting page numbers when single pages exist
  if (parsed.length > 1 && parsed.every((c) => !c.pages)) {
    const startPages: (number | null)[] = lines
      .map((l) => {
        const m = l.match(/(\d{1,4})\s*$/);
        return m ? Number(m[1]) : null;
      })
      .filter((v): v is number => v !== null && v > 0 && v < 2000);
    if (startPages.length === parsed.length) {
      for (let i = 0; i < parsed.length - 1; i++) {
        const diff = startPages[i + 1]! - startPages[i]!;
        if (diff >= 1 && diff <= 120) parsed[i].pages = diff;
      }
    }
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

  // Reserve final day (and every ~7th day on plans >= 14 days) for Revision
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

  // Assign weights based on page count if present, else equal weight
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

  // Build weighted slice queue (splits very large chapters into multi-day parts)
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

  // Pack slices cleanly across study days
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
      // Prevent heavily overloading an earlier day if plenty of days remain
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

  // Insert milestone revision & final catch-up review days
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

  tasks.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === 'revision' ? 1 : -1));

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

/**
 * Automatically adjusts missed/unfinished past tasks forward from `todayKey`!
 * - mode = 'keep_deadline': squeezes remaining tasks into [today ... endDate] (never misses target date!)
 * - mode = 'extend_deadline': keeps original daily pace and extends endDate cleanly!
 */
export function rebalanceRoadmap(
  roadmap: StudyRoadmap,
  todayKey: string,
  mode: 'keep_deadline' | 'extend_deadline' = 'keep_deadline'
): { updated: StudyRoadmap; movedCount: number } {
  const completedTasks = roadmap.tasks.filter((t) => t.completed);
  const unfinishedTasks = roadmap.tasks
    .filter((t) => !t.completed)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.kind === 'revision' ? 1 : -1));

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

  // Keep study tasks before final revision task if present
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
    (a, b) => a.date.localeCompare(b.date) || (a.kind === 'revision' ? 1 : -1)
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
