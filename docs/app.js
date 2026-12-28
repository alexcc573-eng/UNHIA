"use strict";

const root = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const toast = document.querySelector("#toast");

const areas = {
  docencia: { label: "Docencia", icon: "board", description: "Diseña sesiones, exámenes y rúbricas para tu aula." },
  estudio: { label: "Estudio", icon: "cap", description: "Organiza y desarrolla tus trabajos académicos paso a paso." },
  investigacion: { label: "Investigación", icon: "flask", description: "Define tu tema, organiza fuentes y planifica tu investigación." },
};

const icons = {
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.7-3.3A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 10h9m-9 4h6"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',
  library: '<path d="M4 19V5m5 14V5m5 14V5m6 14-3-14"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  board: '<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21l4-5 4 5M7 8h10M7 12h5"/>',
  cap: '<path d="m2 10 10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5m4-2v6"/>',
  flask: '<path d="M9 3h6m-5 0v7L4.5 19a1.3 1.3 0 0 0 1.2 2h12.6a1.3 1.3 0 0 0 1.2-2L14 10V3M8 15h8"/>',
  sparkle: '<path d="M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3.5 3.5m7 7L19 19m0-14-3.5 3.5m-7 7L5 19"/>',
  shield: '<path d="m12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5z"/><path d="m9 12 2 2 4-4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  exit: '<path d="M11 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h6m3-4 4-4-4-4m-5 4h9"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3c0-2 2-4 4-4h4c2 0 4 2 4 4v3m1-16a3 3 0 0 1 0 6m2 3c2 0 3 2 3 4v3"/>',
  chart: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-3 3 3 3m-6 0 3 3"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  activity: '<path d="M3 12h4l2-7 4 14 2-7h6"/>',
  robot: '<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3m-4 9v2m8-2v2m-6 2.5h4M2 12v3m20-3v3"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5-8 10"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-13-4 16"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12a22 22 0 0 0 18 0m-9 0v3"/>',
  megaphone: '<path d="M3 11v4l5 1 12 4V4L8 8l-5 1v2Zm5-3v8m-2 0 2 5h3l-1-4"/>',
  file: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  bell: '<path d="M5 17h14l-2-3v-4a5 5 0 0 0-10 0v4l-2 3Zm5 3a2 2 0 0 0 4 0"/>',
  filter: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="17" r="2" fill="currentColor"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};

const demoAccounts = [
  { id: "demo-user", name: "Estudiante demo", email: "estudiante@unhia.demo", role: "user", password: "UsuarioDemo2026!", active: true, area: "estudio" },
  { id: "demo-admin", name: "Administración demo", email: "admin@unhia.demo", role: "admin", password: "AdminDemo2026!", active: true, area: "" },
];
const demoPresets = demoAccounts.map(publicAccount);

const demoUsersSeed = [
  publicAccount(demoAccounts[1]),
  publicAccount(demoAccounts[0]),
  { id: "demo-lucia", name: "Lucía Quispe", email: "lucia.quispe@unhia.demo", role: "user", active: true, area: "docencia" },
  { id: "demo-mateo", name: "Mateo Huamán", email: "mateo.huaman@unhia.demo", role: "user", active: true, area: "estudio" },
  { id: "demo-valeria", name: "Valeria Ccanto", email: "valeria.ccanto@unhia.demo", role: "user", active: true, area: "investigacion" },
  { id: "demo-jose", name: "José Condori", email: "jose.condori@unhia.demo", role: "user", active: true, area: "docencia" },
  { id: "demo-camila", name: "Camila Taype", email: "camila.taype@unhia.demo", role: "user", active: false, area: "estudio" },
  { id: "demo-andres", name: "Andrés Lliuyacc", email: "andres.lliuyacc@unhia.demo", role: "user", active: true, area: "investigacion" },
  { id: "demo-sofia", name: "Sofía Ramos", email: "sofia.ramos@unhia.demo", role: "user", active: true, area: "docencia" },
  { id: "demo-diego", name: "Diego Poma", email: "diego.poma@unhia.demo", role: "user", active: true, area: "estudio" },
  { id: "demo-ana", name: "Ana Huamani", email: "ana.huamani@unhia.demo", role: "user", active: false, area: "investigacion" },
].map(publicAccount);

const demoActivitySeed = [
  { id: "demo-event-1", actor: "Administración demo", action: "user.status", detail: "Se suspendió temporalmente la cuenta de Camila Taype.", createdAt: "2026-12-03T15:42:00.000Z" },
  { id: "demo-event-2", actor: "Administración demo", action: "resource.updated", detail: "Se actualizó la guía «Construye una rúbrica observable».", createdAt: "2026-12-03T14:18:00.000Z" },
  { id: "demo-event-3", actor: "Administración demo", action: "user.created", detail: "Se creó una cuenta ficticia para Ana Huamani.", createdAt: "2026-12-03T12:05:00.000Z" },
  { id: "demo-event-4", actor: "Administración demo", action: "user.password", detail: "Se restableció una contraseña de demostración.", createdAt: "2026-12-02T19:34:00.000Z" },
];

const state = {
  server: false, demoServer: false, user: null, resources: [], users: [], activity: [], favorites: new Set(), savedPrompts: new Set(),
  page: "inicio", area: "", query: "", adminTab: "overview",
  userFilters: { query: "", role: "", status: "", area: "" },
  promptFilters: { query: "", group: "", category: "", purpose: "", page: 1 },
  supportNumber: "", promotion: "", helpMessages: [], uniDraft: null,
  uniAI: false, uniProviders: [], uniMode: "chat", uniHistory: [], uniPending: null,
  masiBalance: null, masiAdmin: null,
  accountRequests: null, prompts: [], promptCategories: {}, masiOpen: false,
};

