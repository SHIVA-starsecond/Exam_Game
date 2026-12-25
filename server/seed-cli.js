import { seedDatabase, getDbPath } from './db.js';

const forceReset = process.argv.includes('--reset');
seedDatabase({ forceReset });
console.log(`ExamSprint SQLite seeded at ${getDbPath()}${forceReset ? ' (fresh reset)' : ''}`);
