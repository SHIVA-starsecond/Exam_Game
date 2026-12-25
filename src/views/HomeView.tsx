import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Crown,
  Flame,
  Languages,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type { BootstrapData, GameMode, Language, Subject } from '../types';
import { IS_BROWSER_STORAGE } from '../lib/api';
import { PwaBanner } from '../components/PwaBanner';
import { StudyHeatmap } from '../components/StudyHeatmap';

interface HomeViewProps {
  data: BootstrapData;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onStartGame: (mode: GameMode, subjects: Subject[]) => void;
  onToggleNegativeMarking: () => void;
  onToggleLanguage: (lang: Language) => void;
  onQuestionsPerRoundChange: (count: number) => void;
  onGoToTopics: () => void;
}

const SUBJECTS: ('All' | Subject)[] = ['All', 'Maths', 'English', 'GK/GS', 'Reasoning', 'Hindi'];
const ROUND_PRESETS = [5, 10, 15, 20, 30];

export function HomeView({
  data,
  canInstallPwa,
  onInstallPwa,
  onStartGame,
  onToggleNegativeMarking,
  onToggleLanguage,
  onQuestionsPerRoundChange,
  onGoToTopics,
}: HomeViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<'All' | Subject>('All');
  const { user, rank, mistakes, meta, weeklyTopics } = data;
  const roundCount = user.questions_per_round || 10;

  const chosenSubjects: Subject[] = selectedSubject === 'All' ? [] : [selectedSubject];
  const currentWeekTopics = weeklyTopics
    .filter((w) => w.week_label === meta.currentWeek)
    .flatMap((w) => w.topics);

  return (
    <div className="space-y-4 pb-6">
      <PwaBanner canInstall={canInstallPwa} onInstall={onInstallPwa} />

      {/* Hero Greeting & Rank XP Card + Controls (side-by-side on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-4 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-card p-5 md:p-6 relative overflow-hidden flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Welcome back
              </div>
              <h1 className="font-display text-2xl md:text-[28px] font-bold leading-tight">
                {user.name}, ready for today’s set?
              </h1>
              <p className="text-xs md:text-sm" style={{ color: 'var(--text-muted)' }}>
                Focused PYQ practice for SSC CGL, CHSL, Steno, DSSSB & Allahabad HC.
              </p>
            </div>
            <div
              className="w-11 h-11 md:w-12 md:h-12 rounded-xl surface-soft flex items-center justify-center text-2xl shrink-0"
              title={rank.title}
            >
              {rank.icon}
            </div>
          </div>

          {/* Rank Progress Bar */}
          <div className="mt-5 pt-4 border-t space-y-2 tabular-nums" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">{rank.title}</span>
              <span style={{ color: 'var(--text-muted)' }}>
                {rank.nextRank ? `${rank.xp} / ${rank.nextRankXp} XP · Next: ${rank.nextRank}` : `${rank.xp} XP`}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden surface-soft">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${rank.progress}%` }}
                transition={{ duration: 0.55 }}
                className="h-full rounded-full"
                style={{ background: 'var(--primary)' }}
              />
            </div>
          </div>
        </motion.div>

        {/* Optional Exam Controls Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 md:gap-3">
          <button
            type="button"
            onClick={onToggleNegativeMarking}
            className="surface-card px-3 md:px-4 py-2.5 md:py-3.5 flex items-center justify-between gap-2 active:scale-[0.98] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck
                className="w-4 h-4 md:w-5 md:h-5 shrink-0"
                style={{ color: user.negative_marking ? 'var(--rose)' : 'var(--mint)' }}
              />
              <div className="text-left leading-tight truncate">
                <div className="text-[11px] md:text-sm font-bold truncate">
                  {user.negative_marking ? 'Exam Mode' : 'Fun Practice'}
                </div>
                <div className="text-[10px] md:text-xs" style={{ color: 'var(--text-muted)' }}>
                  {user.negative_marking ? '+2 / -0.5 marking' : 'Zero penalty mode'}
                </div>
              </div>
            </div>
            <span
              className="w-9 h-5 rounded-full relative transition shrink-0"
              style={{ background: user.negative_marking ? 'var(--rose)' : 'var(--surface-2)' }}
            >
              <span
                className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all"
                style={{ left: user.negative_marking ? '18px' : '2px' }}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleLanguage(user.language === 'en' ? 'hi' : 'en')}
            className="surface-card px-3 md:px-4 py-2.5 md:py-3.5 flex items-center justify-between gap-2 active:scale-[0.98] transition"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Languages className="w-4 h-4 md:w-5 md:h-5 shrink-0" style={{ color: 'var(--sky)' }} />
              <div className="text-left leading-tight truncate">
                <div className="text-[11px] md:text-sm font-bold">Language</div>
                <div className="text-[10px] md:text-xs" style={{ color: 'var(--text-muted)' }}>
                  {user.language === 'en' ? 'English (tap to switch)' : 'हिन्दी (Bilingual)'}
                </div>
              </div>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] md:text-xs font-bold"
              style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
            >
              {user.language === 'en' ? 'EN' : 'हि'}
            </span>
          </button>

          {/* Questions per Round Control */}
          <div className="col-span-2 lg:col-span-1 surface-card px-3 md:px-4 py-2.5 md:py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="leading-tight">
                <div className="text-[11px] md:text-sm font-bold">Questions per Round</div>
                <div className="text-[10px] md:text-xs" style={{ color: 'var(--text-muted)' }}>
                  Adjust anytime (5 to 50)
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onQuestionsPerRoundChange(Math.max(5, roundCount - 5))}
                  disabled={roundCount <= 5}
                  aria-label="Decrease questions per round"
                  className="w-8 h-8 rounded-xl surface-soft flex items-center justify-center active:scale-90 transition disabled:opacity-35"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-display font-bold text-base w-8 text-center" style={{ color: 'var(--primary)' }}>
                  {roundCount}
                </span>
                <button
                  type="button"
                  onClick={() => onQuestionsPerRoundChange(Math.min(50, roundCount + 5))}
                  disabled={roundCount >= 50}
                  aria-label="Increase questions per round"
                  className="w-8 h-8 rounded-xl surface-soft flex items-center justify-center active:scale-90 transition disabled:opacity-35"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {ROUND_PRESETS.map((n) => {
                const active = roundCount === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onQuestionsPerRoundChange(n)}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition active:scale-95"
                    style={{
                      background: active ? 'var(--primary)' : 'transparent',
                      borderColor: active ? 'var(--primary)' : 'var(--border)',
                      color: active ? '#fff' : 'var(--text-muted)',
                    }}
                  >
                    {n} Qs
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Subject Filter Chips */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display font-bold text-sm">Pick a Subject Focus</h2>
          <button
            type="button"
            onClick={onGoToTopics}
            className="text-[11px] font-bold flex items-center gap-0.5"
            style={{ color: 'var(--primary)' }}
          >
            Edit weekly topics <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto md:flex-wrap no-scrollbar pb-1">
          {SUBJECTS.map((subj) => {
            const active = selectedSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className="px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition active:scale-95"
                style={{
                  background: active ? 'var(--primary)' : 'var(--surface)',
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                  color: active ? '#ffffff' : 'var(--text)',
                }}
              >
                {subj}
              </button>
            );
          })}
        </div>
        {currentWeekTopics.length > 0 && (
          <div className="text-[11px] px-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
            This week: {currentWeekTopics.slice(0, 5).join(' · ')}
            {currentWeekTopics.length > 5 ? ` +${currentWeekTopics.length - 5}` : ''}
          </div>
        )}
      </div>

      {/* 4 Bite-Sized Game Modes (2x2 balanced grid on desktop) */}
      <div className="space-y-2.5 md:space-y-3">
        <h2 className="font-display font-bold text-sm md:text-base px-0.5">Choose Your Game Mode</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-3.5">
          {/* Weekly Mini-Boss */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => onStartGame('boss', [])}
            className="surface-card surface-card-interactive p-5 text-left flex flex-col justify-between md:min-h-[152px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--amber)' }}
              >
                <Crown className="w-5 h-5" />
              </span>
              <span
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums"
                style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--amber)' }}
              >
                5 Qs · +150 Coins
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display text-base md:text-lg font-bold">Weekly Mini-Boss</div>
              <p className="text-xs md:text-[13px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                5 tricky questions from your weak spots. Win 3+ to unlock the bonus chest.
              </p>
            </div>
          </motion.button>

          {/* Mistake Revenge Mode */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => onStartGame('revenge', [])}
            className="surface-card surface-card-interactive p-5 text-left flex flex-col justify-between md:min-h-[152px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(244,63,94,0.12)', color: 'var(--rose)' }}
              >
                <Swords className="w-5 h-5" />
              </span>
              <span
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums"
                style={{
                  background: mistakes.active.length > 0 ? 'rgba(244,63,94,0.12)' : 'var(--surface-2)',
                  color: mistakes.active.length > 0 ? 'var(--rose)' : 'var(--text-muted)',
                }}
              >
                {mistakes.active.length > 0 ? `${mistakes.active.length} waiting` : 'All clear'}
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-2">
              <div>
                <div className="font-display text-base md:text-lg font-bold">Mistake Revenge</div>
                <p className="text-xs md:text-[13px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {mistakes.active.length > 0
                    ? 'Answer each past slip right twice to permanently defeat it.'
                    : 'Zero pending mistakes right now — play a round to collect tough ones.'}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0 mb-1" style={{ color: 'var(--text-muted)' }} />
            </div>
          </motion.button>

          {/* Chill Revision */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => onStartGame('chill', chosenSubjects)}
            className="surface-card surface-card-interactive p-5 text-left flex flex-col justify-between min-h-[140px] md:min-h-[152px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(34,197,94,0.12)', color: 'var(--mint)' }}
              >
                <Sparkles className="w-5 h-5" />
              </span>
              <span
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums"
                style={{ background: 'rgba(34,197,94,0.12)', color: 'var(--mint)' }}
              >
                Untimed · {roundCount} Qs
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display font-bold text-base md:text-lg leading-tight">Chill Revision</div>
              <p className="text-xs md:text-[13px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Relaxed round of {roundCount} questions with instant 2-line exam shortcuts.
              </p>
            </div>
          </motion.button>

          {/* Arcade Rapid Fire */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            onClick={() => onStartGame('rapid', chosenSubjects)}
            className="surface-card surface-card-interactive p-5 text-left flex flex-col justify-between min-h-[140px] md:min-h-[152px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(56,189,248,0.12)', color: 'var(--sky)' }}
              >
                <Flame className="w-5 h-5" />
              </span>
              <span
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums"
                style={{ background: 'rgba(56,189,248,0.12)', color: 'var(--sky)' }}
              >
                60s · up to 3x
              </span>
            </div>
            <div className="mt-4">
              <div className="font-display font-bold text-base md:text-lg leading-tight">Arcade Rapid Fire</div>
              <p className="text-xs md:text-[13px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Fast 60-second sprint with streak combo multipliers and Time Freeze.
              </p>
            </div>
          </motion.button>
        </div>
      </div>

      {/* GitHub / LeetCode-style Activity Heatmap */}
      <StudyHeatmap
        dailyActivity={data.dailyActivity || {}}
        dailyStreak={user.daily_streak}
        colorMode={user.color_mode}
      />

      {/* Tiny Footer Pill */}
      <div className="surface-soft rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4" style={{ color: 'var(--primary)' }} />
          <span style={{ color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text)' }}>∞ Endless PYQs</strong> across all 5 subjects (5,000+ each for GK, English & Hindi + infinite Maths & Reasoning)
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--mint)' }}>
          {IS_BROWSER_STORAGE ? 'Saved on Device' : 'SQLite Synced'}
        </span>
      </div>
    </div>
  );
}
