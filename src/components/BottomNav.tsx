import { BookOpen, CheckSquare, Gift, Home, Radar, ShoppingBag, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import type { RankInfo } from '../types';

export type TabId = 'home' | 'planner' | 'topics' | 'radar' | 'rewards' | 'shop';

interface BottomNavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
  mistakeCount: number;
  affordableRewards: number;
  pendingGoalsCount?: number;
}

const ITEMS: { id: TabId; label: string; desktopLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Play', desktopLabel: 'Play Arena', icon: Home },
  { id: 'planner', label: 'Goals', desktopLabel: 'Daily Planner', icon: CheckSquare },
  { id: 'topics', label: 'Topics', desktopLabel: 'Weekly Topics', icon: BookOpen },
  { id: 'radar', label: 'Radar', desktopLabel: 'Weak Radar', icon: Radar },
  { id: 'rewards', label: 'Jar', desktopLabel: 'Reward Jar', icon: Gift },
  { id: 'shop', label: 'Shop', desktopLabel: 'Shop & Profile', icon: ShoppingBag },
];

export function BottomNav({ active, onChange, mistakeCount, affordableRewards, pendingGoalsCount = 0 }: BottomNavProps) {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 safe-pb pt-2 px-2 backdrop-blur-xl border-t"
      style={{
        background: 'color-mix(in srgb, var(--surface) 92%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-md mx-auto grid grid-cols-6 gap-0.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const badge =
            item.id === 'radar' && mistakeCount > 0
              ? mistakeCount
              : item.id === 'rewards' && affordableRewards > 0
              ? affordableRewards
              : item.id === 'planner' && pendingGoalsCount > 0
              ? pendingGoalsCount
              : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className="relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition active:scale-95"
              style={{
                color: isActive ? 'var(--primary)' : 'var(--text-muted)',
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 rounded-2xl"
                  style={{ background: 'var(--primary-soft)' }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                {badge > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                    style={{
                      background: item.id === 'radar' ? 'var(--rose)' : item.id === 'planner' ? 'var(--amber)' : 'var(--mint)',
                    }}
                  >
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </div>
              <span className={`relative text-[11px] mt-0.5 ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

interface DesktopSidebarProps extends BottomNavProps {
  rank: RankInfo;
  userName: string;
  cloudEmail?: string | null;
  onOpenAuth: () => void;
}

export function DesktopSidebar({
  active,
  onChange,
  mistakeCount,
  affordableRewards,
  pendingGoalsCount = 0,
  rank,
  userName,
  cloudEmail,
  onOpenAuth,
}: DesktopSidebarProps) {
  return (
    <aside
      className="hidden md:flex flex-col w-60 lg:w-64 shrink-0 sticky top-0 h-dvh border-r px-4 py-5 justify-between backdrop-blur-xl"
      style={{
        background: 'color-mix(in srgb, var(--surface) 78%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-2">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--primary)' }}
          >
            <Zap className="w-4 h-4 text-white fill-white" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="font-display font-bold text-base tracking-tight">ExamSprint</div>
            <div className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
              SSC · DSSSB · AHC
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            const badge =
              item.id === 'radar' && mistakeCount > 0
                ? mistakeCount
                : item.id === 'rewards' && affordableRewards > 0
                ? affordableRewards
                : item.id === 'planner' && pendingGoalsCount > 0
                ? pendingGoalsCount
                : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                className="relative w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl transition active:scale-[0.98]"
                style={{
                  color: isActive ? 'var(--primary)' : 'var(--text-muted)',
                }}
              >
                {isActive && (
                  <motion.div
                    layoutId="desktopActiveTab"
                    className="absolute inset-0 rounded-xl border"
                    style={{
                      background: 'var(--surface-2)',
                      borderColor: 'var(--border-strong)',
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <div className="relative flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.3 : 1.8} />
                  <span className={`text-[13.5px] ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {item.desktopLabel}
                  </span>
                </div>
                {badge > 0 && (
                  <span
                    className="relative min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center text-white"
                    style={{
                      background: item.id === 'radar' ? 'var(--rose)' : item.id === 'planner' ? 'var(--amber)' : 'var(--mint)',
                    }}
                  >
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Mini Profile & Rank Card (click to sign in / manage sync) */}
      <button
        type="button"
        onClick={onOpenAuth}
        className="w-full text-left surface-soft rounded-2xl p-3.5 space-y-2.5 active:scale-[0.98] transition"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl surface-card flex items-center justify-center text-xl shrink-0">
            {rank.icon}
          </div>
          <div className="min-w-0 leading-tight flex-1">
            <div className="text-xs font-bold truncate">{userName}</div>
            <div className="text-[10px] font-medium truncate" style={{ color: cloudEmail ? 'var(--mint)' : 'var(--text-muted)' }}>
              {cloudEmail ? 'Cloud synced' : 'Sign in to sync'}
            </div>
          </div>
        </div>
        <div className="space-y-1.5 tabular-nums">
          <div className="flex justify-between text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>{rank.xp} XP</span>
            <span>{rank.nextRank ? `${rank.nextRankXp} XP` : 'MAX'}</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden bg-black/15">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${rank.progress}%`,
                background: 'var(--primary)',
              }}
            />
          </div>
        </div>
      </button>
    </aside>
  );
}
