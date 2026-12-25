import { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Coins, Gift, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { sfx } from '../lib/sound';
import type { BootstrapData } from '../types';

interface RewardsViewProps {
  data: BootstrapData;
  onRefresh: () => Promise<void>;
  onToast: (text: string, tone?: 'good' | 'warm' | 'info') => void;
}

const EMOJI_CHOICES = ['🍿', '☕', '🍨', '🛍️', '🎵', '🌤️', '🍕', '📚'];

export function RewardsView({ data, onRefresh, onToast }: RewardsViewProps) {
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState('350');
  const [emoji, setEmoji] = useState('🍿');
  const [showAdd, setShowAdd] = useState(false);
  const [redeemingId, setRedeemingId] = useState<number | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onToast('Name your real-life treat first!', 'warm');
      return;
    }
    try {
      await api.createReward({
        title: title.trim(),
        coin_cost: Math.max(20, Number(cost) || 300),
        emoji,
      });
      setTitle('');
      setCost('350');
      setShowAdd(false);
      sfx.coin();
      await onRefresh();
      onToast('Added to your Personal Reward Jar! 🎁', 'good');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleRedeem = async (id: number, rewardTitle: string) => {
    setRedeemingId(id);
    try {
      const res = await api.redeemReward(id);
      sfx.victory();
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.65 } });
      await onRefresh();
      onToast(
        res.badgeUnlocked
          ? `Enjoy "${rewardTitle}"! + Self-Care Pro badge unlocked! 🎉`
          : `Treat redeemed! Enjoy "${rewardTitle}" guilt-free! 🎉`,
        'good'
      );
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setRedeemingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteReward(id);
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <h1 className="font-display text-2xl font-bold">Reward Jar</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Trade revision Coins for real-life guilt-free treats!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="px-3.5 py-2 rounded-xl btn-arcade text-xs font-bold flex items-center gap-1 shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Treat
        </button>
      </div>

      {/* Coin balance card */}
      <div
        className="surface-card p-4 flex items-center justify-between"
        style={{
          background: 'linear-gradient(135deg, rgba(251,191,36,0.18), rgba(52,211,153,0.14), var(--surface))',
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-400/20 flex items-center justify-center text-2xl">
            🫙
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--amber)' }}>
              Your Treat Balance
            </div>
            <div className="font-display text-2xl font-bold flex items-center gap-1.5">
              <Coins className="w-5 h-5" style={{ color: 'var(--amber)' }} />
              {data.user.coins} Coins
            </div>
          </div>
        </div>
        <Gift className="w-6 h-6 opacity-40" />
      </div>

      {/* Add Treat Form */}
      {showAdd && (
        <motion.form
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleAdd}
          className="surface-card p-4 space-y-3"
        >
          <div className="text-sm font-display font-bold">New Real-Life Treat</div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {EMOJI_CHOICES.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className="w-9 h-9 rounded-xl text-lg flex items-center justify-center border shrink-0"
                style={{
                  background: emoji === em ? 'var(--primary-soft)' : 'var(--surface-2)',
                  borderColor: emoji === em ? 'var(--primary)' : 'var(--border)',
                }}
              >
                {em}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 1 episode of my favorite K-drama"
            className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none border surface-soft"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
              Coin cost:
            </label>
            <input
              type="number"
              min={20}
              step={10}
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              className="w-28 rounded-xl px-3 py-2 text-sm font-bold outline-none border surface-soft"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            />
            <button type="submit" className="flex-1 py-2.5 rounded-xl btn-arcade text-xs font-bold">
              Save to Jar
            </button>
          </div>
        </motion.form>
      )}

      {/* Treat List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {data.rewards.map((r) => {
          const canAfford = data.user.coins >= r.coin_cost;
          const pct = Math.min(100, Math.round((data.user.coins / r.coin_cost) * 100));

          return (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="surface-card p-4 space-y-3"
              style={{
                borderColor: canAfford ? 'rgba(52,211,153,0.45)' : 'var(--border)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl surface-soft flex items-center justify-center text-2xl shrink-0">
                    {r.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm leading-snug">{r.title}</div>
                    <div className="text-[11px] mt-0.5 flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-bold" style={{ color: 'var(--amber)' }}>
                        {r.coin_cost} Coins
                      </span>
                      {r.times_redeemed > 0 && <span>· Enjoyed {r.times_redeemed}×</span>}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="p-1.5 opacity-50 hover:opacity-100 shrink-0"
                  aria-label="Delete treat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Progress toward treat */}
              <div className="space-y-1">
                <div className="h-2 rounded-full surface-soft overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      background: canAfford
                        ? 'var(--mint)'
                        : 'linear-gradient(90deg, var(--primary), var(--amber))',
                    }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  <span>{canAfford ? 'Ready to redeem! 🎉' : `${r.coin_cost - data.user.coins} more Coins to go`}</span>
                  <span>{pct}%</span>
                </div>
              </div>

              <button
                type="button"
                disabled={!canAfford || redeemingId === r.id}
                onClick={() => handleRedeem(r.id, r.title)}
                className="w-full py-2.5 rounded-xl font-bold text-xs transition active:scale-95 disabled:opacity-45"
                style={{
                  background: canAfford ? 'var(--mint)' : 'var(--surface-2)',
                  color: canAfford ? '#052e1e' : 'var(--text-muted)',
                }}
              >
                {redeemingId === r.id
                  ? 'Celebrating...'
                  : canAfford
                  ? 'Redeem Treat! 🎊'
                  : 'Keep Sprinting to Unlock'}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
