import type {
  BootstrapData,
  CustomReward,
  DailyGoal,
  GameMode,
  GoalSubject,
  PowerupType,
  Question,
  RadarData,
  RadarItem,
  RankInfo,
  SessionCompleteResult,
  SessionRecord,
  StudyRoadmap,
  Subject,
  UserProfile,
  WeeklyTopic,
} from '../types';
import { rebalanceRoadmap } from './roadmapScheduler';
import {
  CLIENT_BADGES,
  CLIENT_POWERUP_CATALOG,
  CLIENT_QUESTIONS,
  CLIENT_RANKS,
  CLIENT_STARTER_REWARDS,
  CLIENT_STARTER_WEEKLY_TOPICS,
  CLIENT_THEMES,
} from './seedData';
import { EXPANDED_PYQ_BANK } from './pyqBank';
import { generateEndlessBatch } from './endlessGenerator';

const ALL_SEEDED_QUESTIONS: Question[] = [...CLIENT_QUESTIONS, ...EXPANDED_PYQ_BANK];
const STORAGE_KEY = 'examsprint_state_v1';
let saveListener: ((state: PersistedState) => void) | null = null;

export function setOnStateSave(listener: ((state: PersistedState) => void) | null) {
  saveListener = listener;
}

export function getRawPersistedState(): PersistedState {
  return loadState();
}

export function replaceRawPersistedState(incoming: PersistedState) {
  const existingIds = new Set((incoming.questions || []).map((q) => q.id));
  const mergedQuestions = [...(incoming.questions || [])];
  for (const q of ALL_SEEDED_QUESTIONS) {
    if (!existingIds.has(q.id)) mergedQuestions.push({ ...q });
  }
  const normalized: PersistedState = {
    ...incoming,
    questions: mergedQuestions,
    dailyActivity: incoming.dailyActivity || backfillActivityFromSessions(incoming.sessions || []),
    goals: Array.isArray(incoming.goals) ? incoming.goals : [],
    roadmaps: Array.isArray(incoming.roadmaps) ? incoming.roadmaps : [],
    seenIds: Array.isArray(incoming.seenIds) ? incoming.seenIds : [],
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota errors
  }
}

interface PersistedState {
  user: UserProfile;
  questions: Question[];
  weeklyTopics: WeeklyTopic[];
  mistakes: Question[];
  topicStats: (RadarItem & { total_time_ms: number })[];
  sessions: SessionRecord[];
  rewards: CustomReward[];
  dailyActivity?: Record<string, { questions: number; sessions: number; xp: number; tasks?: number }>;
  goals?: DailyGoal[];
  roadmaps?: StudyRoadmap[];
  seenIds?: string[];
  nextIds: { wt: number; session: number; reward: number };
}

