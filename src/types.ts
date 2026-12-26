export type Subject = 'Maths' | 'English' | 'GK/GS' | 'Reasoning' | 'Hindi';
export type GoalSubject = Subject | 'General';
export type GameMode = 'chill' | 'rapid' | 'revenge' | 'boss';
export type Language = 'en' | 'hi';
export type ColorMode = 'dark' | 'light';
export type PowerupType = 'fifty_fifty' | 'hint_peek' | 'time_freeze';

export interface Question {
  id: string;
  subject: Subject;
  topic: string;
  exam_tag: string;
  question_en: string;
  question_hi: string;
  options: { en: string[]; hi: string[] };
  correct_option: number;
  hint: string;
  explanation: string;
  source?: string;
  mastered_count?: number;
  bookmarked?: boolean;
  status?: 'active' | 'defeated';
  wrong_choice?: number | null;
}

export interface UserProfile {
  id: number;
  name: string;
  target_exams: string[];
  daily_streak: number;
  last_played_date: string | null;
  total_xp: number;
  coins: number;
  current_rank: string;
  active_theme: string;
  color_mode: ColorMode;
  unlocked_themes: string[];
  unlocked_badges: string[];
  powerups: Record<PowerupType, number>;
  negative_marking: boolean;
  language: Language;
  sound_enabled: boolean;
  questions_per_round?: number;
}

export interface RankInfo {
  name: string;
  title: string;
  minXp: number;
  icon: string;
  color: string;
  xp: number;
  nextRank: string | null;
  nextRankXp: number;
  progress: number;
}

export interface ThemeDef {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  emoji: string;
  swatches: string[];
}

export interface PowerupCatalogItem {
  id: PowerupType;
  name: string;
  description: string;
  cost: number;
  emoji: string;
}

export interface BadgeDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
}

export interface WeeklyTopic {
  id: number;
  week_label: string;
  subject: Subject;
  topics: string[];
  created_at: string;
}

export interface RadarItem {
  subject: string;
  topic: string;
  attempts: number;
  correct: number;
  accuracy: number;
  avg_speed_sec: number;
  bucket?: 'mastered' | 'warming' | 'needs_love';
}

export interface RadarData {
  mastered: RadarItem[];
  warming: RadarItem[];
  needs_love: RadarItem[];
  all: RadarItem[];
}

export interface SessionRecord {
  id: number;
  date: string;
  mode: GameMode;
  subjects: string[];
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  accuracy: number;
  time_taken_sec: number;
  avg_speed_sec: number;
  best_combo: number;
  coins_earned: number;
  xp_earned: number;
  negative_marking: boolean;
}

export interface CustomReward {
  id: number;
  title: string;
  coin_cost: number;
  emoji: string;
  times_redeemed: number;
  created_at: string;
}

export interface DailyGoal {
  id: string;
  date: string; // Local YYYY-MM-DD
  title: string;
  subject: GoalSubject;
  completed: boolean;
  completed_at?: string;
  created_at: string;
}

export interface RoadmapChapter {
  id: string;
  title: string;
  pages?: number; // Estimated page span from index (used for smart weighting)
}

export interface RoadmapTask {
  id: string;
  date: string; // Local YYYY-MM-DD
  title: string;
  chapterId: string;
  minutes: number;
  kind: 'study' | 'revision';
  completed: boolean;
  completed_at?: string;
}

export interface StudyRoadmap {
  id: string;
  subject: GoalSubject;
  bookTitle: string;
  hoursPerDay: number;
  totalDays: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  chapters: RoadmapChapter[];
  tasks: RoadmapTask[];
  createdAt: string;
  updatedAt: string;
}

export interface DailyActivityEntry {
  questions: number;
  sessions: number;
  xp: number;
  tasks?: number;
}

export interface BootstrapData {
  user: UserProfile;
  rank: RankInfo;
  ranks: Omit<RankInfo, 'xp' | 'nextRank' | 'nextRankXp' | 'progress'>[];
  themes: ThemeDef[];
  powerupCatalog: PowerupCatalogItem[];
  badges: BadgeDef[];
  weeklyTopics: WeeklyTopic[];
  mistakes: { active: Question[]; defeated: Question[] };
  radar: RadarData;
  sessions: SessionRecord[];
  rewards: CustomReward[];
  dailyActivity: Record<string, DailyActivityEntry>;
  goals?: DailyGoal[];
  roadmaps?: StudyRoadmap[];
  meta: {
    totalQuestions: number;
    subjectCounts: { subject: string; count: number }[];
    currentWeek: string;
    llmConfigured: boolean;
  };
}

export interface AnswerEntry {
  question_id: string;
  question: Question;
  selected_option: number | null;
  time_ms: number;
  multiplier: number;
  is_correct: boolean;
}

export interface SessionCompleteResult {
  session: SessionRecord;
  rewards: {
    coinsEarned: number;
    xpEarned: number;
    bossChestWon: boolean;
    defeatedNow: number;
    rankedUp: boolean;
    newRank: string;
    newlyUnlockedBadges: string[];
  };
  user: UserProfile;
  rank: RankInfo;
  radar: RadarData;
  mistakes: { active: Question[]; defeated: Question[] };
  dailyActivity?: Record<string, DailyActivityEntry>;
}
