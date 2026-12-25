import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { db, formatQuestion, formatUser, seedDatabase } from './db.js';
import { BADGES, POWERUP_CATALOG, RANKS, THEMES, computeRank, getIsoWeekLabel } from './progression.js';
import { generateQuestionsWithLLM } from './llm.js';

seedDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3001);

function getUserRow() {
  return db.prepare('SELECT * FROM users WHERE id = 1').get();
}

function awardBadge(user, badgeId) {
  const badges = new Set(JSON.parse(user.unlocked_badges));
  const hadIt = badges.has(badgeId);
  badges.add(badgeId);
  if (!hadIt) {
    db.prepare('UPDATE users SET unlocked_badges = ? WHERE id = 1').run(JSON.stringify([...badges]));
    return true;
  }
  return false;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRadar() {
  const rows = db.prepare('SELECT * FROM topic_stats ORDER BY accuracy ASC, avg_speed_sec DESC').all();
  const mastered = [];
  const warming = [];
  const needsLove = [];

  for (const r of rows) {
    const item = {
      subject: r.subject,
      topic: r.topic,
      attempts: r.attempts,
      correct: r.correct,
      accuracy: Number(r.accuracy.toFixed(1)),
      avg_speed_sec: Number(r.avg_speed_sec.toFixed(1)),
    };
    if (r.accuracy > 80 && r.avg_speed_sec <= 10) {
      mastered.push({ ...item, bucket: 'mastered' });
    } else if (r.accuracy < 50 || r.avg_speed_sec > 12) {
      needsLove.push({ ...item, bucket: 'needs_love' });
    } else {
      warming.push({ ...item, bucket: 'warming' });
    }
  }

  return { mastered, warming, needs_love: needsLove, all: rows };
}

// Health check
app.get('/api/health', (_req, res) => {
  const qCount = db.prepare('SELECT COUNT(*) as c FROM questions').get().c;
  res.json({
    ok: true,
    questionsCount: qCount,
    llmConfigured: Boolean(process.env.LLM_API_KEY?.trim()),
    llmProvider: process.env.LLM_PROVIDER || 'gemini',
  });
});

// Bootstrap full app state
app.get('/api/bootstrap', (_req, res) => {
  const user = formatUser(getUserRow());
  const rank = computeRank(user.total_xp);
  const weeklyTopics = db
    .prepare('SELECT * FROM weekly_topics ORDER BY id DESC')
    .all()
    .map((r) => ({
      id: r.id,
      week_label: r.week_label,
      subject: r.subject,
      topics: JSON.parse(r.topics_json),
      created_at: r.created_at,
    }));

  const activeMistakes = db
    .prepare("SELECT * FROM mistakes WHERE status = 'active' ORDER BY updated_at DESC")
    .all()
    .map(formatQuestion);
  const defeatedMistakes = db
    .prepare("SELECT * FROM mistakes WHERE status = 'defeated' ORDER BY updated_at DESC")
    .all()
    .map(formatQuestion);

  const sessions = db
    .prepare('SELECT * FROM sessions ORDER BY id DESC LIMIT 15')
    .all()
    .map((s) => ({
      ...s,
      subjects: JSON.parse(s.subjects_json),
      negative_marking: Boolean(s.negative_marking),
    }));

  const rewards = db.prepare('SELECT * FROM custom_rewards ORDER BY coin_cost ASC, id ASC').all();
  const activityRows = db
    .prepare(`
      SELECT substr(date, 1, 10) as day,
             SUM(total_questions) as questions,
             COUNT(*) as sessions,
             SUM(xp_earned) as xp
      FROM sessions
      GROUP BY substr(date, 1, 10)
    `)
    .all();
  const dailyActivity = {};
  for (const row of activityRows) {
    dailyActivity[row.day] = {
      questions: Number(row.questions || 0),
      sessions: Number(row.sessions || 0),
      xp: Number(row.xp || 0),
    };
  }
  const qCount = db.prepare('SELECT COUNT(*) as c FROM questions').get().c;
  const subjectCounts = db
    .prepare('SELECT subject, COUNT(*) as count FROM questions GROUP BY subject')
    .all();

  res.json({
    user,
    rank,
    ranks: RANKS,
    themes: THEMES,
    powerupCatalog: POWERUP_CATALOG,
    badges: BADGES,
    weeklyTopics,
    mistakes: { active: activeMistakes, defeated: defeatedMistakes },
    radar: buildRadar(),
    sessions,
    rewards,
    dailyActivity,
    meta: {
      totalQuestions: qCount,
      subjectCounts,
      currentWeek: getIsoWeekLabel(),
      llmConfigured: Boolean(process.env.LLM_API_KEY?.trim()),
    },
  });
});

// Update user profile & preferences
app.patch('/api/user', (req, res) => {
  const userRow = getUserRow();
  const allowed = {};
  if (typeof req.body.name === 'string' && req.body.name.trim()) allowed.name = req.body.name.trim().slice(0, 32);
  if (Array.isArray(req.body.target_exams)) allowed.target_exams = JSON.stringify(req.body.target_exams);
  if (typeof req.body.negative_marking === 'boolean') allowed.negative_marking = req.body.negative_marking ? 1 : 0;
  if (req.body.language === 'en' || req.body.language === 'hi') allowed.language = req.body.language;
  if (typeof req.body.sound_enabled === 'boolean') allowed.sound_enabled = req.body.sound_enabled ? 1 : 0;
  if (typeof req.body.questions_per_round === 'number') {
    allowed.questions_per_round = Math.max(5, Math.min(50, Math.round(req.body.questions_per_round)));
  }
  if (req.body.color_mode === 'dark' || req.body.color_mode === 'light') allowed.color_mode = req.body.color_mode;
  if (typeof req.body.active_theme === 'string') {
    const unlocked = JSON.parse(userRow.unlocked_themes);
    if (unlocked.includes(req.body.active_theme)) {
      allowed.active_theme = req.body.active_theme;
    }
  }

  const keys = Object.keys(allowed);
  if (keys.length > 0) {
    const setSql = keys.map((k) => `${k} = ?`).join(', ');
    db.prepare(`UPDATE users SET ${setSql}, updated_at = CURRENT_TIMESTAMP WHERE id = 1`).run(
      ...keys.map((k) => allowed[k])
    );
  }

  const updated = formatUser(getUserRow());
  res.json({ user: updated, rank: computeRank(updated.total_xp) });
});

// Save weekly topic log
app.post('/api/weekly-topics', (req, res) => {
  const subject = String(req.body.subject || '').trim();
  const weekLabel = String(req.body.week_label || getIsoWeekLabel()).trim();
  const rawTopics = Array.isArray(req.body.topics)
    ? req.body.topics
    : String(req.body.topics || '')
        .split(',')
        .map((s) => s.trim());
  const topics = [...new Set(rawTopics.map((t) => String(t).trim()).filter(Boolean))];

  if (!subject || topics.length === 0) {
    return res.status(400).json({ error: 'Please choose a subject and enter at least one topic.' });
  }

  const existing = db
    .prepare('SELECT id, topics_json FROM weekly_topics WHERE week_label = ? AND subject = ?')
    .get(weekLabel, subject);

  let rowId;
  if (existing) {
    const merged = [...new Set([...JSON.parse(existing.topics_json), ...topics])];
    db.prepare('UPDATE weekly_topics SET topics_json = ? WHERE id = ?').run(JSON.stringify(merged), existing.id);
    rowId = existing.id;
  } else {
    const result = db
      .prepare('INSERT INTO weekly_topics (week_label, subject, topics_json) VALUES (?, ?, ?)')
      .run(weekLabel, subject, JSON.stringify(topics));
    rowId = result.lastInsertRowid;
  }

  const saved = db.prepare('SELECT * FROM weekly_topics WHERE id = ?').get(rowId);
  res.status(201).json({
    id: saved.id,
    week_label: saved.week_label,
    subject: saved.subject,
    topics: JSON.parse(saved.topics_json),
    created_at: saved.created_at,
  });
});

app.delete('/api/weekly-topics/:id', (req, res) => {
  db.prepare('DELETE FROM weekly_topics WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// List questions (filterable by subject, topic, limit)
app.get('/api/questions', (req, res) => {
  const mode = String(req.query.mode || 'chill');
  const limit = Math.max(1, Math.min(50, Number(req.query.limit || 10)));
  const subjectsParam = req.query.subjects ? String(req.query.subjects).split(',').map((s) => s.trim()).filter(Boolean) : [];
  const topicsParam = req.query.topics ? String(req.query.topics).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean) : [];

  if (mode === 'revenge') {
    const active = db
      .prepare("SELECT * FROM mistakes WHERE status = 'active' ORDER BY updated_at ASC")
      .all()
      .map(formatQuestion);
    return res.json({ questions: shuffleArray(active).slice(0, limit), mode });
  }

  let rows = db.prepare('SELECT * FROM questions').all();
  if (subjectsParam.length > 0 && !subjectsParam.includes('All')) {
    const filtered = rows.filter((r) => subjectsParam.includes(r.subject));
    if (filtered.length > 0) rows = filtered;
  }

  if (mode === 'boss') {
    // Prioritize topics with lowest accuracy in topic_stats + active mistakes
    const weakTopics = new Set(
      db
        .prepare('SELECT topic FROM topic_stats WHERE accuracy < 75 OR avg_speed_sec > 10 ORDER BY accuracy ASC LIMIT 6')
        .all()
        .map((r) => r.topic.toLowerCase())
    );
    const activeIds = new Set(
      db.prepare("SELECT question_id FROM mistakes WHERE status = 'active'").all().map((r) => r.question_id)
    );
    const tricky = rows.filter((r) => activeIds.has(r.id) || weakTopics.has(r.topic.toLowerCase()));
    const pool = [...shuffleArray(tricky)];
    for (const q of shuffleArray(rows)) {
      if (pool.length >= 5) break;
      if (!pool.some((x) => x.id === q.id)) pool.push(q);
    }
    return res.json({ questions: pool.slice(0, 5).map(formatQuestion), mode: 'boss' });
  }

  if (topicsParam.length > 0) {
    const topicMatches = rows.filter((r) =>
      topicsParam.some((t) => r.topic.toLowerCase().includes(t) || t.includes(r.topic.toLowerCase()))
    );
    const rest = rows.filter((r) => !topicMatches.includes(r));
    rows = [...shuffleArray(topicMatches), ...shuffleArray(rest)];
  } else {
    rows = shuffleArray(rows);
  }

  res.json({ questions: rows.slice(0, limit).map(formatQuestion), mode });
});

// Dynamic LLM generation endpoint with strict SSC/DSSSB/AHC guardrails + graceful DB fallback
app.post('/api/questions/generate', async (req, res) => {
  const subject = String(req.body.subject || 'Maths');
  const topics = Array.isArray(req.body.topics)
    ? req.body.topics.map(String).filter(Boolean)
    : ['Percentage'];
  const count = Math.max(1, Math.min(50, Number(req.body.count || 5)));
  const examTag = String(req.body.exam_tag || 'SSC CGL');

  const llmResult = await generateQuestionsWithLLM({ subject, topics, count, examTag });

  if (llmResult.ok && llmResult.questions.length > 0) {
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO questions (
        id, subject, topic, exam_tag, question_en, question_hi,
        options_en, options_hi, correct_option, hint, explanation, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'llm')
    `);
    for (const q of llmResult.questions) {
      insertStmt.run(
        q.id,
        q.subject,
        q.topic,
        q.exam_tag,
        q.question_en,
        q.question_hi,
        JSON.stringify(q.options_en),
        JSON.stringify(q.options_hi),
        q.correct_option,
        q.hint,
        q.explanation
      );
    }
    const formatted = db
      .prepare(`SELECT * FROM questions WHERE id IN (${llmResult.questions.map(() => '?').join(',')})`)
      .all(...llmResult.questions.map((q) => q.id))
      .map(formatQuestion);

    return res.json({ source: 'llm', provider: llmResult.provider, questions: formatted });
  }

  // Graceful fallback to seeded PYQ bank matching subject / topics
  let rows = db.prepare('SELECT * FROM questions WHERE subject = ?').all(subject);
  if (rows.length === 0) rows = db.prepare('SELECT * FROM questions').all();
  const topicLower = topics.map((t) => t.toLowerCase());
  const matched = rows.filter((r) => topicLower.some((t) => r.topic.toLowerCase().includes(t)));
  const finalPool = [...shuffleArray(matched), ...shuffleArray(rows.filter((r) => !matched.includes(r)))].slice(0, count);

  res.json({
    source: 'seed_fallback',
    message:
      llmResult.reason === 'no_api_key'
        ? 'No LLM_API_KEY configured yet — pulled matching PYQs from your local SQLite bank!'
        : `LLM unavailable (${llmResult.reason}) — pulled matching PYQs from your local SQLite bank!`,
    questions: finalPool.map(formatQuestion),
  });
});

// Toggle bookmark on a question (saves it into mistakes drawer for quick review)
app.post('/api/mistakes/bookmark', (req, res) => {
  const qid = String(req.body.question_id || '');
  const q = db.prepare('SELECT * FROM questions WHERE id = ?').get(qid);
  if (!q) return res.status(404).json({ error: 'Question not found' });

  const existing = db.prepare('SELECT * FROM mistakes WHERE question_id = ?').get(qid);
  if (existing) {
    const nextState = existing.bookmarked ? 0 : 1;
    db.prepare('UPDATE mistakes SET bookmarked = ?, updated_at = CURRENT_TIMESTAMP WHERE question_id = ?').run(
      nextState,
      qid
    );
    return res.json({ bookmarked: Boolean(nextState) });
  }

  db.prepare(`
    INSERT INTO mistakes (
      question_id, subject, topic, exam_tag, question_en, question_hi,
      options_en, options_hi, wrong_choice, correct_option, hint, explanation,
      mastered_count, bookmarked, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, 0, 1, 'active')
  `).run(
    q.id, q.subject, q.topic, q.exam_tag, q.question_en, q.question_hi,
    q.options_en, q.options_hi, q.correct_option, q.hint, q.explanation
  );
  res.json({ bookmarked: true });
});

// Spend a power-up during gameplay
app.post('/api/powerups/use', (req, res) => {
  const type = String(req.body.type || '');
  if (!['fifty_fifty', 'hint_peek', 'time_freeze'].includes(type)) {
    return res.status(400).json({ error: 'Unknown power-up' });
  }
  const userRow = getUserRow();
  const powerups = JSON.parse(userRow.powerups);
  if ((powerups[type] || 0) <= 0) {
    return res.status(400).json({ error: 'Out of this lifeline! Restock in the Shop with Coins.' });
  }
  powerups[type] -= 1;
  db.prepare('UPDATE users SET powerups = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(
    JSON.stringify(powerups)
  );
  res.json({ ok: true, powerups });
});

// Buy a power-up with coins
app.post('/api/powerups/buy', (req, res) => {
  const type = String(req.body.type || '');
  const item = POWERUP_CATALOG.find((p) => p.id === type);
  if (!item) return res.status(400).json({ error: 'Invalid power-up' });

  const userRow = getUserRow();
  if (userRow.coins < item.cost) {
    return res.status(400).json({ error: `Need ${item.cost} Coins to grab ${item.name}!` });
  }
  const powerups = JSON.parse(userRow.powerups);
  powerups[type] = (powerups[type] || 0) + 1;
  const newCoins = userRow.coins - item.cost;

  db.prepare('UPDATE users SET coins = ?, powerups = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(
    newCoins,
    JSON.stringify(powerups)
  );
  res.json({ ok: true, user: formatUser(getUserRow()) });
});

// Complete a game session & update stats, mistakes, streak, XP, coins, badges
app.post('/api/sessions/complete', (req, res) => {
  const {
    mode = 'chill',
    answers = [],
    time_taken_sec = 0,
    best_combo = 0,
    negative_marking = false,
  } = req.body;

  const userRow = getUserRow();
  const subjectsSet = new Set();
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  let rawScore = 0;
  let coinsEarned = 0;
  let xpEarned = 0;
  let defeatedNow = 0;
  const newlyUnlockedBadges = [];

  for (const ans of answers) {
    const q = db.prepare('SELECT * FROM questions WHERE id = ?').get(ans.question_id);
    if (!q) continue;
    subjectsSet.add(q.subject);
    const elapsedMs = Math.max(500, Number(ans.time_ms || 5000));
    const isCorrect = ans.selected_option === q.correct_option;
    const isSkipped = ans.selected_option === null || ans.selected_option === undefined;

    if (isSkipped) {
      skippedCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
      rawScore += 2;
      const mult = mode === 'rapid' ? Math.min(3, Math.max(1, Number(ans.multiplier || 1))) : 1;
      coinsEarned += 12 * mult;
      xpEarned += 20 * mult;
    } else {
      wrongCount += 1;
      if (negative_marking) rawScore -= 0.5;
    }

    // Update topic_stats
    if (!isSkipped) {
      const existingStat = db
        .prepare('SELECT * FROM topic_stats WHERE subject = ? AND topic = ?')
        .get(q.subject, q.topic);
      if (existingStat) {
        const attempts = existingStat.attempts + 1;
        const correct = existingStat.correct + (isCorrect ? 1 : 0);
        const totalTimeMs = existingStat.total_time_ms + elapsedMs;
        const accuracy = (correct / attempts) * 100;
        const avgSpeed = totalTimeMs / attempts / 1000;
        db.prepare(`
          UPDATE topic_stats
          SET attempts = ?, correct = ?, total_time_ms = ?, accuracy = ?, avg_speed_sec = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(attempts, correct, totalTimeMs, accuracy, avgSpeed, existingStat.id);
      } else {
        db.prepare(`
          INSERT INTO topic_stats (subject, topic, attempts, correct, total_time_ms, accuracy, avg_speed_sec)
          VALUES (?, ?, 1, ?, ?, ?, ?)
        `).run(q.subject, q.topic, isCorrect ? 1 : 0, elapsedMs, isCorrect ? 100 : 0, elapsedMs / 1000);
      }
    }

    // Update mistakes table
    if (!isCorrect && !isSkipped) {
      db.prepare(`
        INSERT INTO mistakes (
          question_id, subject, topic, exam_tag, question_en, question_hi,
          options_en, options_hi, wrong_choice, correct_option, hint, explanation,
          mastered_count, bookmarked, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'active')
        ON CONFLICT(question_id) DO UPDATE SET
          wrong_choice = excluded.wrong_choice,
          mastered_count = 0,
          status = 'active',
          updated_at = CURRENT_TIMESTAMP
      `).run(
        q.id, q.subject, q.topic, q.exam_tag, q.question_en, q.question_hi,
        q.options_en, q.options_hi, ans.selected_option, q.correct_option, q.hint, q.explanation
      );
    } else if (isCorrect && mode === 'revenge') {
      const m = db.prepare('SELECT * FROM mistakes WHERE question_id = ?').get(q.id);
      if (m && m.status === 'active') {
        const nextCount = m.mastered_count + 1;
        const nextStatus = nextCount >= 2 ? 'defeated' : 'active';
        db.prepare(`
          UPDATE mistakes SET mastered_count = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE question_id = ?
        `).run(nextCount, nextStatus, q.id);
        if (nextStatus === 'defeated') {
          defeatedNow += 1;
          coinsEarned += 40;
          xpEarned += 60;
        }
      }
    }
  }

  // Boss chest bonus
  let bossChestWon = false;
  if (mode === 'boss' && correctCount >= 3) {
    bossChestWon = true;
    coinsEarned += 150;
    xpEarned += 180;
  }

  // Session completion warmth bonus (never leave empty-handed!)
  coinsEarned += 20;
  xpEarned += 25;

  const totalQuestions = answers.length;
  const accuracy = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 100).toFixed(1)) : 0;
  const totalTime = Math.max(1, Math.round(time_taken_sec));
  const avgSpeedSec = totalQuestions > 0 ? Number((totalTime / totalQuestions).toFixed(1)) : 0;

  // Streak update
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let newStreak = userRow.daily_streak;
  if (userRow.last_played_date !== today) {
    newStreak = userRow.last_played_date === yesterday ? userRow.daily_streak + 1 : 1;
  }

  const prevRank = computeRank(userRow.total_xp);
  const newXp = userRow.total_xp + xpEarned;
  const newCoins = userRow.coins + coinsEarned;
  const nextRank = computeRank(newXp);

  db.prepare(`
    UPDATE users
    SET daily_streak = ?, last_played_date = ?, total_xp = ?, coins = ?, current_rank = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
  `).run(newStreak, today, newXp, newCoins, nextRank.name);

  // Badge checks
  if (awardBadge(userRow, 'first-sprint')) newlyUnlockedBadges.push('first-sprint');
  if ((newStreak >= 3 || best_combo >= 5) && awardBadge(getUserRow(), 'streak-3')) newlyUnlockedBadges.push('streak-3');
  if (defeatedNow > 0 && awardBadge(getUserRow(), 'revenge-slayer')) newlyUnlockedBadges.push('revenge-slayer');
  if (bossChestWon && awardBadge(getUserRow(), 'boss-buster')) newlyUnlockedBadges.push('boss-buster');

  const insertResult = db.prepare(`
    INSERT INTO sessions (
      mode, subjects_json, total_questions, correct_count, wrong_count, skipped_count,
      score, accuracy, time_taken_sec, avg_speed_sec, best_combo, coins_earned, xp_earned, negative_marking
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    mode,
    JSON.stringify([...subjectsSet]),
    totalQuestions,
    correctCount,
    wrongCount,
    skippedCount,
    rawScore,
    accuracy,
    totalTime,
    avgSpeedSec,
    best_combo,
    coinsEarned,
    xpEarned,
    negative_marking ? 1 : 0
  );

  const sessionRecord = db.prepare('SELECT * FROM sessions WHERE id = ?').get(insertResult.lastInsertRowid);
  const activeMistakes = db.prepare("SELECT * FROM mistakes WHERE status = 'active' ORDER BY updated_at DESC").all().map(formatQuestion);
  const defeatedMistakes = db.prepare("SELECT * FROM mistakes WHERE status = 'defeated' ORDER BY updated_at DESC").all().map(formatQuestion);

  res.status(201).json({
    session: {
      ...sessionRecord,
      subjects: [...subjectsSet],
      negative_marking: Boolean(negative_marking),
    },
    rewards: {
      coinsEarned,
      xpEarned,
      bossChestWon,
      defeatedNow,
      rankedUp: nextRank.name !== prevRank.name,
      newRank: nextRank.name,
      newlyUnlockedBadges,
    },
    user: formatUser(getUserRow()),
    rank: nextRank,
    radar: buildRadar(),
    mistakes: { active: activeMistakes, defeated: defeatedMistakes },
  });
});

// Theme shop: unlock & equip
app.post('/api/shop/unlock-theme', (req, res) => {
  const themeId = String(req.body.theme_id || '');
  const theme = THEMES.find((t) => t.id === themeId);
  if (!theme) return res.status(400).json({ error: 'Theme not found' });

  const userRow = getUserRow();
  const unlocked = JSON.parse(userRow.unlocked_themes);

  if (unlocked.includes(themeId)) {
    db.prepare('UPDATE users SET active_theme = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(themeId);
    return res.json({ user: formatUser(getUserRow()), alreadyUnlocked: true });
  }

  if (userRow.coins < theme.cost) {
    return res.status(400).json({ error: `Need ${theme.cost} Coins to unlock ${theme.name}!` });
  }

  unlocked.push(themeId);
  const newCoins = userRow.coins - theme.cost;
  db.prepare(`
    UPDATE users SET coins = ?, active_theme = ?, unlocked_themes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1
  `).run(newCoins, themeId, JSON.stringify(unlocked));

  let badgeUnlocked = false;
  if (unlocked.length >= 3) {
    badgeUnlocked = awardBadge(getUserRow(), 'theme-collector');
  }

  res.json({ user: formatUser(getUserRow()), badgeUnlocked });
});

// Personal Reward Jar CRUD + Redeem
app.post('/api/rewards', (req, res) => {
  const title = String(req.body.title || '').trim();
  const coinCost = Math.max(20, Math.round(Number(req.body.coin_cost || 300)));
  const emoji = String(req.body.emoji || '🎁').trim().slice(0, 4);

  if (!title) return res.status(400).json({ error: 'Please write a treat name!' });
  const result = db
    .prepare('INSERT INTO custom_rewards (title, coin_cost, emoji) VALUES (?, ?, ?)')
    .run(title, coinCost, emoji);
  const row = db.prepare('SELECT * FROM custom_rewards WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(row);
});

app.post('/api/rewards/:id/redeem', (req, res) => {
  const id = Number(req.params.id);
  const reward = db.prepare('SELECT * FROM custom_rewards WHERE id = ?').get(id);
  if (!reward) return res.status(404).json({ error: 'Treat not found' });

  const userRow = getUserRow();
  if (userRow.coins < reward.coin_cost) {
    return res.status(400).json({
      error: `Almost there! You need ${reward.coin_cost - userRow.coins} more Coins for this treat.`,
    });
  }

  db.prepare('UPDATE users SET coins = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(
    userRow.coins - reward.coin_cost
  );
  db.prepare('UPDATE custom_rewards SET times_redeemed = times_redeemed + 1 WHERE id = ?').run(id);

  const badgeUnlocked = awardBadge(getUserRow(), 'treat-yourself');
  const updatedReward = db.prepare('SELECT * FROM custom_rewards WHERE id = ?').get(id);

  res.json({
    reward: updatedReward,
    user: formatUser(getUserRow()),
    badgeUnlocked,
  });
});

app.delete('/api/rewards/:id', (req, res) => {
  db.prepare('DELETE FROM custom_rewards WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Serve production Vite build when dist/ exists
const distPath = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ExamSprint API running on http://localhost:${PORT}`);
});
