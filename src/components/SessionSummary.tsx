import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import type { AnswerEntry, GameMode, Language, SessionCompleteResult } from '../types';

interface SessionSummaryProps {
  mode: GameMode;
  language: Language;
  answers: AnswerEntry[];
  result: SessionCompleteResult;
  onPlayAgain: () => void;
  onClose: () => void;
}

const MODE_LABELS: Record<GameMode, string> = {
  chill: 'Chill Revision',
  rapid: 'Arcade Rapid Fire',
  revenge: 'Mistake Revenge',
  boss: 'Weekly Mini-Boss',
};

export function SessionSummary({
  mode,
  language,
  answers,
  result,
  onPlayAgain,
  onClose,
}: SessionSummaryProps) {
  const missed = answers.filter((a) => !a.is_correct && a.selected_option !== null);
  const [cardIdx, setCardIdx] = useState(0);
  const [showBack, setShowBack] = useState(true);

  const { session, rewards, radar } = result;
  const activeCard = missed[cardIdx];

  const headline = rewards.bossChestWon
    ? 'Boss Defeated! Treasure Unlocked!'
    : rewards.defeatedNow > 0
    ? `${rewards.defeatedNow} Mistake${rewards.defeatedNow > 1 ? 's' : ''} Officially Defeated!`
    : session.accuracy >= 80
    ? 'Crisp & Confident Sprint!'
    : session.accuracy >= 50
    ? 'Solid Momentum! Keep Glowing'
    : 'Every Slip = One Point Saved!';

  const useHi = (subj: string) => subj === 'Hindi' || (language === 'hi' && subj !== 'English');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 overflow-y-auto px-4 py-6"
      style={{ background: 'var(--bg)', backgroundImage: 'var(--bg-glow)' }}
    >
      <div className="max-w-md md:max-w-2xl mx-auto pb-8 space-y-4">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span
            className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            {MODE_LABELS[mode]} Complete
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full surface-soft flex items-center justify-center"
            aria-label="Close summary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Celebration Card */}
        <motion.div
          initial={{ scale: 0.92, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          className="surface-card p-5 text-center relative overflow-hidden"
          style={{
            background: rewards.bossChestWon
              ? 'linear-gradient(155deg, rgba(251,191,36,0.22), var(--surface) 60%)'
              : 'linear-gradient(155deg, var(--primary-soft), var(--surface) 65%)',
          }}
        >
          <div className="text-5xl mb-2">
            {rewards.bossChestWon ? '🧰' : rewards.defeatedNow > 0 ? '⚔️' : session.accuracy >= 80 ? '🎉' : '💪'}
          </div>
          <h2 className="font-display text-2xl font-bold leading-tight">{headline}</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            {rewards.bossChestWon
              ? '+150 bonus Coins & +180 XP from the Boss Chest!'
              : rewards.rankedUp
              ? `You leveled up to ${rewards.newRank}!`
              : 'That took just a couple minutes — zero stress, real progress.'}
          </p>

          {/* Reward badges */}
          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <div className="rounded-2xl p-3 surface-soft flex items-center justify-center gap-2">
              <Coins className="w-5 h-5" style={{ color: 'var(--amber)' }} />
              <div className="text-left leading-tight">
                <div className="font-display text-lg font-bold">+{rewards.coinsEarned}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Coins earned
                </div>
              </div>
            </div>
            <div className="rounded-2xl p-3 surface-soft flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: 'var(--primary)' }} />
              <div className="text-left leading-tight">
                <div className="font-display text-lg font-bold">+{rewards.xpEarned}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  XP gained
                </div>
              </div>
            </div>
          </div>

          {rewards.newlyUnlockedBadges.length > 0 && (
            <div
              className="mt-3 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              style={{ background: 'rgba(251,191,36,0.16)', color: 'var(--amber)' }}
            >
              <Crown className="w-4 h-4" />
              New badge unlocked! Check your Shop profile.
            </div>
          )}
        </motion.div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="surface-card p-3 text-center">
            <Target className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--mint)' }} />
            <div className="font-display text-lg font-bold">{session.accuracy}%</div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Accuracy
            </div>
          </div>
          <div className="surface-card p-3 text-center">
            <Timer className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--sky)' }} />
            <div className="font-display text-lg font-bold">{session.avg_speed_sec}s</div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Avg speed
            </div>
          </div>
          <div className="surface-card p-3 text-center">
            {mode === 'rapid' ? (
              <Flame className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--amber)' }} />
            ) : (
              <Trophy className="w-4 h-4 mx-auto mb-1" style={{ color: 'var(--accent)' }} />
            )}
            <div className="font-display text-lg font-bold">
              {mode === 'rapid' ? `${session.best_combo}x` : session.score}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {mode === 'rapid' ? 'Best combo' : session.negative_marking ? 'Exam score' : 'Score'}
            </div>
          </div>
        </div>

        {/* Weak Topics Radar Snapshot */}
        <div className="surface-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">Weak Topics Radar Snapshot</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Updated live
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl p-2" style={{ background: 'rgba(52,211,153,0.14)' }}>
              <div className="font-display text-base font-bold" style={{ color: 'var(--mint)' }}>
                {radar.mastered.length}
              </div>
              <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Mastered
              </div>
            </div>
            <div className="rounded-xl p-2" style={{ background: 'rgba(251,191,36,0.14)' }}>
              <div className="font-display text-base font-bold" style={{ color: 'var(--amber)' }}>
                {radar.warming.length}
              </div>
              <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Warming Up
              </div>
            </div>
            <div className="rounded-xl p-2" style={{ background: 'rgba(251,113,133,0.14)' }}>
              <div className="font-display text-base font-bold" style={{ color: 'var(--rose)' }}>
                {radar.needs_love.length}
              </div>
              <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Needs Love
              </div>
            </div>
          </div>
          {radar.needs_love.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {radar.needs_love.slice(0, 4).map((t) => (
                <span
                  key={`${t.subject}-${t.topic}`}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                  style={{ background: 'rgba(251,113,133,0.14)', color: 'var(--rose)' }}
                >
                  {t.topic} ({t.accuracy}%)
                </span>
              ))}
            </div>
          )}
        </div>

        {/* One-Tap Review Flashcards for Missed Questions */}
        {missed.length > 0 && activeCard && (
          <div className="surface-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm">
                One-Tap Review ({cardIdx + 1}/{missed.length})
              </h3>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--amber)' }}>
                Added to Revenge List
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.button
                key={`${activeCard.question_id}-${showBack}`}
                type="button"
                onClick={() => setShowBack((s) => !s)}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.18 }}
                className="w-full text-left rounded-2xl p-4 surface-soft space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--primary)' }}>
                    {activeCard.question.subject} · {activeCard.question.topic}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {showBack ? 'Showing trick' : 'Tap to reveal trick'}
                  </span>
                </div>
                <p className="text-sm font-semibold leading-snug">
                  {useHi(activeCard.question.subject)
                    ? activeCard.question.question_hi
                    : activeCard.question.question_en}
                </p>
                {showBack && (
                  <div
                    className="pt-2 mt-2 border-t text-xs space-y-1"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="font-bold" style={{ color: 'var(--mint)' }}>
                      ✓ Answer:{' '}
                      {useHi(activeCard.question.subject)
                        ? activeCard.question.options.hi[activeCard.question.correct_option]
                        : activeCard.question.options.en[activeCard.question.correct_option]}
                    </div>
                    <p className="leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      ⚡ {activeCard.question.explanation}
                    </p>
                  </div>
                )}
              </motion.button>
            </AnimatePresence>

            {missed.length > 1 && (
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCardIdx((i) => (i - 1 + missed.length) % missed.length)}
                  className="px-3 py-1.5 rounded-xl surface-soft text-xs font-bold flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <div className="flex gap-1.5">
                  {missed.map((_, idx) => (
                    <span
                      key={idx}
                      className="w-2 h-2 rounded-full transition"
                      style={{
                        background: idx === cardIdx ? 'var(--primary)' : 'var(--border)',
                      }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setCardIdx((i) => (i + 1) % missed.length)}
                  className="px-3 py-1.5 rounded-xl surface-soft text-xs font-bold flex items-center gap-1"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="py-3.5 rounded-2xl surface-soft font-bold text-sm active:scale-95 transition"
          >
            Back Home
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="py-3.5 rounded-2xl btn-arcade font-bold text-sm flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Play Again
          </button>
        </div>
      </div>
    </motion.div>
  );
}
