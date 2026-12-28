import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import defaultResourcesImport from './docs/library.js';
import promptCatalog from './docs/prompts.js';
import serviceCatalog from './docs/services.js';
import { generateUniReply, parseUniRequest, reserveInputTokens, uniProviders } from './uni-ai.mjs';
import { initializeMasiCredits, readMasiBalance, reserveMasiCredits, setMasiLimit, settleMasiCredits } from './masi-credits.mjs';

const APP_ROOT = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(APP_ROOT, 'docs');
const DEMO_MODE = process.argv.slice(2).includes('--demo');
const PROVISION_MODE = process.argv.slice(2).includes('--provision');
const ALLOWED_ARGS = new Set(['--demo', '--provision', '--help']);
const BODY_LIMIT_BYTES = 64 * 1024;
const SESSION_COOKIE = 'unhia_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const ACTIVITY_LIMIT = 200;
const RESOURCE_AREAS = new Set(['docencia', 'estudio', 'investigacion']);
const USER_AREAS = new Set(['', ...RESOURCE_AREAS]);
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const uniInFlight = new Set();

if (process.argv.slice(2).some((argument) => !ALLOWED_ARGS.has(argument))) {
  console.error('Argumento no reconocido. Usa solamente --demo, --provision o --help.');
  process.exit(1);
}

if (DEMO_MODE && PROVISION_MODE) {
  console.error('--provision solo puede usarse con una base SQLite real, sin --demo.');
  process.exit(1);
}

if (DEMO_MODE && process.env.UNHIA_INITIAL_USERS) {
  console.error('UNHIA_INITIAL_USERS solo puede usarse con una base SQLite real, sin --demo.');
  process.exit(1);
}

if (process.argv.includes('--help')) {
  console.log(`Uso: node server.mjs [--demo | --provision]

Sin --demo, configura UNHIA_ADMIN_EMAIL y UNHIA_ADMIN_PASSWORD la primera vez.
--provision crea, de forma idempotente, diez cuentas @unhia.local y termina sin
abrir el servidor. Solo muestra las contraseñas de las cuentas recién creadas.
No combines --provision con --demo ni con UNHIA_DB=:memory:.
Variables opcionales: HOST, PORT, UNHIA_DB, UNHIA_ADMIN_NAME, UNHIA_ORIGIN,
UNHIA_COOKIE_SECURE, UNHIA_TRUST_PROXY y UNHIA_INITIAL_USERS. Esta última recibe
una matriz JSON de hasta diez objetos {name,email,password,area} y se aplica una
sola vez, sin mostrar contraseñas.`);
  process.exit(0);
}

if (!existsSync(DOCS_DIR)) {
  console.error(`No se encontró el directorio público: ${DOCS_DIR}`);
  process.exit(1);
}

const DOCS_REAL = realpathSync(DOCS_DIR);
const HOST = readHost(process.env.HOST ?? '127.0.0.1');
const PORT = readPort(process.env.PORT ?? '3000');
const COOKIE_SECURE = process.env.UNHIA_COOKIE_SECURE === '1'
  || process.env.NODE_ENV === 'production';
const TRUST_PROXY = process.env.UNHIA_TRUST_PROXY === '1';
const CONFIGURED_ORIGINS = readConfiguredOrigins(process.env.UNHIA_ORIGIN);
const DATABASE_PATH = resolveDatabasePath();

if (PROVISION_MODE && DATABASE_PATH === ':memory:') {
  console.error('--provision requiere una base SQLite persistente; UNHIA_DB no puede ser :memory:.');
  process.exit(1);
}

class HttpError extends Error {
  constructor(status, message, headers = undefined) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.headers = headers;
  }
}

function readHost(value) {
  const host = String(value).trim();
  if (!host || /[\s/]/.test(host)) {
    console.error('HOST no es válido.');
    process.exit(1);
  }
  return host;
}

function readPort(value) {
  if (!/^\d{1,5}$/.test(String(value))) {
    console.error('PORT debe ser un número entre 0 y 65535.');
    process.exit(1);
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    console.error('PORT debe ser un número entre 0 y 65535.');
    process.exit(1);
  }
  return port;
}

function readConfiguredOrigins(value) {
  if (!value) return [];
  try {
    return value.split(',').map((item) => {
      const parsed = new URL(item.trim());
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin === 'null') {
        throw new Error('origen no válido');
      }
      return parsed.origin;
    });
  } catch {
    console.error('UNHIA_ORIGIN debe contener uno o más orígenes HTTP(S) separados por comas.');
    process.exit(1);
  }
}