function getLocalDateKey(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function backfillActivityFromSessions(sessions: SessionRecord[]): Record<string, { questions: number; sessions: number; xp: number }> {
  const map: Record<string, { questions: number; sessions: number; xp: number }> = {};
  for (const s of sessions) {
    const key = getLocalDateKey(s.date);
    if (!map[key]) map[key] = { questions: 0, sessions: 0, xp: 0 };
    map[key].questions += s.total_questions || 0;
    map[key].sessions += 1;
    map[key].xp += s.xp_earned || 0;
  }
  return map;
}

function getIsoWeekLabel(date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function computeRank(xp: number): RankInfo {
  const PRESTIGE_STEP = 1500;
  let current = CLIENT_RANKS[0];
  let next: (typeof CLIENT_RANKS)[number] | null = CLIENT_RANKS[1] || null;
  for (let i = 0; i < CLIENT_RANKS.length; i++) {
    if (xp >= CLIENT_RANKS[i].minXp) {
      current = CLIENT_RANKS[i];
      next = CLIENT_RANKS[i + 1] || null;
    }
  }
  if (!next) {
    // Infinite Prestige levels beyond the top rank!
    const extraXp = Math.max(0, xp - current.minXp);
    const prestigeLv = Math.floor(extraXp / PRESTIGE_STEP) + 1;
    const lvStart = current.minXp + (prestigeLv - 1) * PRESTIGE_STEP;
    const lvNext = lvStart + PRESTIGE_STEP;
    const progress = Math.min(100, Math.round(((xp - lvStart) / PRESTIGE_STEP) * 100));
    const displayName = prestigeLv > 1 ? `${current.name} Lv. ${prestigeLv}` : current.name;
    return {
      ...current,
      name: displayName,
      title: displayName,
      xp,
      nextRank: `${current.name} Lv. ${prestigeLv + 1}`,
      nextRankXp: lvNext,
      progress,
    };
  }
  const progress = Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100));
  return {
    ...current,
    xp,
    nextRank: next.name,
    nextRankXp: next.minXp,
    progress,
  };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createInitialState(): PersistedState {
  const currentWeek = getIsoWeekLabel();
  const starterMistakes = ['q-math-1', 'q-hin-5']
    .map((id) => CLIENT_QUESTIONS.find((q) => q.id === id))
    .filter((q): q is Question => Boolean(q))
    .map((q) => ({ ...q, mastered_count: 0, bookmarked: false, status: 'active' as const, wrong_choice: 0 }));

  return {
    user: {
      id: 1,
      name: 'Aspirant',
      target_exams: ['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C & D', 'DSSSB'],
      daily_streak: 3,
      last_played_date: new Date().toISOString().slice(0, 10),
      total_xp: 210,
      coins: 360,
      current_rank: 'Rookie',
      active_theme: 'midnight-neon',
      color_mode: 'dark',
      unlocked_themes: ['pastel-calm', 'midnight-neon'],
      unlocked_badges: ['first-sprint', 'streak-3'],
      powerups: { fifty_fifty: 3, hint_peek: 3, time_freeze: 2 },
      negative_marking: false,
      language: 'en',
      sound_enabled: true,
      questions_per_round: 10,
    },
    questions: ALL_SEEDED_QUESTIONS.map((q) => ({ ...q })),
    seenIds: [],
    weeklyTopics: CLIENT_STARTER_WEEKLY_TOPICS.map((wt, idx) => ({
      id: idx + 1,
      week_label: currentWeek,
      subject: wt.subject,
      topics: [...wt.topics],
      created_at: new Date().toISOString(),
    })),
    mistakes: starterMistakes,
    topicStats: [
      { subject: 'Maths', topic: 'Percentage', attempts: 4, correct: 1, total_time_ms: 52000, accuracy: 25, avg_speed_sec: 13.0 },
      { subject: 'GK/GS', topic: 'Fundamental Rights', attempts: 5, correct: 5, total_time_ms: 22000, accuracy: 100, avg_speed_sec: 4.4 },
      { subject: 'English', topic: 'Idioms & Phrases', attempts: 4, correct: 3, total_time_ms: 21000, accuracy: 75, avg_speed_sec: 5.25 },
      { subject: 'Reasoning', topic: 'Number Series', attempts: 4, correct: 2, total_time_ms: 42000, accuracy: 50, avg_speed_sec: 10.5 },
      { subject: 'Hindi', topic: 'Sandhi', attempts: 3, correct: 3, total_time_ms: 15000, accuracy: 100, avg_speed_sec: 5.0 },
      { subject: 'Hindi', topic: 'Paryayvachi', attempts: 3, correct: 1, total_time_ms: 27000, accuracy: 33.3, avg_speed_sec: 9.0 },
    ],
    sessions: [],
    dailyActivity: {},
    goals: [],
    roadmaps: [],
    rewards: CLIENT_STARTER_REWARDS.map((r, idx) => ({
      id: idx + 1,
      title: r.title,
      coin_cost: r.coin_cost,
      emoji: r.emoji,
      times_redeemed: 0,
      created_at: new Date().toISOString(),
    })),
    nextIds: { wt: 10, session: 1, reward: 10 },
  };
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && parsed.user && Array.isArray(parsed.questions)) {
        // Auto-merge newly added verified PYQs for existing users without losing progress!
        const existingIds = new Set(parsed.questions.map((q) => q.id));
        let added = false;
        for (const q of ALL_SEEDED_QUESTIONS) {
          if (!existingIds.has(q.id)) {
            parsed.questions.push({ ...q });
            added = true;
          }
        }
        if (!Array.isArray(parsed.seenIds)) parsed.seenIds = [];
        if (typeof parsed.user.questions_per_round !== 'number') {
          parsed.user.questions_per_round = 10;
        }
        if (!parsed.dailyActivity || typeof parsed.dailyActivity !== 'object') {
          parsed.dailyActivity = backfillActivityFromSessions(parsed.sessions || []);
          added = true;
        }
        if (!Array.isArray(parsed.goals)) {
          parsed.goals = [];
          added = true;
        }
        if (!Array.isArray(parsed.roadmaps)) {
          parsed.roadmaps = [];
          added = true;
        }
        if (added) saveState(parsed);
        return parsed;
      }
    }
  } catch {
    // ignore corrupt storage and re-seed
  }
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

