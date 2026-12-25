import { BookOpen, Gift, Home, Radar, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';

export type TabId = 'home' | 'topics' | 'radar' | 'rewards' | 'shop';

interface BottomNavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
  mistakeCount: number;
  affordableRewards: number;
}

const ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Play', icon: Home },
  { id: 'topics', label: 'Topics', icon: BookOpen },
  { id: 'radar', label: 'Radar', icon: Radar },
  { id: 'rewards', label: 'Jar', icon: Gift },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
];

export function BottomNav({ active, onChange, mistakeCount, affordableRewards }: BottomNavProps) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 safe-pb pt-2 px-3 backdrop-blur-xl border-t"
      style={{
        background: 'color-mix(in srgb, var(--surface) 88%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-md mx-auto grid grid-cols-5 gap-1">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const badge =
            item.id === 'radar' && mistakeCount > 0
              ? mistakeCount
              : item.id === 'rewards' && affordableRewards > 0
              ? affordableRewards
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
                      background: item.id === 'radar' ? 'var(--rose)' : 'var(--mint)',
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
