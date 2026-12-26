import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cloud, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';
import { authClient, type CloudUser } from '../lib/authClient';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: CloudUser, isNewAccount: boolean) => Promise<void>;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const resetError = () => setError('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: cleanEmail,
          password,
        });
        if (res.error) {
          throw new Error(res.error.message || 'Could not create your account.');
        }
        const u = res.data?.user;
        if (!u) throw new Error('Account created, please sign in.');
        await onAuthenticated({ id: u.id, name: u.name, email: u.email }, true);
      } else {
        const res = await authClient.signIn.email({
          email: cleanEmail,
          password,
        });
        if (res.error) {
          throw new Error(res.error.message || 'Invalid email or password.');
        }
        const u = res.data?.user;
        if (!u) throw new Error('Could not sign in right now.');
        await onAuthenticated({ id: u.id, name: u.name, email: u.email }, false);
      }

      setPassword('');
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Something went wrong — please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.62)', backdropFilter: 'blur(6px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="surface-card w-full max-w-sm p-5 md:p-6 space-y-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                >
                  <Cloud className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg leading-tight">
                    {mode === 'signin' ? 'Sign in to ExamSprint' : 'Create your account'}
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Sync your progress across phone & laptop
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg surface-soft flex items-center justify-center shrink-0"
                aria-label="Close sign in dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl surface-soft">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  resetError();
                }}
                className="py-1.5 rounded-lg text-xs font-semibold transition"
                style={{
                  background: mode === 'signin' ? 'var(--surface)' : 'transparent',
                  color: mode === 'signin' ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  resetError();
                }}
                className="py-1.5 rounded-lg text-xs font-semibold transition"
                style={{
                  background: mode === 'signup' ? 'var(--surface)' : 'transparent',
                  color: mode === 'signup' ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                Create Account
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ananya"
                      autoComplete="name"
                      className="w-full rounded-xl pl-9 pr-3 py-2.5 text-sm surface-soft border outline-none"
                      style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full rounded-xl pl-9 pr-3 py-2.5 text-sm surface-soft border outline-none"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full rounded-xl pl-9 pr-10 py-2.5 text-sm surface-soft border outline-none"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  className="rounded-xl px-3 py-2 text-xs font-medium border"
                  style={{
                    background: 'rgba(244,63,94,0.1)',
                    borderColor: 'rgba(244,63,94,0.3)',
                    color: 'var(--rose)',
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl btn-arcade text-sm font-semibold"
              >
                {loading
                  ? mode === 'signup'
                    ? 'Creating account...'
                    : 'Signing in...'
                  : mode === 'signup'
                  ? 'Create Free Account'
                  : 'Sign In'}
              </button>
            </form>

            <p className="text-[11px] leading-relaxed text-center" style={{ color: 'var(--text-muted)' }}>
              {mode === 'signup'
                ? 'Your current Coins, XP, streak & heatmap will be saved into this account automatically.'
                : 'Continue as Guest anytime by closing this window.'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
