import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Bookmark,
  Flame,
  Languages,
  Lightbulb,
  Scissors,
  Snowflake,
  Swords,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { sfx } from '../lib/sound';
import type {
  AnswerEntry,
  GameMode,
  Language,
  PowerupType,
  Question,
  SessionCompleteResult,
} from '../types';
import { SessionSummary } from './SessionSummary';

interface GameModalProps {
  mode: GameMode;
  questions: Question[];
  initialLanguage: Language;
  negativeMarking: boolean;
  powerups: Record<PowerupType, number>;
  onPowerupsChange: (next: Record<PowerupType, number>) => void;
  onLanguageChange: (lang: Language) => void;
  onToast: (text: string, tone?: 'good' | 'warm' | 'info') => void;
  onSessionComplete: (result: SessionCompleteResult) => void;
  onPlayAgain: () => void;
  onClose: () => void;
}

const GOOD_LINES = [
  'Boom! Clean shot! 🎯',
  'Smooth like butter! ✨',
  'You nailed that PYQ pattern!',
  'Sharp instinct! +Coins coming in!',
  'Unstoppable energy! ⚡',
];

const WARM_LINES = [
  'Ooh, close! Added to your Revenge List 💪',
  'Good try! Check the 2-line trick below 👇',
  'No stress — that one won’t trick you in the exam!',
  'Saving this for your Revenge Battle ⚔️',
];

const LETTERS = ['A', 'B', 'C', 'D'];

