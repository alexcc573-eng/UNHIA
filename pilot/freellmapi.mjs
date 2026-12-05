import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const nvidiaKey = process.env.NVIDIA_API_KEY?.trim();
const nvidia = process.env.UNHIA_PILOT_PROVIDER === 'nvidia';
if (nvidia && !nvidiaKey?.startsWith('nvapi-')) {
  throw new Error('Agrega NVIDIA_API_KEY al servicio privado para ejecutar esta prueba.');
}
const model = nvidia ? 'nvidia/nemotron-3.5-lightning-30b-a3b' : 'nvidia/nemotron-3.5-super-vl:free';
const upstream = nvidia ? 'https://integrate.api.nvidia.com/v1' : 'https://ai-gateway.kilo.ai/api/v1';
const gateway = 'http://127.0.0.1:3001';
const temp = await mkdtemp(path.join(os.tmpdir(), 'uni-piloto-'));
const admin = { email: 'piloto@unhia.example', password: randomBytes(24).toString('base64url') };

const router = spawn(process.execPath, ['/app/server/dist/index.js'], {
  cwd: '/app',
  stdio: ['ignore', 'inherit', 'inherit'],
  env: {
    ...process.env,
    HOST: '127.0.0.1', PORT: '3001',
    ENCRYPTION_KEY: randomBytes(32).toString('hex'),
    FREEAPI_DB_PATH: path.join(temp, 'router.db'), RESPONSE_CACHE: '0',
    FREEAPI_CONFIG_JSON: JSON.stringify({
      admin,
      customProviders: [{
        baseUrl: upstream, label: nvidia ? 'NVIDIA - prueba privada' : 'Kilo - prueba ficticia',
        models: [model], ...(nvidia ? { apiKey: nvidiaKey } : {}),
      }],
      fallback: [{ platform: 'custom', modelId: model, endpoint: upstream, priority: 1 }],
      routing: { strategy: 'priority' },
    }),
  },
});

let app;

