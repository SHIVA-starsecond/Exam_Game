export const RANKS = [
  { name: 'Rookie', title: 'Rookie Sprinter', minXp: 0, icon: '🌱', color: '#34d399' },
  { name: 'Speedster', title: 'Revision Speedster', minXp: 250, icon: '⚡', color: '#38bdf8' },
  { name: 'PYQ Hunter', title: 'PYQ Hunter', minXp: 650, icon: '🎯', color: '#a78bfa' },
  { name: 'Combo Queen', title: 'Combo Champion', minXp: 1200, icon: '🔥', color: '#fb923c' },
  { name: 'Inspector', title: 'Exam Inspector', minXp: 2000, icon: '🛡️', color: '#facc15' },
  { name: 'Secretariat Boss', title: 'Secretariat Boss', minXp: 3200, icon: '👑', color: '#f472b6' },
  { name: 'Under Secretary', title: 'Under Secretary', minXp: 4500, icon: '📜', color: '#60a5fa' },
  { name: 'Director', title: 'Ministry Director', minXp: 6000, icon: '🏛️', color: '#2dd4bf' },
  { name: 'Joint Secretary', title: 'Joint Secretary', minXp: 8000, icon: '🎖️', color: '#c084fc' },
  { name: 'Cabinet Secretary', title: 'Cabinet Secretary', minXp: 10000, icon: '🏆', color: '#fbbf24' },
];

export const THEMES = [
  {
    id: 'pastel-calm',
    name: 'Pastel Calm',
    tagline: 'Soft cream, sage & lavender',
    cost: 0,
    emoji: '🌿',
    swatches: ['#f8f5ff', '#7c3aed', '#10b981', '#f472b6'],
  },
  {
    id: 'midnight-neon',
    name: 'Midnight Neon',
    tagline: 'Sleek indigo with soft violet glow',
    cost: 0,
    emoji: '🌌',
    swatches: ['#0f0d1a', '#a78bfa', '#22d3ee', '#f472b6'],
  },
  {
    id: 'chai-rain',
    name: 'Chai & Rain',
    tagline: 'Warm monsoon amber & slate blue',
    cost: 220,
    emoji: '☕',
    swatches: ['#2b211e', '#f59e0b', '#7dd3fc', '#fb7185'],
  },
  {
    id: 'retro-arcade',
    name: 'Retro Arcade',
    tagline: 'Playful pixel mint & sunny coral',
    cost: 320,
    emoji: '🕹️',
    swatches: ['#14182b', '#00f5a0', '#ff6b9d', '#ffd166'],
  },
  {
    id: 'sakura-study',
    name: 'Sakura Study',
    tagline: 'Cozy blossom pink & soft plum',
    cost: 420,
    emoji: '🌸',
    swatches: ['#fff5f7', '#e11d48', '#8b5cf6', '#f59e0b'],
  },
  {
    id: 'royal-secretariat',
    name: 'Royal Secretariat',
    tagline: 'Emerald velvet & golden crest',
    cost: 550,
    emoji: '👑',
    swatches: ['#0d2420', '#fbbf24', '#34d399', '#f8fafc'],
  },
];

export const POWERUP_CATALOG = [
  {
    id: 'fifty_fifty',
    name: '50-50 Zap',
    description: 'Removes 2 wrong options cleanly',
    cost: 40,
    emoji: '✂️',
  },
  {
    id: 'hint_peek',
    name: 'Formula / Hint Peek',
    description: 'Shows a 1-line clue without spoiling',
    cost: 30,
    emoji: '💡',
  },
  {
    id: 'time_freeze',
    name: 'Time Freeze',
    description: 'Pauses Rapid Fire clock for 10 seconds',
    cost: 50,
    emoji: '🧊',
  },
];

export const BADGES = [
  { id: 'first-sprint', name: 'First Spark', icon: '✨', desc: 'Complete your first revision game' },
  { id: 'streak-3', name: 'Hat-Trick Hero', icon: '🔥', desc: 'Hit a 3-day study streak or 5x combo' },
  { id: 'revenge-slayer', name: 'Revenge Slayer', icon: '⚔️', desc: 'Defeat a past mistake twice' },
  { id: 'boss-buster', name: 'Boss Buster', icon: '👑', desc: 'Win a Weekly Mini-Boss chest' },
  { id: 'treat-yourself', name: 'Self-Care Pro', icon: '🎁', desc: 'Redeem a real-life Reward Jar treat' },
  { id: 'theme-collector', name: 'Cozy Curator', icon: '🎨', desc: 'Unlock 3 or more UI themes' },
];

export function computeRank(xp) {
  const PRESTIGE_STEP = 1500;
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  if (!next) {
    const extraXp = Math.max(0, xp - current.minXp);
    const prestigeLv = Math.floor(extraXp / PRESTIGE_STEP) + 1;
    const lvStart = current.minXp + (prestigeLv - 1) * PRESTIGE_STEP;
    const lvNext = lvStart + PRESTIGE_STEP;
    const progress = Math.min(100, Math.round(((xp - lvStart) / PRESTIGE_STEP) * 100));
    const displayName = prestigeLv > 1 ? `${current.name} Lv. ${prestigeLv}` : current.name;
    return {
      ...current,
      name: displayName,
      title: displayName,
      xp,
      nextRank: `${current.name} Lv. ${prestigeLv + 1}`,
      nextRankXp: lvNext,
      progress,
    };
  }
  const progress = Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100));
  return {
    ...current,
    xp,
    nextRank: next.name,
    nextRankXp: next.minXp,
    progress,
  };
}

export function getIsoWeekLabel(date = new Date()) {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