function icon(name) {
  return `<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function readStorage(storage, key, fallback) {
  try { return JSON.parse(window[storage].getItem(`unhia:${key}`)) ?? fallback; }
  catch { return fallback; }
}

function writeStorage(storage, key, value) {
  try { window[storage].setItem(`unhia:${key}`, JSON.stringify(value)); }
  catch { /* The portal remains usable with browser storage disabled. */ }
}

function publicAccount({ id, name, email, role, active = true, area = "", plan = "full" }) {
  return { id: String(id), name, email, role, active: active !== false, area: areas[area] ? area : "", plan };
}

function publicResource(resource) { return { ...resource, id: String(resource.id) }; }

function publicActivity(item) {
  return {
    id: String(item.id), actor: String(item.actor ?? "Sistema"), action: String(item.action ?? "activity"),
    detail: String(item.detail ?? "Actividad registrada."), createdAt: String(item.createdAt ?? new Date().toISOString()),
  };
}

function favoritesKey() { return `guardados:${state.server ? "servidor" : "demo"}:${state.user.id}`; }

function storeDemoResources() { writeStorage("sessionStorage", "recursos-demo", state.resources); }

function storeDemoUsers() { writeStorage("sessionStorage", "usuarios-demo", state.users); }

function storeDemoActivity() { writeStorage("sessionStorage", "actividad-demo", state.activity); }

function isDemoMode() { return !state.server || state.demoServer; }

function logDemoActivity(action, detail) {
  if (state.server) return;
  state.activity = [{ id: makeId(), actor: state.user?.name ?? "Administración demo", action, detail, createdAt: new Date().toISOString() }, ...state.activity];
  storeDemoActivity();
}

async function api(path, method = "GET", body) {
  const options = { method, cache: "no-store" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`./api/${path}`, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "No se pudo completar la solicitud.");
  if (!data || typeof data !== "object") throw new Error("Respuesta inválida del servidor. Intenta nuevamente.");
  return data;
}

function brand() {
  return `<a class="brand" href="./index.html" aria-label="Ir a la portada de UNHIA"><span class="brand-mark"><img src="./logo.svg" width="38" height="38" alt=""></span><span class="brand-text"><strong>UNHIA</strong><small>Espacio académico</small></span></a>`;
}

function pageButton(label, page, iconName, area = "") {
  const active = state.page === page && (page !== "biblioteca" || state.area === area);
  return `<button class="nav-link" type="button" data-action="page" data-page="${page}" data-area="${area}" ${active ? 'aria-current="page"' : ""}>${icon(iconName)}<span>${label}</span></button>`;
}

function loginView(error = "") {
  const demo = !state.server || state.demoServer;
  root.innerHTML = `<main class="login-layout" id="main-content" tabindex="-1">
    <section class="login-panel">${brand()}
      <div class="login-card"><h1>Ingresa a UNHIA</h1><p>Abre tu biblioteca de guías y plantillas académicas.</p>
        <form id="login-form" class="stack">
          <label class="field">Correo electrónico<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="254" required></label>
          <label class="field">Contraseña<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
          <p class="form-error" role="alert" ${error ? "" : "hidden"}>${escapeHtml(error)}</p>
          <button class="button primary" type="submit">Iniciar sesión</button>
        </form>
        ${demo ? `<div class="login-actions"><p>Explora con una cuenta de demostración.</p><button class="button secondary" type="button" data-action="demo-login" data-id="0">Probar como usuario</button><button class="button secondary" type="button" data-action="demo-login" data-id="1">Probar como administrador</button></div>` : `<div class="login-actions"><p>¿Primera vez en UNHIA?</p><a class="button secondary" href="./portal.html?registro=1">Crear cuenta Lite gratis</a></div>`}
      </div>
      <div class="login-support">${window.UNHIA_MASI.guest(demo)}</div>
    </section>
    <aside class="login-art"><div><p class="hero-label">UNHIA</p><h2>Enseña, estudia e investiga con mejores recursos.</h2><p>Guías y plantillas para cada etapa de tu trabajo académico.</p></div><picture><source media="(min-width: 768px) and (min-height: 551px)" srcset="./hero-responsive.jpg"><img src="./logo.svg" alt="" decoding="async" loading="lazy" width="1100" height="733"></picture></aside>
  </main>`;
}

function registerView() {
  loginView();
  root.querySelector(".login-card").innerHTML = `<h1>Crea tu cuenta Lite</h1>
    <p>Empieza gratis con Masi en modo guiado y una selección de prompts.</p>
    <form id="register-form" class="stack">
      <label class="field">Nombre<input name="name" autocomplete="name" minlength="2" maxlength="100" required></label>
      <label class="field">Correo electrónico<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="254" required></label>
      <label class="field">Contraseña<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><small>Usa al menos 12 caracteres.</small></label>
      <label class="field">Tu enfoque<select name="area"><option value="">General</option>${Object.entries(areas).map(([id, area]) => `<option value="${id}">${escapeHtml(area.label)}</option>`).join("")}</select></label>
      <p class="form-error" role="alert" hidden></p><button class="button primary" type="submit">Crear cuenta gratis</button>
    </form><div class="login-actions"><a class="button secondary" href="./portal.html">Ya tengo una cuenta</a></div>`;
}

function resourceLabel(resource) {
  return `<span class="item-chip" data-area="${escapeHtml(resource.area)}">${escapeHtml(resource.type)}</span>`;
}

function favoriteButton(resource) {
  const saved = state.favorites.has(resource.id);
  return `<button class="icon-button" type="button" data-action="favorite" data-id="${escapeHtml(resource.id)}" aria-pressed="${saved}" aria-label="${saved ? "Quitar de guardados" : "Guardar recurso"}" title="${saved ? "Quitar de guardados" : "Guardar recurso"}">${icon("bookmark")}</button>`;
}

function resourceCard(resource) {
  const area = areas[resource.area];
  return `<article class="resource-card">
    <div class="resource-meta">${resourceLabel(resource)}${favoriteButton(resource)}</div>
    <h3>${escapeHtml(resource.title)}</h3><p>${escapeHtml(resource.description)}</p>
    <div class="resource-card-bottom"><span>${escapeHtml(area.label)}</span><button class="resource-action" type="button" data-action="guide" data-id="${escapeHtml(resource.id)}">Ver recurso<span class="sr-only">: ${escapeHtml(resource.title)}</span></button></div>
  </article>`;
}

function personalArea() {
  return state.user?.role === "user" && Object.hasOwn(areas, state.user.area) ? state.user.area : "";
}

function visibleAreas() {
  const area = personalArea();
  return area ? [[area, areas[area]]] : Object.entries(areas);
}

function homeView() {
  const featured = visibleAreas().flatMap(([area]) => state.resources.filter(resource => resource.area === area).slice(0, personalArea() ? 3 : 1));
  const preferred = areas[personalArea()];
  const links = [
    ["prompts", "sparkle", "Banco de prompts", `${availablePrompts().length} prompts para personalizar`],
    ["ayuda", "robot", "Asistente Masi", state.user.plan === "lite" ? "Modo guiado" : "Crea tu propio prompt"],
    ["biblioteca", "library", "Biblioteca", "Guías para tus actividades"],
    ["guardados", "bookmark", "Mis guardados", "Tus recursos favoritos"],
    ["cuentas", "key", "Planes y cuentas", "Suscripción y cuentas de ChatGPT"],
    ["entretenimiento", "board", "Entretenimiento", "Series, videos y anime"],
    ["extras", "cap", "Extras para estudiar", "Canva y CapCut"],
    ["avisos", "bell", "Avisos y promociones", "Novedades de UNHIA"],
  ];
  return `<section class="portal-welcome" aria-labelledby="hero-title">
    <div><p class="welcome-label">${state.user.plan === "lite" ? "Tu cuenta Lite" : "Tu espacio académico"}</p><h1 id="hero-title">¡Te damos la bienvenida!</h1><p>Aprende, crea e investiga con UNHIA.</p></div>
    <div class="welcome-art" aria-hidden="true"><img src="./logo.svg" alt="" width="112" height="112"></div>
    <form id="home-search" class="workspace-search" role="search"><label class="sr-only" for="home-query">Buscar en el Banco de prompts</label>${icon("search")}<input id="home-query" name="query" type="search" placeholder="Busca un prompt…" maxlength="160"><button type="submit">Buscar</button></form>
  </section><section class="section-block" aria-labelledby="quick-title"><h2 id="quick-title" class="portal-section-title">Accesos rápidos</h2><div class="quick-grid">${links.map(([page, art, label, detail]) => `<button class="quick-card" type="button" data-action="page" data-page="${page}"><span class="shortcut-icon">${icon(art)}</span><strong>${label}</strong><span>${detail}</span></button>`).join("")}</div></section>
  <section class="section-block" aria-labelledby="areas-title"><div class="section-head"><div><h2 id="areas-title">${preferred ? "Mi área de trabajo" : "Áreas de trabajo"}</h2><p>${preferred ? "Recursos seleccionados para el perfil de tu cuenta." : "Elige el área en la que necesitas avanzar hoy."}</p></div></div>
    <div class="area-grid">${visibleAreas().map(([id, area]) => {
      const count = state.resources.filter(resource => resource.area === id).length;
      return `<button class="area-card" data-area="${id}" data-action="page" data-page="biblioteca" type="button"><span class="area-card-top"><span class="area-icon">${icon(area.icon)}</span><span class="area-count">${count} ${count === 1 ? "recurso" : "recursos"}</span></span><span class="area-card-name">${area.label}</span><span class="area-card-description">${area.description}</span></button>`;
    }).join("")}</div>
  </section>
  <section class="section-block" aria-labelledby="featured-title"><div class="section-head"><div><h2 id="featured-title">Recursos para empezar</h2><p>Abre una guía y adapta su plantilla a tu tarea.</p></div><button class="button quiet" type="button" data-action="page" data-page="biblioteca">Ver biblioteca</button></div>
    ${featured.length ? `<div class="resource-grid">${featured.map(resourceCard).join("")}</div>` : '<div class="empty">Todavía no hay recursos en la biblioteca.</div>'}
  </section>`;
}

function announcementsView() {
  return `<div class="page-intro"><h1>Avisos y promociones</h1></div><section class="help-panel announcement-panel" aria-labelledby="promotion-title"><span class="shortcut-icon">${icon("bell")}</span><h2 id="promotion-title">Promociones de UNHIA</h2><p>${escapeHtml(state.promotion || "Por el momento no hay promociones publicadas.")}</p><button class="button secondary" type="button" data-action="page" data-page="ayuda">Preguntar a Masi</button></section>`;
}

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function filteredResources() {
  const query = normalize(state.query.trim());
  const area = personalArea() || state.area;
  return state.resources.filter(resource => (!area || resource.area === area)
    && (state.page !== "guardados" || state.favorites.has(resource.id))
    && normalize(`${resource.title} ${resource.description} ${resource.type} ${areas[resource.area].label}`).includes(query));
}

function renderResults() {
  const resources = filteredResources();
  const noFavorites = state.page === "guardados" && !state.query;
  return resources.length ? `<div class="resource-grid">${resources.map(resourceCard).join("")}</div>`
    : `<div class="empty"><strong>${noFavorites ? "Aún no tienes recursos guardados" : "No encontramos recursos"}</strong><p>${noFavorites ? "Usa el marcador de cualquier recurso para encontrarlo aquí." : "Prueba con otro término o área."}</p>${noFavorites ? '<button class="button secondary" type="button" data-action="page" data-page="biblioteca">Abrir la biblioteca</button>' : ""}</div>`;
}

function libraryView() {
  const saved = state.page === "guardados";
  const prompts = saved ? availablePrompts().filter(prompt => state.savedPrompts.has(prompt.id)) : [];
  return `<div class="page-intro"><h1>${saved ? "Mis guardados" : "Biblioteca de recursos"}</h1><p>${saved ? "Encuentra tus prompts y guías guardados en este navegador." : "Encuentra una guía o plantilla para tu próxima actividad académica."}</p></div>
    ${saved ? `<section class="section-block" aria-labelledby="saved-prompts-title"><h2 id="saved-prompts-title" class="portal-section-title">Mis prompts</h2>${prompts.length ? `<div class="resource-grid">${prompts.map(promptCard).join("")}</div>` : '<p class="empty">Marca un prompt en el banco para encontrarlo aquí.</p>'}</section><h2 class="portal-section-title">Mis guías</h2>` : ""}
    <div class="toolbar"><div class="filters" role="group" aria-label="Filtrar por área">${saved || personalArea() ? "" : [["", "Todas"], ...Object.entries(areas).map(([id, area]) => [id, area.label])].map(([id, label]) => `<button type="button" class="filter-button" data-action="filter" data-area="${id}" aria-pressed="${id === state.area}">${label}</button>`).join("")}</div>
      <label class="search">${icon("search")}<span class="sr-only">Buscar recursos</span><input id="resource-search" type="search" placeholder="Buscar recursos" value="${escapeHtml(state.query)}"></label>
    </div><div id="results" aria-live="polite">${renderResults()}</div>`;
}

const activityLabels = {
  "request.updated": "Solicitud revisada",
  "support.updated": "Contacto de ayuda actualizado",
  "promotion.updated": "Aviso de promociones actualizado",
  "masi.limit": "Cupo de Masi actualizado",
  "user.created": "Cuenta creada", "user.updated": "Cuenta actualizada", "user.status": "Estado actualizado",
  "user.password": "Contraseña restablecida", "user.deleted": "Cuenta eliminada",
  "resource.created": "Recurso creado", "resource.updated": "Recurso actualizado", "resource.deleted": "Recurso eliminado",
};

function availablePrompts() {
  return state.prompts;
}

function promptCategory(prompt) {
  return state.promptCategories[prompt.category] ?? "";
}

const promptGroups = {
  education: { label: "Educación", icon: "cap", codes: ["01", "02", "03", "04", "05"] },
  research: { label: "Investigación", icon: "flask", codes: ["06", "07", "08", "09", "19"] },
  images: { label: "Imágenes", icon: "image", codes: ["11", "13"] },
  slides: { label: "PowerPoint", icon: "board", codes: ["12"] },
  coding: { label: "Programación", icon: "code", codes: ["17", "18"] },
  business: { label: "Negocios", icon: "briefcase", codes: ["16"] },
  social: { label: "Redes sociales", icon: "megaphone", codes: ["14"] },
  documents: { label: "Documentos", icon: "file", codes: ["10", "15"] },
};

function promptCard(prompt) {
  const saved = state.savedPrompts.has(prompt.id);
  return `<article class="resource-card prompt-card"><div class="resource-meta"><span class="item-chip">${escapeHtml(promptCategory(prompt))}</span><button class="icon-button prompt-bookmark" type="button" data-action="save-prompt" data-id="${escapeHtml(prompt.id)}" aria-label="Guardar prompt ${escapeHtml(prompt.title)}" aria-pressed="${saved}">${icon("bookmark")}</button></div><h3>${escapeHtml(prompt.title)}</h3><p>${escapeHtml(prompt.description)}</p><div class="resource-card-bottom"><span>${escapeHtml(prompt.purpose)}</span><button class="button secondary" type="button" data-action="open-prompt" data-id="${escapeHtml(prompt.id)}">Personalizar<span class="sr-only">: ${escapeHtml(prompt.title)}</span></button></div></article>`;
}

function filteredPrompts() {
  const { query, group, category, purpose } = state.promptFilters;
  const codes = promptGroups[group]?.codes;
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  return availablePrompts().filter(prompt => {
    if ((codes && !codes.includes(prompt.category)) || (category && prompt.category !== category) || (purpose && prompt.purpose !== purpose)) return false;
    const text = normalize([prompt.title, prompt.description, promptCategory(prompt), prompt.purpose, prompt.id].join(" "));
    return terms.every(term => text.includes(term));
  });
}

function catalogOptions(items, selected, defaultLabel) {
  return `<option value="">${defaultLabel}</option>${items.map(([value, label]) => `<option value="${escapeHtml(value)}" ${value === selected ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}`;
}

function promptResultsMarkup() {
  const pageSize = 12;
  const prompts = filteredPrompts();
  const pages = Math.max(1, Math.ceil(prompts.length / pageSize));
  const page = Math.min(pages, Math.max(1, state.promptFilters.page));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, prompts.length);
  const count = prompts.length === 1 ? "1 prompt encontrado" : prompts.length ? `${start + 1}–${end} de ${prompts.length} prompts` : "No se encontraron prompts";
  return `<p class="prompt-count" id="prompt-count" role="status" tabindex="-1">${count}</p>
    ${prompts.length ? `<div class="resource-grid">${prompts.slice(start, end).map(promptCard).join("")}</div>` : '<div class="empty">Prueba con otras palabras o cambia los filtros.</div>'}
    ${pages > 1 ? `<nav class="prompt-pagination" aria-label="Páginas de prompts"><button type="button" class="button secondary" data-action="prompt-page" data-id="${page - 1}" ${page === 1 ? "disabled" : ""}>Anterior</button><span>Página ${page} de ${pages}</span><button type="button" class="button secondary" data-action="prompt-page" data-id="${page + 1}" ${page === pages ? "disabled" : ""}>Siguiente</button></nav>` : ""}`;
}

function refreshPromptResults() {
  const container = root.querySelector("#prompt-results");
  if (container) container.innerHTML = promptResultsMarkup();
  const featured = root.querySelector("#prompt-featured");
  if (featured) featured.hidden = hasPromptFilters();
  root.querySelectorAll("[data-action='prompt-group']").forEach(button => {
    const active = button.dataset.id === (state.promptFilters.group ?? "") && (button.dataset.id || !state.promptFilters.category);
    button.setAttribute("aria-pressed", Boolean(active));
  });
}

function hasPromptFilters() {
  const { query, group, category, purpose } = state.promptFilters;
  return Boolean(query.trim() || group || category || purpose);
}

function promptBankView() {
  const { query, group, category, purpose } = state.promptFilters;
  const categories = Object.entries(state.promptCategories);
  const purposes = [...new Set(availablePrompts().map(prompt => prompt.purpose))].sort((a, b) => a.localeCompare(b, "es"));
  const featured = ["MUL-011", "EDU-021", "MUL-005"].map(id => availablePrompts().find(prompt => prompt.id === id)).filter(Boolean);
  return `<div class="page-intro prompt-intro"><h1>Explora los prompts</h1><p>${state.user.plan === "lite" ? `Tu cuenta Lite incluye ${availablePrompts().length} prompts seleccionados.` : "Elige una categoría o busca una instrucción para personalizarla y usarla con IA."}</p>${state.user.plan === "lite" ? `<button class="button secondary" type="button" data-action="page" data-page="cuentas">Ver plan Completo</button>` : ""}</div>
    <div class="prompt-tools"><label class="workspace-search prompt-search">${icon("search")}<span class="sr-only">Buscar prompts</span><input id="prompt-search" type="search" placeholder="Buscar entre ${availablePrompts().length} prompts…" value="${escapeHtml(query)}"></label>
    <details class="prompt-more" ${category || purpose ? "open" : ""}><summary class="button secondary">${icon("filter")} Filtros</summary>
    <div class="prompt-filter-bar">
      <label class="field">Campo<select id="prompt-category">${catalogOptions(categories, category, "Todos los campos")}</select></label>
      <label class="field">Función<select id="prompt-purpose">${catalogOptions(purposes.map(value => [value, value]), purpose, "Todas las funciones")}</select></label>
      <button class="button secondary" type="button" data-action="reset-prompts">Limpiar filtros</button>
    </div></details></div>
    <div class="prompt-group-grid" role="group" aria-label="Explorar por categoría">${[...Object.entries(promptGroups), ["", { label: "Ver todos", icon: "grid" }]].map(([id, item]) => `<button class="prompt-group" type="button" data-action="prompt-group" data-id="${id}" data-tone="${id}" aria-pressed="${(group ?? "") === id && Boolean(id || !category)}">${icon(item.icon)}<span>${item.label}</span></button>`).join("")}</div>
    <section class="section-block" id="prompt-featured" ${hasPromptFilters() || !featured.length ? "hidden" : ""} aria-labelledby="featured-prompts-title"><h2 id="featured-prompts-title" class="portal-section-title">Prompts destacados</h2><div class="resource-grid">${featured.map(promptCard).join("")}</div></section>
    <section class="section-block" aria-labelledby="prompt-results-title"><h2 id="prompt-results-title" class="portal-section-title">Catálogo de prompts</h2><div id="prompt-results">${promptResultsMarkup()}</div></section>`;
}

function formatPrompt(prompt, values) {
  return prompt.template.replace(/\{(\d+)\}/g, (_, index) => values[index]?.trim() || `[${prompt.fields[index]}]`);
}

function openPrompt(prompt) {
  showDialog(prompt.title, `<p>${escapeHtml(prompt.description)}</p><form class="stack" id="prompt-fields" data-id="${escapeHtml(prompt.id)}">
    ${prompt.fields.map((label, index) => `<label class="field">${escapeHtml(label)}<textarea name="field-${index}" rows="2" maxlength="2000"></textarea></label>`).join("")}
    <label class="field">Prompt listo para copiar<textarea id="prompt-preview" rows="6" readonly>${escapeHtml(formatPrompt(prompt, []))}</textarea></label>
    <div class="dialog-actions"><button class="button primary" type="button" data-action="copy-prompt">${icon("copy")} Copiar prompt</button></div>
  </form>`);
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" }).format(date);
}

function userInitials(user) {
  return user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "U";
}

function filteredAdminUsers() {
  const { query, role, status, area } = state.userFilters;
  const term = normalize(query.trim());
  return state.users.filter(user => (!term || normalize(`${user.name} ${user.email}`).includes(term))
    && (!role || user.role === role)
    && (!status || (status === "active" ? user.active : !user.active))
    && (!area || (area === "general" ? user.role === "user" && !user.area : user.area === area)));
}

function activityList(items, compact = false) {
  if (!items.length) return '<div class="empty admin-empty"><div><h3>Sin actividad registrada</h3><p>Las acciones administrativas aparecerán aquí sin incluir contraseñas ni otros secretos.</p></div></div>';
  return `<ol class="activity-list${compact ? " compact" : ""}">${items.map(item => {
    const label = activityLabels[item.action] ?? "Actividad administrativa";
    const kind = item.action.startsWith("user.") ? "user" : item.action.startsWith("resource.") ? "resource" : "system";
    return `<li class="activity-item" data-kind="${kind}"><span class="activity-marker">${icon(kind === "user" ? "people" : kind === "resource" ? "library" : "activity")}</span><div class="activity-copy"><div class="activity-title"><strong>${escapeHtml(label)}</strong><time datetime="${escapeHtml(item.createdAt)}">${escapeHtml(formatDateTime(item.createdAt))}</time></div><p>${escapeHtml(item.detail)}</p><span>Por ${escapeHtml(item.actor)}</span></div></li>`;
  }).join("")}</ol>`;
}

function adminOverviewView() {
  const members = state.users.filter(user => user.role === "user");
  const active = members.filter(user => user.active).length;
  const suspended = members.length - active;
  const coverage = Object.entries(areas).map(([id, area]) => ({ ...area, id, count: members.filter(user => user.area === id).length }));
  const maxCoverage = Math.max(1, ...coverage.map(item => item.count));
  const recent = [...state.activity].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  return `<section class="admin-overview" aria-labelledby="overview-title">
    <h2 class="sr-only" id="overview-title">Resumen administrativo</h2>
    <div class="metric-grid">
      <article class="metric-card" data-tone="forest"><span class="metric-icon">${icon("library")}</span><div><strong>${state.resources.length}</strong><span>Recursos publicados</span></div></article>
      <article class="metric-card" data-tone="emerald"><span class="metric-icon">${icon("people")}</span><div><strong>${members.length}</strong><span>Personas usuarias</span></div></article>
      <article class="metric-card" data-tone="gold"><span class="metric-icon">${icon("shield")}</span><div><strong>${active}</strong><span>Cuentas activas</span></div></article>
      <article class="metric-card" data-tone="rose"><span class="metric-icon">${icon("pause")}</span><div><strong>${suspended}</strong><span>Cuentas suspendidas</span></div></article>
    </div>
    <div class="admin-panels"><section class="admin-panel"><div class="panel-head"><div><span class="eyebrow">Cobertura</span><h2>Usuarios por área</h2></div><button class="button quiet" type="button" data-action="admin-tab" data-id="users">Gestionar usuarios</button></div>
      <div class="coverage-list">${coverage.map(item => `<div class="coverage-row"><div><span>${escapeHtml(item.label)}</span><strong>${item.count}</strong></div><span class="coverage-track"><span style="--coverage:${Math.round(item.count / maxCoverage * 100)}%"></span></span></div>`).join("")}</div>
      <p class="panel-footnote">${members.filter(user => !user.area).length} cuenta(s) con perfil General.</p>
    </section>
    <section class="admin-panel"><div class="panel-head"><div><span class="eyebrow">Trazabilidad</span><h2>Actividad reciente</h2></div><button class="button quiet" type="button" data-action="admin-tab" data-id="activity">Ver historial</button></div>${activityList(recent, true)}</section></div>
  </section>`;
}

function adminResourcesView() {
  const rows = state.resources.map(resource => `<tr><td><strong>${escapeHtml(resource.title)}</strong><small class="cell-secondary">${escapeHtml(resource.description)}</small></td><td>${escapeHtml(areas[resource.area]?.label ?? "Sin área")}</td><td>${resourceLabel(resource)}</td><td><div class="row-actions"><button class="button quiet" type="button" data-action="edit-resource" data-id="${escapeHtml(resource.id)}">Editar</button><button class="button danger" type="button" data-action="delete-resource" data-id="${escapeHtml(resource.id)}">Eliminar</button></div></td></tr>`).join("");
  return `<section aria-labelledby="resources-admin-title"><div class="admin-section-head"><div><h2 id="resources-admin-title">Biblioteca académica</h2><p>Edita el contenido disponible para docencia, estudio e investigación.</p></div><button class="button primary" type="button" data-action="edit-resource">${icon("plus")}Nuevo recurso</button></div>
    <div class="table-wrap"><table><caption class="sr-only">Recursos académicos</caption><thead><tr><th scope="col">Recurso</th><th scope="col">Área</th><th scope="col">Tipo</th><th scope="col">Acciones</th></tr></thead><tbody>${rows || '<tr><td colspan="4">Sin recursos registrados.</td></tr>'}</tbody></table></div></section>`;
}

function userRowsMarkup() {
  const users = filteredAdminUsers();
  const rows = users.map(user => {
    const area = user.role === "admin" ? "—" : areas[user.area]?.label ?? "General";
    const actions = user.role === "admin" ? '<span class="protected-account">Cuenta protegida</span>' : `<div class="row-actions user-actions"><button class="button quiet status-action" type="button" data-action="edit-user" data-id="${escapeHtml(user.id)}" aria-label="Editar perfil de ${escapeHtml(user.name)}">${icon("edit")}Editar perfil</button><button class="icon-button" type="button" data-action="reset-password" data-id="${escapeHtml(user.id)}" aria-label="Restablecer contraseña de ${escapeHtml(user.name)}" title="Restablecer contraseña">${icon("key")}</button><button class="button quiet status-action" type="button" data-action="toggle-user" data-id="${escapeHtml(user.id)}">${icon(user.active ? "pause" : "play")}${user.active ? "Suspender" : "Reactivar"}</button><button class="button danger danger-icon status-action" type="button" data-action="delete-user" data-id="${escapeHtml(user.id)}" aria-label="Eliminar cuenta de ${escapeHtml(user.name)}">${icon("close")}Eliminar</button></div>`;
    return `<tr><td><div class="user-identity"><span class="mini-avatar">${escapeHtml(userInitials(user))}</span><span><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.email)}</small></span></div></td><td><span class="role-badge">${user.role === "admin" ? "Administrador" : user.plan === "lite" ? "Lite" : "Completo"}</span></td><td><span class="area-pill" data-area="${escapeHtml(user.area)}">${escapeHtml(area)}</span></td><td><span class="status-badge" data-status="${user.active ? "active" : "inactive"}">${user.active ? "Activa" : "Suspendida"}</span></td><td>${actions}</td></tr>`;
  }).join("");
  return `<div class="results-summary" aria-live="polite"><strong>${users.length}</strong> de ${state.users.length} cuenta(s)</div><div class="table-wrap users-table"><table><caption class="sr-only">Cuentas del portal</caption><thead><tr><th scope="col">Persona</th><th scope="col">Acceso</th><th scope="col">Enfoque</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead><tbody>${rows || '<tr><td colspan="5"><div class="table-empty">No hay cuentas que coincidan con estos filtros.</div></td></tr>'}</tbody></table></div>`;
}

function adminUsersView() {
  const selected = (value, current) => value === current ? "selected" : "";
  return `<section aria-labelledby="users-admin-title"><div class="admin-section-head"><div><h2 id="users-admin-title">Cuentas de usuario</h2><p>Crea cuentas y administra su plan, enfoque y estado.</p></div><button class="button primary" type="button" data-action="new-user">${icon("plus")}Crear cuenta</button></div>
    <div class="admin-filters"><label class="search admin-user-search">${icon("search")}<span class="sr-only">Buscar por nombre o correo</span><input id="user-search" type="search" placeholder="Buscar por nombre o correo" value="${escapeHtml(state.userFilters.query)}"></label>
      <label class="compact-field"><span>Rol</span><select id="user-role-filter"><option value="">Todos</option><option value="user" ${selected("user", state.userFilters.role)}>Usuarios</option><option value="admin" ${selected("admin", state.userFilters.role)}>Administradores</option></select></label>
      <label class="compact-field"><span>Estado</span><select id="user-status-filter"><option value="">Todos</option><option value="active" ${selected("active", state.userFilters.status)}>Activas</option><option value="inactive" ${selected("inactive", state.userFilters.status)}>Suspendidas</option></select></label>
      <label class="compact-field"><span>Enfoque</span><select id="user-area-filter"><option value="">Todos</option><option value="general" ${selected("general", state.userFilters.area)}>General</option>${Object.entries(areas).map(([id, area]) => `<option value="${id}" ${selected(id, state.userFilters.area)}>${escapeHtml(area.label)}</option>`).join("")}</select></label>
    </div><div id="user-results">${userRowsMarkup()}</div></section>`;
}

function adminActivityView() {
  const items = [...state.activity].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return `<section aria-labelledby="activity-admin-title"><div class="admin-section-head"><div><h2 id="activity-admin-title">Actividad administrativa</h2><p>Consulta cambios de acceso y contenido. El historial nunca muestra contraseñas.</p></div><button class="button secondary" type="button" data-action="refresh-activity">${icon("activity")}Actualizar</button></div>${activityList(items)}</section>`;
}

function contactButton() {
  const href = window.UNHIA_SUPPORT.whatsappLink(state.supportNumber);
  return href ? `<a class="button primary support-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${icon("chat")} Hablar por WhatsApp</a>`
    : '<p class="support-unavailable">El contacto por WhatsApp aún no está disponible.</p>';
}

function helpEntry({ question, answer }) {
  const input = `<div class="help-message help-question"><strong>Tú</strong><p>${escapeHtml(question)}</p></div>`;
  if (!answer) return `<div class="help-turn" data-uni-pending>${input}<div class="help-message" role="status">Masi está preparando su respuesta…</div></div>`;
  const action = { prompts: "Abrir Banco de prompts", biblioteca: "Ver guías", cuentas: "Abrir Cuentas de ChatGPT", guardados: "Ver Mis guardados", inicio: "Ir al inicio", avisos: "Ver avisos y promociones", entretenimiento: "Ver Entretenimiento", extras: "Ver Extras para estudiar" }[answer.page];
  return `<div class="help-turn">${input}
    <div class="help-message${answer.prompt || answer.generated ? " uni-answer" : ""}"><strong>Masi</strong><p>${escapeHtml(answer.text)}</p>${answer.prompt ? `<section class="uni-prompt" aria-label="Prompt generado"><div class="uni-prompt-head"><strong>Prompt listo para usar</strong><button class="button secondary" type="button" data-action="uni-copy">Copiar prompt</button></div><pre tabindex="0" aria-label="Texto del prompt">${escapeHtml(answer.prompt)}</pre></section>` : ""}${action ? `<button class="button secondary" type="button" data-action="page" data-page="${escapeHtml(answer.page)}">${action}</button>` : ""}${answer.contact ? contactButton() : ""}${answer.retry ? `<button class="button secondary" type="button" data-uni-submit data-action="uni-retry" data-id="${answer.retry}">Reintentar</button>` : ""}</div></div>`;
}

function masiControl() {
  if (state.page === "ayuda") return "";
  const open = state.masiOpen;
  return `<div class="masi-control${open ? " is-open" : ""}">
    <button class="masi-launcher" type="button" data-action="masi-toggle" aria-label="${open ? "Cerrar Masi" : "Abrir Masi"}" aria-expanded="${open}" ${open ? 'aria-controls="masi-drawer"' : ""}>${window.UNHIA_MASI.avatar}<span>Masi</span></button>
  </div>`;
}

function masiDrawer() {
  if (!state.masiOpen || state.page === "ayuda") return "";
  return `<section class="masi-drawer" id="masi-drawer" aria-label="Conversación con Masi">
    <div class="masi-drawer-top"><button class="button quiet" type="button" data-action="page" data-page="ayuda">Abrir asistente completo</button>
    <button class="icon-button" type="button" data-action="masi-close" aria-label="Cerrar Masi">${icon("close")}</button></div>
    ${helpChat()}
  </section>`;
}

function helpView() {
  return `<div class="page-intro uni-intro"><h1>Asistente Masi</h1><p>${state.user.plan === "lite" ? "En Lite, Masi te guía con plantillas y ayuda sobre UNHIA. El plan Completo incluye respuestas con IA." : "Crea prompts, resuelve dudas y encuentra lo que necesitas en UNHIA."}</p>${state.user.plan === "lite" ? `<button class="button secondary" type="button" data-action="page" data-page="cuentas">Ver plan Completo</button>` : ""}</div>
    <div class="help-grid">${helpChat()}
    <aside class="uni-side">${state.masiBalance ? `<section class="help-panel help-contact" id="masi-balance" aria-live="polite">${masiBalanceMarkup()}</section>` : ""}<section class="help-panel help-contact"><h2>Cuentas y novedades</h2><div class="uni-faq">${uniInfo.map(([label, art], index) => `<button type="button" class="uni-starter" data-uni-submit data-action="uni-info" data-id="${index}">${icon(art)}<span>${label}</span></button>`).join("")}</div></section><section class="help-panel help-contact"><h2>Hablar con un asesor</h2><p>Si tu consulta requiere atención personal, continúa por WhatsApp.</p>${contactButton()}</section></aside></div>`;
}

function helpChat() {
  return `<section class="help-panel" aria-label="Chat con Masi">
      <header class="uni-header"><span class="uni-avatar" aria-hidden="true"><span class="uni-antenna"></span><span class="uni-face"><i></i><i></i><b></b></span><span class="uni-book"></span></span><div><h2>Masi</h2><p>${state.uniAI ? "Asistente con IA" : "Modo guiado · Asistente de UNHIA"}</p></div>${state.uniAI ? '<button class="button secondary uni-reset" type="button" data-uni-submit data-action="uni-new-chat">Nueva conversación</button>' : ""}<div class="uni-tools" ${inPromptMode() ? "" : "hidden"}><button class="button secondary" type="button" data-uni-submit data-action="uni-start">Nuevo prompt</button><button class="button secondary" type="button" data-uni-submit data-action="uni-stop">Salir del creador</button></div></header>
      <div id="help-log" class="help-log" role="log" aria-label="Conversación">
        <div class="help-message"><strong>Masi</strong><p>${state.uniAI ? "¡Hola! Hazme una pregunta o cuéntame qué prompt quieres construir." : "¡Hola! Cuéntame, ¿qué vamos a crear hoy?"}</p></div>${state.helpMessages.map(helpEntry).join("")}${state.uniPending ? helpEntry(state.uniPending) : ""}</div>
      <div class="uni-starters" data-uni-starters ${hideUniStarters() ? "hidden" : ""} role="group" aria-label="Ideas para empezar">${uniStarters.map(([label, art], index) => `<button class="uni-starter" type="button" data-uni-submit data-action="uni-suggestion" data-id="${index}">${icon(art)}<span>${label}</span></button>`).join("")}</div>
      <form id="help-form" class="help-form"><label class="field">Tu mensaje<textarea name="question" rows="2" maxlength="6000" placeholder="Cuéntale a Masi qué necesitas…" required></textarea></label><button class="button primary" type="submit" data-uni-submit ${state.uniPending ? "disabled" : ""}>Enviar</button></form>
      ${state.uniAI ? `<p class="uni-data-note">Para responder, Masi envía tus mensajes a uno de los proveedores habilitados (${escapeHtml(state.uniProviders.map(name => ({ openai: "OpenAI", gemini: "Google Gemini", openrouter: "OpenRouter", freellmapi: "FreeLLMAPI" }[name] ?? name)).join(", "))}). Evita incluir datos personales sensibles.</p>` : ""}
    </section>`;
}

function tokenCount(tokens) { return Number(tokens).toLocaleString("es-PE"); }

function masiBalanceMarkup() {
  const { available, limit } = state.masiBalance;
  return `<h2>Créditos de Masi</h2><p><strong>${tokenCount(available)}</strong> de ${tokenCount(limit)} tokens disponibles este mes.</p>${state.uniAI ? "" : '<p>Tu cupo está asignado. La IA está pendiente de activación.</p>'}`;
}

const uniStarters = [
  ["Crear una imagen", "image", "Arma un prompt para crear una imagen"],
  ["Crear diapositivas", "board", "Arma un prompt para crear una presentación"],
  ["Investigar", "flask", "Arma un prompt para una investigación"],
  ["Preparar un examen", "cap", "Arma un prompt para preparar un examen"],
  ["Programar", "code", "Arma un prompt para crear un programa"],
  ["Crear un prompt", "sparkle", "Quiero crear un prompt"],
];

const uniInfo = [
  ["Tipos de cuentas", "key", "¿Qué tipos de cuentas de ChatGPT puedo solicitar?"],
  ["Renovar mi cuenta", "clock", "¿Cómo renuevo mi cuenta de ChatGPT?"],
  ["Ver promociones", "bell", "¿Hay promociones vigentes?"],
];

function inPromptMode() {
  return state.uniAI ? state.uniMode === "prompt" : Boolean(state.uniDraft);
}

function hideUniStarters() {
  return state.uniAI ? inPromptMode() : Boolean(state.uniDraft?.goal || state.uniDraft?.hint);
}

function syncUniControls() {
  const tools = root.querySelector(".uni-tools");
  if (tools) tools.hidden = !inPromptMode();
  const starters = root.querySelector("[data-uni-starters]");
  if (starters) starters.hidden = hideUniStarters();
  if (state.uniAI) root.querySelectorAll("[data-uni-submit]").forEach(button => { button.disabled = Boolean(state.uniPending); });
}

function appendHelpEntry(entry) {
  const log = root.querySelector("#help-log");
  state.helpMessages.push(entry);
  if (state.helpMessages.length > 12) {
    state.helpMessages.shift();
    log?.querySelector(".help-turn")?.remove();
  }
  log?.insertAdjacentHTML("beforeend", helpEntry(entry));
  if (log) log.scrollTop = log.scrollHeight;
}

async function askUniModel(question, options, log) {
  if (options.reset) state.uniHistory = [];
  const mode = options.mode ?? state.uniMode;
  const messages = [...state.uniHistory, { role: "user", content: question }].slice(-9);
  while (messages.reduce((size, message) => size + message.content.length, 0) > 18_000) messages.splice(0, 2);
  const pending = { question };
  state.uniMode = mode;
  state.uniPending = pending;
  log.insertAdjacentHTML("beforeend", helpEntry(pending));
  log.scrollTop = log.scrollHeight;
  syncUniControls();
  let answer;
  try {
    const result = await api("uni", "POST", { mode, messages });
    if (state.uniPending !== pending || !state.user) return;
    ({ answer } = result);
    if (result.balance) {
      state.masiBalance = result.balance;
      const panel = root.querySelector("#masi-balance");
      if (panel) panel.innerHTML = masiBalanceMarkup();
    }
    answer.generated = true;
  } catch (error) {
    answer = { text: error.message || "Masi no pudo responder. Vuelve a intentarlo.", retry: mode };
  }
  if (state.uniPending !== pending || !state.user) return;
  if (!answer.retry && !answer.incomplete) {
    const content = [answer.text, answer.prompt].filter(Boolean).join("\n\n").slice(0, 11_000);
    state.uniHistory = [...messages, { role: "assistant", content }].slice(-8);
  }
  state.uniPending = null;
  root.querySelector("[data-uni-pending]")?.remove();
  appendHelpEntry({ question, answer });
  syncUniControls();
}

function askHelp(value, options = {}) {
  const question = value.trim().slice(0, 6000);
  if (!question || !state.user || state.uniPending) return;
  const log = root.querySelector("#help-log");
  if (!log) return;
  const previousTopic = state.helpMessages.findLast(entry => entry.answer.topic)?.answer.topic;
  const support = window.UNHIA_SUPPORT.reply(question, personalArea(), previousTopic);
  if (support.topic === "promotions" && state.promotion) support.text = state.promotion;
  if (support.topic === "services") {
    appendHelpEntry({ question, answer: support });
    return;
  }
  if (state.uniAI) {
    if (!options.portal) return askUniModel(question, options, log);
    appendHelpEntry({ question, answer: support });
    return;
  }
  const creative = window.UNHIA_UNI.generate(question, state.uniDraft, support.topic);
  if (creative) {
    state.uniDraft = creative.draft;
    syncUniControls();
  }
  appendHelpEntry({ question, answer: creative?.answer ?? support });
}

function supportAdminView() {
  return `<section class="help-panel help-settings" aria-labelledby="support-settings-title"><h2 id="support-settings-title">Contacto del asesor</h2><p>El número aparecerá como botón de contacto en el asistente. Déjalo vacío para desactivar ese botón.</p>
    <form class="stack" id="support-form"><label class="field">WhatsApp con código de país<input name="whatsapp" type="tel" maxlength="40" value="${escapeHtml(state.supportNumber)}" placeholder="Ejemplo: +51 seguido de 9 dígitos"></label><p class="form-error" role="alert" hidden></p><button class="button primary" type="submit">Guardar contacto</button></form></section>
    <section class="help-panel help-settings section-block" aria-labelledby="promotion-settings-title"><h2 id="promotion-settings-title">Promoción publicada</h2><p>El aviso aparecerá en el portal y Masi podrá compartirlo. Deja el texto vacío para retirarlo.</p><form class="stack" id="promotion-form"><label class="field">Texto del aviso<textarea name="promotion" rows="4" maxlength="500">${escapeHtml(state.promotion)}</textarea></label><p class="form-error" role="alert" hidden></p><button class="button primary" type="submit">Guardar aviso</button></form></section>`;
}

const services = window.UNHIA_SERVICES;
const servicePages = { entretenimiento: "Entretenimiento", extras: "Extras para estudiar" };
const serviceKind = id => `service_${id}`;
const serviceFor = kind => kind.startsWith("service_") && Object.hasOwn(services, kind.slice(8)) ? services[kind.slice(8)] : null;

const requestKinds = {
  subscription: { label: "Suscripción UNHIA Completo", description: "Accede a todo el banco de prompts y a las respuestas de Masi con IA.", action: "Solicitar suscripción" },
  new: { label: "Cuenta nueva", description: "Pide orientación para crear y configurar tu cuenta de ChatGPT.", action: "Pedir cuenta nueva" },
  renewal: { label: "Renovación", description: "Pide ayuda para renovar la suscripción de tu cuenta de ChatGPT.", action: "Solicitar renovación" },
  personal: { label: "Uso personal", description: "Solicita una cuenta individual de ChatGPT, de uso exclusivo para ti.", action: "Solicitar cuenta personal" },
  ...Object.fromEntries(Object.entries(services).map(([id, service]) => [serviceKind(id), { label: service.name }])),
};
const requestStatuses = { pending: "Pendiente", reviewing: "En revisión", closed: "Cerrada", activated: "Activada" };
const requestIsOpen = item => item.status === "pending" || item.status === "reviewing";

function serviceView(page) {
  const requests = state.accountRequests ?? [];
  const group = Object.entries(services).filter(([, service]) => service.section === page);
  const history = requests.filter(item => serviceFor(item.kind)?.section === page);
  return `<div class="page-intro"><h1>${servicePages[page]}</h1><p>Solicita información sobre disponibilidad y precio al equipo de UNHIA.</p></div>
    <div class="service-help"><button class="button secondary" type="button" data-action="masi-service">${icon("robot")} Preguntar a Masi</button>${contactButton()}</div>
    <div class="service-grid">${group.map(([id, service]) => {
      const kind = serviceKind(id);
      const open = history.find(item => item.kind === kind && requestIsOpen(item));
      return `<article class="service-card"><div class="service-brand"><img src="./brand/${service.logo}.svg" alt="" width="100" height="64" loading="lazy" decoding="async"></div>
        <h2>${escapeHtml(service.name)}</h2><p>${escapeHtml(service.description)}</p>
        ${open ? `<button class="button secondary" type="button" data-action="service-chat" data-id="${escapeHtml(open.id)}">Ver conversación</button>`
          : `<button class="button primary" type="button" data-action="new-request" data-id="${kind}">Solicitar servicio<span class="sr-only"> ${escapeHtml(service.name)}</span></button>`}</article>`;
    }).join("")}</div>
    <section class="section-block" aria-label="Mis solicitudes de servicios"><div class="section-head"><h2>Mis solicitudes</h2><button class="button secondary" type="button" data-action="refresh-requests">Actualizar</button></div>${state.accountRequests === null ? '<p>No se pudieron cargar las solicitudes.</p>' : requestCards(history, false)}</section>`;
}

function requestCards(items, forAdmin) {
  if (!items.length) return `<div class="empty">${forAdmin ? "Todavía no hay solicitudes." : "Todavía no has enviado solicitudes."}</div>`;
  return `<div class="request-list">${items.map(item => `<article class="help-panel request-item"><div class="admin-section-head"><div><h3>${escapeHtml(requestKinds[item.kind]?.label ?? "Solicitud de ChatGPT")} <span class="request-reference">#${escapeHtml(item.id)}</span></h3><p>${forAdmin ? `${escapeHtml(item.userName)} · ${escapeHtml(item.userEmail)} · ` : ""}${escapeHtml(formatDateTime(item.createdAt))}</p></div><span class="status-badge request-status" data-request-status="${escapeHtml(item.status)}">${escapeHtml(requestStatuses[item.status])}</span></div>
    ${item.note ? `<p class="request-text"><strong>Comentario:</strong> ${escapeHtml(item.note)}</p>` : ""}${item.reply ? `<p class="request-text"><strong>Respuesta de UNHIA:</strong> ${escapeHtml(item.reply)}</p>` : ""}
    ${serviceFor(item.kind) ? `<button class="button secondary" type="button" data-action="service-chat" data-id="${escapeHtml(item.id)}">Conversación<span class="sr-only"> #${escapeHtml(item.id)}</span></button>` : ""}
    ${forAdmin && requestIsOpen(item) ? `<button class="button secondary" type="button" data-action="review-request" data-id="${escapeHtml(item.id)}">Atender solicitud<span class="sr-only"> #${escapeHtml(item.id)}</span></button>` : ""}</article>`).join("")}</div>`;
}

function requestsView(forAdmin = false) {
  const items = (state.accountRequests ?? []).filter(item => forAdmin || (item.userId === state.user.id && !serviceFor(item.kind)));
  const unavailable = state.accountRequests === null;
  return `${forAdmin ? '<div class="admin-section-head"><div><h2>Solicitudes de cuentas y servicios</h2><p>Atiende pedidos de cuentas y servicios. Activa el plan Completo cuando confirmes el pago de la suscripción.</p></div></div>' : `<div class="page-intro"><h1>Planes y cuentas</h1><p>Consulta tu plan de UNHIA y solicita servicios de ChatGPT.</p></div>
    <section class="help-panel account-plan"><h2>Tu plan UNHIA: ${state.user.plan === "lite" ? "Lite" : "Completo"}</h2>
      ${state.user.plan === "lite" ? `<p>Tu cuenta gratuita incluye Masi en modo guiado y ${availablePrompts().length} prompts seleccionados. Con el plan Completo puedes usar Masi con IA y todo el banco.</p>
      <p>Envía la solicitud y coordina el precio y el pago con UNHIA por WhatsApp. El administrador activa el plan en tu misma cuenta cuando confirme el pago.</p>
      <div class="account-plan-actions"><button class="button primary" type="button" data-action="new-request" data-id="subscription" ${unavailable || items.some(item => item.kind === "subscription" && requestIsOpen(item)) ? "disabled" : ""}>${items.some(item => item.kind === "subscription" && requestIsOpen(item)) ? "Solicitud en curso" : "Solicitar suscripción"}</button>${contactButton()}</div>` : "<p>Tienes acceso a todo el banco de prompts y a Masi con IA, según el cupo de tu cuenta.</p>"}</section>
    <h2>Cuentas de ChatGPT</h2><div class="request-options">${Object.entries(requestKinds).filter(([kind]) => kind !== "subscription" && !serviceFor(kind)).map(([kind, { label, description, action }]) => {
      const open = items.some(item => item.kind === kind && requestIsOpen(item));
      return `<article class="help-panel"><h2>${label}</h2><p>${description}</p><button class="button primary" type="button" data-action="new-request" data-id="${kind}" ${open || unavailable ? "disabled" : ""}>${open ? "Solicitud en curso" : action}</button></article>`;
    }).join("")}</div>
    <p class="notice">Aquí registras el pedido para revisión. La solicitud no genera cobros ni cambia tu suscripción automáticamente.</p>`}
    <section class="section-block" aria-label="Historial de solicitudes"><div class="section-head"><h2>${forAdmin ? "Bandeja de solicitudes" : "Mis solicitudes"}</h2><button class="button secondary" type="button" data-action="refresh-requests">Actualizar</button></div>${unavailable ? '<div class="empty">No se pudieron cargar las solicitudes. Pulsa Actualizar para volver a intentarlo.</div>' : requestCards(items, forAdmin)}</section>`;
}

function requestEditor(kind, item = null) {
  showDialog(item ? `Atender solicitud #${item.id}` : requestKinds[kind].label, `<form class="stack" id="${item ? "review-request-form" : "account-request-form"}" data-id="${escapeHtml(item?.id ?? kind)}">
    ${item ? `<label class="field">Estado<select name="status"><option value="reviewing">En revisión</option><option value="closed">Cerrada</option>${kind === "subscription" && item.userActive ? `<option value="activated">Confirmar pago y activar Completo</option>` : ""}</select></label>${kind === "subscription" ? "<p>Activa el plan solo después de confirmar el pago con el usuario.</p>" : ""}<label class="field">Respuesta al usuario<textarea name="text" rows="4" maxlength="400">${escapeHtml(item.reply)}</textarea></label>` : '<label class="field">Comentario (opcional)<textarea name="text" rows="4" maxlength="400" placeholder="Cuéntanos qué necesitas."></textarea></label>'}
    <p>${!item && serviceFor(kind) ? "La solicitud llega a Administración. Puedes leer y responder mensajes desde Mis solicitudes." : "Evita incluir contraseñas, códigos de acceso o datos de pago."}</p><p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">${item ? "Guardar respuesta" : "Enviar solicitud"}</button></div></form>`);
}

function serviceMessageMarkup(message) {
  return `<article class="help-message"><strong>${message.sender === "admin" ? "Administración" : "Solicitante"}</strong><p>${escapeHtml(message.text)}</p><small>${escapeHtml(formatDateTime(message.createdAt))}</small></article>`;
}

async function serviceConversation(item) {
  const viewer = state.user;
  const conversation = state.server
    ? await api(`account-requests/${encodeURIComponent(item.id)}/messages`)
    : { messages: readStorage("sessionStorage", `service-chat:${item.id}`, []), status: item.status };
  if (state.user !== viewer) return;
  const name = serviceFor(item.kind).name;
  const messages = [
    ...(item.note ? [{ sender: "user", text: item.note, createdAt: item.createdAt }] : []),
    ...conversation.messages,
  ];
  showDialog(`Conversación sobre ${name}`, `<button class="button secondary" type="button" data-action="service-chat" data-id="${escapeHtml(item.id)}">Actualizar conversación</button>
    <div class="service-messages" aria-label="Mensajes" aria-live="polite">${messages.length
      ? messages.map(serviceMessageMarkup).join("")
      : '<p data-empty-messages>Aún no hay mensajes.</p>'}</div>
    ${conversation.status === "closed" ? "<p>La solicitud está cerrada.</p>" : `<form id="service-message-form" class="stack" data-id="${escapeHtml(item.id)}"><label class="field">Mensaje<textarea name="text" rows="3" maxlength="400" required></textarea></label><p class="form-error" role="alert" hidden></p><button class="button primary" type="submit">Enviar mensaje</button></form>`}`);
  const log = dialog.querySelector(".service-messages");
  log.scrollTop = log.scrollHeight;
}

async function sendServiceMessage(form) {
  const id = form.dataset.id;
  const item = state.accountRequests?.find(request => request.id === id);
  if (!item || !serviceFor(item.kind)) return;
  const text = String(new FormData(form).get("text")).trim();
  if (!text) throw new Error("Escribe un mensaje.");
  let message;
  if (state.server) {
    ({ message } = await api(`account-requests/${encodeURIComponent(id)}/messages`, "POST", { text }));
  } else {
    const key = `service-chat:${id}`;
    const messages = readStorage("sessionStorage", key, []);
    message = { sender: state.user.role, text, createdAt: new Date().toISOString() };
    writeStorage("sessionStorage", key, [...messages, message]);
  }
  if (!dialog.open || !form.isConnected) return;
  const log = dialog.querySelector(".service-messages");
  log.querySelector("[data-empty-messages]")?.remove();
  log.insertAdjacentHTML("beforeend", serviceMessageMarkup(message));
  log.scrollTop = log.scrollHeight;
  form.reset();
  form.elements.namedItem("text").focus();
  notify("Mensaje enviado.");
}

async function getAccountRequests() {
  return state.server ? (await api("account-requests")).requests : readStorage("sessionStorage", "cuentas-requests-demo", []);
}

async function submitAccountRequest(form) {
  const data = new FormData(form);
  const text = String(data.get("text") ?? "").trim();
  const id = form.dataset.id;
  const review = form.id === "review-request-form";
  const account = state.user;
  if (!account || (review && account.role !== "admin")) return;
  let saved;
  if (state.server) {
    saved = review
      ? (await api(`account-requests/${encodeURIComponent(id)}`, "PATCH", { status: data.get("status"), reply: text })).request
      : (await api("account-requests", "POST", { kind: id, note: text })).request;
  } else {
    const list = await getAccountRequests();
    const existing = list.find(item => item.id === id);
    if (review && (!existing || !requestIsOpen(existing))) throw new Error("Esta solicitud ya está cerrada.");
    if (!review && list.some(item => item.userId === account.id && item.kind === id && requestIsOpen(item))) throw new Error("Ya tienes una solicitud de este tipo sin resolver.");
    const now = new Date().toISOString();
    saved = review ? { ...existing, status: data.get("status"), reply: text, updatedAt: now }
      : { id: String(list.length + 1), userId: account.id, userName: account.name, userEmail: account.email, kind: id, note: text, reply: "", status: "pending", createdAt: now, updatedAt: now };
    writeStorage("sessionStorage", "cuentas-requests-demo", [saved, ...list.filter(item => item.id !== saved.id)]);
  }
  if (state.user !== account) return;
  state.accountRequests = [saved, ...(state.accountRequests ?? []).filter(item => item.id !== saved.id)];
  if (saved.status === "activated") {
    state.users = state.users.map(user => user.id === saved.userId ? { ...user, plan: "full" } : user);
  }
  dialog.close();
  renderApp();
  notify(saved.status === "activated" ? "Plan Completo activado." : review ? "Solicitud actualizada." : "Solicitud enviada.");
}

function adminView() {
  const allowedTabs = ["overview", "resources", "users", "requests", "credits", "activity", "support"];
  if (!allowedTabs.includes(state.adminTab)) state.adminTab = "overview";
  const tabs = [["overview", "Resumen"], ["resources", "Recursos"], ["users", "Usuarios"], ["requests", "Solicitudes"], ["credits", "Créditos de Masi"], ["activity", "Actividad"], ["support", "Contacto y avisos"]];
  const content = state.adminTab === "overview" ? adminOverviewView()
    : state.adminTab === "resources" ? adminResourcesView()
      : state.adminTab === "users" ? adminUsersView() : state.adminTab === "support" ? supportAdminView() : state.adminTab === "requests" ? requestsView(true) : state.adminTab === "credits" ? masiCreditsView() : adminActivityView();
  const demoNotice = isDemoMode() ? `<div class="notice demo-notice">${icon("shield")}<div><strong>Panel de demostración</strong><p>${state.server ? "Este entorno usa datos ficticios y no debe emplearse para cuentas reales." : "Los cambios se guardan solo durante esta sesión del navegador y no crean cuentas reales."}</p></div></div>` : "";
  return `<div class="page-intro admin-intro"><div><span class="eyebrow">Control del portal</span><h1>Administración</h1><p>Gestiona la biblioteca, las personas usuarias y el historial de cambios.</p></div></div>${demoNotice}
    <div class="admin-tabs-bar"><div class="tabs" role="tablist" aria-label="Secciones administrativas">${tabs.map(([id, label]) => `<button type="button" class="tab" role="tab" data-action="admin-tab" data-id="${id}" aria-selected="${state.adminTab === id}" aria-pressed="${state.adminTab === id}">${label}</button>`).join("")}</div></div>${content}`;
}

function masiCreditsView() {
  if (!state.server) return '<p class="notice">La administración de créditos está disponible en el portal con cuentas reales.</p>';
  const data = state.masiAdmin;
  if (!data) return '<section class="admin-panel"><h2>Créditos de Masi</h2><button type="button" class="button secondary" data-action="refresh-masi">Cargar cupos</button></section>';
  const { portal, accounts } = data;
  return `<section class="admin-panel"><div class="panel-head"><div><h2>Cupo general</h2><p>${tokenCount(portal.used)} tokens consumidos de ${tokenCount(portal.limit)} este mes. Los cupos se renuevan el primer día del mes en horario UTC.</p></div><button class="button secondary" type="button" data-action="edit-masi-limit" data-id="portal">Editar cupo general</button></div></section>
    <section class="section-block admin-panel"><div class="panel-head"><h2>Cupos por cuenta</h2><button type="button" class="button secondary" data-action="refresh-masi">Actualizar</button></div><div class="table-wrap"><table><caption class="sr-only">Cupos de Masi en tokens</caption><thead><tr><th scope="col">Cuenta</th><th scope="col">Cupo mensual</th><th scope="col">Consumo</th><th scope="col">Disponible</th><th scope="col">Acciones</th></tr></thead><tbody>${accounts.map(account => `<tr><th scope="row">${escapeHtml(account.name)}<br><small>${escapeHtml(account.email)}</small></th><td>${tokenCount(account.limit)}</td><td>${tokenCount(account.used)}</td><td>${tokenCount(account.available)}</td><td><button type="button" class="button secondary" data-action="edit-masi-limit" data-id="${escapeHtml(account.id)}">Editar<span class="sr-only"> cupo de ${escapeHtml(account.name)}</span></button></td></tr>`).join("")}</tbody></table></div></section>`;
}

async function refreshMasiCredits() {
  if (!state.server || state.user?.role !== "admin") return;
  const who = state.user;
  const data = await api("masi-credits");
  if (state.user === who) state.masiAdmin = data;
}

function showMasiLimitEditor(id) {
  const item = id === "portal" ? state.masiAdmin?.portal : state.masiAdmin?.accounts.find(account => account.id === id);
  if (!item) return;
  showDialog(id === "portal" ? "Editar cupo general" : `Editar cupo de ${item.name}`, `<form id="masi-limit-form" class="stack" data-id="${escapeHtml(id)}"><label class="field">Cupo mensual en tokens<input type="number" name="limit" min="0" max="100000000" step="1" required value="${item.limit}"></label><p>El consumo de este mes se mantiene al ajustar el cupo.</p><p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">Guardar cupo</button></div></form>`);
}

function renderApp() {
  if (!state.user) return loginView();
  const isAdmin = state.user.role === "admin";
  const demo = !state.server || state.demoServer;
  const area = personalArea();
  const titles = { inicio: "Inicio", biblioteca: areas[state.area || area]?.label ?? "Biblioteca", prompts: "Banco de prompts", cuentas: "Planes y cuentas", ayuda: "Asistente Masi", guardados: "Mis guardados", avisos: "Avisos y promociones", admin: "Administración", ...servicePages };
  const initials = state.user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const view = state.page === "inicio" ? homeView() : state.page === "admin" ? adminView() : state.page === "prompts" ? promptBankView() : state.page === "cuentas" ? requestsView() : state.page === "ayuda" ? helpView() : state.page === "avisos" ? announcementsView() : Object.hasOwn(servicePages, state.page) ? serviceView(state.page) : libraryView();
  root.innerHTML = `<div class="shell"><aside class="sidebar">${brand()}
    <nav class="nav" aria-label="Navegación principal"><span class="nav-label">Tu espacio</span>${pageButton("Inicio", "inicio", "home")}${pageButton("Banco de prompts", "prompts", "sparkle")}${pageButton("Asistente Masi", "ayuda", "robot")}${area ? "" : pageButton("Biblioteca", "biblioteca", "library")}${pageButton("Mis guardados", "guardados", "bookmark")}${pageButton("Planes y cuentas", "cuentas", "key")}${pageButton("Avisos y promociones", "avisos", "bell")}
    ${pageButton("Entretenimiento", "entretenimiento", "board")}${pageButton("Extras para estudiar", "extras", "cap")}
    <span class="nav-label">${area ? "Mi área" : "Áreas de trabajo"}</span>${visibleAreas().map(([id, item]) => pageButton(item.label, "biblioteca", item.icon, id)).join("")}${isAdmin ? `<span class="nav-label">Gestión</span>${pageButton("Administración", "admin", "shield")}` : ""}</nav>
    <details class="portal-mobile-menu"><summary class="button secondary">${icon("menu")} Menú</summary><nav aria-label="Más secciones">${pageButton("Entretenimiento", "entretenimiento", "board")}${pageButton("Extras para estudiar", "extras", "cap")}${area ? "" : pageButton("Biblioteca", "biblioteca", "library")}${pageButton("Mis guardados", "guardados", "bookmark")}${pageButton("Avisos y promociones", "avisos", "bell")}${visibleAreas().map(([id, item]) => pageButton(item.label, "biblioteca", item.icon, id)).join("")}${isAdmin ? pageButton("Administración", "admin", "shield") : ""}<a class="nav-link" href="./index.html">${icon("globe")} Volver a la portada</a></nav></details>
    <div class="sidebar-bottom"><a class="nav-link portal-home-link" href="./index.html">${icon("globe")}<span>Volver a la portada</span></a><div class="side-note">${icon("sparkle")}<div><strong>IA al alcance de todos</strong><span>Recursos para la comunidad académica.</span></div></div></div></aside>
    <nav class="portal-mobile-nav" aria-label="Navegación rápida">${pageButton("Inicio", "inicio", "home")}${pageButton("Prompts", "prompts", "sparkle")}${pageButton("Masi", "ayuda", "robot")}${pageButton("Cuentas", "cuentas", "key")}</nav><div class="workspace"><header class="topbar"><div class="topbar-title"><span>Mi espacio</span><span aria-hidden="true">/</span><strong>${titles[state.page]}</strong></div><div class="top-actions">${demo ? '<span class="preview-badge">Modo demo</span>' : ""}
        ${masiControl()}<button type="button" class="icon-button top-search" data-action="search" aria-label="Buscar en la biblioteca" title="Buscar en la biblioteca">${icon("search")}</button>
        <details class="profile-menu"><summary class="profile-button" aria-label="Menú de cuenta"><span class="avatar">${escapeHtml(initials)}</span><span class="profile-name"><strong>${escapeHtml(state.user.name)}</strong><small>${isAdmin ? "Administrador" : state.user.plan === "lite" ? "Plan Lite" : "Plan Completo"}</small></span>${icon("chevron")}</summary><div class="menu-panel"><button class="button quiet" type="button" data-action="logout">${icon("exit")}${demo ? "Cambiar cuenta" : "Cerrar sesión"}</button></div></details>
      </div></header><main id="main-content" tabindex="-1" class="main-content">${masiDrawer()}${view}<footer class="portal-footer"><strong>UNHIA</strong><span>Espacio académico</span></footer></main></div></div>`;
  if (state.page === "ayuda" || state.masiOpen) {
    syncUniControls();
    const log = root.querySelector("#help-log");
    if (log) log.scrollTop = log.scrollHeight;
  }
}

let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function showDialog(title, inner, caption = "") {
  dialog.innerHTML = `<div class="dialog-body"><div class="dialog-head"><div>${caption}<h2 id="dialog-title">${escapeHtml(title)}</h2></div><button type="button" class="icon-button" data-action="close-dialog" aria-label="Cerrar">${icon("close")}</button></div>${inner}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("[data-action=close-dialog]")?.focus({ preventScroll: true });
}

function guideView(resource) {
  showDialog(resource.title, `<p>${escapeHtml(resource.description)}</p><h3>Cómo usar la guía</h3><ol class="guide-steps">${resource.steps.map(step => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
    <h3>Plantilla para adaptar</h3><pre class="template" tabindex="0">${escapeHtml(resource.template)}</pre>
    <div class="dialog-actions"><button class="button secondary" type="button" data-action="download" data-id="${escapeHtml(resource.id)}">${icon("download")}Descargar</button><button class="button primary" type="button" data-action="copy" data-id="${escapeHtml(resource.id)}">${icon("copy")}Copiar plantilla</button></div>`, resourceLabel(resource));
}

function resourceEditor(resource) {
  showDialog(resource ? "Editar recurso" : "Nuevo recurso", `<form id="resource-form" class="stack" data-id="${escapeHtml(resource?.id ?? "")}">
    <label class="field">Título<input name="title" required maxlength="100" value="${escapeHtml(resource?.title)}"></label>
    <label class="field">Área<select name="area">${Object.entries(areas).map(([id, area]) => `<option value="${id}" ${resource?.area === id ? "selected" : ""}>${area.label}</option>`).join("")}</select></label>
    <label class="field">Tipo de recurso<input name="type" placeholder="Ej. Rúbrica" required maxlength="40" value="${escapeHtml(resource?.type)}"></label>
    <label class="field">Descripción<textarea name="description" rows="2" required maxlength="350">${escapeHtml(resource?.description)}</textarea></label>
    <label class="field">Pasos de la guía, uno por línea<textarea name="steps" rows="4" required maxlength="4500">${escapeHtml(resource?.steps.join("\n"))}</textarea></label>
    <label class="field">Plantilla<textarea name="template" rows="6" required maxlength="8000">${escapeHtml(resource?.template)}</textarea></label>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button type="submit" class="button primary">Guardar recurso</button></div>
  </form>`);
}

function userEditor(user = null) {
  const edit = Boolean(user);
  showDialog(edit ? "Editar perfil de cuenta" : "Crear cuenta", `<form id="user-form" class="stack" data-id="${escapeHtml(user?.id ?? "")}">
    <label class="field">Nombre<input name="name" autocomplete="off" maxlength="100" required value="${escapeHtml(user?.name)}"></label>
    <label class="field">Correo<input name="email" type="email" autocomplete="off" maxlength="254" ${edit ? "readonly" : "required"} value="${escapeHtml(user?.email)}">${edit ? "<small>El correo identifica la cuenta y no se modifica desde este panel.</small>" : ""}</label>
    <label class="field">Enfoque de la cuenta<select name="area" aria-describedby="user-focus-note" required>${edit ? "" : '<option value="" selected disabled>Selecciona un enfoque</option>'}<option value="general" ${edit && !user.area ? "selected" : ""}>General</option>${Object.entries(areas).map(([id, area]) => `<option value="${id}" ${user?.area === id ? "selected" : ""}>${escapeHtml(area.label)}</option>`).join("")}</select><small id="user-focus-note">El enfoque personaliza el menú y la biblioteca.</small></label>
    <label class="field">Plan de acceso<select name="plan"><option value="lite" ${user?.plan === "lite" ? "selected" : ""}>Lite · gratuito</option><option value="full" ${user?.plan !== "lite" ? "selected" : ""}>Completo</option></select></label>
    ${edit ? "" : '<label class="field">Contraseña inicial<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><small>Usa al menos 12 caracteres. No se mostrará en el historial.</small></label>'}
    <label class="check-field"><input name="active" type="checkbox" ${user?.active !== false ? "checked" : ""}><span><strong>Cuenta activa</strong><small>Permite iniciar sesión en el portal.</small></span></label>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button type="submit" class="button primary">${edit ? "Guardar cambios" : "Crear cuenta"}</button></div>
  </form>`);
}

function passwordEditor(user) {
  showDialog("Restablecer contraseña", `<form id="password-form" class="stack" data-id="${escapeHtml(user.id)}">
    <div class="notice password-notice">${icon("key")}<p>Define una contraseña temporal para <strong>${escapeHtml(user.name)}</strong>. La contraseña no aparecerá en el historial.</p></div>
    <label class="field">Nueva contraseña<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><small>Usa al menos 12 caracteres.</small></label>
    <label class="field">Confirmar contraseña<input name="confirmation" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button type="submit" class="button primary">Restablecer contraseña</button></div>
  </form>`);
}

function statusConfirmation(user) {
  const activate = !user.active;
  showDialog(activate ? "Reactivar cuenta" : "Suspender cuenta", `<p>${activate ? "Se permitirá nuevamente el acceso de" : "Se impedirá temporalmente el acceso de"} <strong>${escapeHtml(user.name)}</strong>.</p>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Cancelar</button><button class="button ${activate ? "primary" : "danger"}" type="button" data-action="confirm-status" data-id="${escapeHtml(user.id)}">${activate ? "Reactivar" : "Suspender"}</button></div>`);
}

function confirmation(kind, item) {
  const resource = kind === "resource";
  showDialog(resource ? "Eliminar recurso" : "Eliminar cuenta", `<p>${resource ? "Se retirará de la biblioteca" : "Se eliminará la cuenta de"} <strong>${escapeHtml(resource ? item.title : item.name)}</strong>.</p>${resource ? "" : '<p>La eliminación es definitiva y cierra sus sesiones abiertas.</p>'}
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Cancelar</button><button class="button danger" type="button" data-action="confirm-${kind}" data-id="${escapeHtml(item.id)}">${resource ? "Eliminar" : "Eliminar cuenta"}</button></div>`);
}

async function loadSession(user) {
  state.helpMessages = [];
  state.uniDraft = null;
  state.uniAI = false;
  state.uniProviders = [];
  state.masiBalance = null;
  state.masiAdmin = null;
  state.uniMode = "chat";
  state.uniHistory = [];
  state.uniPending = null;
  state.masiOpen = false;
  state.supportNumber = "";
  state.promotion = "";
  state.accountRequests = null;
  if (state.server) {
    const [library, accounts, audit, support, requests, uni, catalog] = await Promise.all([
      api("resources"),
      user.role === "admin" ? api("users") : null,
      user.role === "admin" ? api("activity").catch(() => ({ activity: [] })) : null,
      api("support").catch(() => null),
      getAccountRequests().catch(() => null),
      api("uni").catch(() => null),
      api("prompts"),
    ]);
    state.resources = library.resources.map(publicResource);
    state.prompts = catalog.prompts;
    state.promptCategories = catalog.categories;
    state.users = (accounts?.users ?? []).map(publicAccount);
    state.activity = (audit?.activity ?? []).map(publicActivity);
    state.supportNumber = support?.whatsapp ?? "";
    state.promotion = support?.promotion ?? "";
    state.accountRequests = requests;
    state.uniAI = uni?.enabled === true;
    state.uniProviders = uni?.providers ?? [];
    state.masiBalance = uni?.balance ?? null;
  } else {
    state.accountRequests = await getAccountRequests();
    state.supportNumber = readStorage("sessionStorage", "soporte-demo", "");
    state.promotion = readStorage("sessionStorage", "promocion-demo", "");
    state.resources = readStorage("sessionStorage", "recursos-demo", window.UNHIA_LIBRARY);
    state.users = user.role === "admin" ? readStorage("sessionStorage", "usuarios-demo", demoUsersSeed).map(publicAccount) : [];
    state.activity = user.role === "admin" ? readStorage("sessionStorage", "actividad-demo", demoActivitySeed).map(publicActivity) : [];
    if (user.role === "admin") {
      for (let index = demoAccounts.length - 1; index >= 0; index -= 1) {
        const stored = state.users.find(item => item.id === demoAccounts[index].id);
        if (!stored && demoAccounts[index].role === "user") demoAccounts.splice(index, 1);
        else if (stored) Object.assign(demoAccounts[index], { name: stored.name, active: stored.active, area: stored.area, plan: stored.plan });
      }
    }
    writeStorage("sessionStorage", "sesion-demo", user.id);
  }
  state.user = publicAccount(user);
  state.favorites = new Set(readStorage("localStorage", favoritesKey(), []));
  state.savedPrompts = new Set(readStorage("localStorage", `${favoritesKey()}:prompts`, []));
  state.promptFilters = { query: "", group: "", category: "", purpose: "", page: 1 };
  const route = readPortalRoute();
  state.page = route.page;
  state.area = route.area;
  updatePortalURL(route, true);
  state.query = "";
  state.adminTab = "overview";
  state.userFilters = { query: "", role: "", status: "", area: "" };
  renderApp();
}

async function signIn(email, password) {
  const account = state.server ? (await api("login", "POST", { email, password })).user
    : demoAccounts.find(user => user.email === email.trim().toLowerCase() && user.password === password);
  if (!account) throw new Error("El correo o la contraseña no coinciden.");
  if (account.active === false) throw new Error("Esta cuenta está suspendida. Solicita ayuda a la administración.");
  await loadSession(account);
}

const portalPages = new Set(["inicio", "biblioteca", "prompts", "cuentas", "ayuda", "guardados", "avisos", "admin", ...Object.keys(servicePages)]);

function normalizePortalRoute(page, area = "") {
  if (!portalPages.has(page) || (page === "admin" && state.user?.role !== "admin")) page = "inicio";
  return { page, area: page === "biblioteca" ? (personalArea() || (Object.hasOwn(areas, area) ? area : "")) : "" };
}

function readPortalRoute() {
  const params = new URLSearchParams(location.search);
  const area = params.get("area") || "";
  return normalizePortalRoute(params.get("page") || (Object.hasOwn(areas, area) ? "biblioteca" : "inicio"), area);
}

function updatePortalURL(route, replace = false) {
  const url = new URL(location.href);
  url.searchParams.delete("registro");
  if (route.page === "inicio") url.searchParams.delete("page");
  else url.searchParams.set("page", route.page);
  if (route.area) url.searchParams.set("area", route.area);
  else url.searchParams.delete("area");
  url.hash = "";
  if (url.href !== location.href) history[replace ? "replaceState" : "pushState"](null, "", url.href);
}

function navigate(page, area = "", fromHistory = false) {
  if (!state.user) return;
  const route = normalizePortalRoute(page, area);
  page = route.page;
  state.masiOpen = false;
  state.page = page;
  state.area = route.area;
  updatePortalURL(route, fromHistory);
  state.query = "";
  renderApp();
  if (page === "ayuda" && state.server) {
    const viewer = state.user;
    api("uni").then(result => {
      if (state.user !== viewer || !result.balance) return;
      state.masiBalance = result.balance;
      const panel = root.querySelector("#masi-balance");
      if (panel) panel.innerHTML = masiBalanceMarkup();
    }).catch(() => {});
  }
  window.scrollTo(0, 0);
  document.querySelector("#main-content").focus({ preventScroll: true });
}

window.addEventListener("popstate", () => {
  if (dialog.open) dialog.close();
  if (state.user) {
    const route = readPortalRoute();
    if (route.page !== state.page || route.area !== state.area) navigate(route.page, route.area, true);
  } else if (state.server && !state.demoServer && new URLSearchParams(location.search).has("registro")) registerView();
  else loginView();
});

function primaryError(env, error) {
  const field = env.querySelector(".form-error");
  if (!field) return notify(error.message);
  field.textContent = error.message;
  field.hidden = false;
}

function makeId() {
  return window.crypto?.randomUUID?.() ?? `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function refreshActivity(strict = false) {
  if (state.user?.role !== "admin") return;
  if (state.server) {
    try {
      const { activity } = await api("activity");
      state.activity = activity.map(publicActivity);
    } catch (error) {
      if (strict) throw error;
    }
  }
}

async function saveResource(form) {
  const fields = Object.fromEntries(new FormData(form));
  const resource = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]));
  resource.steps = resource.steps.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!resource.steps.length || !resource.title || !resource.type || !resource.description || !resource.template) throw new Error("Completa todos los campos de la guía.");
  if (resource.steps.length > 20 || resource.steps.some(step => step.length > 300)) throw new Error("Usa hasta 20 pasos de 300 caracteres cada uno.");
  const id = form.dataset.id;
  const saved = state.server ? publicResource((await api(id ? `resources/${encodeURIComponent(id)}` : "resources", id ? "PUT" : "POST", resource)).resource)
    : { ...resource, id: id || makeId() };
  state.resources = id ? state.resources.map(item => item.id === id ? saved : item) : [...state.resources, saved];
  if (!state.server) {
    storeDemoResources();
    logDemoActivity(id ? "resource.updated" : "resource.created", `${id ? "Se actualizó" : "Se creó"} el recurso «${saved.title}».`);
  } else {
    await refreshActivity();
  }
  dialog.close();
  renderApp();
  notify("Recurso guardado.");
}

