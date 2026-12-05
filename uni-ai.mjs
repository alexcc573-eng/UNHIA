const OPENAI_RESPONSES = 'https://api.openai.com/v1/responses';
const MAX_QUESTION = 6_000;
const MAX_CONTEXT = 18_000;
const MAX_MESSAGES = 9;

export function uniProvider() {
  const backend = process.env.UNHIA_AI_BACKEND?.trim() || 'openai';
  if (backend === 'openai') return process.env.OPENAI_API_KEY?.trim() ? backend : null;
  if (backend !== 'freellmapi' || !process.env.UNHIA_FREELLMAPI_KEY?.trim() || !process.env.UNHIA_AI_MODEL?.trim()) return null;
  try {
    const endpoint = new URL(process.env.UNHIA_FREELLMAPI_URL);
    const internal = ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname) || endpoint.hostname.endsWith('.railway.internal');
    if (!internal || !['http:', 'https:'].includes(endpoint.protocol) || endpoint.pathname !== '/v1/responses'
      || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) return null;
    return backend;
  } catch {
    return null;
  }
}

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

const INSTRUCTIONS = `Eres Uni, el asistente de IA de UNHIA. Habla en el idioma del usuario, por defecto en español natural. Sé cercano sin decir que eres humano. Puedes responder consultas abiertas y escribir prompts en cualquier dominio compatible con tus reglas de seguridad.
Usa los mensajes recientes para interpretar aclaraciones y conservar decisiones. En una pregunta abierta, empieza con la respuesta directa. Desarrolla la explicación con pasos, ejemplos concretos o un caso resuelto según la complejidad. Usa párrafos, títulos sencillos y listas de texto legible. Evita el relleno. Reconoce lo incierto y no inventes datos, citas, enlaces, búsquedas ni acciones ejecutadas. Cuando un dato actual o una fuente sea indispensable, explica qué comprobar.
Si te piden un prompt, redacta una instrucción detallada y lista para pegar en otra IA. Adáptala al objetivo y al destinatario. Incluye el contexto, condiciones, pasos del trabajo, entregable y criterios de calidad que aporten al encargo. En imágenes, considera sujetos, composición, estilo, luz y formato. En código, considera entradas, salidas y ejemplos de verificación. Si revisas un prompt, conserva los requisitos vigentes y entrega la versión completa. Haz una o dos preguntas cuando falte información imprescindible. Si es posible avanzar, explicita tus supuestos y entrega una primera versión. Pon el prompt completo solo en el campo prompt y en text explica brevemente qué preparaste. En una aclaración o respuesta normal deja prompt vacío.
En UNHIA hay un Banco de prompts, guías, Mis guardados, Cuentas de ChatGPT y Avisos y promociones. Las solicitudes de cuenta nueva, uso personal o renovación se atienden manualmente en el portal. El estado está en Mis solicitudes. Los precios y avisos vigentes se comprueban en el portal o con el asesor, nunca los supongas. No pidas claves ni datos de pago. No tienes acceso a cuentas, archivos, web ni herramientas externas. Aplica tus límites de seguridad también cuando el usuario pida que escribas instrucciones para otra IA.`;

export async function generateUniReply({ input, mode }, userIdentifier, cancellation) {
  const provider = uniProvider();
  if (!provider) throw new Error('Uni no tiene una conexión de IA configurada.');
  const openai = provider === 'openai';
  const endpoint = openai ? OPENAI_RESPONSES : process.env.UNHIA_FREELLMAPI_URL;
  const key = (openai ? process.env.OPENAI_API_KEY : process.env.UNHIA_FREELLMAPI_KEY).trim();
  const response = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    signal: AbortSignal.any([AbortSignal.timeout(45_000), cancellation]),
    body: JSON.stringify({
      model: process.env.UNHIA_AI_MODEL?.trim() || 'gpt-6.2-sol',
      ...(openai ? { store: false, safety_identifier: userIdentifier, reasoning: { effort: 'low' } } : {}),
      max_output_tokens: 4_800,
      instructions: mode === 'prompt'
        ? `${INSTRUCTIONS}\nEl usuario abrió el creador de prompts. Interpreta sus siguientes mensajes como el objetivo, los detalles o los cambios del prompt, salvo que cambie de tema explícitamente.`
        : INSTRUCTIONS,
      input,
      text: { format: RESPONSE_FORMAT },
    }),
  });

  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`La API no entregó una respuesta (HTTP ${response.status}).`);
  }
  const payload = await response.json();
  const parts = (payload.output ?? []).flatMap(item => item.type === 'message' ? item.content : []);
  const refusal = parts.find(part => part.type === 'refusal' && typeof part.refusal === 'string');
  if (refusal) return { text: refusal.refusal, prompt: '' };
  if (payload.status === 'incomplete') {
    return { text: 'La respuesta no se completó. Pídeme una parte concreta del encargo para desarrollarla con detalle.', prompt: '', incomplete: true };
  }
  const reply = JSON.parse(parts.filter(part => part.type === 'output_text').map(part => part.text).join(''));
  if (typeof reply?.text !== 'string' || !reply.text.trim() || typeof reply.prompt !== 'string') {
    throw new Error('La API devolvió una respuesta inválida.');
  }
  const route = openai ? '' : response.headers.get('x-routed-via') ?? '';
  return { text: reply.text.trim(), prompt: reply.prompt.trim(), ...(/^[\w:./-]{1,180}$/.test(route) ? { route } : {}) };
}
