import { randomUUID } from 'node:crypto';

export const DEFAULT_PERSONAL_TOKENS = 120_000;
const DEFAULT_PORTAL_TOKENS = 1_500_000;
const RESERVATION_LIFETIME = 5 * 60 * 1000;
const GLOBAL = '*';

export function initializeMasiCredits(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS masi_token_limits (
      subject TEXT PRIMARY KEY,
      token_limit INTEGER NOT NULL CHECK (token_limit >= 0)
    );
    CREATE TABLE IF NOT EXISTS masi_tokens_used (
      month TEXT NOT NULL,
      subject TEXT NOT NULL,
      tokens INTEGER NOT NULL CHECK (tokens >= 0),
      PRIMARY KEY (month, subject)
    );
    CREATE TABLE IF NOT EXISTS masi_reservations (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      subject TEXT NOT NULL,
      tokens INTEGER NOT NULL CHECK (tokens > 0),
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS masi_reservations_month ON masi_reservations(month, subject);
  `);
}

function currentMonth() { return new Date().toISOString().slice(0, 7); }

export function readMasiBalance(db, subject = GLOBAL, month = currentMonth()) {
  const limit = db.prepare('SELECT token_limit FROM masi_token_limits WHERE subject = ?').get(subject)?.token_limit
    ?? (subject === GLOBAL ? DEFAULT_PORTAL_TOKENS : DEFAULT_PERSONAL_TOKENS);
  const used = db.prepare('SELECT tokens FROM masi_tokens_used WHERE month = ? AND subject = ?').get(month, subject)?.tokens ?? 0;
  const reserved = subject === GLOBAL
    ? db.prepare('SELECT SUM(tokens) AS tokens FROM masi_reservations WHERE month = ?').get(month).tokens ?? 0
    : db.prepare('SELECT SUM(tokens) AS tokens FROM masi_reservations WHERE month = ? AND subject = ?').get(month, subject).tokens ?? 0;
  return { month, limit, used, available: Math.max(0, limit - used - reserved) };
}

export function setMasiLimit(db, subject, limit) {
  db.prepare(`INSERT INTO masi_token_limits(subject, token_limit) VALUES (?, ?)
    ON CONFLICT(subject) DO UPDATE SET token_limit = excluded.token_limit`).run(subject, limit);
}

function addUsage(db, month, subject, tokens) {
  if (!tokens) return;
  db.prepare(`INSERT INTO masi_tokens_used(month, subject, tokens) VALUES (?, ?, ?)
    ON CONFLICT(month, subject) DO UPDATE SET tokens = tokens + excluded.tokens`).run(month, subject, tokens);
}

export function reserveMasiCredits(db, subject, inputTokens) {
  const now = Date.now();
  const month = currentMonth();
  const expired = db.prepare('DELETE FROM masi_reservations WHERE created_at < ? RETURNING month, tokens').all(now - RESERVATION_LIFETIME);
  // When a worker stopped mid-request, protect the portal budget without charging the user for a missing answer.
  for (const row of expired) addUsage(db, row.month, GLOBAL, row.tokens);

  const user = readMasiBalance(db, subject, month);
  const portal = readMasiBalance(db, GLOBAL, month);
  if (portal.available < inputTokens + 512) return { blocked: 'portal' };
  if (user.available < inputTokens + 512) return { blocked: 'user' };
  const maxOutput = Math.min(4_800, user.available - inputTokens, portal.available - inputTokens);
  const id = randomUUID();
  db.prepare('INSERT INTO masi_reservations VALUES (?, ?, ?, ?, ?)').run(id, month, subject, inputTokens + maxOutput, now);
  return { id, maxOutput };
}

export function settleMasiCredits(db, id, { tokens, delivered = false, uncertain = false }) {
  const row = db.prepare('DELETE FROM masi_reservations WHERE id = ? RETURNING month, subject, tokens').get(id);
  if (!row) return 0;
  const billed = tokens ?? ((delivered || uncertain) ? row.tokens : 0);
  addUsage(db, row.month, GLOBAL, billed);
  const charged = delivered ? billed : 0;
  addUsage(db, row.month, row.subject, charged);
  return charged;
}