async function createUser(form) {
  const fields = Object.fromEntries(new FormData(form));
  fields.name = fields.name.trim();
  fields.area = fields.area?.trim();
  fields.active = form.elements.active.checked;
  const id = form.dataset.id;
  if (!fields.name) throw new Error("Ingresa un nombre.");
  if (fields.area === "general") fields.area = "";
  else if (!Object.hasOwn(areas, fields.area)) throw new Error("Selecciona un enfoque para la cuenta.");
  if (id) {
    const existing = state.users.find(user => user.id === id && user.role === "user");
    if (!existing) throw new Error("No se encontró una cuenta editable.");
    const changes = { name: fields.name, area: fields.area, active: fields.active, plan: fields.plan };
    const saved = state.server ? publicAccount((await api(`users/${encodeURIComponent(id)}`, "PATCH", changes)).user)
      : publicAccount({ ...existing, ...changes });
    state.users = state.users.map(user => user.id === id ? saved : user);
    if (!state.server) {
      const account = demoAccounts.find(user => user.id === id);
      if (account) Object.assign(account, changes);
      storeDemoUsers();
      logDemoActivity("user.updated", `Se actualizaron los datos de ${saved.name}.`);
    } else {
      await refreshActivity();
    }
  } else {
    fields.email = fields.email.trim().toLowerCase();
    if (state.users.some(user => user.email === fields.email)) throw new Error("Ya hay una cuenta con ese correo.");
    const created = state.server ? publicAccount((await api("users", "POST", fields)).user)
      : publicAccount({ id: makeId(), name: fields.name, email: fields.email, role: "user", active: fields.active, area: fields.area, plan: fields.plan });
    state.users = [...state.users, created];
    if (!state.server) {
      demoAccounts.push({ ...created, password: fields.password });
      storeDemoUsers();
      logDemoActivity("user.created", `Se creó la cuenta ficticia de ${created.name}.`);
    } else {
      await refreshActivity();
    }
  }
  dialog.close();
  if (state.adminTab === "users" && !id) {
    state.userFilters = { query: "", role: "", status: "", area: "" };
  }
  renderApp();
  notify(id ? "Cuenta actualizada." : "Cuenta creada.");
}

