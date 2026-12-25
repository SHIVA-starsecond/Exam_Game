// Cozy Web Audio API synthesizer — zero external audio downloads needed!

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function getCtx(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq: number, duration: number, type: OscillatorType = 'triangle', volume = 0.12, delay = 0) {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + delay);
  gain.gain.setValueAtTime(0.001, c.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(volume, c.currentTime + delay + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(c.currentTime + delay);
  osc.stop(c.currentTime + delay + duration + 0.02);
}

export const sfx = {
  tap() {
    tone(520, 0.055, 'sine', 0.06);
  },
  correct(combo = 1) {
    const pitchBoost = Math.min(combo - 1, 5) * 45;
    tone(523 + pitchBoost, 0.12, 'triangle', 0.13, 0);
    tone(659 + pitchBoost, 0.16, 'triangle', 0.13, 0.06);
    if (combo >= 3) {
      tone(784 + pitchBoost, 0.2, 'triangle', 0.14, 0.12);
    }
  },
  wrong() {
    // Gentle, encouraging marimba "boop" — never a harsh buzzer!
    tone(310, 0.13, 'sine', 0.09, 0);
    tone(255, 0.18, 'sine', 0.08, 0.09);
  },
  powerup() {
    tone(680, 0.09, 'sine', 0.1, 0);
    tone(920, 0.12, 'sine', 0.11, 0.05);
    tone(1180, 0.18, 'triangle', 0.09, 0.1);
  },
  freeze() {
    tone(1046, 0.18, 'sine', 0.09, 0);
    tone(1318, 0.22, 'sine', 0.08, 0.07);
    tone(1568, 0.3, 'sine', 0.07, 0.14);
  },
  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => tone(n, 0.24, 'triangle', 0.13, idx * 0.09));
  },
  coin() {
    tone(988, 0.09, 'sine', 0.11, 0);
    tone(1319, 0.18, 'sine', 0.12, 0.06);
  },
};