function resolveDatabasePath() {
  if (DEMO_MODE) return ':memory:';
  const configured = process.env.UNHIA_DB?.trim();
  if (configured === ':memory:') return configured;
  const databasePath = configured
    ? path.resolve(process.cwd(), configured)
    : path.join(APP_ROOT, 'unhia.sqlite');
  mkdirSync(path.dirname(databasePath), { recursive: true });
  return databasePath;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cleanText(value, field, { min = 1, max }) {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field} debe ser texto.`);
  }
  const cleaned = value.trim();
  if (cleaned.length < min || cleaned.length > max) {
    throw new HttpError(400, `${field} debe tener entre ${min} y ${max} caracteres.`);
  }
  return cleaned;
}

function cleanEmail(value) {
  if (typeof value !== 'string') {
    throw new HttpError(400, 'El correo electrónico es obligatorio.');
  }
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'El correo electrónico no es válido.');
  }
  return email;
}

function cleanPassword(value, { creation = false } = {}) {
  if (typeof value !== 'string') {
    throw new HttpError(400, 'La contraseña es obligatoria.');
  }
  if (Buffer.byteLength(value, 'utf8') > 1024 || value.length > 200) {
    throw new HttpError(400, 'La contraseña es demasiado larga.');
  }
  if (creation && value.length < 12) {
    throw new HttpError(400, 'La contraseña debe tener al menos 12 caracteres.');
  }
  if (!value.length) {
    throw new HttpError(400, 'La contraseña es obligatoria.');
  }
  return value;
}

function cleanPlan(value = 'full') {
  if (value !== 'lite' && value !== 'full') throw new HttpError(400, 'Selecciona un plan válido.');
  return value;
}

function cleanUserArea(value, { optional = false } = {}) {
  if (value === undefined && optional) return '';
  if (typeof value !== 'string') {
    throw new HttpError(400, 'El área del usuario debe ser texto.');
  }
  const area = value.trim().toLowerCase();
  if (!USER_AREAS.has(area)) {
    throw new HttpError(400, 'El área del usuario debe estar vacía o ser docencia, estudio o investigacion.');
  }
  return area;
}

function normalizeResourceInput(body) {
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'El recurso debe enviarse como un objeto JSON.');
  }
  if ('id' in body) {
    throw new HttpError(400, 'El identificador del recurso no debe enviarse en el cuerpo.');
  }

  const area = typeof body.area === 'string' ? body.area.trim().toLowerCase() : '';
  if (!RESOURCE_AREAS.has(area)) {
    throw new HttpError(400, 'El área debe ser docencia, estudio o investigacion.');
  }

  if (!Array.isArray(body.steps) || body.steps.length < 1 || body.steps.length > 20) {
    throw new HttpError(400, 'Los pasos deben ser una lista de 1 a 20 elementos.');
  }
  const steps = body.steps.map((step, index) => cleanText(step, `El paso ${index + 1}`, {
    min: 1,
    max: 300,
  }));

  return {
    area,
    type: cleanText(body.type, 'El tipo', { min: 1, max: 80 }),
    title: cleanText(body.title, 'El título', { min: 1, max: 160 }),
    description: cleanText(body.description, 'La descripción', { min: 1, max: 1500 }),
    steps,
    template: cleanText(body.template, 'La plantilla', { min: 1, max: 8000 }),
  };
}

function normalizeSeedResource(resource, index) {
  if (!isPlainObject(resource)) {
    throw new Error(`El recurso inicial ${index + 1} no es válido.`);
  }
  try {
    return normalizeResourceInput({
      area: resource.area,
      type: resource.type,
      title: resource.title,
      description: resource.description,
      steps: resource.steps,
      template: resource.template,
    });
  } catch (error) {
    throw new Error(`El recurso inicial ${index + 1} no es válido: ${error.message}`);
  }
}

function parseId(value) {
  if (!/^\d+$/.test(value)) throw new HttpError(400, 'El identificador no es válido.');
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new HttpError(400, 'El identificador no es válido.');
  }
  return id;
}

const SCRYPT_OPTIONS = { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, SCRYPT_OPTIONS);
  return [
    'scrypt',
    SCRYPT_OPTIONS.N,
    SCRYPT_OPTIONS.r,
    SCRYPT_OPTIONS.p,
    salt.toString('base64url'),
    hash.toString('base64url'),
  ].join('$');
}

function verifyPassword(password, encoded) {
  try {
    const [algorithm, n, r, p, saltValue, hashValue] = encoded.split('$');
    if (algorithm !== 'scrypt') return false;
    const expected = Buffer.from(hashValue, 'base64url');
    const actual = scryptSync(password, Buffer.from(saltValue, 'base64url'), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: 64 * 1024 * 1024,
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

const DUMMY_PASSWORD_HASH = hashPassword('comparacion-interna-no-utilizable');

function sessionTokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function migrateUsersTable(database) {
  const columns = new Set(database.prepare('PRAGMA table_info(users)').all().map((row) => row.name));
  if (!columns.has('active')) {
    database.exec(`
      ALTER TABLE users
      ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1));
    `);
  }
  if (!columns.has('area')) {
    database.exec(`
      ALTER TABLE users
      ADD COLUMN area TEXT NOT NULL DEFAULT ''
      CHECK (area IN ('', 'docencia', 'estudio', 'investigacion'));
    `);
  }
  if (!columns.has('plan')) {
    database.exec("ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'full' CHECK (plan IN ('lite', 'full'))");
  }
}

const REQUEST_KINDS = ['new', 'renewal', 'personal', 'subscription',
  ...Object.keys(serviceCatalog).map(id => `service_${id}`)];

const ACCOUNT_REQUESTS_SCHEMA = `
  CREATE TABLE IF NOT EXISTS account_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('new', 'renewal', 'personal', 'subscription') OR kind GLOB 'service_*'),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'closed', 'activated')),
    note TEXT NOT NULL DEFAULT '',
    reply TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );`;

function initializeAccountRequests(database) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const schema = database.prepare("SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = 'account_requests'").get();
    if (schema && !schema.sql.includes("'service_*'")) {
      database.exec(`
        ALTER TABLE account_requests RENAME TO old_account_requests;
        ${ACCOUNT_REQUESTS_SCHEMA}
        INSERT INTO account_requests (id, user_id, kind, status, note, reply, created_at, updated_at)
          SELECT id, user_id, kind, status, note, reply, created_at, updated_at FROM old_account_requests;
        DELETE FROM sqlite_sequence WHERE name = 'account_requests';
        UPDATE sqlite_sequence SET name = 'account_requests' WHERE name = 'old_account_requests';
        DROP TABLE old_account_requests;
      `);
    } else {
      database.exec(ACCOUNT_REQUESTS_SCHEMA);
    }
    database.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS account_requests_open_idx
        ON account_requests(user_id, kind) WHERE status IN ('pending', 'reviewing');
      CREATE INDEX IF NOT EXISTS account_requests_user_idx ON account_requests(user_id, id DESC);
      CREATE TABLE IF NOT EXISTS account_request_messages (
        id INTEGER PRIMARY KEY,
        request_id INTEGER NOT NULL REFERENCES account_requests(id) ON DELETE CASCADE,
        sender TEXT NOT NULL CHECK (sender IN ('user', 'admin')),
        text TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS account_request_messages_request_idx
        ON account_request_messages(request_id, id);
      COMMIT;
    `);
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function initializeDatabase() {
  const database = new DatabaseSync(DATABASE_PATH);
  database.exec('PRAGMA foreign_keys = ON;');
  database.exec('PRAGMA busy_timeout = 5000;');
  if (!DEMO_MODE && DATABASE_PATH !== ':memory:') {
    database.exec('PRAGMA journal_mode = WAL;');
  }
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      area TEXT NOT NULL DEFAULT ''
        CHECK (area IN ('', 'docencia', 'estudio', 'investigacion')),
      plan TEXT NOT NULL DEFAULT 'full' CHECK (plan IN ('lite', 'full')),
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      area TEXT NOT NULL CHECK (area IN ('docencia', 'estudio', 'investigacion')),
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      template TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uni_usage (
      day TEXT NOT NULL,
      subject TEXT NOT NULL,
      requests INTEGER NOT NULL,
      PRIMARY KEY (day, subject)
    );

    CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS activity_created_idx ON activity(created_at DESC, id DESC);
  `);
  migrateUsersTable(database);
  initializeAccountRequests(database);
  initializeMasiCredits(database);
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  database.prepare(`
    DELETE FROM activity
    WHERE id NOT IN (SELECT id FROM activity ORDER BY id DESC LIMIT ?)
  `).run(ACTIVITY_LIMIT);
  return database;
}

let db;
let provisionedAccounts = null;
try {
  db = initializeDatabase();
  seedResources();
  if (DEMO_MODE) seedDemoUsers();
  else {
    ensureRealAdministrator();
    initializeUsersFromEnvironment();
    if (PROVISION_MODE) provisionedAccounts = provisionUsers();
  }
} catch (error) {
  if (db) db.close();
  console.error(`No se pudo iniciar UNHIA: ${error.message}`);
  process.exit(1);
}

if (PROVISION_MODE) {
  console.log(JSON.stringify({ created: provisionedAccounts }, null, 2));
  db.close();
  process.exit(0);
}

function withTransaction(operation) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = operation();
    db.exec('COMMIT;');
    return result;
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}

function seedResources() {
  const marker = db.prepare("SELECT value FROM app_meta WHERE key = 'resources_seeded'").get();
  if (marker) return;
  const source = Array.isArray(defaultResourcesImport)
    ? defaultResourcesImport
    : defaultResourcesImport?.default;
  if (!Array.isArray(source) || source.length === 0) {
    throw new Error('docs/library.js debe exportar un arreglo CommonJS con recursos iniciales.');
  }

  const insert = db.prepare(`
    INSERT INTO resources
      (area, type, title, description, steps_json, template, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = Date.now();
  withTransaction(() => {
    const count = db.prepare('SELECT COUNT(*) AS count FROM resources').get().count;
    if (count === 0) {
      source.forEach((item, index) => {
        const resource = normalizeSeedResource(item, index);
        insert.run(
          resource.area,
          resource.type,
          resource.title,
          resource.description,
          JSON.stringify(resource.steps),
          resource.template,
          now,
          now,
        );
      });
    }
    db.prepare(`
      INSERT INTO app_meta (key, value) VALUES ('resources_seeded', '1')
    `).run();
  });
}

function insertUser({ name, email, password, role, active = true, area = '', plan = 'full' }) {
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, active, area, plan, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, email, hashPassword(password), role, active ? 1 : 0, area, plan, Date.now());
  return Number(result.lastInsertRowid);
}

