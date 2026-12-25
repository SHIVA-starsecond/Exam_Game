# ExamSprint ⚡

A mobile-first, joyful, gamified revision **PWA** built for Indian government exam aspirants preparing for **SSC CGL, SSC CHSL, SSC Steno, Allahabad High Court (Group C & D), and DSSSB**.

> **Philosophy:** Zero boring mock-test stress. Short 5-minute revision bursts inspired by Duolingo & arcade quiz games — strictly excluding Banking/IBPS/SBI-style lengthy DI sets and floor/box seating puzzles.

## Quick Start

```bash
cd examsprint
npm install
npm run seed          # Seeds SQLite with 25 exam-accurate PYQs (5 per subject)
npm run build         # Type-checks and builds the production PWA into dist/
npm start             # Starts API + PWA together on http://localhost:3001
```

For hot-reload development (API on `:3001`, Vite on `:5173`):

```bash
npm run dev
```

To reset the database back to the fresh starter seed:

```bash
node server/seed-cli.js --reset
```

## Optional: Dynamic AI Question Generation

Copy `.env.example` to `.env` and add your API key (`gemini` or `openai`):

```env
LLM_PROVIDER=gemini
LLM_API_KEY=your_api_key_here
LLM_MODEL=gemini-2.5-flash
```

When configured, **Generate AI Quiz** creates fresh bilingual SSC/DSSSB/AHC questions and caches them into SQLite. Without a key, it gracefully pulls matching PYQs from the local SQLite database.

## Database Tables (`data/examsprint.db`)

- `users`: Profile, target exams, daily streak, XP, coins, rank, active/unlocked themes, badges, power-ups, preferences
- `questions`: 25 seeded bilingual PYQs + cached LLM-generated questions
- `weekly_topics`: Saved topic logs by ISO week & subject
- `sessions`: Past game records (mode, score, accuracy, avg speed, coins/XP earned)
- `mistakes`: Missed/bookmarked questions with `mastered_count` (answered right twice in Revenge Mode → Defeated!)
- `topic_stats`: Aggregated accuracy & speed per topic powering the Weak Topics Radar
- `custom_rewards`: Personal Reward Jar treats with coin cost and redemption count

## Install as a Mobile PWA

Open ExamSprint in Chrome/Safari on mobile (or desktop Chrome/Edge) and tap **"Install"** / **"Add to Home Screen"** to launch it full-screen with offline app-shell caching.
