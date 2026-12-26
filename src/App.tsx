import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { api, IS_BROWSER_STORAGE } from './lib/api';
import {
  authClient,
  fetchCloudProgress,
  pushCloudProgress,
  type CloudUser,
} from './lib/authClient';
import {
  getRawPersistedState,
  replaceRawPersistedState,
  setOnStateSave,
} from './lib/localStore';
import { AuthModal } from './components/AuthModal';
import { setSoundEnabled, sfx } from './lib/sound';
import { TopBar } from './components/TopBar';
import { BottomNav, DesktopSidebar, type TabId } from './components/BottomNav';
import { Toast, type ToastMessage } from './components/Toast';
import { GameModal } from './components/GameModal';
import { HomeView } from './views/HomeView';
import { PlannerView } from './views/PlannerView';
import { TopicsView } from './views/TopicsView';
import { RadarView } from './views/RadarView';
import { RewardsView } from './views/RewardsView';
import { ShopView } from './views/ShopView';
import type {
  BootstrapData,
  GameMode,
  Language,
  PowerupType,
  Question,
  SessionCompleteResult,
  Subject,
} from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VALID_TABS: TabId[] = ['home', 'planner', 'topics', 'radar', 'rewards', 'shop'];

function readTabFromHash(): TabId {
  const hash = window.location.hash.replace(/^#/, '').split('/')[0] as TabId;
  return VALID_TABS.includes(hash) ? hash : 'home';
}

interface HistoryState {
  tab: TabId;
  game: boolean;
}

export default function App() {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>(() => readTabFromHash());
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [activeGame, setActiveGame] = useState<{
    id: number;
    mode: GameMode;
    questions: Question[];
    subjects: Subject[];
  } | null>(null);

  const activeGameRef = useRef(activeGame);
  activeGameRef.current = activeGame;

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const cloudUserRef = useRef<CloudUser | null>(null);
  cloudUserRef.current = cloudUser;
  const syncTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'good' | 'warm' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const boot = await api.bootstrap();
      setData(boot);
      setError(null);
      setSoundEnabled(boot.user.sound_enabled);
      document.documentElement.setAttribute('data-theme', boot.user.active_theme);
      document.documentElement.setAttribute('data-mode', boot.user.color_mode);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Cloud auth session check & automatic background sync (browser/Vercel mode)
  useEffect(() => {
    if (!IS_BROWSER_STORAGE) return;

    let cancelled = false;
    (async () => {
      try {
        const sess = await authClient.getSession();
        const u = sess?.data?.user;
        if (!u || cancelled) return;
        const cu: CloudUser = { id: u.id, name: u.name, email: u.email };
        setCloudUser(cu);

        const cloud = await fetchCloudProgress();
        if (cloud.state && !cancelled) {
          replaceRawPersistedState(cloud.state as Parameters<typeof replaceRawPersistedState>[0]);
          await refresh();
        }
      } catch {
        // stay seamlessly in offline/guest mode if DB is unreachable
      }
    })();

    setOnStateSave((latestState) => {
      if (!cloudUserRef.current) return;
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(async () => {
        setSyncing(true);
        try {
          await pushCloudProgress(latestState);
        } catch {
          // silently retry on next save / manual Sync Now
        } finally {
          setSyncing(false);
        }
      }, 450);
    });

    return () => {
      cancelled = true;
      setOnStateSave(null);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [refresh]);

  const handleAuthenticated = async (u: CloudUser, isNewAccount: boolean) => {
    setCloudUser(u);
    setSyncing(true);
    try {
      const cloud = await fetchCloudProgress();
      if (cloud.state && !isNewAccount) {
        replaceRawPersistedState(cloud.state as Parameters<typeof replaceRawPersistedState>[0]);
        await refresh();
        showToast(`Welcome back, ${u.name}! Cloud progress loaded.`, 'good');
      } else {
        // First signup (or empty cloud record): migrate current device progress to cloud!
        const currentLocal = getRawPersistedState();
        currentLocal.user.name = u.name || currentLocal.user.name;
        replaceRawPersistedState(currentLocal);
        await pushCloudProgress(currentLocal);
        await refresh();
        showToast(
          isNewAccount
            ? 'Account created! Your progress is now backed up to the cloud.'
            : `Signed in as ${u.name}! Progress synced.`,
          'good'
        );
      }
    } catch (err) {
      showToast((err as Error).message, 'warm');
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncNow = async () => {
    if (!cloudUser) {
      setAuthModalOpen(true);
      return;
    }
    setSyncing(true);
    try {
      await pushCloudProgress(getRawPersistedState());
      showToast('Progress synced to cloud!', 'good');
    } catch (err) {
      showToast((err as Error).message, 'warm');
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await authClient.signOut();
    } catch {
      // clear client state cleanly anyway
    }
    setCloudUser(null);
    showToast('Signed out. You can still keep playing as Guest.', 'info');
  };

  // Sync in-app tabs and GameModal with browser/phone Back button history
  useEffect(() => {
    const initialTab = readTabFromHash();
    const currentState = window.history.state as HistoryState | null;
    if (!currentState || !VALID_TABS.includes(currentState.tab)) {
      window.history.replaceState({ tab: initialTab, game: false } satisfies HistoryState, '', `#${initialTab}`);
    }

    const onPopState = (event: PopStateEvent) => {
      const state = event.state as HistoryState | null;
      const targetTab = state?.tab && VALID_TABS.includes(state.tab) ? state.tab : readTabFromHash();

      if (activeGameRef.current && !state?.game) {
        setActiveGame(null);
        refresh();
      }
      setTab(targetTab);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [refresh]);

  const navigateToTab = useCallback(
    (nextTab: TabId) => {
      if (nextTab === tab && !activeGameRef.current) return;
      setTab(nextTab);
      window.history.pushState({ tab: nextTab, game: false } satisfies HistoryState, '', `#${nextTab}`);
    },
    [tab]
  );

  const openGameWithHistory = useCallback(
    (nextGame: { id: number; mode: GameMode; questions: Question[]; subjects: Subject[] }, replace = false) => {
      setActiveGame(nextGame);
      const state: HistoryState = { tab, game: true };
      const url = `#game/${nextGame.mode}`;
      if (replace) {
        window.history.replaceState(state, '', url);
      } else {
        window.history.pushState(state, '', url);
      }
    },
    [tab]
  );

  const closeGameWithHistory = useCallback(() => {
    const currentState = window.history.state as HistoryState | null;
    if (currentState?.game) {
      window.history.back();
    } else {
      setActiveGame(null);
      refresh();
    }
  }, [refresh]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('ExamSprint added to your home screen! 🎉', 'good');
      setDeferredPrompt(null);
    }
  };

  const handleToggleSound = async () => {
    if (!data) return;
    const next = !data.user.sound_enabled;
    setSoundEnabled(next);
    if (next) sfx.tap();
    setData({ ...data, user: { ...data.user, sound_enabled: next } });
    await api.updateUser({ sound_enabled: next });
  };

  const handleToggleColorMode = async () => {
    if (!data) return;
    const next = data.user.color_mode === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-mode', next);
    sfx.tap();
    setData({ ...data, user: { ...data.user, color_mode: next } });
    await api.updateUser({ color_mode: next });
  };

  const handleToggleNegativeMarking = async () => {
    if (!data) return;
    const next = !data.user.negative_marking;
    sfx.tap();
    setData({ ...data, user: { ...data.user, negative_marking: next } });
    await api.updateUser({ negative_marking: next });
    showToast(
      next ? 'Exam Mode ON (+2 / -0.5) 🎯' : 'Fun Practice Mode ON — zero stress! ✨',
      'info'
    );
  };

  const handleToggleLanguage = async (lang: Language) => {
    if (!data) return;
    setData({ ...data, user: { ...data.user, language: lang } });
    await api.updateUser({ language: lang });
  };

  const handleQuestionsPerRoundChange = async (nextCount: number) => {
    if (!data) return;
    const clamped = Math.max(5, Math.min(50, Math.round(nextCount)));
    sfx.tap();
    setData({ ...data, user: { ...data.user, questions_per_round: clamped } });
    await api.updateUser({ questions_per_round: clamped });
  };

  const startGame = async (mode: GameMode, subjects: Subject[], replaceHistory = false) => {
    try {
      const roundCount = data?.user.questions_per_round || 10;
      const limit = mode === 'boss' ? 5 : mode === 'rapid' ? Math.max(roundCount, 15) : roundCount;
      const res = await api.fetchQuestions({ mode, subjects, limit });
      if (mode === 'revenge' && res.questions.length === 0) {
        showToast('Your Revenge List is empty! Play a round first 💪', 'info');
        return;
      }
      sfx.tap();
      openGameWithHistory({ id: Date.now(), mode, questions: res.questions, subjects }, replaceHistory);
    } catch (err) {
      showToast((err as Error).message, 'warm');
    }
  };

  const handleStartCustomSession = (mode: GameMode, questions: Question[]) => {
    openGameWithHistory({ id: Date.now(), mode, questions, subjects: [] });
  };

  const handleSessionComplete = (result: SessionCompleteResult) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            user: result.user,
            rank: result.rank,
            radar: result.radar,
            mistakes: result.mistakes,
            dailyActivity: result.dailyActivity ?? prev.dailyActivity,
            sessions: [result.session, ...prev.sessions].slice(0, 15),
          }
        : prev
    );
  };

  const handlePowerupsChange = (next: Record<PowerupType, number>) => {
    setData((prev) => (prev ? { ...prev, user: { ...prev.user, powerups: next } } : prev));
  };

  if (error) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 text-center">
        <div className="surface-card p-6 max-w-sm space-y-3">
          <div className="text-4xl">⚡</div>
          <h1 className="font-display text-xl font-bold">Connecting to ExamSprint...</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {error}. Make sure the API server is running (`npm start` or `npm run dev`).
          </p>
          <button type="button" onClick={refresh} className="w-full py-2.5 rounded-xl btn-arcade text-xs font-bold">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3">
        <motion.div
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
          className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))' }}
        >
          <Zap className="w-8 h-8 text-white fill-amber-200" />
        </motion.div>
        <div className="font-display font-bold text-lg">ExamSprint</div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Loading your revision arena...
        </div>
      </div>
    );
  }

  const affordableRewards = data.rewards.filter((r) => data.user.coins >= r.coin_cost).length;
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const pendingGoalsCount = (data.goals || []).filter((g) => g.date === todayKey && !g.completed).length;

  return (
    <div className="min-h-dvh flex">
      <DesktopSidebar
        active={tab}
        onChange={(nextTab) => {
          sfx.tap();
          navigateToTab(nextTab);
        }}
        mistakeCount={data.mistakes.active.length}
        affordableRewards={affordableRewards}
        pendingGoalsCount={pendingGoalsCount}
        rank={data.rank}
        userName={data.user.name}
        cloudEmail={cloudUser?.email ?? null}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          user={data.user}
          cloudUser={cloudUser}
          syncing={syncing}
          onToggleSound={handleToggleSound}
          onToggleColorMode={handleToggleColorMode}
          onOpenShop={() => {
            sfx.tap();
            navigateToTab('shop');
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        <main className="flex-1 w-full max-w-md md:max-w-5xl lg:max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-4 md:pt-6 pb-24 md:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
            >
              {tab === 'home' && (
                <HomeView
                  data={data}
                  canInstallPwa={Boolean(deferredPrompt)}
                  onInstallPwa={handleInstallPwa}
                  onStartGame={startGame}
                  onToggleNegativeMarking={handleToggleNegativeMarking}
                  onToggleLanguage={handleToggleLanguage}
                  onQuestionsPerRoundChange={handleQuestionsPerRoundChange}
                  onGoToTopics={() => navigateToTab('topics')}
                />
              )}
              {tab === 'planner' && (
                <PlannerView data={data} onRefresh={refresh} onToast={showToast} />
              )}
              {tab === 'topics' && (
                <TopicsView
                  data={data}
                  onWeeklyTopicsChanged={refresh}
                  onStartCustomSession={handleStartCustomSession}
                  onQuestionsPerRoundChange={handleQuestionsPerRoundChange}
                  onToast={showToast}
                />
              )}
              {tab === 'radar' && (
                <RadarView data={data} onStartRevenge={() => startGame('revenge', [])} />
              )}
              {tab === 'rewards' && (
                <RewardsView data={data} onRefresh={refresh} onToast={showToast} />
              )}
              {tab === 'shop' && (
                <ShopView
                  data={data}
                  cloudUser={cloudUser}
                  syncing={syncing}
                  onOpenAuth={() => setAuthModalOpen(true)}
                  onSyncNow={handleSyncNow}
                  onSignOut={handleSignOut}
                  onRefresh={refresh}
                  onToast={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav
        active={tab}
        onChange={(nextTab) => {
          sfx.tap();
          navigateToTab(nextTab);
        }}
        mistakeCount={data.mistakes.active.length}
        affordableRewards={affordableRewards}
        pendingGoalsCount={pendingGoalsCount}
      />

      <Toast toast={toast} />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <AnimatePresence>
        {activeGame && (
          <GameModal
            key={activeGame.id}
            mode={activeGame.mode}
            questions={activeGame.questions}
            initialLanguage={data.user.language}
            negativeMarking={data.user.negative_marking}
            powerups={data.user.powerups}
            onPowerupsChange={handlePowerupsChange}
            onLanguageChange={handleToggleLanguage}
            onToast={showToast}
            onSessionComplete={handleSessionComplete}
            onPlayAgain={() => {
              const { mode, subjects } = activeGame;
              window.setTimeout(() => startGame(mode, subjects, true), 40);
            }}
            onClose={closeGameWithHistory}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