function activityActor(user) {
  return `${user.name} (${user.email})`;
}

function logActivity(actor, action, detail) {
  db.prepare(`
    INSERT INTO activity (actor, action, detail, created_at)
    VALUES (?, ?, ?, ?)
  `).run(actor, action, detail, Date.now());
  db.prepare(`
    DELETE FROM activity
    WHERE id NOT IN (SELECT id FROM activity ORDER BY id DESC LIMIT ?)
  `).run(ACTIVITY_LIMIT);
}

function provisionUsers() {
  const plan = [
    ['Usuario Estudio 01', 'estudio01@unhia.local', 'estudio'],
    ['Usuario Estudio 02', 'estudio02@unhia.local', 'estudio'],
    ['Usuario Estudio 03', 'estudio03@unhia.local', 'estudio'],
    ['Usuario Estudio 04', 'estudio04@unhia.local', 'estudio'],
    ['Usuario Docencia 01', 'docencia01@unhia.local', 'docencia'],
    ['Usuario Docencia 02', 'docencia02@unhia.local', 'docencia'],
    ['Usuario Docencia 03', 'docencia03@unhia.local', 'docencia'],
    ['Usuario Investigación 01', 'investigacion01@unhia.local', 'investigacion'],
    ['Usuario Investigación 02', 'investigacion02@unhia.local', 'investigacion'],
    ['Usuario Investigación 03', 'investigacion03@unhia.local', 'investigacion'],
  ];
  const created = [];
  withTransaction(() => {
    for (const [name, email, area] of plan) {
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) continue;
      const password = `Uh-${randomBytes(15).toString('base64url')}`;
      const id = insertUser({ name, email, password, role: 'user', area });
      logActivity('Sistema de aprovisionamiento', 'user.provisioned', `Usuario #${id} creado: ${email} (${area}).`);
      created.push({ name, email, password, area });
    }
  });
  return created;
}

function readInitialUsersEnvironment() {
  const raw = process.env.UNHIA_INITIAL_USERS;
  if (raw === undefined) return null;
  if (!raw.trim() || raw.length > 32 * 1024) {
    throw new Error('UNHIA_INITIAL_USERS debe ser una matriz JSON válida de 1 a 10 usuarios.');
  }

  let source;
  try {
    source = JSON.parse(raw);
  } catch {
    throw new Error('UNHIA_INITIAL_USERS no contiene JSON válido.');
  }
  if (!Array.isArray(source) || source.length < 1 || source.length > 10) {
    throw new Error('UNHIA_INITIAL_USERS debe contener entre 1 y 10 usuarios.');
  }

  const seenEmails = new Set();
  return source.map((item, index) => {
    if (!isPlainObject(item)) {
      throw new Error(`El usuario inicial ${index + 1} no es un objeto válido.`);
    }
    const allowed = new Set(['name', 'email', 'password', 'area']);
    if (Object.keys(item).some((key) => !allowed.has(key))) {
      throw new Error(`El usuario inicial ${index + 1} contiene campos no permitidos.`);
    }
    const user = {
      name: cleanText(item.name, `El nombre del usuario inicial ${index + 1}`, { min: 2, max: 100 }),
      email: cleanEmail(item.email),
      password: cleanPassword(item.password, { creation: true }),
      area: cleanUserArea(item.area),
    };
    if (seenEmails.has(user.email)) {
      throw new Error('UNHIA_INITIAL_USERS contiene correos duplicados.');
    }
    seenEmails.add(user.email);
    return user;
  });
}

function initializeUsersFromEnvironment() {
  const marker = db.prepare("SELECT value FROM app_meta WHERE key = 'initial_users_seeded'").get();
  if (marker) return;
  const users = readInitialUsersEnvironment();
  if (users === null) return;

  withTransaction(() => {
    const alreadyInitialized = db.prepare(`
      SELECT value FROM app_meta WHERE key = 'initial_users_seeded'
    `).get();
    if (alreadyInitialized) return;
    for (const user of users) {
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(user.email)) continue;
      const id = insertUser({ ...user, role: 'user' });
      logActivity(
        'Sistema de inicialización',
        'user.created',
        `Usuario inicial #${id} creado: ${user.email}${user.area ? ` (${user.area})` : ''}.`,
      );
    }
    db.prepare(`
      INSERT INTO app_meta (key, value) VALUES ('initial_users_seeded', '1')
    `).run();
  });
}

function seedDemoUsers() {
  const count = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (count > 0) return;
  withTransaction(() => {
    insertUser({
      name: 'Administración UNHIA',
      email: 'admin@unhia.demo',
      password: 'AdminDemo2026!',
      role: 'admin',
    });
    insertUser({
      name: 'Estudiante de demostración',
      email: 'estudiante@unhia.demo',
      password: 'UsuarioDemo2026!',
      role: 'user',
      area: 'estudio',
    });
  });
}

function ensureRealAdministrator() {
  const existing = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (existing) return;

  const rawEmail = process.env.UNHIA_ADMIN_EMAIL;
  const rawPassword = process.env.UNHIA_ADMIN_PASSWORD;
  if (!rawEmail || !rawPassword) {
    throw new Error(
      'La primera ejecución requiere UNHIA_ADMIN_EMAIL y UNHIA_ADMIN_PASSWORD. '
      + 'Usa --demo únicamente para datos descartables.',
    );
  }

  const name = cleanText(process.env.UNHIA_ADMIN_NAME ?? 'Administración UNHIA', 'El nombre', {
    min: 2,
    max: 100,
  });
  const email = cleanEmail(rawEmail);
  const password = cleanPassword(rawPassword, { creation: true });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    throw new Error('UNHIA_ADMIN_EMAIL ya pertenece a un usuario que no es administrador.');
  }
  insertUser({ name, email, password, role: 'admin' });
}

function toUser(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active !== 0,
    area: row.area ?? '',
    plan: row.plan,
  };
}

