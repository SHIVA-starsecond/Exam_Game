import { useState } from 'react';
import { Check, Cloud, Coins, Lock, LogOut, Palette, RefreshCw, Shield } from 'lucide-react';
import { api } from '../lib/api';
import { sfx } from '../lib/sound';
import type { BootstrapData, PowerupType } from '../types';
import type { CloudUser } from '../lib/authClient';

interface ShopViewProps {
  data: BootstrapData;
  cloudUser: CloudUser | null;
  syncing: boolean;
  onOpenAuth: () => void;
  onSyncNow: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onToast: (text: string, tone?: 'good' | 'warm' | 'info') => void;
}

export function ShopView({
  data,
  cloudUser,
  syncing,
  onOpenAuth,
  onSyncNow,
  onSignOut,
  onRefresh,
  onToast,
}: ShopViewProps) {
  const { user, themes, powerupCatalog, badges, ranks, rank } = data;
  const [nameDraft, setNameDraft] = useState(user.name);
  const [savingName, setSavingName] = useState(false);

  const handleTheme = async (themeId: string, name: string, unlocked: boolean) => {
    try {
      const res = await api.unlockTheme(themeId);
      sfx.powerup();
      await onRefresh();
      if (unlocked || res.alreadyUnlocked) {
        onToast(`Switched theme to ${name}!`, 'info');
      } else {
        onToast(
          res.badgeUnlocked
            ? `Unlocked ${name} + Cozy Curator badge! 🎨`
            : `Unlocked & equipped ${name}! 🎨`,
          'good'
        );
      }
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleBuyPowerup = async (id: PowerupType, name: string) => {
    try {
      await api.buyPowerup(id);
      sfx.coin();
      await onRefresh();
      onToast(`+1 ${name} added to your backpack!`, 'good');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleSaveName = async () => {
    if (!nameDraft.trim()) return;
    setSavingName(true);
    try {
      await api.updateUser({ name: nameDraft.trim() });
      await onRefresh();
      onToast('Profile name updated!', 'good');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h1 className="font-display text-2xl font-bold">Cozy Shop & Profile</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Customize your study vibe, restock lifelines & collect badges.
          </p>
        </div>
        <div
          className="px-3 py-1.5 rounded-full text-xs font-display font-bold flex items-center gap-1 surface-card"
          style={{ color: 'var(--amber)' }}
        >
          <Coins className="w-3.5 h-3.5" /> {user.coins}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4 lg:gap-5 items-start">
      <div className="space-y-4">
      {/* Cloud Account & Multi-Device Sync */}
      <div className="surface-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
            <Cloud className="w-4 h-4" style={{ color: cloudUser ? 'var(--mint)' : 'var(--primary)' }} />
            Account & Cloud Sync
          </h2>
          {cloudUser && (
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-md"
              style={{ background: 'rgba(34,197,94,0.12)', color: 'var(--mint)' }}
            >
              {syncing ? 'Syncing…' : 'Synced'}
            </span>
          )}
        </div>

        {cloudUser ? (
          <div className="space-y-2.5">
            <div className="surface-soft rounded-xl px-3 py-2.5 text-xs">
              <div className="font-semibold">{cloudUser.name}</div>
              <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {cloudUser.email}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={syncing}
                onClick={onSyncNow}
                className="py-2 rounded-xl surface-soft border text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition"
                style={{ borderColor: 'var(--border)' }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Sync Now
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="py-2 rounded-xl surface-soft border text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition"
                style={{ borderColor: 'var(--border)', color: 'var(--rose)' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Create a free account or sign in to keep the same streak, Coins, heatmap, and Reward Jar across your phone and laptop.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full py-2.5 rounded-xl btn-arcade text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Cloud className="w-4 h-4" />
              Sign In / Create Account
            </button>
          </div>
        )}
      </div>

      {/* Power-up Refills */}
      <div className="surface-card p-4 space-y-3">
        <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
          <Shield className="w-4 h-4" style={{ color: 'var(--sky)' }} /> In-Game Power-Ups
        </h2>
        <div className="space-y-2">
          {powerupCatalog.map((p) => {
            const owned = user.powerups[p.id] || 0;
            return (
              <div
                key={p.id}
                className="surface-soft rounded-2xl p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl">{p.emoji}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      {p.name}
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-full"
                        style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                      >
                        Owned: {owned}
                      </span>
                    </div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {p.description}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleBuyPowerup(p.id, p.name)}
                  className="px-3 py-1.5 rounded-xl btn-arcade text-[11px] font-bold shrink-0"
                >
                  {p.cost} 🪙
                </button>
              </div>
            );
          })}
        </div>
      </div>

      </div>

      <div className="space-y-4">
      {/* Unlockable Cozy Themes */}
      <div className="space-y-2.5">
        <h2 className="font-display font-bold text-sm flex items-center gap-1.5 px-0.5">
          <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} /> Cozy UI Themes
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {themes.map((t) => {
            const unlocked = user.unlocked_themes.includes(t.id);
            const equipped = user.active_theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTheme(t.id, t.name, unlocked)}
                className="surface-card p-3 text-left space-y-2 active:scale-[0.97] transition"
                style={{
                  borderColor: equipped ? 'var(--primary)' : 'var(--border)',
                  borderWidth: equipped ? '2px' : '1px',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">{t.emoji}</span>
                  {equipped ? (
                    <span className="w-5 h-5 rounded-full flex items-center justify-center bg-emerald-500 text-white">
                      <Check className="w-3 h-3" />
                    </span>
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                  ) : null}
                </div>
                <div className="flex gap-1">
                  {t.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-4 h-4 rounded-full border border-white/20"
                      style={{ background: hex }}
                    />
                  ))}
                </div>
                <div>
                  <div className="font-display font-bold text-xs">{t.name}</div>
                  <div className="text-[10px] leading-tight mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {equipped ? 'Equipped' : unlocked ? 'Tap to equip' : `${t.cost} Coins`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rank Ladder */}
      <div className="surface-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm">Fun Rank Ladder</h2>
          <span className="text-[11px] font-bold" style={{ color: 'var(--primary)' }}>
            {rank.xp} XP
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {ranks.map((r) => {
            const reached = rank.xp >= r.minXp;
            return (
              <div
                key={r.name}
                className="min-w-[100px] surface-soft rounded-xl p-2.5 text-center shrink-0 border"
                style={{
                  borderColor: r.name === rank.name ? 'var(--primary)' : 'var(--border)',
                  opacity: reached ? 1 : 0.45,
                }}
              >
                <div className="text-xl">{r.icon}</div>
                <div className="font-display font-bold text-[11px] mt-0.5">{r.name}</div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {r.minXp} XP
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Badges */}
      <div className="surface-card p-4 space-y-2.5">
        <h2 className="font-display font-bold text-sm">Profile Badges</h2>
        <div className="grid grid-cols-3 gap-2">
          {badges.map((b) => {
            const earned = user.unlocked_badges.includes(b.id);
            return (
              <div
                key={b.id}
                className="surface-soft rounded-xl p-2.5 text-center space-y-1"
                style={{ opacity: earned ? 1 : 0.4 }}
                title={b.desc}
              >
                <div className="text-2xl">{b.icon}</div>
                <div className="text-[10px] font-bold leading-tight">{b.name}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Profile Settings */}
      <div className="surface-card p-4 space-y-2.5">
        <h2 className="font-display font-bold text-sm">Your Profile</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            className="flex-1 rounded-xl px-3.5 py-2 text-sm surface-soft border outline-none"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <button
            type="button"
            disabled={savingName}
            onClick={handleSaveName}
            className="px-4 py-2 rounded-xl btn-arcade text-xs font-bold"
          >
            Save
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {user.target_exams.map((ex) => (
            <span
              key={ex}
              className="text-[10px] font-bold px-2.5 py-1 rounded-full surface-soft"
              style={{ color: 'var(--text-muted)' }}
            >
              {ex}
            </span>
          ))}
        </div>
      </div>
      </div>
      </div>
    </div>
  );
}
