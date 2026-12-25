import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SEEDED_QUESTIONS, SEEDED_REWARDS, SEEDED_WEEKLY_TOPICS } from './seed.js';
import { getIsoWeekLabel } from './progression.js';

const defaultDbPath = path.resolve(process.cwd(), 'data', 'examsprint.db');
const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL DEFAULT 'Sprinter',
      target_exams TEXT NOT NULL,
      daily_streak INTEGER NOT NULL DEFAULT 1,
      last_played_date TEXT,
      total_xp INTEGER NOT NULL DEFAULT 180,
      coins INTEGER NOT NULL DEFAULT 320,
      current_rank TEXT NOT NULL DEFAULT 'Rookie',
      active_theme TEXT NOT NULL DEFAULT 'midnight-neon',
      color_mode TEXT NOT NULL DEFAULT 'dark',
      unlocked_themes TEXT NOT NULL,
      unlocked_badges TEXT NOT NULL,
      powerups TEXT NOT NULL,
      negative_marking INTEGER NOT NULL DEFAULT 0,
      language TEXT NOT NULL DEFAULT 'en',
      sound_enabled INTEGER NOT NULL DEFAULT 1,
      questions_per_round INTEGER NOT NULL DEFAULT 10,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      exam_tag TEXT NOT NULL,
      question_en TEXT NOT NULL,
      question_hi TEXT NOT NULL,
      options_en TEXT NOT NULL,
      options_hi TEXT NOT NULL,
      correct_option INTEGER NOT NULL,
      hint TEXT NOT NULL,
      explanation TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'seed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS weekly_topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_label TEXT NOT NULL,
      subject TEXT NOT NULL,
      topics_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      mode TEXT NOT NULL,
      subjects_json TEXT NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL,
      skipped_count INTEGER NOT NULL,
      score REAL NOT NULL,
      accuracy REAL NOT NULL,
      time_taken_sec INTEGER NOT NULL,
      avg_speed_sec REAL NOT NULL,
      best_combo INTEGER NOT NULL DEFAULT 0,
      coins_earned INTEGER NOT NULL,
      xp_earned INTEGER NOT NULL,
      negative_marking INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS mistakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id TEXT NOT NULL UNIQUE,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      exam_tag TEXT NOT NULL,
      question_en TEXT NOT NULL,
      question_hi TEXT NOT NULL,
      options_en TEXT NOT NULL,
      options_hi TEXT NOT NULL,
      wrong_choice INTEGER,
      correct_option INTEGER NOT NULL,
      hint TEXT NOT NULL,
      explanation TEXT NOT NULL,
      mastered_count INTEGER NOT NULL DEFAULT 0,
      bookmarked INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS topic_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      correct INTEGER NOT NULL DEFAULT 0,
      total_time_ms INTEGER NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      avg_speed_sec REAL NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(subject, topic)
    );

    CREATE TABLE IF NOT EXISTS custom_rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      coin_cost INTEGER NOT NULL,
      emoji TEXT NOT NULL DEFAULT '🎁',
      times_redeemed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe migration for existing local SQLite files
  const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!userCols.includes('questions_per_round')) {
    db.exec('ALTER TABLE users ADD COLUMN questions_per_round INTEGER NOT NULL DEFAULT 10;');
  }
}