function toActivity(row) {
  return {
    id: Number(row.id),
    actor: row.actor,
    action: row.action,
    detail: row.detail,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function toResource(row) {
  return {
    id: Number(row.id),
    area: row.area,
    type: row.type,
    title: row.title,
    description: row.description,
    steps: JSON.parse(row.steps_json),
    template: row.template,
  };
}

function parseCookies(header) {
  const cookies = new Map();
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 1) continue;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (key && !cookies.has(key)) cookies.set(key, value);
  }
  return cookies;
}

function sessionCookie(value, maxAge) {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (COOKIE_SECURE) parts.push('Secure');
  return parts.join('; ');
}

function setSessionCookie(response, token) {
  response.setHeader('Set-Cookie', sessionCookie(token, SESSION_TTL_SECONDS));
}

function clearSessionCookie(response) {
  response.setHeader('Set-Cookie', sessionCookie('', 0));
}

function findSession(request) {
  const token = parseCookies(request.headers.cookie).get(SESSION_COOKIE);
  if (!token || !/^[A-Za-z0-9_-]{40,100}$/.test(token)) return null;
  const tokenHash = sessionTokenHash(token);
  const row = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.active, u.area, u.plan, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(tokenHash);
  if (!row) return null;
  if (row.expires_at <= Date.now() || row.active === 0) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { tokenHash, user: toUser(row) };
}

function requireUser(request) {
  const session = findSession(request);
  if (!session) throw new HttpError(401, 'Debes iniciar sesión.');
  return session.user;
}

function requireAdministrator(request) {
  const user = requireUser(request);
  if (user.role !== 'admin') {
    throw new HttpError(403, 'Esta acción requiere una cuenta administradora.');
  }
  return user;
}

function createSession(userId, response) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(sessionTokenHash(token), userId, now + SESSION_TTL_SECONDS * 1000, now);
  setSessionCookie(response, token);
}

async function readJsonBody(request) {
  const contentType = request.headers['content-type'] ?? '';
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    request.resume();
    throw new HttpError(415, 'El cuerpo debe usar Content-Type application/json.');
  }

  const declaredLength = Number(request.headers['content-length']);
  if (Number.isFinite(declaredLength) && declaredLength > BODY_LIMIT_BYTES) {
    request.resume();
    throw new HttpError(413, 'El cuerpo de la solicitud es demasiado grande.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > BODY_LIMIT_BYTES) {
      throw new HttpError(413, 'El cuerpo de la solicitud es demasiado grande.');
    }
    chunks.push(chunk);
  }
  if (size === 0) throw new HttpError(400, 'El cuerpo JSON es obligatorio.');

  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'El cuerpo JSON no es válido.');
  }
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'El cuerpo JSON debe ser un objeto.');
  }
  return body;
}

function sendJson(response, status, payload, extraHeaders = undefined) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    ...(extraHeaders ?? {}),
  });
  response.end(body);
}

function sendError(response, error) {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  if (error instanceof HttpError) {
    sendJson(response, error.status, { error: error.message }, error.headers);
    return;
  }
  console.error('Error interno del servidor:', error);
  sendJson(response, 500, { error: 'Ocurrió un error interno. Inténtalo nuevamente.' });
}

function methodNotAllowed(allowed) {
  throw new HttpError(405, 'Método no permitido para esta ruta.', { Allow: allowed.join(', ') });
}

function requestOrigin(request) {
  const host = request.headers.host;
  if (!host) throw new HttpError(400, 'La cabecera Host es obligatoria.');
  let protocol = request.socket.encrypted ? 'https' : 'http';
  if (TRUST_PROXY && typeof request.headers['x-forwarded-proto'] === 'string') {
    const forwarded = request.headers['x-forwarded-proto'].split(',')[0].trim().toLowerCase();
    if (forwarded === 'http' || forwarded === 'https') protocol = forwarded;
  }
  return `${protocol}://${host}`;
}

function enforceWriteOrigin(request) {
  if (!WRITE_METHODS.has(request.method)) return;
  const originHeader = request.headers.origin;
  if (!originHeader) return;

  let origin;
  try {
    origin = new URL(originHeader).origin;
  } catch {
    throw new HttpError(403, 'El origen de la solicitud no está permitido.');
  }
  const allowed = CONFIGURED_ORIGINS.length > 0
    ? CONFIGURED_ORIGINS
    : [requestOrigin(request)];
  if (origin === 'null' || !allowed.includes(origin)) {
    throw new HttpError(403, 'El origen de la solicitud no está permitido.');
  }
}

function normalizeUserPatch(body) {
  const allowed = new Set(['active', 'area', 'name', 'password', 'plan']);
  const keys = Object.keys(body);
  if (keys.length === 0) {
    throw new HttpError(400, 'Envía al menos un campo para actualizar.');
  }
  if (keys.some((key) => !allowed.has(key))) {
    throw new HttpError(400, 'Solo se pueden actualizar nombre, estado, área, plan o contraseña.');
  }

  const patch = {};
  if (Object.hasOwn(body, 'active')) {
    if (typeof body.active !== 'boolean') {
      throw new HttpError(400, 'El estado activo debe ser verdadero o falso.');
    }
    patch.active = body.active;
  }
  if (Object.hasOwn(body, 'plan')) patch.plan = cleanPlan(body.plan);
  if (Object.hasOwn(body, 'area')) patch.area = cleanUserArea(body.area);
  if (Object.hasOwn(body, 'name')) {
    patch.name = cleanText(body.name, 'El nombre', { min: 2, max: 100 });
  }
  if (Object.hasOwn(body, 'password')) {
    patch.password = cleanPassword(body.password, { creation: true });
  }
  return patch;
}

const ACCOUNT_REQUEST_SELECT = `SELECT r.*, u.name AS user_name, u.email AS user_email, u.plan AS user_plan, u.active AS user_active
  FROM account_requests r JOIN users u ON u.id = r.user_id`;

function accountRequestJson(row) {
  return { id: String(row.id), userId: String(row.user_id), userName: row.user_name, userEmail: row.user_email,
    userPlan: row.user_plan, userActive: Boolean(row.user_active), kind: row.kind, status: row.status, note: row.note, reply: row.reply,
    createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString() };
}

function requestText(value) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > 400) throw new HttpError(400, 'Usa como máximo 400 caracteres.');
  return value.trim();
}

function reserveUniTurn(userId) {
  const day = new Date().toISOString().slice(0, 10);
  const count = db.prepare('SELECT requests FROM uni_usage WHERE day = ? AND subject = ?');
  const record = db.prepare(`INSERT INTO uni_usage (day, subject, requests) VALUES (?, ?, 1)
    ON CONFLICT (day, subject) DO UPDATE SET requests = requests + 1`);
  if ((count.get(day, userId)?.requests ?? 0) >= 30) {
    throw new HttpError(429, 'Has llegado al límite diario de consultas con IA. Puedes volver a usarla mañana.');
  }
  if ((count.get(day, '*')?.requests ?? 0) >= 200) {
    throw new HttpError(429, 'UNHIA llegó al límite diario de consultas con IA. Vuelve a intentarlo mañana.');
  }
  db.prepare('DELETE FROM uni_usage WHERE day < ?').run(day);
  record.run(day, userId);
  record.run(day, '*');
}