function saveState(state: PersistedState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
  if (saveListener) {
    try {
      saveListener(state);
    } catch {
      // keep local UI snappy even if cloud sync hook fails
    }
  }
}

function buildRadar(state: PersistedState): RadarData {
  const mastered: RadarItem[] = [];
  const warming: RadarItem[] = [];
  const needs_love: RadarItem[] = [];
  const sorted = [...state.topicStats].sort((a, b) => a.accuracy - b.accuracy || b.avg_speed_sec - a.avg_speed_sec);

  for (const r of sorted) {
    const item: RadarItem = {
      subject: r.subject,
      topic: r.topic,
      attempts: r.attempts,
      correct: r.correct,
      accuracy: Number(r.accuracy.toFixed(1)),
      avg_speed_sec: Number(r.avg_speed_sec.toFixed(1)),
    };
    if (r.accuracy > 80 && r.avg_speed_sec <= 10) mastered.push({ ...item, bucket: 'mastered' });
    else if (r.accuracy < 50 || r.avg_speed_sec > 12) needs_love.push({ ...item, bucket: 'needs_love' });
    else warming.push({ ...item, bucket: 'warming' });
  }

  return { mastered, warming, needs_love, all: sorted };
}

function awardBadge(state: PersistedState, badgeId: string): boolean {
  if (!state.user.unlocked_badges.includes(badgeId)) {
    state.user.unlocked_badges.push(badgeId);
    return true;
  }
  return false;
}

