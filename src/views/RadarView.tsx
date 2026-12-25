import { useState } from 'react';
import { Clock, Swords, Trophy } from 'lucide-react';
import type { BootstrapData, RadarItem } from '../types';
import { StudyHeatmap } from '../components/StudyHeatmap';

interface RadarViewProps {
  data: BootstrapData;
  onStartRevenge: () => void;
}

export function RadarView({ data, onStartRevenge }: RadarViewProps) {
  const [mistakeTab, setMistakeTab] = useState<'active' | 'defeated'>('active');
  const { radar, mistakes, sessions } = data;

  const renderBucket = (
    title: string,
    emoji: string,
    items: RadarItem[],
    accent: string,
    bgTint: string,
    subtitle: string
  ) => (
    <div className="surface-card p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-sm flex items-center gap-1.5">
            <span>{emoji}</span> {title}
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <span
          className="px-2.5 py-0.5 rounded-full text-xs font-display font-bold"
          style={{ background: bgTint, color: accent }}
        >
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
          Nothing in this zone yet — play a quick game to populate!
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={`${item.subject}-${item.topic}`} className="surface-soft rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  {item.topic}{' '}
                  <span className="font-medium opacity-70">· {item.subject}</span>
                </span>
                <span style={{ color: accent }}>
                  {item.accuracy}% · {item.avg_speed_sec}s
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden bg-black/15">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(4, item.accuracy)}%`, background: accent }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4 pb-6">
      <div className="px-0.5">
        <h1 className="font-display text-2xl font-bold">Weak Topics Radar</h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Spot sneaky topics early & battle past mistakes until they’re defeated.
        </p>
      </div>

      {/* GitHub / LeetCode-style Study Heatmap */}
      <StudyHeatmap
        dailyActivity={data.dailyActivity || {}}
        dailyStreak={data.user.daily_streak}
        colorMode={data.user.color_mode}
      />

      {/* Mistake Revenge Callout */}
      <div className="surface-card p-4 md:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5" style={{ color: 'var(--rose)' }} />
            <div>
              <h2 className="font-display font-bold text-base leading-tight">Revenge Battle Queue</h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Answer a past mistake right twice → Defeated!
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={mistakes.active.length === 0}
            onClick={onStartRevenge}
            className="px-3.5 py-2 rounded-xl btn-arcade text-xs font-bold shrink-0"
          >
            Battle ({mistakes.active.length})
          </button>
        </div>

        {/* Active / Defeated tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl surface-soft">
          <button
            type="button"
            onClick={() => setMistakeTab('active')}
            className="py-1.5 rounded-lg text-xs font-bold transition"
            style={{
              background: mistakeTab === 'active' ? 'var(--surface)' : 'transparent',
              color: mistakeTab === 'active' ? 'var(--rose)' : 'var(--text-muted)',
            }}
          >
            Waiting ({mistakes.active.length})
          </button>
          <button
            type="button"
            onClick={() => setMistakeTab('defeated')}
            className="py-1.5 rounded-lg text-xs font-bold transition"
            style={{
              background: mistakeTab === 'defeated' ? 'var(--surface)' : 'transparent',
              color: mistakeTab === 'defeated' ? 'var(--mint)' : 'var(--text-muted)',
            }}
          >
            Defeated ({mistakes.defeated.length})
          </button>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar">
          {(mistakeTab === 'active' ? mistakes.active : mistakes.defeated).length === 0 ? (
            <div className="text-center text-xs py-3" style={{ color: 'var(--text-muted)' }}>
              {mistakeTab === 'active'
                ? 'Woohoo! Zero pending mistakes 🎉'
                : 'Win a Revenge Battle twice to see defeated trophies here!'}
            </div>
          ) : (
            (mistakeTab === 'active' ? mistakes.active : mistakes.defeated).map((m) => (
              <div key={m.id} className="surface-soft rounded-xl p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--primary)' }}>
                    {m.subject} · {m.topic}
                  </span>
                  <span style={{ color: mistakeTab === 'defeated' ? 'var(--mint)' : 'var(--amber)' }}>
                    {mistakeTab === 'defeated' ? 'Defeated ✓' : `${m.mastered_count || 0}/2 wins`}
                  </span>
                </div>
                <p className="text-xs font-semibold line-clamp-2">{m.question_en}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3 Radar Buckets (3 columns on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {renderBucket(
        'Needs Love',
        '💗',
        radar.needs_love,
        'var(--rose)',
        'rgba(251,113,133,0.16)',
        'Under 50% accuracy or slow response (>12s)'
      )}
      {renderBucket(
        'Warming Up',
        '🌤️',
        radar.warming,
        'var(--amber)',
        'rgba(251,191,36,0.16)',
        '50–80% accuracy — almost locked in!'
      )}
      {renderBucket(
        'Mastered',
        '🌟',
        radar.mastered,
        'var(--mint)',
        'rgba(52,211,153,0.16)',
        'Over 80% accuracy & snappy speed'
      )}
      </div>

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <div className="surface-card p-4 space-y-2.5">
          <h3 className="font-display font-bold text-sm flex items-center gap-1.5">
            <Clock className="w-4 h-4" style={{ color: 'var(--sky)' }} /> Recent Sprints
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {sessions.slice(0, 6).map((s) => (
              <div
                key={s.id}
                className="surface-soft rounded-xl px-3 py-2.5 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-bold capitalize flex items-center gap-1.5">
                    {s.mode === 'boss' && <Trophy className="w-3.5 h-3.5 text-amber-400" />}
                    {s.mode} · {s.correct_count}/{s.total_questions}
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {s.subjects.join(', ') || 'Mixed'} · {s.avg_speed_sec}s/Q
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold" style={{ color: 'var(--mint)' }}>
                    {s.accuracy}%
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--amber)' }}>
                    +{s.coins_earned} Coins
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