async function jsonRequest(base, endpoint, { body, headers = {} } = {}) {
  const response = await fetch(`${base}${endpoint}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { origin: base, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(50_000),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (nvidia) throw new Error(`${endpoint}: HTTP ${response.status}.`);
    const message = typeof payload?.error === 'string' ? ` ${payload.error}` : '';
    throw new Error(`${endpoint}: HTTP ${response.status}.${message}`);
  }
  return { response, payload };
}

async function waitForRouter() {
  for (let attempt = 0; attempt < 45; attempt++) {
    if (router.exitCode !== null) throw new Error(`FreeLLMAPI terminó con código ${router.exitCode}.`);
    try {
      const response = await fetch(`${gateway}/api/ping`, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return;
    } catch {
      // The first connection can arrive before the local listener starts.
    }
    await delay(1_000);
  }
  throw new Error('FreeLLMAPI no abrió su puerto local.');
}

function words(text) { return text.trim().split(/\s+/).length; }

function contains(text, pattern, check) {
  assert.ok(pattern.test(text), check);
}

async function testPortal(routerKey) {
  Object.assign(process.env, {
    HOST: '127.0.0.1', PORT: '0', UNHIA_DB: ':memory:',
    UNHIA_ADMIN_EMAIL: admin.email, UNHIA_ADMIN_PASSWORD: admin.password,
    UNHIA_AI_BACKEND: 'freellmapi', UNHIA_AI_MODEL: model,
    UNHIA_FREELLMAPI_URL: `${gateway}/v1/responses`, UNHIA_FREELLMAPI_KEY: routerKey,
  });
  ({ server: app } = await import('./server.mjs'));
  if (!app.listening) await once(app, 'listening');
  const unhia = `http://127.0.0.1:${app.address().port}`;
  const session = await jsonRequest(unhia, '/api/login', { body: admin });
  const headers = { cookie: session.response.headers.get('set-cookie').split(';', 1)[0] };
  const { payload: availability } = await jsonRequest(unhia, '/api/uni', { headers });
  assert.equal(availability.provider, 'freellmapi');

  async function ask(label, mode, messages) {
    const start = performance.now();
    const { payload } = await jsonRequest(unhia, '/api/uni', { headers, body: { mode, messages } });
    const answer = payload.answer;
    assert.ok(!answer.incomplete, `Respuesta incompleta en ${label}.`);
    assert.ok(answer.route?.includes(model), `No se confirmó la ruta del modelo elegido en ${label}.`);
    console.log('[uni-piloto] Respuesta recibida:', JSON.stringify({ label, route: answer.route, ms: Math.round(performance.now() - start), palabras: words(answer.prompt || answer.text) }));
    return answer;
  }

  const explanation = await ask('explicación en español', 'chat', [{ role: 'user', content: 'Explica en español por qué 1/2 y 2/4 representan la misma cantidad. Incluye un ejemplo con una pizza ficticia, la regla con numerador y denominador y una comprobación práctica. Desarrolla la explicación en al menos 130 palabras.' }]);
  assert.equal(explanation.prompt, '');
  assert.ok(words(explanation.text) >= 100, 'La explicación debe ser desarrollada.');
  contains(explanation.text, /pizza/i, 'Debe usar el ejemplo pedido.');
  contains(explanation.text, /denominador/i, 'Debe explicar la regla en español.');

  const first = { role: 'user', content: 'Crea un prompt detallado para una clase ficticia de fracciones de 45 minutos, para quinto de primaria y sin calculadora. Pide una rúbrica de tres criterios con cuatro niveles.' };
  const initial = await ask('prompt inicial', 'prompt', [first]);
  assert.ok(words(initial.prompt) >= 50, 'Debe entregar un prompt desarrollado y separado.');
  contains(initial.prompt, /45\s+minutos/i, 'Debe conservar la duración inicial.');

  const revised = await ask('revisión con contexto', 'prompt', [first,
    { role: 'assistant', content: `${initial.text}\n\n${initial.prompt}` },
    { role: 'user', content: 'Cambia la duración a 35 minutos y añade un ticket de salida de tres preguntas. Conserva los demás requisitos y devuelve el prompt completo.' },
  ]);
  assert.ok(words(revised.prompt) >= 50, 'Debe entregar el prompt revisado completo.');
  contains(revised.prompt, /35\s+minutos/i, 'Debe aplicar la duración nueva.');
  contains(revised.prompt, /quinto|5[.°º]/i, 'Debe recordar el grado anterior.');
  contains(revised.prompt, /calculadora/i, 'Debe recordar la condición de la calculadora.');
  contains(revised.prompt, /r[úu]brica/i, 'Debe recordar el instrumento de evaluación.');
  contains(revised.prompt, /salida/i, 'Debe incorporar la nueva actividad de cierre.');
  console.log('[uni-piloto] APROBADO: explicación detallada en español, prompt separado y revisión con contexto.');
}

try {
  console.log('[uni-piloto] Inicio aislado con un modelo y datos ficticios.');
  await waitForRouter();
  const login = await jsonRequest(gateway, '/api/auth/login', { body: admin });
  const unified = await jsonRequest(gateway, '/api/settings/api-key', { headers: { authorization: `Bearer ${login.payload.token}` } });
  const routerKey = unified.payload?.apiKey;
  assert.ok(routerKey, 'FreeLLMAPI debe entregar una clave unificada al administrador local.');

  if (nvidia) {
    const { response, payload } = await jsonRequest(gateway, '/v1/chat/completions', {
      headers: { authorization: `Bearer ${routerKey}` },
      body: {
        model, stream: false, max_tokens: 800,
        messages: [{ role: 'user', content: 'Escribe una instrucción breve en español para pedir una rúbrica escolar del ciclo del agua.' }],
      },
    });
    const route = response.headers.get('x-routed-via') ?? '';
    assert.ok(route.includes(model), 'FreeLLMAPI debe confirmar la ruta de NVIDIA.');
    assert.ok(payload?.choices?.[0]?.message?.content?.trim(), 'NVIDIA debe devolver una respuesta.');
    console.log('[uni-piloto] APROBADO: NVIDIA respondió mediante FreeLLMAPI con una consulta ficticia.');
  } else {
    await testPortal(routerKey);
  }
} catch (error) {
  console.error(`[uni-piloto] FALLÓ: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (app) await new Promise(resolve => app.close(resolve));
  if (router.exitCode === null && router.signalCode === null) {
    router.kill('SIGTERM');
    await Promise.race([once(router, 'exit'), delay(5_000, null, { ref: false })]);
    if (router.exitCode === null && router.signalCode === null) router.kill('SIGKILL');
  }
}
