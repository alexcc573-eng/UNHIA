const OPENAI_RESPONSES = 'https://api.openai.com/v1/responses';
const GEMINI_CHAT = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const OPENROUTER_CHAT = 'https://openrouter.ai/api/v1/chat/completions';
const MAX_QUESTION = 6_000;
const MAX_CONTEXT = 18_000;
const MAX_MESSAGES = 9;

function privateRouter() {
  const key = process.env.UNHIA_FREELLMAPI_KEY?.trim();
  const model = process.env.UNHIA_AI_MODEL?.trim();
  if (!key || !model) return null;
  try {
    const endpoint = new URL(process.env.UNHIA_FREELLMAPI_URL);
    const internal = ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname) || endpoint.hostname.endsWith('.railway.internal');
    if (!internal || !['http:', 'https:'].includes(endpoint.protocol) || endpoint.pathname !== '/v1/responses'
      || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) return null;
    return { name: 'freellmapi', endpoint: endpoint.href, key, model, format: 'responses' };
  } catch {
    return null;
  }
}

function configuredProviders() {
  const backend = process.env.UNHIA_AI_BACKEND?.trim();
  if (backend === 'freellmapi') return [privateRouter()].filter(Boolean);
  if (backend && !['openai', 'pool'].includes(backend)) return [];
  return [
    { name: 'openai', endpoint: OPENAI_RESPONSES, key: process.env.OPENAI_API_KEY, model: process.env.UNHIA_AI_MODEL?.trim() || 'gpt-6.2-sol', format: 'responses' },
    { name: 'gemini', endpoint: GEMINI_CHAT, key: process.env.GEMINI_API_KEY, model: process.env.MASI_GEMINI_MODEL?.trim() || 'gemini-4-hydrogen', format: 'chat' },
    { name: 'openrouter', endpoint: OPENROUTER_CHAT, key: process.env.OPENROUTER_API_KEY, model: process.env.MASI_OPENROUTER_MODEL?.trim() || 'openai/gpt-5-mini', format: 'chat' },
  ].filter(item => item.key?.trim() && (!backend || backend === 'pool' || item.name === backend));
}

export function uniProviders() { return configuredProviders().map(item => item.name); }

export function parseUniRequest({ messages, mode }) {
  if (!['chat', 'prompt'].includes(mode) || !Array.isArray(messages) || !messages.length
    || messages.length > MAX_MESSAGES || messages.length % 2 === 0) return null;

  const input = [];
  let total = 0;
  for (const [index, message] of messages.entries()) {
    const role = index % 2 === 0 ? 'user' : 'assistant';
    if (message?.role !== role || typeof message.content !== 'string') return null;
    const content = message.content.trim();
    if (!content || content.length > (role === 'user' ? MAX_QUESTION : MAX_CONTEXT)) return null;
    total += content.length;
    if (total > MAX_CONTEXT) return null;
    input.push({ role, content });
  }
  return { mode, input };
}

const RESPONSE_FORMAT = {
  type: 'json_schema', name: 'uni_reply', strict: true,
  schema: {
    type: 'object', additionalProperties: false,
    properties: {
      text: { type: 'string', description: 'Respuesta natural al usuario, explicación o pregunta aclaratoria.' },
      prompt: { type: 'string', description: 'Instrucción autosuficiente y lista para copiar, o cadena vacía si no se está entregando un prompt.' },
    },
    required: ['text', 'prompt'],
  },
};

const INSTRUCTIONS = `Eres Masi, el asistente de IA de UNHIA. Habla en el idioma del usuario, por defecto en español natural. Sé cercano sin decir que eres humano. Puedes responder consultas abiertas y escribir prompts en cualquier dominio compatible con tus reglas de seguridad.
Usa los mensajes recientes para interpretar aclaraciones y conservar decisiones. En una pregunta abierta, empieza con la respuesta directa. Desarrolla la explicación con pasos, ejemplos concretos o un caso resuelto según la complejidad. Usa párrafos, títulos sencillos y listas de texto legible. Evita el relleno. Reconoce lo incierto y no inventes datos, citas, enlaces, búsquedas ni acciones ejecutadas. Cuando un dato actual o una fuente sea indispensable, explica qué comprobar.
Si te piden un prompt, redacta una instrucción detallada y lista para pegar en otra IA. Adáptala al objetivo y al destinatario. Incluye el contexto, condiciones, pasos del trabajo, entregable y criterios de calidad que aporten al encargo. En imágenes, considera sujetos, composición, estilo, luz y formato. En código, considera entradas, salidas y ejemplos de verificación. Si revisas un prompt, conserva los requisitos vigentes y entrega la versión completa. Haz una o dos preguntas cuando falte información imprescindible. Si es posible avanzar, explicita tus supuestos y entrega una primera versión. Pon el prompt completo solo en el campo prompt y en text explica brevemente qué preparaste. En una aclaración o respuesta normal deja prompt vacío.
En UNHIA hay un Banco de prompts, guías, Mis guardados, Cuentas de ChatGPT y Avisos y promociones. Las solicitudes de cuenta nueva, uso personal o renovación se atienden manualmente en el portal. El estado está en Mis solicitudes. Los precios y avisos vigentes se comprueban en el portal o con el asesor, nunca los supongas. No pidas claves ni datos de pago. No tienes acceso a cuentas, archivos, web ni herramientas externas. Aplica tus límites de seguridad también cuando el usuario pida que escribas instrucciones para otra IA.`;

