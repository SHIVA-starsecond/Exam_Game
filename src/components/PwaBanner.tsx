import { Download, X } from 'lucide-react';
import { useState } from 'react';

interface PwaBannerProps {
  canInstall: boolean;
  onInstall: () => void;
}

export function PwaBanner({ canInstall, onInstall }: PwaBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  if (!canInstall || dismissed) return null;

  return (
    <div
      className="surface-card p-3 flex items-center justify-between gap-3 mb-4"
      style={{
        background: 'linear-gradient(135deg, var(--primary-soft), var(--surface))',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white"
          style={{ background: 'var(--primary)' }}
        >
          <Download className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold truncate">Add ExamSprint to Home Screen</div>
          <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
            One-tap native feel + offline revision
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onInstall}
          className="px-3 py-1.5 rounded-xl text-xs font-bold btn-arcade"
        >
          Install
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss install banner"
          className="p-1.5 rounded-lg"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