async function handleUni(request, response) {
  const user = requireUser(request);
  const providers = DEMO_MODE || user.plan === 'lite' ? [] : uniProviders();
  const provider = providers[0] ?? null;
  if (request.method === 'GET') {
    sendJson(response, 200, { enabled: Boolean(provider), provider, providers, balance: user.plan === 'lite' ? null : readMasiBalance(db, String(user.id)) });
    return;
  }
  if (request.method !== 'POST') methodNotAllowed(['GET', 'POST']);
  if (user.plan === 'lite') throw new HttpError(403, 'El plan Lite incluye Masi en modo guiado.');
  if (!provider) throw new HttpError(503, 'Masi todavía está en modo guiado.');
  const input = parseUniRequest(await readJsonBody(request));
  if (!input) throw new HttpError(400, 'El mensaje o el historial es demasiado largo o tiene un formato inválido.');
  const userId = String(user.id);
  if (uniInFlight.has(userId) || uniInFlight.size >= 4) {
    throw new HttpError(429, 'Masi está respondiendo otra consulta. Espera un momento y vuelve a intentarlo.');
  }
  const reservation = withTransaction(() => {
    const credit = reserveMasiCredits(db, userId, reserveInputTokens(input));
    if (!credit.blocked) reserveUniTurn(userId);
    return credit;
  });
  if (reservation.blocked) {
    throw new HttpError(429, reservation.blocked === 'user'
      ? 'Tu saldo de Masi no alcanza para esta consulta. Prueba con un mensaje más corto o consulta a la administración.'
      : 'El saldo general de Masi no alcanza para esta consulta. Prueba con un mensaje más corto o vuelve más tarde.');
  }
  const cancellation = new AbortController();
  const close = () => cancellation.abort();
  response.once('close', close);
  uniInFlight.add(userId);
  let answer;
  let reportedTokens;
  let uncertain = false;
  try {
    const identifier = createHash('sha256').update(`unhia-uni:${userId}`).digest('hex');
    ({ tokens: reportedTokens, ...answer } = await generateUniReply(input, identifier, cancellation.signal, reservation.maxOutput));
  } catch (error) {
    reportedTokens = error.reportedTokens;
    uncertain = Boolean(error.uncertainUsage);
    if (!response.destroyed) {
      const message = error.name === 'TimeoutError'
        ? 'Masi tardó demasiado. Intenta con una pregunta más concreta o vuelve a enviarla.'
        : 'Masi no pudo obtener una respuesta de IA. Puedes volver a intentarlo.';
      throw new HttpError(503, message);
    }
  } finally {
    uniInFlight.delete(userId);
    response.off('close', close);
    const charged = withTransaction(() => settleMasiCredits(db, reservation.id, {
      tokens: reportedTokens, delivered: Boolean(answer && !answer.incomplete && !response.destroyed),
      uncertain: uncertain || Boolean(answer),
    }));
    if (answer && !response.destroyed) sendJson(response, 200, { answer, charged, balance: readMasiBalance(db, userId) });
  }
}

function creditAdminJson() {
  const portal = readMasiBalance(db);
  const accounts = db.prepare('SELECT id, name, email FROM users ORDER BY name COLLATE NOCASE').all().map(user => ({
    ...user, id: String(user.id), ...readMasiBalance(db, String(user.id), portal.month),
  }));
  return { portal, accounts };
}

const litePrompts = ['01', '02', '03', '04', '05', '06', '07', '08', '10', '11', '12', '17']
  .map(category => promptCatalog.prompts.find(prompt => prompt.category === category))
  .filter(Boolean);
const registrationTimes = [];