async function updateUserAccess(user, changes, action, detail) {
  if (!user || user.role !== "user") throw new Error("Esta cuenta está protegida.");
  const saved = state.server ? publicAccount((await api(`users/${encodeURIComponent(user.id)}`, "PATCH", changes)).user)
    : publicAccount({ ...user, ...changes });
  state.users = state.users.map(item => item.id === user.id ? saved : item);
  if (!state.server) {
    const account = demoAccounts.find(item => item.id === user.id);
    if (account) Object.assign(account, changes);
    storeDemoUsers();
    logDemoActivity(action, detail);
  } else {
    await refreshActivity();
  }
  return saved;
}

async function resetUserPassword(form) {
  const user = state.users.find(item => item.id === form.dataset.id);
  if (!user || user.role !== "user") throw new Error("Esta cuenta está protegida.");
  const password = form.elements.password.value;
  if (password !== form.elements.confirmation.value) throw new Error("Las contraseñas no coinciden.");
  if (password.length < 12) throw new Error("Usa al menos 12 caracteres.");
  await updateUserAccess(user, { password }, "user.password", `Se restableció la contraseña de ${user.name}.`);
  dialog.close();
  renderApp();
  notify("Contraseña restablecida.");
}

async function toggleUserStatus(user) {
  const active = !user.active;
  await updateUserAccess(user, { active }, "user.status", `${active ? "Se reactivó" : "Se suspendió"} la cuenta de ${user.name}.`);
  dialog.close();
  renderApp();
  notify(active ? "Cuenta reactivada." : "Cuenta suspendida.");
}

