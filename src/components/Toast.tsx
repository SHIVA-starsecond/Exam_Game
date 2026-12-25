import { AnimatePresence, motion } from 'framer-motion';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'good' | 'warm' | 'info';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <div className="fixed top-16 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className="px-4 py-2.5 rounded-2xl text-sm font-bold shadow-xl border backdrop-blur-md text-center max-w-sm"
            style={{
              background:
                toast.tone === 'good'
                  ? 'linear-gradient(135deg, rgba(16,185,129,0.95), rgba(5,150,105,0.95))'
                  : toast.tone === 'warm'
                  ? 'linear-gradient(135deg, rgba(245,158,11,0.96), rgba(217,119,6,0.96))'
                  : 'var(--surface)',
              borderColor: 'var(--border)',
              color: toast.tone === 'good' || toast.tone === 'warm' ? '#ffffff' : 'var(--text)',
            }}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
