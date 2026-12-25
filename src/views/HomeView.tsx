import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronRight,
  Crown,
  Flame,
  Languages,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type { BootstrapData, GameMode, Language, Subject } from '../types';
import { IS_BROWSER_STORAGE } from '../lib/api';
import { PwaBanner } from '../components/PwaBanner';

interface HomeViewProps {
  data: BootstrapData;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onStartGame: (mode: GameMode, subjects: Subject[]) => void;
  onToggleNegativeMarking: () => void;
  onToggleLanguage: (lang: Language) => void;
  onGoToTopics: () => void;
}

const SUBJECTS: ('All' | Subject)[] = ['All', 'Maths', 'English', 'GK/GS', 'Reasoning', 'Hindi'];

export function HomeView({
  data,
  canInstallPwa,
  onInstallPwa,
  onStartGame,
  onToggleNegativeMarking,
  onToggleLanguage,
  onGoToTopics,
}: HomeViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<'All' | Subject>('All');
  const { user, rank, mistakes, meta, weeklyTopics } = data;

  const chosenSubjects: Subject[] = selectedSubject === 'All' ? [] : [selectedSubject];
  const currentWeekTopics = weeklyTopics
    .filter((w) => w.week_label === meta.currentWeek)
    .flatMap((w) => w.topics);

  return (
    <div className="space-y-4 pb-6">
      <PwaBanner canInstall={canInstallPwa} onInstall={onInstallPwa} />

      {/* Hero Greeting & Rank XP Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-card p-4 relative overflow-hidden"
        style={{
          background: 'linear-gradient(145deg, var(--primary-soft), var(--surface) 65%)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
              Zero-Stress Revision
            </div>
            <h1 className="font-display text-2xl font-bold leading-tight mt-0.5">
              Hey {user.name}! Ready for a 5-min win?
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              SSC · DSSSB · Allahabad HC · No Banking puzzles
            </p>
          </div>
          <div className="text-3xl shrink-0" title={rank.title}>
            {rank.icon}
          </div>
        </div>

        {/* Rank Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1">
              <span>{rank.title}</span>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              {rank.nextRank ? `${rank.xp} / ${rank.nextRankXp} XP → ${rank.nextRank}` : `${rank.xp} XP · MAX`}
            </span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden surface-soft">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${rank.progress}%` }}
              transition={{ duration: 0.6 }}
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, var(--primary), var(--accent))',
              }}
            />
          </div>
        </div>
      </motion.div>

      {/* Optional Exam Controls Bar */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onToggleNegativeMarking}
          className="surface-card px-3 py-2.5 flex items-center justify-between gap-2 active:scale-[0.98] transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck
              className="w-4 h-4 shrink-0"
              style={{ color: user.negative_marking ? 'var(--rose)' : 'var(--mint)' }}
            />
            <div className="text-left leading-tight truncate">
              <div className="text-[11px] font-bold truncate">
                {user.negative_marking ? 'Exam Mode' : 'Fun Practice'}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {user.negative_marking ? '+2 / -0.5' : 'No penalty'}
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
          className="surface-card px-3 py-2.5 flex items-center justify-between gap-2 active:scale-[0.98] transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Languages className="w-4 h-4 shrink-0" style={{ color: 'var(--sky)' }} />
            <div className="text-left leading-tight truncate">
              <div className="text-[11px] font-bold">Language</div>
              <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {user.language === 'en' ? 'English' : 'हिन्दी (Bilingual)'}
              </div>
            </div>
          </div>
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            {user.language === 'en' ? 'EN' : 'हि'}
          </span>
        </button>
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
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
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

      {/* 4 Bite-Sized Game Modes */}
      <div className="space-y-2.5">
        <h2 className="font-display font-bold text-sm px-0.5">Choose Your Game Mode</h2>

        {/* Weekly Mini-Boss Hero Card */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => onStartGame('boss', [])}
          className="w-full text-left rounded-3xl p-4 border relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(245,158,11,0.22), rgba(236,72,153,0.18), var(--surface))',
            borderColor: 'rgba(251,191,36,0.4)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/25 text-amber-300">
                <Crown className="w-3 h-3" /> TREASURE CHEST: +150 COINS
              </div>
              <div className="font-display text-lg font-bold">Weekly Mini-Boss</div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                5 tricky questions from your weak spots. Win 3+ to pop the chest!
              </p>
            </div>
            <div className="text-4xl shrink-0">🧰</div>
          </div>
        </motion.button>

        {/* Chill + Rapid Fire grid */}
        <div className="grid grid-cols-2 gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => onStartGame('chill', chosenSubjects)}
            className="surface-card p-4 text-left flex flex-col justify-between min-h-[142px]"
            style={{
              background: 'linear-gradient(160deg, rgba(52,211,153,0.16), var(--surface) 65%)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-2xl flex items-center justify-center bg-emerald-500/20 text-emerald-400">
                <Sparkles className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15" style={{ color: 'var(--mint)' }}>
                No Timer
              </span>
            </div>
            <div className="mt-3">
              <div className="font-display font-bold text-base leading-tight">Chill Revision</div>
              <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--text-muted)' }}>
                10 cozy Qs with instant 2-line tricks
              </p>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => onStartGame('rapid', chosenSubjects)}
            className="surface-card p-4 text-left flex flex-col justify-between min-h-[142px]"
            style={{
              background: 'linear-gradient(160deg, rgba(251,191,36,0.18), var(--surface) 65%)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-2xl flex items-center justify-center bg-amber-500/20 text-amber-400">
                <Flame className="w-5 h-5 fill-current" />
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15" style={{ color: 'var(--amber)' }}>
                60s · 3x
              </span>
            </div>
            <div className="mt-3">
              <div className="font-display font-bold text-base leading-tight">Rapid Fire</div>
              <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--text-muted)' }}>
                Arcade sprint + combo multipliers
              </p>
            </div>
          </motion.button>
        </div>

        {/* Mistake Revenge Mode */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => onStartGame('revenge', [])}
          className="w-full surface-card p-4 text-left flex items-center justify-between gap-3"
          style={{
            background: 'linear-gradient(135deg, rgba(251,113,133,0.16), var(--surface) 70%)',
          }}
        >
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center bg-rose-500/20 text-rose-400 shrink-0">
              <Swords className="w-5 h-5" />
            </span>
            <div>
              <div className="font-display font-bold text-base leading-tight">Mistake Revenge</div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {mistakes.active.length > 0
                  ? `${mistakes.active.length} waiting · Beat each twice to defeat!`
                  : 'All clear! Play a round to collect tough ones'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 shrink-0" style={{ color: 'var(--text-muted)' }} />
        </motion.button>
      </div>

      {/* Tiny Footer Pill */}
      <div className="surface-soft rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4" style={{ color: 'var(--primary)' }} />
          <span style={{ color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text)' }}>{meta.totalQuestions}</strong> PYQ-grade questions ready
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--mint)' }}>
          {IS_BROWSER_STORAGE ? 'Saved on Device' : 'SQLite Synced'}
        </span>
      </div>
    </div>
  );
}