export const localStore = {
  async bootstrap(): Promise<BootstrapData> {
    const state = loadState();
    const active = state.mistakes.filter((m) => m.status === 'active');
    const defeated = state.mistakes.filter((m) => m.status === 'defeated');
    const countsMap = new Map<string, number>();
    for (const q of state.questions) countsMap.set(q.subject, (countsMap.get(q.subject) || 0) + 1);

    return {
      user: state.user,
      rank: computeRank(state.user.total_xp),
      ranks: CLIENT_RANKS,
      themes: CLIENT_THEMES,
      powerupCatalog: CLIENT_POWERUP_CATALOG,
      badges: CLIENT_BADGES,
      weeklyTopics: [...state.weeklyTopics].sort((a, b) => b.id - a.id),
      mistakes: { active, defeated },
      radar: buildRadar(state),
      sessions: state.sessions.slice(0, 15),
      rewards: [...state.rewards].sort((a, b) => a.coin_cost - b.coin_cost || a.id - b.id),
      dailyActivity: state.dailyActivity || {},
      goals: state.goals || [],
      roadmaps: state.roadmaps || [],
      meta: {
        totalQuestions: state.questions.filter((q) => q.source !== 'endless').length,
        subjectCounts: [...countsMap.entries()].map(([subject, count]) => ({ subject, count })),
        currentWeek: getIsoWeekLabel(),
        llmConfigured: false,
      },
    };
  },

  async updateUser(patch: Partial<UserProfile>) {
    const state = loadState();
    state.user = { ...state.user, ...patch };
    saveState(state);
    return { user: state.user, rank: computeRank(state.user.total_xp) };
  },

  async saveWeeklyTopics(payload: { week_label?: string; subject: string; topics: string[] }) {
    const state = loadState();
    const weekLabel = payload.week_label || getIsoWeekLabel();
    const cleanTopics = [...new Set(payload.topics.map((t) => t.trim()).filter(Boolean))];
    const existing = state.weeklyTopics.find(
      (w) => w.week_label === weekLabel && w.subject === payload.subject
    );
    if (existing) {
      existing.topics = [...new Set([...existing.topics, ...cleanTopics])];
      saveState(state);
      return existing;
    }
    const created: WeeklyTopic = {
      id: state.nextIds.wt++,
      week_label: weekLabel,
      subject: payload.subject as Subject,
      topics: cleanTopics,
      created_at: new Date().toISOString(),
    };
    state.weeklyTopics.push(created);
    saveState(state);
    return created;
  },

  async deleteWeeklyTopic(id: number) {
    const state = loadState();
    state.weeklyTopics = state.weeklyTopics.filter((w) => w.id !== id);
    saveState(state);
    return { ok: true };
  },

  async fetchQuestions(params: { mode: GameMode; subjects?: string[]; topics?: string[]; limit?: number }) {
    const state = loadState();
    const limit = Math.max(1, Math.min(50, params.limit || 10));

    if (params.mode === 'revenge') {
      const active = state.mistakes.filter((m) => m.status === 'active');
      return { questions: shuffle(active).slice(0, limit), mode: params.mode };
    }

    const seenIds = new Set<string>(state.seenIds || []);
    const subjectsFilter = (params.subjects || []).filter((s) => s !== 'All') as Subject[];

    if (params.mode === 'boss') {
      // Pull up to 2 active mistakes / weak topics + fill remaining with fresh endless PYQs
      const activeMistakes = shuffle(state.mistakes.filter((m) => m.status === 'active')).slice(0, 2);
      const bossPool: Question[] = [...activeMistakes];
      const weakSubjects = [...new Set(
        state.topicStats
          .filter((r) => r.accuracy < 75 || r.avg_speed_sec > 10)
          .map((r) => r.subject as Subject)
      )];
      const fresh = generateEndlessBatch({
        subjects: weakSubjects.length ? weakSubjects : subjectsFilter,
        topics: params.topics || [],
        count: Math.max(0, 5 - bossPool.length),
        staticBank: state.questions.filter((q) => q.source !== 'endless'),
        seenIds,
      });
      for (const q of fresh) {
        if (bossPool.length >= 5) break;
        if (!bossPool.some((x) => x.id === q.id)) bossPool.push(q);
      }
      // Save generated questions temporarily so session completion, bookmarks, and Revenge Mode work seamlessly
      state.seenIds = [...seenIds].slice(-120);
      for (const q of bossPool) {
        if (q.source === 'endless' && !state.questions.some((x) => x.id === q.id)) {
          state.questions.push(q);
        }
      }
      if (state.questions.length > 320) {
        const keepSeed = state.questions.filter((q) => q.source !== 'endless');
        const keepRecent = state.questions.filter((q) => q.source === 'endless').slice(-120);
        state.questions = [...keepSeed, ...keepRecent];
      }
      saveState(state);
      return { questions: shuffle(bossPool).slice(0, 5), mode: 'boss' as GameMode };
    }

    // Chill / Rapid Fire: endless fresh Maths & Reasoning + smart non-repeating factual PYQ rotation
    const batch = generateEndlessBatch({
      subjects: subjectsFilter,
      topics: params.topics || [],
      count: limit,
      staticBank: state.questions.filter((q) => q.source !== 'endless'),
      seenIds,
    });

    state.seenIds = [...seenIds].slice(-120);
    for (const q of batch) {
      if (q.source === 'endless' && !state.questions.some((x) => x.id === q.id)) {
        state.questions.push(q);
      }
    }
    if (state.questions.length > 320) {
      const keepSeed = state.questions.filter((q) => q.source !== 'endless');
      const keepRecent = state.questions.filter((q) => q.source === 'endless').slice(-120);
      state.questions = [...keepSeed, ...keepRecent];
    }
    saveState(state);

    return { questions: shuffle(batch), mode: params.mode };
  },

  async generateQuestions(payload: { subject: string; topics: string[]; count?: number; exam_tag?: string }) {
    const count = Math.max(1, Math.min(50, payload.count || 10));
    try {
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.source === 'llm' && Array.isArray(data.questions) && data.questions.length > 0) {
          const state = loadState();
          for (const q of data.questions) {
            if (!state.questions.some((x) => x.id === q.id)) state.questions.push(q);
          }
          saveState(state);
          return data;
        }
      }
    } catch {
      // gracefully use endless procedural + verified PYQ bank
    }

    const state = loadState();
    const seenIds = new Set<string>(state.seenIds || []);
    const batch = generateEndlessBatch({
      subjects: [payload.subject as Subject],
      topics: payload.topics,
      count,
      staticBank: state.questions.filter((q) => q.source !== 'endless'),
      seenIds,
    });
    state.seenIds = [...seenIds].slice(-120);
    for (const q of batch) {
      if (q.source === 'endless' && !state.questions.some((x) => x.id === q.id)) {
        state.questions.push(q);
      }
    }
    saveState(state);

    return {
      source: 'seed_fallback' as const,
      message: `Generated ${batch.length} fresh ${payload.subject} PYQ-style questions! ∞`,
      questions: batch,
    };
  },

  async toggleBookmark(question_id: string) {
    const state = loadState();
    const q = state.questions.find((x) => x.id === question_id);
    if (!q) return { bookmarked: false };
    const existing = state.mistakes.find((m) => m.id === question_id);
    if (existing) {
      existing.bookmarked = !existing.bookmarked;
      saveState(state);
      return { bookmarked: Boolean(existing.bookmarked) };
    }
    state.mistakes.push({
      ...q,
      mastered_count: 0,
      bookmarked: true,
      status: 'active',
      wrong_choice: null,
    });
    saveState(state);
    return { bookmarked: true };
  },

  async usePowerup(type: PowerupType) {
    const state = loadState();
    if ((state.user.powerups[type] || 0) <= 0) {
      throw new Error('Out of this lifeline! Restock in the Shop with Coins.');
    }
    state.user.powerups[type] -= 1;
    saveState(state);
    return { ok: true, powerups: { ...state.user.powerups } };
  },

  async buyPowerup(type: PowerupType) {
    const item = CLIENT_POWERUP_CATALOG.find((p) => p.id === type);
    if (!item) throw new Error('Invalid power-up');
    const state = loadState();
    if (state.user.coins < item.cost) {
      throw new Error(`Need ${item.cost} Coins to grab ${item.name}!`);
    }
    state.user.coins -= item.cost;
    state.user.powerups[type] = (state.user.powerups[type] || 0) + 1;
    saveState(state);
    return { ok: true, user: state.user };
  },

  async completeSession(payload: {
    mode: GameMode;
    answers: { question_id: string; selected_option: number | null; time_ms: number; multiplier: number }[];
    time_taken_sec: number;
    best_combo: number;
    negative_marking: boolean;
  }): Promise<SessionCompleteResult> {
    const state = loadState();
    const subjectsSet = new Set<string>();
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let rawScore = 0;
    let coinsEarned = 0;
    let xpEarned = 0;
    let defeatedNow = 0;
    const newlyUnlockedBadges: string[] = [];

    for (const ans of payload.answers) {
      const q =
        state.questions.find((x) => x.id === ans.question_id) ||
        state.mistakes.find((x) => x.id === ans.question_id);
      if (!q) continue;
      subjectsSet.add(q.subject);
      const elapsedMs = Math.max(500, ans.time_ms || 5000);
      const isSkipped = ans.selected_option === null || ans.selected_option === undefined;
      const isCorrect = !isSkipped && ans.selected_option === q.correct_option;

      if (isSkipped) {
        skippedCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
        rawScore += 2;
        const mult = payload.mode === 'rapid' ? Math.min(3, Math.max(1, ans.multiplier || 1)) : 1;
        coinsEarned += 12 * mult;
        xpEarned += 20 * mult;
      } else {
        wrongCount += 1;
        if (payload.negative_marking) rawScore -= 0.5;
      }

      if (!isSkipped) {
        const stat = state.topicStats.find((s) => s.subject === q.subject && s.topic === q.topic);
        if (stat) {
          stat.attempts += 1;
          stat.correct += isCorrect ? 1 : 0;
          stat.total_time_ms += elapsedMs;
          stat.accuracy = (stat.correct / stat.attempts) * 100;
          stat.avg_speed_sec = stat.total_time_ms / stat.attempts / 1000;
        } else {
          state.topicStats.push({
            subject: q.subject,
            topic: q.topic,
            attempts: 1,
            correct: isCorrect ? 1 : 0,
            total_time_ms: elapsedMs,
            accuracy: isCorrect ? 100 : 0,
            avg_speed_sec: elapsedMs / 1000,
          });
        }
      }

      if (!isCorrect && !isSkipped) {
        const existing = state.mistakes.find((m) => m.id === q.id);
        if (existing) {
          existing.wrong_choice = ans.selected_option;
          existing.mastered_count = 0;
          existing.status = 'active';
        } else {
          state.mistakes.push({
            ...q,
            wrong_choice: ans.selected_option,
            mastered_count: 0,
            bookmarked: false,
            status: 'active',
          });
        }
      } else if (isCorrect && payload.mode === 'revenge') {
        const m = state.mistakes.find((x) => x.id === q.id);
        if (m && m.status === 'active') {
          m.mastered_count = (m.mastered_count || 0) + 1;
          if (m.mastered_count >= 2) {
            m.status = 'defeated';
            defeatedNow += 1;
            coinsEarned += 40;
            xpEarned += 60;
          }
        }
      }
    }

    let bossChestWon = false;
    if (payload.mode === 'boss' && correctCount >= 3) {
      bossChestWon = true;
      coinsEarned += 150;
      xpEarned += 180;
    }

    coinsEarned += 20;
    xpEarned += 25;

    const totalQuestions = payload.answers.length;
    const accuracy = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 100).toFixed(1)) : 0;
    const totalTime = Math.max(1, Math.round(payload.time_taken_sec));
    const avgSpeedSec = totalQuestions > 0 ? Number((totalTime / totalQuestions).toFixed(1)) : 0;

    const today = getLocalDateKey();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = getLocalDateKey(yesterdayDate);
    if (state.user.last_played_date !== today) {
      state.user.daily_streak =
        state.user.last_played_date === yesterday ? state.user.daily_streak + 1 : 1;
      state.user.last_played_date = today;
    }

    const prevRank = computeRank(state.user.total_xp);
    state.user.total_xp += xpEarned;
    state.user.coins += coinsEarned;
    const nextRank = computeRank(state.user.total_xp);
    state.user.current_rank = nextRank.name;

    if (awardBadge(state, 'first-sprint')) newlyUnlockedBadges.push('first-sprint');
    if ((state.user.daily_streak >= 3 || payload.best_combo >= 5) && awardBadge(state, 'streak-3')) {
      newlyUnlockedBadges.push('streak-3');
    }
    if (defeatedNow > 0 && awardBadge(state, 'revenge-slayer')) newlyUnlockedBadges.push('revenge-slayer');
    if (bossChestWon && awardBadge(state, 'boss-buster')) newlyUnlockedBadges.push('boss-buster');

    const sessionRecord: SessionRecord = {
      id: state.nextIds.session++,
      date: new Date().toISOString(),
      mode: payload.mode,
      subjects: [...subjectsSet],
      total_questions: totalQuestions,
      correct_count: correctCount,
      wrong_count: wrongCount,
      skipped_count: skippedCount,
      score: rawScore,
      accuracy,
      time_taken_sec: totalTime,
      avg_speed_sec: avgSpeedSec,
      best_combo: payload.best_combo,
      coins_earned: coinsEarned,
      xp_earned: xpEarned,
      negative_marking: payload.negative_marking,
    };
    state.sessions.unshift(sessionRecord);
    if (!state.dailyActivity) state.dailyActivity = {};
    if (!state.dailyActivity[today]) {
      state.dailyActivity[today] = { questions: 0, sessions: 0, xp: 0 };
    }
    state.dailyActivity[today].questions += totalQuestions;
    state.dailyActivity[today].sessions += 1;
    state.dailyActivity[today].xp += xpEarned;
    saveState(state);

    return {
      session: sessionRecord,
      rewards: {
        coinsEarned,
        xpEarned,
        bossChestWon,
        defeatedNow,
        rankedUp: nextRank.name !== prevRank.name,
        newRank: nextRank.name,
        newlyUnlockedBadges,
      },
      user: state.user,
      rank: nextRank,
      radar: buildRadar(state),
      dailyActivity: { ...state.dailyActivity },
      mistakes: {
        active: state.mistakes.filter((m) => m.status === 'active'),
        defeated: state.mistakes.filter((m) => m.status === 'defeated'),
      },
    };
  },

  async unlockTheme(theme_id: string) {
    const theme = CLIENT_THEMES.find((t) => t.id === theme_id);
    if (!theme) throw new Error('Theme not found');
    const state = loadState();
    if (state.user.unlocked_themes.includes(theme_id)) {
      state.user.active_theme = theme_id;
      saveState(state);
      return { user: state.user, alreadyUnlocked: true };
    }
    if (state.user.coins < theme.cost) {
      throw new Error(`Need ${theme.cost} Coins to unlock ${theme.name}!`);
    }
    state.user.coins -= theme.cost;
    state.user.unlocked_themes.push(theme_id);
    state.user.active_theme = theme_id;
    const badgeUnlocked = state.user.unlocked_themes.length >= 3 && awardBadge(state, 'theme-collector');
    saveState(state);
    return { user: state.user, badgeUnlocked };
  },

  async createReward(payload: { title: string; coin_cost: number; emoji: string }) {
    const state = loadState();
    const reward: CustomReward = {
      id: state.nextIds.reward++,
      title: payload.title.trim(),
      coin_cost: Math.max(20, Math.round(payload.coin_cost || 300)),
      emoji: payload.emoji || '🎁',
      times_redeemed: 0,
      created_at: new Date().toISOString(),
    };
    state.rewards.push(reward);
    saveState(state);
    return reward;
  },

  async redeemReward(id: number) {
    const state = loadState();
    const reward = state.rewards.find((r) => r.id === id);
    if (!reward) throw new Error('Treat not found');
    if (state.user.coins < reward.coin_cost) {
      throw new Error(`Almost there! You need ${reward.coin_cost - state.user.coins} more Coins for this treat.`);
    }
    state.user.coins -= reward.coin_cost;
    reward.times_redeemed += 1;
    const badgeUnlocked = awardBadge(state, 'treat-yourself');
    saveState(state);
    return { reward, user: state.user, badgeUnlocked };
  },

  async deleteReward(id: number) {
    const state = loadState();
    state.rewards = state.rewards.filter((r) => r.id !== id);
    saveState(state);
    return { ok: true };
  },

  async addGoal(payload: { title: string; subject: GoalSubject; date?: string }): Promise<DailyGoal> {
    const state = loadState();
    const title = payload.title.trim();
    if (!title) throw new Error('Please enter a goal title.');
    const goal: DailyGoal = {
      id: `goal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: payload.date || getLocalDateKey(),
      title,
      subject: payload.subject || 'General',
      completed: false,
      created_at: new Date().toISOString(),
    };
    if (!state.goals) state.goals = [];
    state.goals.push(goal);
    saveState(state);
    return goal;
  },

  async toggleGoal(id: string): Promise<{ goal: DailyGoal; user: UserProfile; rank: RankInfo; dailyActivity: Record<string, { questions: number; sessions: number; xp: number; tasks?: number }> }> {
    const state = loadState();
    if (!state.goals) state.goals = [];
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) throw new Error('Goal not found');

    if (!state.dailyActivity) state.dailyActivity = {};
    if (!state.dailyActivity[goal.date]) {
      state.dailyActivity[goal.date] = { questions: 0, sessions: 0, xp: 0, tasks: 0 };
    }
    const dayBucket = state.dailyActivity[goal.date];

    goal.completed = !goal.completed;
    if (goal.completed) {
      goal.completed_at = new Date().toISOString();
      dayBucket.tasks = (dayBucket.tasks || 0) + 1;
      dayBucket.xp = (dayBucket.xp || 0) + 15;
      state.user.coins += 10;
      state.user.total_xp += 15;

      // Completing a goal today keeps your daily study streak alive!
      const today = getLocalDateKey();
      if (goal.date === today && state.user.last_played_date !== today) {
        const y = new Date();
        y.setDate(y.getDate() - 1);
        state.user.daily_streak =
          state.user.last_played_date === getLocalDateKey(y) ? state.user.daily_streak + 1 : 1;
        state.user.last_played_date = today;
      }
    } else {
      goal.completed_at = undefined;
      dayBucket.tasks = Math.max(0, (dayBucket.tasks || 0) - 1);
      dayBucket.xp = Math.max(0, (dayBucket.xp || 0) - 15);
      state.user.coins = Math.max(0, state.user.coins - 10);
      state.user.total_xp = Math.max(0, state.user.total_xp - 15);
    }

    const rank = computeRank(state.user.total_xp);
    state.user.current_rank = rank.name;
    saveState(state);
    return { goal: { ...goal }, user: state.user, rank, dailyActivity: { ...state.dailyActivity } };
  },

  async deleteGoal(id: string) {
    const state = loadState();
    if (!state.goals) state.goals = [];
    const target = state.goals.find((g) => g.id === id);
    if (target && target.completed && state.dailyActivity?.[target.date]) {
      state.dailyActivity[target.date].tasks = Math.max(
        0,
        (state.dailyActivity[target.date].tasks || 0) - 1
      );
    }
    state.goals = state.goals.filter((g) => g.id !== id);
    saveState(state);
    return { ok: true };
  },

  async carryOverGoals(fromDate: string, toDate: string): Promise<number> {
    const state = loadState();
    if (!state.goals) state.goals = [];
    const unfinished = state.goals.filter((g) => g.date === fromDate && !g.completed);
    let moved = 0;
    for (const g of unfinished) {
      const alreadyExists = state.goals.some(
        (x) => x.date === toDate && x.title.toLowerCase() === g.title.toLowerCase()
      );
      if (!alreadyExists) {
        state.goals.push({
          id: `goal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          date: toDate,
          title: g.title,
          subject: g.subject,
          completed: false,
          created_at: new Date().toISOString(),
        });
        moved += 1;
      }
    }
    saveState(state);
    return moved;
  },

  async saveRoadmap(roadmap: StudyRoadmap): Promise<StudyRoadmap> {
    const state = loadState();
    if (!state.roadmaps) state.roadmaps = [];
    const idx = state.roadmaps.findIndex((r) => r.id === roadmap.id);
    if (idx >= 0) state.roadmaps[idx] = roadmap;
    else state.roadmaps.unshift(roadmap);
    saveState(state);
    return roadmap;
  },

  async deleteRoadmap(id: string) {
    const state = loadState();
    state.roadmaps = (state.roadmaps || []).filter((r) => r.id !== id);
    saveState(state);
    return { ok: true };
  },

  async toggleRoadmapTask(roadmapId: string, taskId: string) {
    const state = loadState();
    const rm = (state.roadmaps || []).find((r) => r.id === roadmapId);
    if (!rm) throw new Error('Roadmap not found');
    const task = rm.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Task not found');

    if (!state.dailyActivity) state.dailyActivity = {};
    if (!state.dailyActivity[task.date]) {
      state.dailyActivity[task.date] = { questions: 0, sessions: 0, xp: 0, tasks: 0 };
    }
    const dayBucket = state.dailyActivity[task.date];

    task.completed = !task.completed;
    if (task.completed) {
      task.completed_at = new Date().toISOString();
      dayBucket.tasks = (dayBucket.tasks || 0) + 1;
      dayBucket.xp = (dayBucket.xp || 0) + 15;
      state.user.coins += 10;
      state.user.total_xp += 15;

      const today = getLocalDateKey();
      if (task.date === today && state.user.last_played_date !== today) {
        const y = new Date();
        y.setDate(y.getDate() - 1);
        state.user.daily_streak =
          state.user.last_played_date === getLocalDateKey(y) ? state.user.daily_streak + 1 : 1;
        state.user.last_played_date = today;
      }
    } else {
      task.completed_at = undefined;
      dayBucket.tasks = Math.max(0, (dayBucket.tasks || 0) - 1);
      dayBucket.xp = Math.max(0, (dayBucket.xp || 0) - 15);
      state.user.coins = Math.max(0, state.user.coins - 10);
      state.user.total_xp = Math.max(0, state.user.total_xp - 15);
    }

    rm.updatedAt = new Date().toISOString();
    const rank = computeRank(state.user.total_xp);
    state.user.current_rank = rank.name;
    saveState(state);
    return { task: { ...task }, roadmap: { ...rm }, user: state.user, rank };
  },

  async rebalanceRoadmapById(roadmapId: string, mode: 'keep_deadline' | 'extend_deadline') {
    const state = loadState();
    const idx = (state.roadmaps || []).findIndex((r) => r.id === roadmapId);
    if (idx < 0) throw new Error('Roadmap not found');
    const res = rebalanceRoadmap(state.roadmaps![idx], getLocalDateKey(), mode);
    state.roadmaps![idx] = res.updated;
    saveState(state);
    return res;
  },
};