export function seedDatabase({ forceReset = false } = {}) {
  initSchema();

  if (forceReset) {
    db.exec(`
      DELETE FROM sessions;
      DELETE FROM mistakes;
      DELETE FROM topic_stats;
      DELETE FROM weekly_topics;
      DELETE FROM custom_rewards;
      DELETE FROM questions;
      DELETE FROM users;
    `);
  }

  // Ensure default user exists
  const userRow = db.prepare('SELECT id FROM users WHERE id = 1').get();
  if (!userRow) {
    db.prepare(`
      INSERT INTO users (
        id, name, target_exams, daily_streak, last_played_date,
        total_xp, coins, current_rank, active_theme, color_mode,
        unlocked_themes, unlocked_badges, powerups, negative_marking, language, sound_enabled
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'Aspirant',
      JSON.stringify(['SSC CGL', 'SSC CHSL', 'SSC Steno', 'AHC Group C & D', 'DSSSB']),
      3,
      new Date().toISOString().slice(0, 10),
      210,
      360,
      'Rookie',
      'midnight-neon',
      'dark',
      JSON.stringify(['pastel-calm', 'midnight-neon']),
      JSON.stringify(['first-sprint', 'streak-3']),
      JSON.stringify({ fifty_fifty: 3, hint_peek: 3, time_freeze: 2 }),
      0,
      'en',
      1
    );
  }

  // Upsert 25 exam-accurate questions
  const upsertQuestion = db.prepare(`
    INSERT INTO questions (
      id, subject, topic, exam_tag, question_en, question_hi,
      options_en, options_hi, correct_option, hint, explanation, source
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed')
    ON CONFLICT(id) DO UPDATE SET
      subject = excluded.subject,
      topic = excluded.topic,
      exam_tag = excluded.exam_tag,
      question_en = excluded.question_en,
      question_hi = excluded.question_hi,
      options_en = excluded.options_en,
      options_hi = excluded.options_hi,
      correct_option = excluded.correct_option,
      hint = excluded.hint,
      explanation = excluded.explanation
  `);

  for (const q of SEEDED_QUESTIONS) {
    upsertQuestion.run(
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

  // Seed weekly topics only if empty
  const wtCount = db.prepare('SELECT COUNT(*) as c FROM weekly_topics').get().c;
  if (wtCount === 0) {
    const currentWeek = getIsoWeekLabel();
    const insertWt = db.prepare(
      'INSERT INTO weekly_topics (week_label, subject, topics_json) VALUES (?, ?, ?)'
    );
    for (const wt of SEEDED_WEEKLY_TOPICS) {
      insertWt.run(currentWeek, wt.subject, JSON.stringify(wt.topics));
    }
  }

  // Seed custom rewards only if empty
  const rwCount = db.prepare('SELECT COUNT(*) as c FROM custom_rewards').get().c;
  if (rwCount === 0) {
    const insertRw = db.prepare(
      'INSERT INTO custom_rewards (title, coin_cost, emoji) VALUES (?, ?, ?)'
    );
    for (const rw of SEEDED_REWARDS) {
      insertRw.run(rw.title, rw.coin_cost, rw.emoji);
    }
  }

  // Seed 2 realistic starter mistakes so Mistake Revenge Mode can be tested immediately!
  const mistakeCount = db.prepare('SELECT COUNT(*) as c FROM mistakes').get().c;
  if (mistakeCount === 0) {
    const starterIds = ['q-math-1', 'q-hin-5'];
    for (const qid of starterIds) {
      const q = SEEDED_QUESTIONS.find((item) => item.id === qid);
      if (!q) continue;
      db.prepare(`
        INSERT OR IGNORE INTO mistakes (
          question_id, subject, topic, exam_tag, question_en, question_hi,
          options_en, options_hi, wrong_choice, correct_option, hint, explanation,
          mastered_count, bookmarked, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'active')
      `).run(
        q.id,
        q.subject,
        q.topic,
        q.exam_tag,
        q.question_en,
        q.question_hi,
        JSON.stringify(q.options_en),
        JSON.stringify(q.options_hi),
        0,
        q.correct_option,
        q.hint,
        q.explanation
      );
    }
  }

  // Seed light topic_stats so Weak Topics Radar looks alive on first open
  const statsCount = db.prepare('SELECT COUNT(*) as c FROM topic_stats').get().c;
  if (statsCount === 0) {
    const starterStats = [
      ['Maths', 'Percentage', 4, 1, 52000, 25, 13.0],
      ['GK/GS', 'Fundamental Rights', 5, 5, 22000, 100, 4.4],
      ['English', 'Idioms & Phrases', 4, 3, 21000, 75, 5.25],
      ['Reasoning', 'Number Series', 4, 2, 42000, 50, 10.5],
      ['Hindi', 'Sandhi', 3, 3, 15000, 100, 5.0],
      ['Hindi', 'Paryayvachi', 3, 1, 27000, 33.3, 9.0],
    ];
    const insertStat = db.prepare(`
      INSERT OR IGNORE INTO topic_stats (subject, topic, attempts, correct, total_time_ms, accuracy, avg_speed_sec)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of starterStats) {
      insertStat.run(...row);
    }
  }
}

export function formatQuestion(row) {
  const optionsEn = JSON.parse(row.options_en);
  const optionsHi = JSON.parse(row.options_hi);
  return {
    id: row.question_id || row.id,
    subject: row.subject,
    topic: row.topic,
    exam_tag: row.exam_tag,
    question_en: row.question_en,
    question_hi: row.question_hi,
    options: { en: optionsEn, hi: optionsHi },
    correct_option: row.correct_option,
    hint: row.hint,
    explanation: row.explanation,
    source: row.source || 'seed',
    mastered_count: row.mastered_count ?? undefined,
    bookmarked: row.bookmarked !== undefined ? Boolean(row.bookmarked) : undefined,
    status: row.status ?? undefined,
    wrong_choice: row.wrong_choice ?? undefined,
  };
}

export function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    target_exams: JSON.parse(row.target_exams),
    daily_streak: row.daily_streak,
    last_played_date: row.last_played_date,
    total_xp: row.total_xp,
    coins: row.coins,
    current_rank: row.current_rank,
    active_theme: row.active_theme,
    color_mode: row.color_mode,
    unlocked_themes: JSON.parse(row.unlocked_themes),
    unlocked_badges: JSON.parse(row.unlocked_badges),
    powerups: JSON.parse(row.powerups),
    negative_marking: Boolean(row.negative_marking),
    language: row.language,
    sound_enabled: Boolean(row.sound_enabled),
    questions_per_round: row.questions_per_round || 10,
  };
}

export function getDbPath() {
  return dbPath;
}