async function removeItem(kind, id) {
  const resource = kind === "resource";
  const item = resource ? state.resources.find(entry => entry.id === id) : state.users.find(entry => entry.id === id);
  if (!resource && item?.role !== "user") throw new Error("Esta cuenta está protegida.");
  if (state.server) await api(`${resource ? "resources" : "users"}/${encodeURIComponent(id)}`, "DELETE");
  if (resource) {
    state.resources = state.resources.filter(item => item.id !== id);
    if (!state.server) {
      storeDemoResources();
      logDemoActivity("resource.deleted", `Se eliminó el recurso «${item?.title ?? "Sin título"}».`);
    }
  } else {
    state.users = state.users.filter(item => item.id !== id);
    const index = demoAccounts.findIndex(user => user.id === id);
    if (!state.server) {
      if (index !== -1) demoAccounts.splice(index, 1);
      storeDemoUsers();
      logDemoActivity("user.deleted", `Se eliminó la cuenta de ${item?.name ?? "una persona usuaria"}.`);
    }
  }
  if (state.server) await refreshActivity();
  dialog.close();
  renderApp();
  notify(resource ? "Recurso eliminado." : "Usuario eliminado.");
}

async function copyTemplate(template, message = "Plantilla copiada.") {
  try { await navigator.clipboard.writeText(template); }
  catch {
    const temporary = document.createElement("textarea");
    temporary.value = template;
    temporary.className = "sr-only";
    (dialog.open ? dialog : document.body).append(temporary);
    temporary.select();
    const copied = document.execCommand("copy");
    temporary.remove();
    if (!copied) throw new Error("Tu navegador no permitió copiar. Selecciona el texto o descarga la plantilla.");
  }
  notify(message);
}