export function GameModal({
  mode,
  questions,
  initialLanguage,
  negativeMarking,
  powerups,
  onPowerupsChange,
  onLanguageChange,
  onToast,
  onSessionComplete,
  onPlayAgain,
  onClose,
}: GameModalProps) {
  const [index, setIndex] = useState(0);
  const [lang, setLang] = useState<Language>(initialLanguage);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [answers, setAnswers] = useState<AnswerEntry[]>([]);
  const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(
    () => new Set(questions.filter((q) => q.bookmarked).map((q) => q.id))
  );
  const [usedPowerupOnQ, setUsedPowerupOnQ] = useState<Set<PowerupType>>(new Set());

  // Rapid fire 60s countdown + Time Freeze
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [freezeLeft, setFreezeLeft] = useState(0);

  // Completion state
  const [submitting, setSubmitting] = useState(false);
  const [summaryResult, setSummaryResult] = useState<SessionCompleteResult | null>(null);

  const gameStartRef = useRef(Date.now());
  const qStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const currentQ = questions[index];
  const isBilingualAllowed = currentQ && currentQ.subject !== 'English' && currentQ.subject !== 'Hindi';
  const showHindi = currentQ && (currentQ.subject === 'Hindi' || (isBilingualAllowed && lang === 'hi'));

  const multiplier = mode === 'rapid' ? (combo >= 4 ? 3 : combo >= 2 ? 2 : 1) : 1;

  const finishSession = useCallback(
    async (finalAnswers: AnswerEntry[]) => {
      if (finishedRef.current || submitting) return;
      finishedRef.current = true;
      setSubmitting(true);
      const totalSec = Math.max(1, Math.round((Date.now() - gameStartRef.current) / 1000));
      try {
        const result = await api.completeSession({
          mode,
          answers: finalAnswers.map((a) => ({
            question_id: a.question_id,
            selected_option: a.selected_option,
            time_ms: a.time_ms,
            multiplier: a.multiplier,
          })),
          time_taken_sec: totalSec,
          best_combo: bestCombo,
          negative_marking: negativeMarking,
        });
        setSummaryResult(result);
        onSessionComplete(result);

        if (result.rewards.bossChestWon || result.rewards.defeatedNow > 0 || result.session.accuracy >= 70) {
          sfx.victory();
          confetti({
            particleCount: result.rewards.bossChestWon ? 110 : 65,
            spread: 75,
            origin: { y: 0.6 },
          });
        }
      } catch (err) {
        finishedRef.current = false;
        onToast((err as Error).message, 'warm');
      } finally {
        setSubmitting(false);
      }
    },
    [bestCombo, mode, negativeMarking, onSessionComplete, onToast, submitting]
  );

  // Rapid fire timer loop
  useEffect(() => {
    if (mode !== 'rapid' || summaryResult || finishedRef.current) return;
    const id = window.setInterval(() => {
      if (freezeLeft > 0) {
        setFreezeLeft((f) => Math.max(0, f - 1));
        return;
      }
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [freezeLeft, mode, summaryResult]);

  // Trigger auto-finish when Rapid Fire hits 0
  useEffect(() => {
    if (mode === 'rapid' && secondsLeft === 0 && !finishedRef.current && answers.length > 0) {
      finishSession(answers);
    } else if (mode === 'rapid' && secondsLeft === 0 && !finishedRef.current && answers.length === 0) {
      onToast('Time up! Let’s jump back in anytime ⏱️', 'warm');
      onClose();
    }
  }, [answers, finishSession, mode, onClose, onToast, secondsLeft]);

  const handleToggleLang = () => {
    const next: Language = lang === 'en' ? 'hi' : 'en';
    setLang(next);
    onLanguageChange(next);
    sfx.tap();
  };

  const handleSelectOption = (optIdx: number) => {
    if (revealed || hiddenOptions.includes(optIdx) || !currentQ) return;

    const elapsedMs = Math.max(400, Date.now() - qStartRef.current);
    const isCorrect = optIdx === currentQ.correct_option;
    const nextCombo = isCorrect ? combo + 1 : 0;
    const activeMult = mode === 'rapid' ? (nextCombo >= 4 ? 3 : nextCombo >= 2 ? 2 : 1) : 1;

    setSelected(optIdx);
    setRevealed(true);
    setCombo(nextCombo);
    if (nextCombo > bestCombo) setBestCombo(nextCombo);

    if (isCorrect) {
      sfx.correct(nextCombo);
      const line =
        nextCombo >= 5
          ? `${nextCombo} in a row! Unstoppable 🔥`
          : nextCombo === 3
          ? `3-streak! ${mode === 'rapid' ? '2x Combo Active!' : 'Crushing it!'}`
          : GOOD_LINES[Math.floor(Math.random() * GOOD_LINES.length)];
      setFeedback(line);
      if (nextCombo === 3 || nextCombo === 5 || (mode === 'revenge' && (currentQ.mastered_count || 0) >= 1)) {
        confetti({ particleCount: 32, spread: 55, origin: { y: 0.72 } });
      }
    } else {
      sfx.wrong();
      setFeedback(WARM_LINES[Math.floor(Math.random() * WARM_LINES.length)]);
    }

    const entry: AnswerEntry = {
      question_id: currentQ.id,
      question: currentQ,
      selected_option: optIdx,
      time_ms: elapsedMs,
      multiplier: activeMult,
      is_correct: isCorrect,
    };
    setAnswers((prev) => [...prev, entry]);
  };

  const handleNext = () => {
    sfx.tap();
    if (index + 1 >= questions.length) {
      finishSession(answers);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setRevealed(false);
    setFeedback('');
    setHiddenOptions([]);
    setShowHint(false);
    setUsedPowerupOnQ(new Set());
    qStartRef.current = Date.now();
  };

  const handleSkip = () => {
    if (revealed || !currentQ) return;
    sfx.tap();
    const entry: AnswerEntry = {
      question_id: currentQ.id,
      question: currentQ,
      selected_option: null,
      time_ms: Math.max(400, Date.now() - qStartRef.current),
      multiplier: 1,
      is_correct: false,
    };
    const nextAnswers = [...answers, entry];
    setAnswers(nextAnswers);
    if (index + 1 >= questions.length) {
      finishSession(nextAnswers);
      return;
    }
    setIndex((i) => i + 1);
    setHiddenOptions([]);
    setShowHint(false);
    setUsedPowerupOnQ(new Set());
    qStartRef.current = Date.now();
  };

  const handlePowerup = async (type: PowerupType) => {
    if (!currentQ || usedPowerupOnQ.has(type)) return;
    if (type !== 'time_freeze' && revealed) return;
    if (type === 'time_freeze' && mode !== 'rapid') {
      onToast('Time Freeze works in Arcade Rapid Fire mode! 🧊', 'info');
      return;
    }

    try {
      const res = await api.usePowerup(type);
      onPowerupsChange(res.powerups);
      setUsedPowerupOnQ((prev) => new Set(prev).add(type));

      if (type === 'fifty_fifty') {
        sfx.powerup();
        const wrongIdxs = [0, 1, 2, 3].filter((i) => i !== currentQ.correct_option);
        const toHide = wrongIdxs.sort(() => Math.random() - 0.5).slice(0, 2);
        setHiddenOptions(toHide);
        onToast('50-50 Zap! 2 wrong options cleared ✂️', 'good');
      } else if (type === 'hint_peek') {
        sfx.powerup();
        setShowHint(true);
        onToast('Formula / Hint unlocked! 💡', 'good');
      } else if (type === 'time_freeze') {
        sfx.freeze();
        setFreezeLeft(10);
        onToast('Time frozen for 10 seconds! Breathe easy 🧊', 'good');
      }
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleBookmark = async () => {
    if (!currentQ) return;
    try {
      const res = await api.toggleBookmark(currentQ.id);
      sfx.tap();
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (res.bookmarked) next.add(currentQ.id);
        else next.delete(currentQ.id);
        return next;
      });
      onToast(res.bookmarked ? 'Bookmarked to Revenge List!' : 'Bookmark removed', 'info');
    } catch {
      onToast('Could not update bookmark right now.', 'warm');
    }
  };

  if (summaryResult) {
    return (
      <SessionSummary
        mode={mode}
        language={lang}
        answers={answers}
        result={summaryResult}
        onPlayAgain={onPlayAgain}
        onClose={onClose}
      />
    );
  }

  if (!currentQ) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-6 text-center"
        style={{ background: 'var(--bg)' }}
      >
        <div className="surface-card p-6 max-w-sm space-y-4">
          <div className="text-4xl">🏆</div>
          <h2 className="font-display text-xl font-bold">No Active Mistakes!</h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Your Revenge List is spotless right now. Play a Chill or Rapid Fire round first!
          </p>
          <button type="button" onClick={onClose} className="w-full py-3 rounded-2xl btn-arcade font-bold text-sm">
            Back to Play
          </button>
        </div>
      </div>
    );
  }

  const progressPct = ((index + (revealed ? 1 : 0)) / questions.length) * 100;
  const questionText = showHindi ? currentQ.question_hi : currentQ.question_en;
  const optionList = showHindi ? currentQ.options.hi : currentQ.options.en;

  const bossHpPct = mode === 'boss'
    ? Math.max(0, 100 - answers.filter((a) => a.is_correct).length * 20)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{
        background: 'var(--bg)',
        backgroundImage: freezeLeft > 0
          ? 'radial-gradient(circle at 50% 0%, rgba(56,189,248,0.32), transparent 55%)'
          : 'var(--bg-glow)',
      }}
    >
      {/* Arena Header */}
      <div className="safe-pt px-4 md:px-6 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-md md:max-w-2xl mx-auto space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full surface-soft flex items-center justify-center shrink-0"
              aria-label="Exit game"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Progress bar */}
            <div className="flex-1 h-3 rounded-full overflow-hidden surface-soft">
              <motion.div
                className="h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.3 }}
                style={{
                  background:
                    mode === 'boss'
                      ? 'linear-gradient(90deg, #f59e0b, #ec4899)'
                      : mode === 'revenge'
                      ? 'linear-gradient(90deg, #fb7185, #a855f7)'
                      : 'linear-gradient(90deg, var(--primary), var(--mint))',
                }}
              />
            </div>

            {mode === 'rapid' ? (
              <div
                className="px-3 py-1 rounded-full text-xs font-display font-bold flex items-center gap-1 shrink-0"
                style={{
                  background:
                    freezeLeft > 0
                      ? 'rgba(56,189,248,0.2)'
                      : secondsLeft <= 12
                      ? 'rgba(251,113,133,0.2)'
                      : 'var(--surface-2)',
                  color:
                    freezeLeft > 0
                      ? 'var(--sky)'
                      : secondsLeft <= 12
                      ? 'var(--rose)'
                      : 'var(--text)',
                }}
              >
                {freezeLeft > 0 ? (
                  <>
                    <Snowflake className="w-3.5 h-3.5" /> {freezeLeft}s
                  </>
                ) : (
                  <>{secondsLeft}s</>
                )}
              </div>
            ) : (
              <span className="text-xs font-bold shrink-0" style={{ color: 'var(--text-muted)' }}>
                {index + 1}/{questions.length}
              </span>
            )}
          </div>

          {/* Mode status strip */}
          <div className="flex items-center justify-between text-[11px] font-bold">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="px-2 py-0.5 rounded-full"
                style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                {currentQ.subject}
              </span>
              <span className="px-2 py-0.5 rounded-full surface-soft" style={{ color: 'var(--text-muted)' }}>
                {currentQ.exam_tag}
              </span>
              {negativeMarking && (
                <span
                  className="px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(251,113,133,0.14)', color: 'var(--rose)' }}
                >
                  +2 / -0.5
                </span>
              )}
              {combo >= 2 && (
                <span
                  className="px-2 py-0.5 rounded-full flex items-center gap-0.5"
                  style={{ background: 'rgba(251,191,36,0.2)', color: 'var(--amber)' }}
                >
                  <Flame className="w-3 h-3 fill-current" /> {combo} streak {mode === 'rapid' ? `· ${multiplier}x` : ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {isBilingualAllowed && (
                <button
                  type="button"
                  onClick={handleToggleLang}
                  className="px-2.5 py-1 rounded-full surface-soft flex items-center gap-1 active:scale-95 transition"
                  style={{ color: 'var(--sky)' }}
                >
                  <Languages className="w-3.5 h-3.5" />
                  {lang === 'en' ? 'हिन्दी' : 'ENG'}
                </button>
              )}
              <button
                type="button"
                onClick={handleBookmark}
                className="w-7 h-7 rounded-full surface-soft flex items-center justify-center active:scale-95 transition"
                style={{ color: bookmarkedIds.has(currentQ.id) ? 'var(--amber)' : 'var(--text-muted)' }}
                aria-label="Bookmark question"
              >
                <Bookmark className={`w-3.5 h-3.5 ${bookmarkedIds.has(currentQ.id) ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Boss HP bar or Revenge mastery meter */}
          {mode === 'boss' && (
            <div className="surface-soft rounded-xl px-3 py-1.5 flex items-center gap-2">
              <span className="text-sm">👾</span>
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-bold mb-0.5">
                  <span>Weekly Mini-Boss</span>
                  <span style={{ color: 'var(--amber)' }}>HP {bossHpPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/20 overflow-hidden">
                  <motion.div
                    animate={{ width: `${bossHpPct}%` }}
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg, #fb7185, #f59e0b)' }}
                  />
                </div>
              </div>
            </div>
          )}

          {mode === 'revenge' && (
            <div className="surface-soft rounded-xl px-3 py-1.5 flex items-center justify-between text-[11px] font-bold">
              <span className="flex items-center gap-1.5" style={{ color: 'var(--rose)' }}>
                <Swords className="w-3.5 h-3.5" /> Revenge Progress
              </span>
              <span style={{ color: 'var(--mint)' }}>
                {currentQ.mastered_count || 0}/2 wins to defeat
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Question Canvas */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 md:py-8">
        <div className="max-w-md md:max-w-2xl mx-auto space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentQ.id}-${lang}`}
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -22 }}
              transition={{ duration: 0.18 }}
              className="space-y-3.5"
            >
              {/* Question card */}
              <div className="surface-card p-5 md:p-7 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Topic: {currentQ.topic}
                </div>
                <p className="text-[17px] md:text-xl leading-relaxed font-semibold whitespace-pre-line">{questionText}</p>
              </div>

              {/* Hint bubble if unlocked */}
              <AnimatePresence>
                {showHint && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl px-4 py-3 text-xs font-semibold flex items-start gap-2 border"
                    style={{
                      background: 'rgba(251,191,36,0.14)',
                      borderColor: 'rgba(251,191,36,0.35)',
                      color: 'var(--amber)',
                    }}
                  >
                    <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{currentQ.hint}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Options A/B/C/D (stacked on mobile, 2x2 grid on desktop) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3">
                {optionList.map((optText, i) => {
                  const isHidden = hiddenOptions.includes(i);
                  const isCorrect = i === currentQ.correct_option;
                  const isSelected = selected === i;

                  let borderCol = 'var(--border)';
                  let bgCol = 'var(--surface-2)';
                  let badgeBg = 'var(--surface)';
                  let badgeColor = 'var(--text-muted)';

                  if (revealed) {
                    if (isCorrect) {
                      borderCol = 'var(--mint)';
                      bgCol = 'rgba(52,211,153,0.18)';
                      badgeBg = 'var(--mint)';
                      badgeColor = '#06281c';
                    } else if (isSelected) {
                      borderCol = 'var(--amber)';
                      bgCol = 'rgba(251,191,36,0.16)';
                      badgeBg = 'var(--amber)';
                      badgeColor = '#2e1d03';
                    }
                  }

                  return (
                    <motion.button
                      key={i}
                      type="button"
                      disabled={revealed || isHidden}
                      onClick={() => handleSelectOption(i)}
                      whileTap={!revealed && !isHidden ? { scale: 0.98 } : undefined}
                      className="w-full option-btn rounded-2xl px-4 py-3.5 text-left flex items-center gap-3 min-h-[58px]"
                      style={{
                        borderColor: borderCol,
                        background: bgCol,
                        opacity: isHidden ? 0.25 : 1,
                        textDecoration: isHidden ? 'line-through' : 'none',
                      }}
                    >
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-display font-bold shrink-0"
                        style={{ background: badgeBg, color: badgeColor }}
                      >
                        {LETTERS[i]}
                      </span>
                      <span className="text-sm font-semibold leading-snug flex-1">{optText}</span>
                      {revealed && isCorrect && <span className="text-base">✅</span>}
                      {revealed && isSelected && !isCorrect && <span className="text-base">💪</span>}
                    </motion.button>
                  );
                })}
              </div>

              {/* Instant Warm Feedback + 2-Line Trick */}
              <AnimatePresence>
                {revealed && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl p-4 border space-y-1.5"
                    style={{
                      background:
                        selected === currentQ.correct_option
                          ? 'rgba(52,211,153,0.14)'
                          : 'rgba(251,191,36,0.13)',
                      borderColor:
                        selected === currentQ.correct_option
                          ? 'rgba(52,211,153,0.4)'
                          : 'rgba(251,191,36,0.4)',
                    }}
                  >
                    <div
                      className="font-display font-bold text-sm"
                      style={{
                        color:
                          selected === currentQ.correct_option ? 'var(--mint)' : 'var(--amber)',
                      }}
                    >
                      {feedback}
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text)' }}>
                      ⚡ <strong>Quick trick:</strong> {currentQ.explanation}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Power-ups & Action Bar */}
      <div
        className="safe-pb pt-2.5 px-4 md:px-6 border-t"
        style={{
          background: 'color-mix(in srgb, var(--surface) 92%, transparent)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="max-w-md md:max-w-2xl mx-auto space-y-2.5">
          {!revealed ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handlePowerup('fifty_fifty')}
                disabled={usedPowerupOnQ.has('fifty_fifty') || powerups.fifty_fifty <= 0}
                className="surface-soft rounded-xl py-2 px-2 flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 transition disabled:opacity-40"
              >
                <Scissors className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>50-50</span>
                <span className="text-[10px] opacity-70">({powerups.fifty_fifty})</span>
              </button>

              <button
                type="button"
                onClick={() => handlePowerup('hint_peek')}
                disabled={usedPowerupOnQ.has('hint_peek') || powerups.hint_peek <= 0}
                className="surface-soft rounded-xl py-2 px-2 flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 transition disabled:opacity-40"
              >
                <Lightbulb className="w-3.5 h-3.5" style={{ color: 'var(--amber)' }} />
                <span>Hint</span>
                <span className="text-[10px] opacity-70">({powerups.hint_peek})</span>
              </button>

              <button
                type="button"
                onClick={() => handlePowerup('time_freeze')}
                disabled={mode !== 'rapid' || freezeLeft > 0 || powerups.time_freeze <= 0}
                className="surface-soft rounded-xl py-2 px-2 flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 transition disabled:opacity-40"
              >
                <Snowflake className="w-3.5 h-3.5" style={{ color: 'var(--sky)' }} />
                <span>Freeze</span>
                <span className="text-[10px] opacity-70">({powerups.time_freeze})</span>
              </button>
            </div>
          ) : null}

          {revealed ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleNext}
              className="w-full py-3.5 rounded-2xl btn-arcade font-display font-bold text-base flex items-center justify-center gap-2"
            >
              {submitting
                ? 'Wrapping up...'
                : index + 1 >= questions.length
                ? 'See Rewards & Summary'
                : 'Next Question'}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSkip}
              className="w-full py-2.5 rounded-xl text-xs font-bold transition"
              style={{ color: 'var(--text-muted)' }}
            >
              Skip gently (0 marks) →
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
