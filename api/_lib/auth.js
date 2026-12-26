import { betterAuth } from 'better-auth';
import pg from 'pg';

const { Pool } = pg;

let poolInstance = null;
let authInstance = null;
let schemaPromise = null;

function getConnectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || '';
}

export function isDbConfigured() {
  return Boolean(getConnectionString());
}

export function getPool() {
  const connectionString = getConnectionString();
  if (!connectionString) return null;

  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30000,
      ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
    });
  }
  return poolInstance;
}

export async function ensureSchema() {
  const pool = getPool();
  if (!pool) throw new Error('Database URL is not configured yet.');

  if (!schemaPromise) {
    schemaPromise = pool
      .query(`
        CREATE TABLE IF NOT EXISTS "user" (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
          image TEXT,
          "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS "session" (
          id TEXT PRIMARY KEY,
          "expiresAt" TIMESTAMPTZ NOT NULL,
          token TEXT NOT NULL UNIQUE,
          "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "ipAddress" TEXT,
          "userAgent" TEXT,
          "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS "account" (
          id TEXT PRIMARY KEY,
          "accountId" TEXT NOT NULL,
          "providerId" TEXT NOT NULL,
          "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
          "accessToken" TEXT,
          "refreshToken" TEXT,
          "idToken" TEXT,
          "accessTokenExpiresAt" TIMESTAMPTZ,
          "refreshTokenExpiresAt" TIMESTAMPTZ,
          scope TEXT,
          password TEXT,
          "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS "verification" (
          id TEXT PRIMARY KEY,
          identifier TEXT NOT NULL,
          value TEXT NOT NULL,
          "expiresAt" TIMESTAMPTZ NOT NULL,
          "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_session_user_id ON "session"("userId");
        CREATE INDEX IF NOT EXISTS idx_account_user_id ON "account"("userId");

        CREATE TABLE IF NOT EXISTS user_progress (
          "userId" TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
          state_json JSONB NOT NULL,
          "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `)
      .catch((err) => {
        schemaPromise = null;
        throw err;
      });
  }

  return schemaPromise;
}

export function getAuth() {
  const pool = getPool();
  if (!pool) return null;

  if (!authInstance) {
    authInstance = betterAuth({
      database: pool,
      secret: process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET,
      baseURL: process.env.BETTER_AUTH_URL || undefined,
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
      },
      session: {
        cookieCache: {
          enabled: true,
          maxAge: 5 * 60,
        },
      },
      trustedOrigins: [
        'https://examsprint-beta.vercel.app',
        'https://*.vercel.app',
        'http://localhost:5173',
        'http://localhost:3001',
      ],
    });
  }

  return authInstance;
}
