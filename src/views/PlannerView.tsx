import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { sfx } from '../lib/sound';
import { StudyHeatmap } from '../components/StudyHeatmap';
import { BookRoadmapSection } from '../components/BookRoadmapSection';
import type { BootstrapData, DailyGoal, GoalSubject } from '../types';

interface PlannerViewProps {
  data: BootstrapData;
  onRefresh: () => Promise<void>;
  onToast: (text: string, tone?: 'good' | 'warm' | 'info') => void;
}

const GOAL_SUBJECTS: GoalSubject[] = ['General', 'Maths', 'English', 'GK/GS', 'Reasoning', 'Hindi'];

const QUICK_TEMPLATES: { title: string; subject: GoalSubject }[] = [
  { title: 'Solve 20 Maths PYQs', subject: 'Maths' },
  { title: 'Revise 15 idioms / vocab', subject: 'English' },
  { title: 'Read 30 min Current Affairs', subject: 'GK/GS' },
  { title: 'Practice Clock / Series (15 Qs)', subject: 'Reasoning' },
  { title: 'Revise संधि / समास / मुहावरे', subject: 'Hindi' },
  { title: 'Clear Mistake Revenge List', subject: 'General' },
];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

function formatDateLabel(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Today';
  if (dateKey === addDays(todayKey, -1)) return 'Yesterday';
  if (dateKey === addDays(todayKey, 1)) return 'Tomorrow';
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function PlannerView({ data, onRefresh, onToast }: PlannerViewProps) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [plannerTab, setPlannerTab] = useState<'daily' | 'roadmap'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<GoalSubject>('General');
  const [adding, setAdding] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [carrying, setCarrying] = useState(false);

  const allGoals: DailyGoal[] = data.goals || [];
  const dayGoals = useMemo(
    () => allGoals.filter((g) => g.date === selectedDate),
    [allGoals, selectedDate]
  );

  const completedGoals = dayGoals.filter((g) => g.completed);
  const pendingGoals = dayGoals.filter((g) => !g.completed);
  const completionPct = dayGoals.length > 0 ? Math.round((completedGoals.length / dayGoals.length) * 100) : 0;

  const isEvening = new Date().getHours() >= 18;
  const suggestReview =
    (selectedDate === todayKey && isEvening && dayGoals.length > 0) ||
    (selectedDate === addDays(todayKey, -1) && pendingGoals.length > 0);

  const moveTargetDate = selectedDate < todayKey ? todayKey : addDays(selectedDate, 1);
  const moveTargetLabel = formatDateLabel(moveTargetDate, todayKey);

  const handleAdd = async (goalTitle: string, goalSubject: GoalSubject = subject) => {
    const clean = goalTitle.trim();
    if (!clean) {
      onToast('Write a small daily goal first!', 'warm');
      return;
    }
    setAdding(true);
    try {
      await api.addGoal({ title: clean, subject: goalSubject, date: selectedDate });
      setTitle('');
      sfx.tap();
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (goal: DailyGoal) => {
    try {
      const res = await api.toggleGoal(goal.id);
      if (res.goal.completed) {
        sfx.correct(2);
        const remainingNow = pendingGoals.filter((g) => g.id !== goal.id).length;
        if (remainingNow === 0 && dayGoals.length > 0) {
          sfx.victory();
          confetti({ particleCount: 75, spread: 70, origin: { y: 0.65 } });
          onToast('All daily goals done! +10 Coins · Heatmap updated!', 'good');
        } else {
          onToast('Goal completed! +10 Coins · Today’s green square grew!', 'good');
        }
      } else {
        sfx.tap();
      }
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteGoal(id);
      await onRefresh();
      onToast('Goal removed', 'info');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleCarryOver = async () => {
    if (pendingGoals.length === 0) return;
    setCarrying(true);
    try {
      const moved = await api.carryOverGoals(selectedDate, moveTargetDate);
      sfx.coin();
      await onRefresh();
      onToast(
        moved > 0
          ? `Moved ${moved} unfinished goal${moved > 1 ? 's' : ''} to ${moveTargetLabel}!`
          : `All leftover goals are already on ${moveTargetLabel}.`,
        'good'
      );
      setReviewOpen(false);
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setCarrying(false);
    }
  };

  const reviewMessage =
    dayGoals.length === 0
      ? 'No goals were added for this day.'
      : completionPct === 100
      ? 'Clean sweep! Every single target completed today.'
      : completionPct >= 60
      ? `Solid day — ${completedGoals.length} of ${dayGoals.length} done! Just ${pendingGoals.length} easy win${pendingGoals.length > 1 ? 's' : ''} left.`
      : `${completedGoals.length} done, ${pendingGoals.length} left. No guilt — carry the rest forward and keep moving!`;

  return (
    <div className="space-y-4 pb-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-0.5">
        <div>
          <h1 className="font-display text-2xl font-bold">Daily Goals Planner</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Every completed goal awards +10 Coins, +15 XP, and makes today’s green streak square brighter.
          </p>
        </div>

        {/* Date Switcher (only shown on Today's Goals tab) */}
        {plannerTab === 'daily' && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, -1))}
              className="w-8 h-8 rounded-lg surface-card flex items-center justify-center active:scale-95 transition"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="px-3 py-1.5 rounded-lg surface-card text-xs font-semibold flex items-center gap-1.5 tabular-nums min-w-[116px] justify-center"
            >
              <CalendarDays className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
              {formatDateLabel(selectedDate, todayKey)}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, 1))}
              className="w-8 h-8 rounded-lg surface-card flex items-center justify-center active:scale-95 transition"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Mode Tabs: Today's Goals | Book Roadmap (Zenkai / TUF-style) */}
      <div className="inline-grid grid-cols-2 gap-1 p-1 rounded-xl surface-soft">
        <button
          type="button"
          onClick={() => setPlannerTab('daily')}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold transition"
          style={{
            background: plannerTab === 'daily' ? 'var(--surface)' : 'transparent',
            color: plannerTab === 'daily' ? 'var(--text)' : 'var(--text-muted)',
          }}
        >
          Today’s Goals
        </button>
        <button
          type="button"
          onClick={() => setPlannerTab('roadmap')}
          className="px-4 py-1.5 rounded-lg text-xs font-semibold transition"
          style={{
            background: plannerTab === 'roadmap' ? 'var(--surface)' : 'transparent',
            color: plannerTab === 'roadmap' ? 'var(--text)' : 'var(--text-muted)',
          }}
        >
          Book Roadmap {(data.roadmaps?.length || 0) > 0 ? `(${data.roadmaps!.length})` : ''}
        </button>
      </div>

      {plannerTab === 'roadmap' ? (
        <div className="space-y-4">
          <BookRoadmapSection data={data} onRefresh={onRefresh} onToast={onToast} />
          <StudyHeatmap
            dailyActivity={data.dailyActivity || {}}
            dailyStreak={data.user.daily_streak}
            colorMode={data.user.color_mode}
          />
        </div>
      ) : (
        <>

      {/* Main 2-column Desktop Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-4 items-start">
        {/* Left: Progress Summary + Add Goal Form */}
        <div className="space-y-4">
          {/* Progress Card */}
          <div className="surface-card p-4 md:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {formatDateLabel(selectedDate, todayKey)}’s Progress
                </div>
                <div className="font-display text-2xl font-bold tabular-nums mt-0.5">
                  {completedGoals.length} / {dayGoals.length}{' '}
                  <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                    completed ({completionPct}%)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border active:scale-95 transition shrink-0"
                style={{
                  background: suggestReview ? 'var(--primary)' : 'var(--surface-2)',
                  borderColor: suggestReview ? 'var(--primary)' : 'var(--border)',
                  color: suggestReview ? '#fff' : 'var(--text)',
                }}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Day Review
              </button>
            </div>

            <div className="h-2 rounded-full surface-soft overflow-hidden">
              <motion.div
                animate={{ width: `${completionPct}%` }}
                transition={{ duration: 0.35 }}
                className="h-full rounded-full"
                style={{ background: completionPct === 100 && dayGoals.length > 0 ? 'var(--mint)' : 'var(--primary)' }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
              <div className="surface-soft rounded-xl py-2 px-2">
                <div className="font-bold text-sm" style={{ color: 'var(--mint)' }}>{completedGoals.length}</div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Completed</div>
              </div>
              <div className="surface-soft rounded-xl py-2 px-2">
                <div className="font-bold text-sm" style={{ color: 'var(--amber)' }}>{pendingGoals.length}</div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Left</div>
              </div>
              <div className="surface-soft rounded-xl py-2 px-2">
                <div className="font-bold text-sm" style={{ color: 'var(--primary)' }}>+{completedGoals.length * 10}</div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Coins</div>
              </div>
            </div>
          </div>

          {/* Add Goal Card */}
          <div className="surface-card p-4 space-y-3">
            <div className="font-display font-bold text-sm">Add a Daily Goal</div>
            <div className="flex gap-1.5 overflow-x-auto md:flex-wrap no-scrollbar pb-0.5">
              {GOAL_SUBJECTS.map((s) => {
                const active = subject === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubject(s)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold border whitespace-nowrap transition"
                    style={{
                      background: active ? 'var(--primary)' : 'var(--surface-2)',
                      borderColor: active ? 'var(--primary)' : 'var(--border)',
                      color: active ? '#fff' : 'var(--text-muted)',
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAdd(title, subject);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Solve 25 Percentage PYQs"
                className="flex-1 rounded-xl px-3.5 py-2.5 text-sm surface-soft border outline-none"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              />
              <button
                type="submit"
                disabled={adding}
                className="px-3.5 rounded-xl btn-arcade flex items-center justify-center shrink-0"
                aria-label="Add goal"
              >
                <Plus className="w-5 h-5" />
              </button>
            </form>

            {/* Quick-add templates */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Quick templates
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => handleAdd(tpl.title, tpl.subject)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium border transition hover:opacity-90"
                    style={{
                      background: 'transparent',
                      borderColor: 'var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    + {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Goal Lists (To Do & Completed) */}
        <div className="space-y-4">
          {/* To Do */}
          <div className="surface-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4" style={{ color: 'var(--amber)' }} />
                To Do ({pendingGoals.length})
              </h2>
              {pendingGoals.length > 0 && selectedDate <= todayKey && (
                <button
                  type="button"
                  onClick={handleCarryOver}
                  disabled={carrying}
                  className="text-[11px] font-semibold flex items-center gap-1"
                  style={{ color: 'var(--primary)' }}
                >
                  Move to {moveTargetLabel} <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            {pendingGoals.length === 0 ? (
              <div className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>
                {dayGoals.length === 0
                  ? 'Add 2–3 small targets for today — checking them off turns your heatmap green!'
                  : 'Every target checked off for this day!'}
              </div>
            ) : (
              <div className="space-y-2">
                {pendingGoals.map((goal) => (
                  <motion.div
                    key={goal.id}
                    layout
                    className="surface-soft rounded-xl px-3 py-2.5 flex items-center gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggle(goal)}
                      aria-label={`Mark "${goal.title}" complete`}
                      className="w-6 h-6 rounded-lg border-2 shrink-0 flex items-center justify-center transition active:scale-90"
                      style={{ borderColor: 'var(--border-strong)', background: 'var(--surface)' }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium leading-snug">{goal.title}</div>
                      <span
                        className="inline-block text-[10px] font-semibold mt-0.5 px-1.5 py-0.5 rounded"
                        style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                      >
                        {goal.subject}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 opacity-45 hover:opacity-100 shrink-0"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Completed */}
          {completedGoals.length > 0 && (
            <div className="surface-card p-4 space-y-2.5">
              <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--mint)' }} />
                Completed ({completedGoals.length})
              </h2>
              <div className="space-y-2">
                {completedGoals.map((goal) => (
                  <motion.div
                    key={goal.id}
                    layout
                    className="surface-soft rounded-xl px-3 py-2.5 flex items-center gap-3 opacity-80"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggle(goal)}
                      aria-label={`Undo "${goal.title}"`}
                      className="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center text-white transition active:scale-90"
                      style={{ background: 'var(--mint)' }}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium leading-snug line-through opacity-75">
                        {goal.title}
                      </div>
                      <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {goal.subject} · +10 Coins
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 opacity-40 hover:opacity-100 shrink-0"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live GitHub / LeetCode Activity Heatmap (updates instantly as goals are checked off!) */}
      <StudyHeatmap
        dailyActivity={data.dailyActivity || {}}
        dailyStreak={data.user.daily_streak}
        colorMode={data.user.color_mode}
      />
        </>
      )}

      {/* End-of-Day Review Modal */}
      <AnimatePresence>
        {reviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0, 0, 0, 0.62)', backdropFilter: 'blur(6px)' }}
            onClick={() => setReviewOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="surface-card w-full max-w-md max-h-[85dvh] overflow-y-auto p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    End-of-Day Review
                  </div>
                  <h2 className="font-display font-bold text-xl">
                    {formatDateLabel(selectedDate, todayKey)} ({completionPct}%)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  className="w-8 h-8 rounded-lg surface-soft flex items-center justify-center"
                  aria-label="Close review"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {reviewMessage}
              </p>

              {/* Completed Section */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--mint)' }}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed ({completedGoals.length})
                </div>
                {completedGoals.length === 0 ? (
                  <div className="surface-soft rounded-xl px-3 py-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    None completed yet.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {completedGoals.map((g) => (
                      <div key={g.id} className="surface-soft rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2">
                        <span className="font-medium truncate">✓ {g.title}</span>
                        <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>{g.subject}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Leftover Section */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--amber)' }}>
                  <Clock className="w-3.5 h-3.5" />
                  Left Over ({pendingGoals.length})
                </div>
                {pendingGoals.length === 0 ? (
                  <div className="surface-soft rounded-xl px-3 py-2 text-xs" style={{ color: 'var(--mint)' }}>
                    Nothing left over — clean sweep!
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {pendingGoals.map((g) => (
                      <div key={g.id} className="surface-soft rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2">
                        <span className="font-medium truncate">• {g.title}</span>
                        <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>{g.subject}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {pendingGoals.length > 0 && (
                  <button
                    type="button"
                    disabled={carrying}
                    onClick={handleCarryOver}
                    className="py-2.5 px-3 rounded-xl btn-arcade text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    Move Leftover to {moveTargetLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  className="py-2.5 px-3 rounded-xl surface-soft border text-xs font-semibold"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
