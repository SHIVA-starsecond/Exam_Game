import type {
  BootstrapData,
  CustomReward,
  GameMode,
  PowerupType,
  Question,
  RankInfo,
  SessionCompleteResult,
  UserProfile,
  WeeklyTopic,
} from '../types';
import { localStore } from './localStore';

export const IS_BROWSER_STORAGE = import.meta.env.VITE_STORAGE_MODE === 'browser';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went gently sideways — please try again.');
  }
  return data as T;
}

const serverApi = {
  bootstrap: () => request<BootstrapData>('/api/bootstrap'),

  updateUser: (patch: Partial<UserProfile>) =>
    request<{ user: UserProfile; rank: RankInfo }>('/api/user', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  saveWeeklyTopics: (payload: { week_label?: string; subject: string; topics: string[] }) =>
    request<WeeklyTopic>('/api/weekly-topics', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteWeeklyTopic: (id: number) =>
    request<{ ok: boolean }>(`/api/weekly-topics/${id}`, { method: 'DELETE' }),

  fetchQuestions: (params: {
    mode: GameMode;
    subjects?: string[];
    topics?: string[];
    limit?: number;
  }) => {
    const qs = new URLSearchParams({ mode: params.mode });
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.subjects?.length) qs.set('subjects', params.subjects.join(','));
    if (params.topics?.length) qs.set('topics', params.topics.join(','));
    return request<{ questions: Question[]; mode: GameMode }>(`/api/questions?${qs.toString()}`);
  },

  generateQuestions: (payload: {
    subject: string;
    topics: string[];
    count?: number;
    exam_tag?: string;
  }) =>
    request<{
      source: 'llm' | 'seed_fallback';
      provider?: string;
      message?: string;
      questions: Question[];
    }>('/api/questions/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleBookmark: (question_id: string) =>
    request<{ bookmarked: boolean }>('/api/mistakes/bookmark', {
      method: 'POST',
      body: JSON.stringify({ question_id }),
    }),

  usePowerup: (type: PowerupType) =>
    request<{ ok: boolean; powerups: Record<PowerupType, number> }>('/api/powerups/use', {
      method: 'POST',
      body: JSON.stringify({ type }),
    }),

  buyPowerup: (type: PowerupType) =>
    request<{ ok: boolean; user: UserProfile }>('/api/powerups/buy', {
      method: 'POST',
      body: JSON.stringify({ type }),
    }),

  completeSession: (payload: {
    mode: GameMode;
    answers: {
      question_id: string;
      selected_option: number | null;
      time_ms: number;
      multiplier: number;
    }[];
    time_taken_sec: number;
    best_combo: number;
    negative_marking: boolean;
  }) =>
    request<SessionCompleteResult>('/api/sessions/complete', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  unlockTheme: (theme_id: string) =>
    request<{ user: UserProfile; alreadyUnlocked?: boolean; badgeUnlocked?: boolean }>(
      '/api/shop/unlock-theme',
      {
        method: 'POST',
        body: JSON.stringify({ theme_id }),
      }
    ),

  createReward: (payload: { title: string; coin_cost: number; emoji: string }) =>
    request<CustomReward>('/api/rewards', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  redeemReward: (id: number) =>
    request<{ reward: CustomReward; user: UserProfile; badgeUnlocked?: boolean }>(
      `/api/rewards/${id}/redeem`,
      { method: 'POST' }
    ),

  deleteReward: (id: number) =>
    request<{ ok: boolean }>(`/api/rewards/${id}`, { method: 'DELETE' }),

  addGoal: localStore.addGoal,
  toggleGoal: localStore.toggleGoal,
  deleteGoal: localStore.deleteGoal,
  carryOverGoals: localStore.carryOverGoals,
  saveRoadmap: localStore.saveRoadmap,
  deleteRoadmap: localStore.deleteRoadmap,
  toggleRoadmapTask: localStore.toggleRoadmapTask,
  rebalanceRoadmapById: localStore.rebalanceRoadmapById,
};

export const api = IS_BROWSER_STORAGE ? localStore : serverApi;