function downloadTemplate(resource) {
  const link = document.createElement("a");
  const blob = new Blob([resource.title, "\n\n", resource.template, "\n"], { type: "text/plain;charset=utf-8" });
  link.href = URL.createObjectURL(blob);
  link.download = `${normalize(resource.title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "plantilla-unhia"}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  notify("Plantilla descargada.");
}

function toggleMasi(open) {
  if (!state.user) return;
  if (state.page === "ayuda") {
    root.querySelector("#help-form textarea")?.focus();
    return;
  }
  state.masiOpen = open;
  renderApp();
  (root.querySelector(open ? ".masi-drawer [data-action=masi-close]" : ".masi-launcher") || root.querySelector("[data-action=masi-service]"))?.focus();
}

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || dialog.open) return;
  const menu = root.querySelector(".portal-mobile-menu[open], .profile-menu[open], .masi-guest[open]");
  if (menu) {
    event.preventDefault();
    menu.open = false;
    menu.querySelector("summary")?.focus();
  } else if (state.masiOpen) {
    event.preventDefault();
    toggleMasi(false);
  }
});

document.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  const { action, id, page, area } = button.dataset;
  const resource = state.resources.find(item => item.id === id);
  const user = state.users.find(item => item.id === id);
  const admin = state.user?.role === "admin";
  let busy = false;
  try {
    switch (action) {
      case "page":
        if (button.closest(".masi-drawer")) state.masiOpen = false;
        navigate(page, area);
        break;
      case "masi-toggle": toggleMasi(!state.masiOpen); break;
      case "masi-close": toggleMasi(false); break;
      case "masi-service": {
        const question = state.page === "extras" ? "¿Cómo solicito Canva o CapCut?" : "¿Cómo solicito un servicio de entretenimiento?";
        toggleMasi(true);
        askHelp(question, { portal: true });
        break;
      }
      case "service-chat": {
        const item = state.accountRequests?.find(entry => entry.id === id);
        if (item && serviceFor(item.kind)) await serviceConversation(item);
        break;
      }
      case "new-request": if (state.user && Object.hasOwn(requestKinds, id)) requestEditor(id); break;
      case "review-request": {
        const item = state.accountRequests?.find(entry => entry.id === id);
        if (admin && item && requestIsOpen(item)) requestEditor(item.kind, item);
        break;
      }
      case "refresh-requests": {
        const viewer = state.user;
        button.disabled = busy = true;
        const [items, session] = await Promise.all([
          getAccountRequests(),
          state.server ? api("session").catch(() => null) : null,
        ]);
        if (state.user === viewer) {
          if (session?.user?.plan && session.user.plan !== viewer.plan) {
            const [catalog, uni] = await Promise.all([api("prompts"), api("uni")]);
            if (state.user !== viewer) return;
            state.user = publicAccount(session.user);
            state.prompts = catalog.prompts;
            state.promptCategories = catalog.categories;
            state.uniAI = uni.enabled;
            state.uniProviders = uni.providers;
            state.masiBalance = uni.balance;
            state.uniHistory = [];
            state.uniMode = "chat";
          }
          state.accountRequests = items;
          if (state.page === "cuentas" || Object.hasOwn(servicePages, state.page) || (state.page === "admin" && state.adminTab === "requests")) {
            renderApp();
            root.querySelector('[data-action="refresh-requests"]')?.focus();
          }
        }
        break;
      }
      case "uni-suggestion":
      case "uni-info": {
        const items = action === "uni-info" ? uniInfo : uniStarters;
        const question = items[Number(id)]?.[2];
        if (question) {
          askHelp(question, action === "uni-info" ? { portal: true } : { mode: "prompt", reset: true });
          root.querySelector('#help-form textarea')?.focus();
        }
        break;
      }
      case "uni-start":
        askHelp(inPromptMode() ? window.UNHIA_UNI.newQuestion : window.UNHIA_UNI.startQuestion, { mode: "prompt", reset: true });
        root.querySelector('#help-form textarea')?.focus();
        break;
      case "uni-stop":
        if (state.uniPending) break;
        if (state.uniAI) {
          state.uniMode = "chat";
          appendHelpEntry({ question: window.UNHIA_UNI.stopQuestion, answer: { text: "Puedes hacerme otra pregunta o volver a crear un prompt cuando quieras." } });
          syncUniControls();
        } else if (state.uniDraft) askHelp(window.UNHIA_UNI.stopQuestion);
        root.querySelector('#help-form textarea')?.focus();
        break;
      case "uni-new-chat":
        if (state.uniPending) break;
        state.uniMode = "chat";
        state.uniHistory = [];
        state.helpMessages = [];
        renderApp();
        root.querySelector('#help-form textarea')?.focus();
        break;
      case "uni-retry": {
        const question = button.closest(".help-turn")?.querySelector(".help-question p")?.textContent;
        if (question) askHelp(question, { mode: id === "prompt" ? "prompt" : "chat" });
        root.querySelector('#help-form textarea')?.focus();
        break;
      }
      case "uni-copy": {
        const text = button.closest(".uni-prompt")?.querySelector("pre")?.textContent;
        if (text) await copyTemplate(text, "Prompt copiado.");
        break;
      }
      case "search": navigate("biblioteca"); document.querySelector("#resource-search").focus(); break;
      case "filter":
        state.area = normalizePortalRoute("biblioteca", area).area;
        updatePortalURL({ page: state.page, area: state.area }, true);
        renderApp();
        root.querySelector('[data-action="filter"][aria-pressed="true"]')?.focus();
        break;
      case "guide": if (resource) guideView(resource); break;
      case "open-prompt": {
        const prompt = availablePrompts().find(item => item.id === id);
        if (prompt) openPrompt(prompt);
        break;
      }
      case "prompt-group":
        if (id && !Object.hasOwn(promptGroups, id)) break;
        state.promptFilters = { ...state.promptFilters, group: id, category: "", page: 1 };
        root.querySelector("#prompt-category").value = "";
        if (!id) {
          state.promptFilters.query = state.promptFilters.purpose = "";
          root.querySelector("#prompt-search").value = root.querySelector("#prompt-purpose").value = "";
        }
        refreshPromptResults();
        break;
      case "save-prompt": {
        if (!availablePrompts().some(prompt => prompt.id === id)) break;
        const save = !state.savedPrompts.has(id);
        if (save) state.savedPrompts.add(id); else state.savedPrompts.delete(id);
        writeStorage("localStorage", `${favoritesKey()}:prompts`, [...state.savedPrompts]);
        if (state.page === "guardados") {
          renderApp();
          (root.querySelector("[data-action='save-prompt']") ?? root.querySelector("#resource-search"))?.focus();
        } else {
          root.querySelectorAll("[data-action='save-prompt']").forEach(control => {
            if (control.dataset.id === id) control.setAttribute("aria-pressed", save);
          });
        }
        notify(save ? "Prompt guardado." : "Prompt quitado de guardados.");
        break;
      }
      case "prompt-page": {
        const next = Number(id);
        if (!Number.isInteger(next) || next < 1) break;
        state.promptFilters.page = next;
        refreshPromptResults();
        root.querySelector("#prompt-count")?.focus();
        break;
      }
      case "reset-prompts":
        state.promptFilters = { query: "", group: "", category: "", purpose: "", page: 1 };
        renderApp();
        root.querySelector("#prompt-search")?.focus();
        break;
      case "copy-prompt": {
        const preview = dialog.querySelector("#prompt-preview");
        if (preview) await copyTemplate(preview.value, "Prompt copiado.");
        break;
      }
      case "favorite":
        if (!resource) break;
        if (state.favorites.has(id)) state.favorites.delete(id); else state.favorites.add(id);
        writeStorage("localStorage", favoritesKey(), [...state.favorites]);
        notify(state.favorites.has(id) ? "Recurso guardado." : "Recurso quitado de guardados.");
        if (state.page === "guardados") {
          document.querySelector("#results").innerHTML = renderResults();
          (document.querySelector('#results button') ?? document.querySelector("#resource-search")).focus();
        } else {
          button.outerHTML = favoriteButton(resource);
          root.querySelectorAll('[data-action="favorite"]').forEach(item => { if (item.dataset.id === id) item.focus(); });
        }
        break;
      case "copy": if (resource) await copyTemplate(resource.template); break;
      case "download": if (resource) downloadTemplate(resource); break;
      case "close-dialog": dialog.close(); break;
      case "demo-login": {
        if (state.server && !state.demoServer) return;
        const account = demoAccounts.find(user => user.id === demoPresets[Number(id)]?.id);
        if (!account) throw new Error("Esta cuenta de muestra ya no está disponible. Recarga la página para recuperarla.");
        button.disabled = busy = true;
        await signIn(account.email, account.password);
        break;
      }
      case "logout":
        button.disabled = busy = true;
        if (state.server) await api("logout", "POST");
        writeStorage("sessionStorage", "sesion-demo", "logged-out");
        state.user = null;
        state.uniPending = null;
        state.uniHistory = [];
        state.helpMessages = [];
        state.masiOpen = false;
        if (dialog.open) dialog.close();
        updatePortalURL({ page: "inicio", area: "" }, true);
        loginView();
        break;
      case "admin-tab":
        if (admin) {
          state.adminTab = id;
          if (id === "credits") await refreshMasiCredits().catch(() => { state.masiAdmin = null; });
          renderApp();
          root.querySelector('.tab[aria-pressed="true"]').focus();
        }
        break;
      case "refresh-masi":
        if (admin) {
          await refreshMasiCredits();
          renderApp();
          root.querySelector('[data-action="refresh-masi"]')?.focus();
        }
        break;
      case "edit-masi-limit":
        if (admin) showMasiLimitEditor(id);
        break;
      case "edit-resource": if (admin) resourceEditor(resource); break;
      case "new-user": if (admin) userEditor(); break;
      case "edit-user": if (admin && user?.role === "user") userEditor(user); break;
      case "reset-password": if (admin && user?.role === "user") passwordEditor(user); break;
      case "toggle-user": if (admin && user?.role === "user") statusConfirmation(user); break;
      case "confirm-status":
        if (admin && user?.role === "user") {
          button.disabled = busy = true;
          await toggleUserStatus(user);
        }
        break;
      case "refresh-activity":
        if (admin) {
          button.disabled = busy = true;
          await refreshActivity(true);
          renderApp();
          notify("Actividad actualizada.");
        }
        break;
      case "delete-resource": if (admin && resource) confirmation("resource", resource); break;
      case "delete-user": if (admin && user?.role === "user") confirmation("user", user); break;
      case "confirm-resource":
      case "confirm-user":
        if (admin) {
          button.disabled = busy = true;
          await removeItem(action === "confirm-resource" ? "resource" : "user", id);
        }
        break;
    }
  } catch (error) {
    primaryError(dialog.open ? dialog : root, error);
  } finally {
    if (busy) button.disabled = false;
  }
});

document.addEventListener("input", event => {
  const form = event.target.form;
  if (form?.id === "prompt-fields" && event.target.name.startsWith("field-")) {
    const prompt = availablePrompts().find(item => item.id === form.dataset.id);
    if (prompt) form.querySelector("#prompt-preview").value = formatPrompt(prompt, prompt.fields.map((_, index) => form.elements.namedItem(`field-${index}`).value));
  } else if (event.target.id === "prompt-search") {
    state.promptFilters.query = event.target.value;
    state.promptFilters.page = 1;
    refreshPromptResults();
  } else if (event.target.id === "resource-search") {
    state.query = event.target.value;
    document.querySelector("#results").innerHTML = renderResults();
  } else if (event.target.id === "user-search") {
    state.userFilters.query = event.target.value;
    document.querySelector("#user-results").innerHTML = userRowsMarkup();
  }
});

document.addEventListener("change", event => {
  if (event.target.id === "prompt-category" || event.target.id === "prompt-purpose") {
    const key = event.target.id === "prompt-category" ? "category" : "purpose";
    state.promptFilters[key] = event.target.value;
    if (key === "category") state.promptFilters.group = "";
    state.promptFilters.page = 1;
    refreshPromptResults();
    return;
  }
  const filterMap = { "user-role-filter": "role", "user-status-filter": "status", "user-area-filter": "area" };
  const key = filterMap[event.target.id];
  if (!key) return;
  state.userFilters[key] = event.target.value;
  document.querySelector("#user-results").innerHTML = userRowsMarkup();
});

document.addEventListener("submit", async event => {
  const form = event.target;
  if (form.id === "home-search") {
    event.preventDefault();
    state.promptFilters = { query: form.elements.namedItem("query").value.trim(), group: "", category: "", purpose: "", page: 1 };
    navigate("prompts");
    root.querySelector("#prompt-search")?.focus();
    return;
  }
  if (form.id === "help-form") {
    event.preventDefault();
    const input = form.elements.namedItem("question");
    if (!input.value.trim() || state.uniPending) return;
    askHelp(input.value);
    form.reset();
    input.focus();
    return;
  }
  if (!["login-form", "register-form", "resource-form", "user-form", "password-form", "support-form", "promotion-form", "account-request-form", "review-request-form", "service-message-form", "masi-limit-form"].includes(form.id)) return;
  event.preventDefault();
  const send = form.querySelector('button[type="submit"]');
  if (send.disabled) return;
  send.disabled = true;
  form.querySelector(".form-error").hidden = true;
  try {
    if (form.id === "login-form") {
      const data = new FormData(form);
      await signIn(data.get("email"), data.get("password"));
    } else if (form.id === "register-form") {
      const data = Object.fromEntries(new FormData(form));
      const { user } = await api("register", "POST", data);
      history.replaceState(null, "", "./portal.html");
      await loadSession(user);
      notify("Tu cuenta Lite está lista.");
    } else if (form.id === "masi-limit-form") {
      if (state.user?.role !== "admin") return;
      const viewer = state.user;
      const userId = form.dataset.id === "portal" ? null : form.dataset.id;
      const limit = form.elements.namedItem("limit").valueAsNumber;
      const data = await api("masi-credits", "PUT", { userId, limit });
      if (state.user !== viewer) return;
      state.masiAdmin = data;
      dialog.close();
      renderApp();
      notify("Cupo de Masi actualizado.");
    } else if (form.id === "service-message-form") {
      await sendServiceMessage(form);
    } else if (form.id === "account-request-form" || form.id === "review-request-form") {
      await submitAccountRequest(form);
    } else if (state.user?.role === "admin") {
      if (form.id === "resource-form") await saveResource(form);
      else if (form.id === "user-form") await createUser(form);
      else if (form.id === "support-form") {
        const whatsapp = String(new FormData(form).get("whatsapp")).trim().replace(/[\s()+-]/g, "");
        if (whatsapp && !window.UNHIA_SUPPORT.whatsappLink(whatsapp)) throw new Error("Indica el número completo con su código de país, sin prefijo 00.");
        state.supportNumber = state.server ? (await api("support", "PUT", { whatsapp })).whatsapp : whatsapp;
        if (!state.server) writeStorage("sessionStorage", "soporte-demo", whatsapp);
        form.elements.namedItem("whatsapp").value = state.supportNumber;
        notify("Contacto guardado.");
      } else if (form.id === "promotion-form") {
        const field = form.elements.namedItem("promotion");
        const promotion = field.value.trim();
        state.promotion = state.server ? (await api("support/promotion", "PUT", { promotion })).promotion : promotion;
        if (!state.server) writeStorage("sessionStorage", "promocion-demo", promotion);
        field.value = state.promotion;
        notify(promotion ? "Aviso publicado." : "Aviso retirado.");
      }
      else await resetUserPassword(form);
    }
  } catch (error) {
    primaryError(form, error);
  } finally {
    send.disabled = false;
  }
});

async function start() {
  if (location.protocol !== "file:" && !location.hostname.endsWith(".github.io")) {
    state.server = true;
    try {
      const health = await api("health");
      if (health.mode !== "server") throw new Error("Servicio no disponible.");
      state.demoServer = Boolean(health.demo);
    } catch {
      loginView("La plataforma aún no responde. Vuelve a cargar la página en unos segundos.");
      return;
    }
  }
  try {
    if (state.server) {
      const { user } = await api("session");
      if (user) return await loadSession(user);
    } else {
      await new Promise(resolve => {
        const catalog = document.createElement("script");
        catalog.src = "./prompts.js";
        catalog.onload = catalog.onerror = resolve;
        document.head.append(catalog);
      });
      state.prompts = window.UNHIA_PROMPTS ?? [];
      state.promptCategories = window.UNHIA_PROMPT_CATEGORIES ?? {};
      const id = readStorage("sessionStorage", "sesion-demo", demoAccounts[0].id);
      const user = demoAccounts.find(account => account.id === id);
      if (user) return await loadSession(user);
    }
    if (state.server && !state.demoServer && new URLSearchParams(location.search).has("registro")) registerView();
    else loginView();
  } catch (error) {
    loginView(error.message);
  }
}

start();

