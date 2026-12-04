import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import defaultResourcesImport from './docs/library.js';

const APP_ROOT = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(APP_ROOT, 'docs');
const DEMO_MODE = process.argv.slice(2).includes('--demo');
const ALLOWED_ARGS = new Set(['--demo', '--help']);
const BODY_LIMIT_BYTES = 64 * 1024;
const SESSION_COOKIE = 'unhia_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const RESOURCE_AREAS = new Set(['docencia', 'estudio', 'investigacion']);
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

if (process.argv.slice(2).some((argument) => !ALLOWED_ARGS.has(argument))) {
  console.error('Argumento no reconocido. Usa solamente --demo o --help.');
  process.exit(1);
}

if (process.argv.includes('--help')) {
  console.log(`Uso: node server.mjs [--demo]

Sin --demo, configura UNHIA_ADMIN_EMAIL y UNHIA_ADMIN_PASSWORD la primera vez.
Variables opcionales: HOST, PORT, UNHIA_DB, UNHIA_ADMIN_NAME, UNHIA_ORIGIN,
UNHIA_COOKIE_SECURE y UNHIA_TRUST_PROXY.`);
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

    CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
  `);
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  return database;
}

let db;
try {
  db = initializeDatabase();
  seedResources();
  if (DEMO_MODE) seedDemoUsers();
  else ensureRealAdministrator();
} catch (error) {
  if (db) db.close();
  console.error(`No se pudo iniciar UNHIA: ${error.message}`);
  process.exit(1);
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

function insertUser({ name, email, password, role }) {
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, email, hashPassword(password), role, Date.now());
  return Number(result.lastInsertRowid);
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
    SELECT u.id, u.name, u.email, u.role, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(tokenHash);
  if (!row) return null;
  if (row.expires_at <= Date.now()) {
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

async function handleApi(request, response, pathname) {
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
      SELECT id, name, email, role, password_hash FROM users WHERE email = ?
    `).get(email);
    const valid = verifyPassword(password, row?.password_hash ?? DUMMY_PASSWORD_HASH);
    if (!row || !valid) {
      throw new HttpError(401, 'Correo o contraseña incorrectos.');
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
      requireAdministrator(request);
      const resource = normalizeResourceInput(await readJsonBody(request));
      const now = Date.now();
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
      sendJson(response, 201, {
        resource: { id: Number(result.lastInsertRowid), ...resource },
      });
      return;
    }
    methodNotAllowed(['GET', 'POST']);
  }

  const resourceMatch = pathname.match(/^\/api\/resources\/([^/]+)$/);
  if (resourceMatch) {
    const id = parseId(resourceMatch[1]);
    requireAdministrator(request);
    if (request.method === 'PUT') {
      const resource = normalizeResourceInput(await readJsonBody(request));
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
      sendJson(response, 200, { resource: { id, ...resource } });
      return;
    }
    if (request.method === 'DELETE') {
      const result = db.prepare('DELETE FROM resources WHERE id = ?').run(id);
      if (result.changes === 0) throw new HttpError(404, 'El recurso no existe.');
      sendJson(response, 200, { ok: true });
      return;
    }
    methodNotAllowed(['PUT', 'DELETE']);
  }

  if (pathname === '/api/users') {
    requireAdministrator(request);
    if (request.method === 'GET') {
      const users = db.prepare(`
        SELECT id, name, email, role FROM users ORDER BY role, name COLLATE NOCASE, id
      `).all().map(toUser);
      sendJson(response, 200, { users });
      return;
    }
    if (request.method === 'POST') {
      const body = await readJsonBody(request);
      const name = cleanText(body.name, 'El nombre', { min: 2, max: 100 });
      const email = cleanEmail(body.email);
      const password = cleanPassword(body.password, { creation: true });
      if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
        throw new HttpError(409, 'Ya existe un usuario con ese correo electrónico.');
      }
      const id = insertUser({ name, email, password, role: 'user' });
      sendJson(response, 201, { user: { id, name, email, role: 'user' } });
      return;
    }
    methodNotAllowed(['GET', 'POST']);
  }

  const userMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
  if (userMatch) {
    requireAdministrator(request);
    if (request.method !== 'DELETE') methodNotAllowed(['DELETE']);
    const id = parseId(userMatch[1]);
    const target = db.prepare('SELECT role FROM users WHERE id = ?').get(id);
    if (!target) throw new HttpError(404, 'El usuario no existe.');
    if (target.role === 'admin') {
      throw new HttpError(400, 'No se puede eliminar una cuenta administradora.');
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    sendJson(response, 200, { ok: true });
    return;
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
    'Content-Security-Policy': "default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self' data:; frame-ancestors 'none'; img-src 'self' data:; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'self'",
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