async function handleApi(request, response, pathname) {
  if (pathname === '/api/prompts') {
    if (request.method !== 'GET') methodNotAllowed(['GET']);
    const { plan } = requireUser(request);
    const prompts = plan === 'lite' ? litePrompts : promptCatalog.prompts;
    const categories = Object.fromEntries([...new Set(prompts.map(prompt => prompt.category))]
      .sort().map(category => [category, promptCatalog.categories[category]]));
    sendJson(response, 200, { prompts, categories });
    return;
  }

  if (pathname === '/api/register') {
    if (request.method !== 'POST') methodNotAllowed(['POST']);
    if (DEMO_MODE) throw new HttpError(403, 'El registro está disponible en el portal publicado.');
    const body = await readJsonBody(request);
    const name = cleanText(body.name, 'El nombre', { min: 2, max: 100 });
    const email = cleanEmail(body.email);
    const password = cleanPassword(body.password, { creation: true });
    const area = cleanUserArea(body.area, { optional: true });
    const now = Date.now();
    while (registrationTimes.length && registrationTimes[0] <= now - 60_000) registrationTimes.shift();
    if (registrationTimes.length >= 30) throw new HttpError(429, 'Hay demasiados registros en este momento. Intenta de nuevo en un minuto.');
    registrationTimes.push(now);

    const previousSession = findSession(request);
    const user = withTransaction(() => {
      if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
        throw new HttpError(409, 'Ese correo ya tiene una cuenta. Inicia sesión.');
      }
      const plan = 'lite';
      const id = insertUser({ name, email, password, role: 'user', area, plan });
      if (previousSession) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(previousSession.tokenHash);
      logActivity('Registro público', 'user.created', `Cuenta Lite #${id} creada: ${email}.`);
      createSession(id, response);
      return { id, name, email, role: 'user', active: true, area, plan };
    });
    sendJson(response, 201, { user });
    return;
  }

  if (pathname === '/api/uni') return handleUni(request, response);
  if (pathname === '/api/masi-credits') {
    const admin = requireAdministrator(request);
    if (request.method === 'PUT') {
      const { userId, limit } = await readJsonBody(request);
      if (!Number.isSafeInteger(limit) || limit < 0 || limit > 100_000_000) throw new HttpError(400, 'El cupo debe ser un número entero de 0 a 100 000 000.');
      let subject = '*';
      if (userId !== null) {
        if (typeof userId !== 'string') throw new HttpError(400, 'Indica la cuenta cuyo cupo quieres cambiar.');
        const id = parseId(userId);
        if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id)) throw new HttpError(404, 'No se encontró la cuenta.');
        subject = String(id);
      }
      withTransaction(() => {
        setMasiLimit(db, subject, limit);
        logActivity(activityActor(admin), 'masi.limit', userId === null ? 'Se ajustó el cupo general de Masi.' : `Se ajustó el cupo de Masi de la cuenta #${subject}.`);
      });
    } else if (request.method !== 'GET') methodNotAllowed(['GET', 'PUT']);
    sendJson(response, 200, creditAdminJson());
    return;
  }
  if (pathname === '/api/account-requests') {
    const user = requireUser(request);
    if (request.method === 'GET') {
      const rows = user.role === 'admin'
        ? db.prepare(`${ACCOUNT_REQUEST_SELECT} ORDER BY (r.status IN ('closed', 'activated')), r.id DESC`).all()
        : db.prepare(`${ACCOUNT_REQUEST_SELECT} WHERE r.user_id = ? ORDER BY r.id DESC`).all(user.id);
      sendJson(response, 200, { requests: rows.map(accountRequestJson) });
      return;
    }
    if (request.method === 'POST') {
      const body = await readJsonBody(request);
      if (!REQUEST_KINDS.includes(body.kind)) throw new HttpError(400, 'Selecciona una solicitud válida.');
      const note = requestText(body.note);
      let id;
      withTransaction(() => {
        if (body.kind === 'subscription' && db.prepare('SELECT plan FROM users WHERE id = ?').get(user.id)?.plan !== 'lite') {
          throw new HttpError(409, 'Tu cuenta ya tiene el plan completo.');
        }
        if (db.prepare("SELECT 1 FROM account_requests WHERE user_id = ? AND kind = ? AND status IN ('pending', 'reviewing')").get(user.id, body.kind)) {
          throw new HttpError(409, 'Ya tienes una solicitud de este tipo sin resolver.');
        }
        const now = Date.now();
        id = db.prepare('INSERT INTO account_requests (user_id, kind, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
          .run(user.id, body.kind, note, now, now).lastInsertRowid;
      });
      sendJson(response, 201, { request: accountRequestJson(db.prepare(`${ACCOUNT_REQUEST_SELECT} WHERE r.id = ?`).get(id)) });
      return;
    }
    methodNotAllowed(['GET', 'POST']);
  }

  const messagesMatch = pathname.match(/^\/api\/account-requests\/(\d+)\/messages$/);
  if (messagesMatch) {
    const user = requireUser(request);
    const id = parseId(messagesMatch[1]);
    const conversation = () => {
      const row = db.prepare('SELECT id, user_id, kind, status FROM account_requests WHERE id = ?').get(id);
      if (!row || !row.kind.startsWith('service_') || (user.role !== 'admin' && String(row.user_id) !== String(user.id))) {
        throw new HttpError(404, 'No se encontró la conversación.');
      }
      return row;
    };
    if (request.method === 'GET') {
      const row = conversation();
      const messages = db.prepare(`SELECT sender, text, created_at FROM (
        SELECT id, sender, text, created_at FROM account_request_messages WHERE request_id = ?
        ORDER BY id DESC LIMIT 100
      ) ORDER BY id`).all(id).map(entry => ({
        sender: entry.sender, text: entry.text, createdAt: new Date(entry.created_at).toISOString(),
      }));
      sendJson(response, 200, { messages, status: row.status });
      return;
    }
    if (request.method === 'POST') {
      const text = requestText((await readJsonBody(request)).text);
      if (!text) throw new HttpError(400, 'Escribe un mensaje.');
      const now = Date.now();
      withTransaction(() => {
        const row = conversation();
        if (row.status === 'closed') throw new HttpError(409, 'La solicitud ya está cerrada.');
        db.prepare('INSERT INTO account_request_messages (request_id, sender, text, created_at) VALUES (?, ?, ?, ?)')
          .run(id, user.role, text, now);
        db.prepare('UPDATE account_requests SET updated_at = ? WHERE id = ?').run(now, id);
      });
      sendJson(response, 201, { message: { sender: user.role, text, createdAt: new Date(now).toISOString() } });
      return;
    }
    methodNotAllowed(['GET', 'POST']);
  }

  const accountRequestMatch = pathname.match(/^\/api\/account-requests\/(\d+)$/);
  if (accountRequestMatch) {
    if (request.method !== 'PATCH') methodNotAllowed(['PATCH']);
    const admin = requireAdministrator(request);
    const id = parseId(accountRequestMatch[1]);
    const body = await readJsonBody(request);
    if (!['reviewing', 'closed', 'activated'].includes(body.status)) throw new HttpError(400, 'Selecciona un estado válido.');
    const reply = requestText(body.reply);
    withTransaction(() => {
      const existing = db.prepare(`${ACCOUNT_REQUEST_SELECT} WHERE r.id = ?`).get(id);
      if (!existing) throw new HttpError(404, 'No se encontró la solicitud.');
      if (['closed', 'activated'].includes(existing.status)) throw new HttpError(409, 'Esta solicitud ya está resuelta.');
      if (body.status === 'activated') {
        if (existing.kind !== 'subscription' || !existing.user_active) {
          throw new HttpError(409, 'Solo se puede activar una suscripción para una cuenta activa.');
        }
        db.prepare("UPDATE users SET plan = 'full' WHERE id = ?").run(existing.user_id);
        logActivity(activityActor(admin), 'user.updated', `Plan Completo activado para el usuario #${existing.user_id} (solicitud #${id}).`);
      }
      db.prepare('UPDATE account_requests SET status = ?, reply = ?, updated_at = ? WHERE id = ?').run(body.status, reply, Date.now(), id);
      logActivity(activityActor(admin), 'request.updated', `Se actualizó la solicitud de cuenta #${id}.`);
    });
    sendJson(response, 200, { request: accountRequestJson(db.prepare(`${ACCOUNT_REQUEST_SELECT} WHERE r.id = ?`).get(id)) });
    return;
  }

  if (pathname === '/api/support') {
    if (request.method === 'GET') {
      requireUser(request);
      const stored = db.prepare("SELECT value FROM app_meta WHERE key = 'support_whatsapp'").get();
      const whatsapp = stored?.value ?? process.env.UNHIA_WHATSAPP ?? '';
      const promotion = db.prepare("SELECT value FROM app_meta WHERE key = 'support_promotion'").get()?.value ?? '';
      sendJson(response, 200, { whatsapp: /^[1-9]\d{7,14}$/.test(whatsapp) ? whatsapp : '', promotion });
      return;
    }
    if (request.method === 'PUT') {
      const admin = requireAdministrator(request);
      const body = await readJsonBody(request);
      if (typeof body.whatsapp !== 'string' || body.whatsapp.length > 40) {
        throw new HttpError(400, 'Indica un número de WhatsApp con código de país.');
      }
      const whatsapp = body.whatsapp.trim().replace(/[\s()+-]/g, '');
      if (whatsapp && !/^[1-9]\d{7,14}$/.test(whatsapp)) {
        throw new HttpError(400, 'Usa un número internacional válido, sin prefijo 00.');
      }
      withTransaction(() => {
        db.prepare(`INSERT INTO app_meta (key, value) VALUES ('support_whatsapp', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(whatsapp);
        logActivity(activityActor(admin), 'support.updated', 'Se actualizó el canal de contacto del asesor.');
      });
      sendJson(response, 200, { whatsapp });
      return;
    }
    methodNotAllowed(['GET', 'PUT']);
  }

  if (pathname === '/api/support/promotion') {
    if (request.method !== 'PUT') methodNotAllowed(['PUT']);
    const admin = requireAdministrator(request);
    const body = await readJsonBody(request);
    if (typeof body.promotion !== 'string' || body.promotion.length > 500) {
      throw new HttpError(400, 'Escribe un aviso de hasta 500 caracteres.');
    }
    const promotion = body.promotion.trim();
    withTransaction(() => {
      db.prepare(`INSERT INTO app_meta (key, value) VALUES ('support_promotion', ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(promotion);
      logActivity(activityActor(admin), 'promotion.updated', promotion ? 'Se publicó un aviso de promociones.' : 'Se retiró el aviso de promociones.');
    });
    sendJson(response, 200, { promotion });
    return;
  }

  if (pathname === '/api/health') {
    if (request.method !== 'GET') methodNotAllowed(['GET']);
    sendJson(response, 200, { mode: 'server', demo: DEMO_MODE });
    return;
  }

  if (pathname === '/api/session') {
    if (request.method !== 'GET') methodNotAllowed(['GET']);
    sendJson(response, 200, { user: findSession(request)?.user ?? null });
    return;
  }

  if (pathname === '/api/login') {
    if (request.method !== 'POST') methodNotAllowed(['POST']);
    const body = await readJsonBody(request);
    let email;
    let password;
    try {
      email = cleanEmail(body.email);
      password = cleanPassword(body.password);
    } catch {
      throw new HttpError(401, 'Correo o contraseña incorrectos.');
    }
    const row = db.prepare(`
      SELECT id, name, email, role, active, area, plan, password_hash FROM users WHERE email = ?
    `).get(email);
    const valid = verifyPassword(password, row?.password_hash ?? DUMMY_PASSWORD_HASH);
    if (!row || !valid) {
      throw new HttpError(401, 'Correo o contraseña incorrectos.');
    }
    if (row.active === 0) {
      throw new HttpError(403, 'La cuenta está suspendida. Contacta a la administración.');
    }
    const previousSession = findSession(request);
    if (previousSession) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(previousSession.tokenHash);
    }
    createSession(Number(row.id), response);
    sendJson(response, 200, { user: toUser(row) });
    return;
  }

  if (pathname === '/api/logout') {
    if (request.method !== 'POST') methodNotAllowed(['POST']);
    const session = findSession(request);
    if (session) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(session.tokenHash);
    clearSessionCookie(response);
    sendJson(response, 200, { ok: true });
    return;
  }

  if (pathname === '/api/activity') {
    if (request.method !== 'GET') methodNotAllowed(['GET']);
    requireAdministrator(request);
    const activity = db.prepare(`
      SELECT id, actor, action, detail, created_at
      FROM activity
      ORDER BY id DESC
      LIMIT ?
    `).all(ACTIVITY_LIMIT).map(toActivity);
    sendJson(response, 200, { activity });
    return;
  }

  if (pathname === '/api/resources') {
    if (request.method === 'GET') {
      requireUser(request);
      const rows = db.prepare(`
        SELECT id, area, type, title, description, steps_json, template
        FROM resources ORDER BY id
      `).all();
      sendJson(response, 200, { resources: rows.map(toResource) });
      return;
    }
    if (request.method === 'POST') {
      const actor = requireAdministrator(request);
      const resource = normalizeResourceInput(await readJsonBody(request));
      const now = Date.now();
      const id = withTransaction(() => {
        const result = db.prepare(`
          INSERT INTO resources
            (area, type, title, description, steps_json, template, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          resource.area,
          resource.type,
          resource.title,
          resource.description,
          JSON.stringify(resource.steps),
          resource.template,
          now,
          now,
        );
        const resourceId = Number(result.lastInsertRowid);
        logActivity(
          activityActor(actor),
          'resource.created',
          `Recurso #${resourceId} creado: ${resource.title} (${resource.area}).`,
        );
        return resourceId;
      });
      sendJson(response, 201, {
        resource: { id, ...resource },
      });
      return;
    }
    methodNotAllowed(['GET', 'POST']);
  }

  const resourceMatch = pathname.match(/^\/api\/resources\/([^/]+)$/);
  if (resourceMatch) {
    const id = parseId(resourceMatch[1]);
    const actor = requireAdministrator(request);
    if (request.method === 'PUT') {
      const resource = normalizeResourceInput(await readJsonBody(request));
      withTransaction(() => {
        const result = db.prepare(`
          UPDATE resources
          SET area = ?, type = ?, title = ?, description = ?, steps_json = ?,
              template = ?, updated_at = ?
          WHERE id = ?
        `).run(
          resource.area,
          resource.type,
          resource.title,
          resource.description,
          JSON.stringify(resource.steps),
          resource.template,
          Date.now(),
          id,
        );
        if (result.changes === 0) throw new HttpError(404, 'El recurso no existe.');
        logActivity(
          activityActor(actor),
          'resource.updated',
          `Recurso #${id} actualizado: ${resource.title} (${resource.area}).`,
        );
      });
      sendJson(response, 200, { resource: { id, ...resource } });
      return;
    }
    if (request.method === 'DELETE') {
      withTransaction(() => {
        const existing = db.prepare('SELECT title, area FROM resources WHERE id = ?').get(id);
        if (!existing) throw new HttpError(404, 'El recurso no existe.');
        db.prepare('DELETE FROM resources WHERE id = ?').run(id);
        logActivity(
          activityActor(actor),
          'resource.deleted',
          `Recurso #${id} eliminado: ${existing.title} (${existing.area}).`,
        );
      });
      sendJson(response, 200, { ok: true });
      return;
    }
    methodNotAllowed(['PUT', 'DELETE']);
  }

  if (pathname === '/api/users') {
    const actor = requireAdministrator(request);
    if (request.method === 'GET') {
      const users = db.prepare(`
        SELECT id, name, email, role, active, area, plan
        FROM users
        ORDER BY role, name COLLATE NOCASE, id
      `).all().map(toUser);
      sendJson(response, 200, { users });
      return;
    }
    if (request.method === 'POST') {
      const body = await readJsonBody(request);
      const name = cleanText(body.name, 'El nombre', { min: 2, max: 100 });
      const email = cleanEmail(body.email);
      const password = cleanPassword(body.password, { creation: true });
      const area = cleanUserArea(body.area, { optional: true });
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
        throw new HttpError(409, 'Ya existe un usuario con ese correo electrónico.');
      }
      const plan = cleanPlan(body.plan);
      const active = Object.hasOwn(body, 'active') ? normalizeUserPatch({ active: body.active }).active : true;
      const id = withTransaction(() => {
        const userId = insertUser({ name, email, password, role: 'user', area, plan, active });
        logActivity(
          activityActor(actor),
          'user.created',
          `Usuario #${userId} creado: ${email}${area ? ` (${area})` : ''}.`,
        );
        return userId;
      });
      sendJson(response, 201, {
        user: { id, name, email, role: 'user', active, area, plan },
      });
      return;
    }
    methodNotAllowed(['GET', 'POST']);
  }

  const userMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
  if (userMatch) {
    const actor = requireAdministrator(request);
    const id = parseId(userMatch[1]);
    const target = db.prepare(`
      SELECT id, name, email, role, active, area, plan FROM users WHERE id = ?
    `).get(id);
    if (!target) throw new HttpError(404, 'El usuario no existe.');

    if (request.method === 'PATCH') {
      const patch = normalizeUserPatch(await readJsonBody(request));
      if (target.role === 'admin' && (patch.active === false || patch.plan === 'lite')) {
        throw new HttpError(400, 'Una cuenta administradora debe mantenerse activa y con acceso completo.');
      }

      const assignments = [];
      const values = [];
      const editedFields = [];
      const statusChanged = patch.active !== undefined
        && patch.active !== (target.active !== 0);
      const passwordChanged = patch.password !== undefined;

      if (patch.name !== undefined && patch.name !== target.name) {
        assignments.push('name = ?');
        values.push(patch.name);
        editedFields.push('nombre');
      }
      if (patch.area !== undefined && patch.area !== target.area) {
        assignments.push('area = ?');
        values.push(patch.area);
        editedFields.push('área');
      }
      if (patch.plan !== undefined && patch.plan !== target.plan) {
        assignments.push('plan = ?');
        values.push(patch.plan);
        editedFields.push('plan');
      }
      if (statusChanged) {
        assignments.push('active = ?');
        values.push(patch.active ? 1 : 0);
      }
      if (passwordChanged) {
        assignments.push('password_hash = ?');
        values.push(hashPassword(patch.password));
      }

      const updated = withTransaction(() => {
        if (assignments.length > 0) {
          db.prepare(`UPDATE users SET ${assignments.join(', ')} WHERE id = ?`)
            .run(...values, id);
        }
        if (patch.active === false || passwordChanged) {
          db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
        }
        if (editedFields.length > 0) {
          logActivity(
            activityActor(actor),
            'user.updated',
            `Usuario #${id} actualizado: ${target.email} (${editedFields.join(', ')}).`,
          );
        }
        if (statusChanged) {
          logActivity(
            activityActor(actor),
            'user.status',
            `Usuario #${id} ${patch.active ? 'reactivado' : 'suspendido'}: ${target.email}.`,
          );
        }
        if (passwordChanged) {
          logActivity(
            activityActor(actor),
            'user.password',
            `Contraseña restablecida para el usuario #${id}: ${target.email}.`,
          );
        }
        return db.prepare(`
          SELECT id, name, email, role, active, area, plan FROM users WHERE id = ?
        `).get(id);
      });
      sendJson(response, 200, { user: toUser(updated) });
      return;
    }

    if (request.method === 'DELETE') {
      if (target.role === 'admin') {
        throw new HttpError(400, 'No se puede eliminar una cuenta administradora.');
      }
      withTransaction(() => {
        db.prepare('DELETE FROM users WHERE id = ?').run(id);
        logActivity(
          activityActor(actor),
          'user.deleted',
          `Usuario #${id} eliminado: ${target.email}.`,
        );
      });
      sendJson(response, 200, { ok: true });
      return;
    }

    methodNotAllowed(['PATCH', 'DELETE']);
  }

  throw new HttpError(404, 'La ruta API solicitada no existe.');
}

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.gif', 'image/gif'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.ttf', 'font/ttf'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
]);