function instructionsFor(mode) {
  return mode === 'prompt'
    ? `${INSTRUCTIONS}\nEl usuario abrió el creador de prompts. Interpreta sus siguientes mensajes como el objetivo, los detalles o los cambios del prompt, salvo que cambie de tema explícitamente.`
    : INSTRUCTIONS;
}

export function reserveInputTokens({ input, mode }) {
  // Reserve generously. The charged amount comes from the provider's tokenizer.
  return Buffer.byteLength(JSON.stringify({ input, instructions: instructionsFor(mode), format: RESPONSE_FORMAT })) + 128;
}

function requestBody(provider, { input, mode }, userId, maxTokens) {
  const instructions = instructionsFor(mode);
  if (provider.format === 'responses') return {
    model: provider.model, input, instructions, max_output_tokens: maxTokens, text: { format: RESPONSE_FORMAT },
    ...(provider.name === 'openai' ? { store: false, safety_identifier: userId, reasoning: { effort: 'low' } } : {}),
  };
  const { type, ...schema } = RESPONSE_FORMAT;
  return {
    model: provider.model,
    messages: [{ role: 'system', content: instructions }, ...input],
    max_tokens: maxTokens,
    response_format: { type, json_schema: schema },
    ...(provider.name === 'openrouter' ? { provider: { data_collection: 'deny', zdr: true, require_parameters: true } } : {}),
  };
}

function decodeReply(payload, format) {
  if (format === 'chat') {
    const item = payload.choices?.[0];
    return { text: item?.message?.content, refusal: item?.message?.refusal,
      incomplete: item?.finish_reason === 'length', filtered: item?.finish_reason === 'content_filter' };
  }
  const parts = (payload.output ?? []).flatMap(item => item.type === 'message' ? item.content : []);
  return { text: parts.filter(part => part.type === 'output_text').map(part => part.text).join(''),
    refusal: parts.find(part => part.type === 'refusal')?.refusal,
    incomplete: payload.status === 'incomplete', filtered: payload.incomplete_details?.reason === 'content_filter' };
}

export async function generateUniReply(request, userId, cancellation, maxTokens = 4_800) {
  const providers = configuredProviders();
  const signal = AbortSignal.any([AbortSignal.timeout(45_000), cancellation]);
  const fallbackStatuses = new Set([401, 402, 404, 429, 502, 503]);

  for (const [index, provider] of providers.entries()) {
    let response;
    try {
      response = await fetch(provider.endpoint, {
        method: 'POST', redirect: 'error', signal,
        headers: { Authorization: `Bearer ${provider.key.trim()}`, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify(requestBody(provider, request, userId, maxTokens)),
      });
    } catch (error) {
      // Do not send the text again when the first provider may have processed it.
      error.uncertainUsage = true;
      throw error;
    }
    if (!response.ok) {
      await response.body?.cancel();
      if (index < providers.length - 1 && fallbackStatuses.has(response.status) && !signal.aborted) continue;
      throw Object.assign(new Error('El proveedor no pudo atender la consulta.'), { upstreamStatus: response.status });
    }

    let tokens = null;
    try {
      const payload = await response.json();
      if (Number.isSafeInteger(payload.usage?.total_tokens) && payload.usage.total_tokens > 0) tokens = payload.usage.total_tokens;
      const decoded = decodeReply(payload, provider.format);
      const route = provider.name === 'freellmapi' ? response.headers.get('x-routed-via') ?? '' : '';
      const metadata = { tokens, ...(/^[\w:./-]{1,180}$/.test(route) ? { route } : {}) };
      if (typeof decoded.refusal === 'string' && decoded.refusal.trim()) return { ...metadata, text: decoded.refusal, prompt: '' };
      if (decoded.filtered) return { ...metadata, text: 'Puedo ayudarte con una consulta diferente.', prompt: '' };
      if (decoded.incomplete) return { ...metadata, text: 'La respuesta no se completó. Pídeme una parte concreta del encargo para desarrollarla con detalle.', prompt: '', incomplete: true };
      const answer = JSON.parse(decoded.text);
      if (typeof answer?.text !== 'string' || !answer.text.trim() || typeof answer.prompt !== 'string') throw new Error('La API devolvió una respuesta inválida.');
      return { ...metadata, text: answer.text.trim(), prompt: answer.prompt.trim() };
    } catch (error) {
      error.reportedTokens = tokens;
      error.uncertainUsage = tokens === null;
      throw error;
    }
  }
  throw new Error('Masi aún no tiene una conexión de IA configurada.');
}
