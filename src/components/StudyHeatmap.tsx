import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Flame, Trophy } from 'lucide-react';
import type { ColorMode, DailyActivityEntry } from '../types';

interface StudyHeatmapProps {
  dailyActivity: Record<string, DailyActivityEntry>;
  dailyStreak: number;
  colorMode: ColorMode;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadable(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${d} ${MONTH_NAMES[(m || 1) - 1]} ${y}`;
}

function getLevel(score: number): 0 | 1 | 2 | 3 | 4 {
  if (score <= 0) return 0;
  if (score < 10) return 1;
  if (score < 20) return 2;
  if (score < 35) return 3;
  return 4;
}

function getContributionScore(entry: DailyActivityEntry): number {
  return (entry.questions || 0) + (entry.tasks || 0) * 5;
}

const DARK_COLORS = ['#22252b', '#0e4429', '#006d32', '#26a641', '#39d353'];
const LIGHT_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];

interface CellData {
  key: string;
  date: Date;
  inRange: boolean;
  entry: DailyActivityEntry;
  level: 0 | 1 | 2 | 3 | 4;
}

export function StudyHeatmap({ dailyActivity, dailyStreak, colorMode }: StudyHeatmapProps) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<'last' | number>('last');
  const [selectedDay, setSelectedDay] = useState<CellData | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const palette = colorMode === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear - 1]);
    for (const k of Object.keys(dailyActivity)) {
      const y = Number(k.slice(0, 4));
      if (y > 2020) years.add(y);
    }
    return [...years].sort((a, b) => b - a);
  }, [currentYear, dailyActivity]);

  const { weeks, monthLabels, totalQuestions, totalTasks, activeDays, bestStreak } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let rangeStart: Date;
    let rangeEnd: Date;

    if (selectedYear === 'last') {
      rangeEnd = new Date(today);
      rangeStart = new Date(today);
      rangeStart.setDate(rangeStart.getDate() - 364);
    } else {
      rangeStart = new Date(selectedYear, 0, 1);
      rangeEnd = new Date(selectedYear, 11, 31);
    }

    // Align grid start to Sunday (row 0 = Sun ... row 6 = Sat, matching GitHub)
    const gridStart = new Date(rangeStart);
    gridStart.setDate(gridStart.getDate() - gridStart.getDay());

    const gridEnd = new Date(rangeEnd);
    gridEnd.setDate(gridEnd.getDate() + (6 - gridEnd.getDay()));

    const builtWeeks: CellData[][] = [];
    const labels: { col: number; text: string }[] = [];
    let lastMonth = -1;
    let cursor = new Date(gridStart);
    let col = 0;

    let qTotal = 0;
    let tTotal = 0;
    let daysCount = 0;

    while (cursor <= gridEnd) {
      const week: CellData[] = [];
      let monthForCol = -1;

      for (let row = 0; row < 7; row++) {
        const d = new Date(cursor);
        const key = toDateKey(d);
        const inRange = d >= rangeStart && d <= rangeEnd;
        const entry = dailyActivity[key] || { questions: 0, sessions: 0, xp: 0, tasks: 0 };
        const score = getContributionScore(entry);
        const level = inRange ? getLevel(score) : 0;

        if (inRange) {
          qTotal += entry.questions;
          tTotal += entry.tasks || 0;
          if (score > 0) daysCount += 1;
          if (row === 0 || (d.getDate() === 1 && monthForCol === -1)) {
            monthForCol = d.getMonth();
          }
        }

        week.push({ key, date: d, inRange, entry, level });
        cursor.setDate(cursor.getDate() + 1);
      }

      if (monthForCol !== -1 && monthForCol !== lastMonth) {
        labels.push({ col, text: MONTH_NAMES[monthForCol] });
        lastMonth = monthForCol;
      }

      builtWeeks.push(week);
      col += 1;
    }

    // Compute longest streak across all recorded activity (questions OR completed goals)
    const activeKeys = Object.entries(dailyActivity)
      .filter(([, v]) => getContributionScore(v) > 0)
      .map(([k]) => k)
      .sort();
    let maxRun = 0;
    let run = 0;
    let prevMs: number | null = null;
    for (const k of activeKeys) {
      const [yy, mm, dd] = k.split('-').map(Number);
      const ms = Date.UTC(yy, mm - 1, dd);
      if (prevMs !== null && ms - prevMs === 86400000) run += 1;
      else run = 1;
      if (run > maxRun) maxRun = run;
      prevMs = ms;
    }

    return {
      weeks: builtWeeks,
      monthLabels: labels,
      totalQuestions: qTotal,
      totalTasks: tTotal,
      activeDays: daysCount,
      bestStreak: Math.max(maxRun, dailyStreak),
    };
  }, [dailyActivity, dailyStreak, selectedYear]);

  // Auto-scroll to most recent month on small screens
  useEffect(() => {
    if (scrollRef.current && selectedYear === 'last') {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [selectedYear, weeks.length]);

  const todayKey = toDateKey(new Date());

  return (
    <div className="surface-card p-4 md:p-5 space-y-3.5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4" style={{ color: 'var(--mint)' }} />
            <h2 className="font-display font-bold text-sm md:text-base tabular-nums">
              {totalQuestions.toLocaleString()} questions
              {totalTasks > 0 ? ` · ${totalTasks} task${totalTasks > 1 ? 's' : ''}` : ''}{' '}
              <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                {selectedYear === 'last' ? 'in the last year' : `in ${selectedYear}`}
              </span>
            </h2>
          </div>
          <div className="flex items-center flex-wrap gap-3 text-[11px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            <span className="flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" style={{ color: 'var(--amber)' }} />
              Current: <strong style={{ color: 'var(--text)' }}>{dailyStreak}d</strong>
            </span>
            <span className="flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--mint)' }} />
              Best: <strong style={{ color: 'var(--text)' }}>{bestStreak}d</strong>
            </span>
            <span>
              Active days: <strong style={{ color: 'var(--text)' }}>{activeDays}</strong>
            </span>
          </div>
        </div>

        {/* Year selector pills (like GitHub right rail) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedYear('last')}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition border"
            style={{
              background: selectedYear === 'last' ? 'var(--primary)' : 'transparent',
              borderColor: selectedYear === 'last' ? 'var(--primary)' : 'var(--border)',
              color: selectedYear === 'last' ? '#fff' : 'var(--text-muted)',
            }}
          >
            1Y
          </button>
          {availableYears.slice(0, 2).map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold tabular-nums transition border"
              style={{
                background: selectedYear === yr ? 'var(--primary)' : 'transparent',
                borderColor: selectedYear === yr ? 'var(--primary)' : 'var(--border)',
                color: selectedYear === yr ? '#fff' : 'var(--text-muted)',
              }}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Heatmap Matrix */}
      <div
        className="rounded-xl p-3 md:p-4 border"
        style={{
          background: 'color-mix(in srgb, var(--surface-2) 55%, var(--bg))',
          borderColor: 'var(--border)',
        }}
      >
        <div ref={scrollRef} className="overflow-x-auto no-scrollbar pb-1">
          <div className="inline-flex gap-2 min-w-max">
            {/* Weekday labels (Mon, Wed, Fri) */}
            <div className="flex flex-col justify-between pt-[18px] pb-[2px] text-[10px] font-medium pr-1 shrink-0" style={{ color: 'var(--text-muted)' }}>
              <span className="h-[11px] leading-[11px] opacity-0">Sun</span>
              <span className="h-[11px] leading-[11px]">Mon</span>
              <span className="h-[11px] leading-[11px] opacity-0">Tue</span>
              <span className="h-[11px] leading-[11px]">Wed</span>
              <span className="h-[11px] leading-[11px] opacity-0">Thu</span>
              <span className="h-[11px] leading-[11px]">Fri</span>
              <span className="h-[11px] leading-[11px] opacity-0">Sat</span>
            </div>

            {/* Columns */}
            <div className="space-y-1">
              {/* Month header aligned over columns */}
              <div className="relative h-[14px] text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {monthLabels.map((m) => (
                  <span
                    key={`${m.col}-${m.text}`}
                    className="absolute top-0 whitespace-nowrap"
                    style={{ left: `${m.col * 14}px` }}
                  >
                    {m.text}
                  </span>
                ))}
              </div>

              {/* 53 week columns × 7 day tiles */}
              <div className="flex gap-[3px]">
                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-[3px]">
                    {week.map((cell) => {
                      const isToday = cell.key === todayKey;
                      const isSelected = selectedDay?.key === cell.key;
                      return (
                        <button
                          key={cell.key}
                          type="button"
                          onMouseEnter={() => cell.inRange && setSelectedDay(cell)}
                          onClick={() => cell.inRange && setSelectedDay(cell)}
                          title={
                            cell.inRange
                              ? `${formatReadable(cell.key)}: ${cell.entry.tasks || 0} task(s), ${cell.entry.questions} Qs`
                              : ''
                          }
                          className="w-[11px] h-[11px] rounded-[2px] transition-transform hover:scale-125 focus:outline-none"
                          style={{
                            background: cell.inRange ? palette[cell.level] : 'transparent',
                            outline: isSelected
                              ? '1.5px solid var(--text)'
                              : isToday && cell.inRange
                              ? '1px solid var(--primary)'
                              : 'none',
                            outlineOffset: '1px',
                            cursor: cell.inRange ? 'pointer' : 'default',
                          }}
                          aria-label={
                            cell.inRange
                              ? `${formatReadable(cell.key)}: ${cell.entry.questions} questions`
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer: Active hover/tap readout + Less/More legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 mt-2 border-t text-[11px]" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
          <div className="min-h-[16px] tabular-nums">
            {selectedDay ? (
              <span>
                <strong style={{ color: 'var(--text)' }}>{formatReadable(selectedDay.key)}</strong>
                {' · '}
                {getContributionScore(selectedDay.entry) > 0
                  ? [
                      selectedDay.entry.tasks ? `${selectedDay.entry.tasks} task${selectedDay.entry.tasks > 1 ? 's' : ''} done` : null,
                      selectedDay.entry.questions ? `${selectedDay.entry.questions} Qs` : null,
                      selectedDay.entry.sessions ? `${selectedDay.entry.sessions} round${selectedDay.entry.sessions > 1 ? 's' : ''}` : null,
                      selectedDay.entry.xp ? `+${selectedDay.entry.xp} XP` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : 'No activity logged'}
              </span>
            ) : (
              <span>Completing daily goals & quizzes turns today’s square greener. Hover or tap any box!</span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="mr-0.5">Less</span>
            {palette.map((hex) => (
              <span
                key={hex}
                className="w-[11px] h-[11px] rounded-[2px]"
                style={{ background: hex }}
              />
            ))}
            <span className="ml-0.5">More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