function isInsideDocs(candidate) {
  const relative = path.relative(DOCS_REAL, candidate);
  return relative !== '..'
    && !relative.startsWith(`..${path.sep}`)
    && !path.isAbsolute(relative);
}

async function serveStatic(request, response, pathname) {
  if (!['GET', 'HEAD'].includes(request.method)) methodNotAllowed(['GET', 'HEAD']);

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    throw new HttpError(400, 'La ruta solicitada no es válida.');
  }
  if (decoded.includes('\\') || decoded.includes('\0')) {
    throw new HttpError(400, 'La ruta solicitada no es válida.');
  }
  const relativePath = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  if (!relativePath || relativePath.split('/').some((part) => !part || part.startsWith('.'))) {
    throw new HttpError(404, 'El archivo solicitado no existe.');
  }

  if (relativePath === 'prompts.js') throw new HttpError(404, 'El archivo solicitado no existe.');
  const extension = path.extname(relativePath).toLowerCase();
  const contentType = MIME_TYPES.get(extension);
  if (!contentType) throw new HttpError(404, 'El archivo solicitado no existe.');

  const candidate = path.resolve(DOCS_REAL, ...relativePath.split('/'));
  if (!isInsideDocs(candidate)) throw new HttpError(404, 'El archivo solicitado no existe.');

  let fileInfo;
  let realCandidate;
  try {
    [fileInfo, realCandidate] = await Promise.all([stat(candidate), realpath(candidate)]);
  } catch {
    throw new HttpError(404, 'El archivo solicitado no existe.');
  }
  if (!fileInfo.isFile() || !isInsideDocs(realCandidate)) {
    throw new HttpError(404, 'El archivo solicitado no existe.');
  }

  const etag = `W/\"${fileInfo.size.toString(16)}-${Math.trunc(fileInfo.mtimeMs).toString(16)}\"`;
  if (request.headers['if-none-match'] === etag) {
    response.writeHead(304, { ETag: etag });
    response.end();
    return;
  }

  const headers = {
    'Content-Type': contentType,
    'Content-Length': fileInfo.size,
    'Last-Modified': fileInfo.mtime.toUTCString(),
    ETag: etag,
    'Cache-Control': ['.html', '.css', '.js', '.mjs'].includes(extension)
      ? 'no-cache'
      : 'public, max-age=3600',
    'Content-Security-Policy': relativePath === 'index.html' ? "default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self' data: https://fonts.gstatic.com; frame-ancestors 'none'; img-src 'self' data:; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; form-action 'self'" : "default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self' data:; frame-ancestors 'none'; img-src 'self' data:; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'self'",
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Referrer-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  };
  if (COOKIE_SECURE) headers['Strict-Transport-Security'] = 'max-age=31536000';
  response.writeHead(200, headers);
  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  await new Promise((resolve, reject) => {
    const stream = createReadStream(realCandidate);
    stream.on('error', reject);
    response.on('close', resolve);
    response.on('finish', resolve);
    stream.pipe(response);
  });
}

async function handleRequest(request, response) {
  enforceWriteOrigin(request);
  if (!request.url || request.url.length > 4096) {
    throw new HttpError(400, 'La URL solicitada no es válida.');
  }
  let url;
  try {
    url = new URL(request.url, 'http://unhia.local');
  } catch {
    throw new HttpError(400, 'La URL solicitada no es válida.');
  }
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    await handleApi(request, response, url.pathname);
    return;
  }
  await serveStatic(request, response, url.pathname);
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => sendError(response, error));
});

server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;
server.maxHeadersCount = 100;

server.on('clientError', (_error, socket) => {
  if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
});

server.on('error', (error) => {
  console.error(`No se pudo abrir el servidor: ${error.message}`);
  db.close();
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : PORT;
  const displayHost = HOST.includes(':') ? `[${HOST}]` : HOST;
  console.log(`UNHIA disponible en http://${displayHost}:${actualPort}`);
  if (DEMO_MODE) {
    console.log('Modo demo descartable activado.');
    console.log('Administrador: admin@unhia.demo / AdminDemo2026!');
    console.log('Usuario: estudiante@unhia.demo / UsuarioDemo2026!');
  }
});

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(() => {
    db.close();
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export { handleRequest, sendError, server };

