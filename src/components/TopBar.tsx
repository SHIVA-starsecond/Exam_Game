import { Coins, Flame, Moon, Sun, Volume2, VolumeX, Zap } from 'lucide-react';
import type { UserProfile } from '../types';

interface TopBarProps {
  user: UserProfile;
  onToggleSound: () => void;
  onToggleColorMode: () => void;
  onOpenShop: () => void;
}

export function TopBar({ user, onToggleSound, onToggleColorMode, onOpenShop }: TopBarProps) {
  return (
    <header
      className="sticky top-0 z-30 safe-pt px-4 md:px-6 pb-2.5 md:py-3 backdrop-blur-xl border-b"
      style={{
        background: 'color-mix(in srgb, var(--bg) 82%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-md md:max-w-none mx-auto flex items-center justify-between gap-2">
        {/* Brand (shown on mobile; desktop shows it inside the left sidebar too with crisp title) */}
        <div className="flex items-center gap-2.5 min-w-0 md:hidden">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md"
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            }}
          >
            <Zap className="w-5 h-5 text-white fill-amber-200" />
          </div>
          <div className="leading-tight truncate">
            <div className="font-display font-bold text-base tracking-tight">ExamSprint</div>
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {user.current_rank}
            </div>
          </div>
        </div>

        {/* Desktop breadcrumb / motto */}
        <div className="hidden md:flex items-center gap-2.5 min-w-0">
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-bold"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            SSC · DSSSB · Allahabad HC
          </span>
          <span className="text-xs font-medium truncate" style={{ color: 'var(--text-muted)' }}>
            Bite-sized, joyful revision — zero Banking puzzles
          </span>
        </div>

        {/* Pills + Quick Toggles */}
        <div className="flex items-center gap-1.5 md:gap-2">
          <div
            className="flex items-center gap-1 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs font-bold border"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--amber)',
            }}
            title="Daily study streak"
          >
            <Flame className="w-3.5 h-3.5 fill-current" />
            <span>{user.daily_streak}</span>
            <span className="hidden md:inline font-medium opacity-80">day streak</span>
          </div>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center gap-1 px-2.5 md:px-3 py-1 md:py-1.5 rounded-full text-xs font-bold border active:scale-95 transition"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--mint)',
            }}
            title="Open Theme & Power-Up Shop"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{user.coins}</span>
            <span className="hidden md:inline font-medium opacity-80">coins</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={user.sound_enabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center border active:scale-95 transition"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            {user.sound_enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleColorMode}
            aria-label={user.color_mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center border active:scale-95 transition"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            {user.color_mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
