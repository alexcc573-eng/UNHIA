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
};

const demoAccounts = [
  { id: "demo-user", name: "Estudiante demo", email: "estudiante@unhia.demo", role: "user", password: "UsuarioDemo2026!" },
  { id: "demo-admin", name: "Administración demo", email: "admin@unhia.demo", role: "admin", password: "AdminDemo2026!" },
];
const demoPresets = demoAccounts.map(publicAccount);

const state = {
  server: false, demoServer: false, user: null, resources: [], users: [], favorites: new Set(),
  page: "inicio", area: "", query: "", adminTab: "resources",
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

function publicAccount({ id, name, email, role }) { return { id: String(id), name, email, role }; }

function publicResource(resource) { return { ...resource, id: String(resource.id) }; }

function favoritesKey() { return `guardados:${state.server ? "servidor" : "demo"}:${state.user.id}`; }

function storeDemoResources() { writeStorage("sessionStorage", "recursos-demo", state.resources); }

async function api(path, method = "GET", body) {
  const options = { method, cache: "no-store" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`./api/${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "No se pudo completar la solicitud.");
  return data;
}

function brand() {
  return `<div class="brand"><span class="brand-mark"><img src="./favicon.svg" width="38" height="38" alt=""></span><span class="brand-text"><strong>UNHIA</strong><small>Espacio académico</small></span></div>`;
}

function pageButton(label, page, iconName, area = "") {
  const active = state.page === page && (page !== "biblioteca" || state.area === area);
  return `<button class="nav-link" type="button" data-action="page" data-page="${page}" data-area="${area}" ${active ? 'aria-current="page"' : ""}>${icon(iconName)}<span>${label}</span></button>`;
}

function loginView(error = "") {
  const demo = !state.server || state.demoServer;
  root.innerHTML = `<main class="login-layout" id="main-content">
    <section class="login-panel">${brand()}
      <div class="login-card"><h1>Ingresa a UNHIA</h1><p>Abre tu biblioteca de guías y plantillas académicas.</p>
        <form id="login-form" class="stack">
          <label class="field">Correo electrónico<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
          <label class="field">Contraseña<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
          <p class="form-error" role="alert" ${error ? "" : "hidden"}>${escapeHtml(error)}</p>
          <button class="button primary" type="submit">Iniciar sesión</button>
        </form>
        ${demo ? `<div class="login-actions"><p>Explora con una cuenta de demostración.</p><button class="button secondary" type="button" data-action="demo-login" data-id="0">Probar como usuario</button><button class="button secondary" type="button" data-action="demo-login" data-id="1">Probar como administrador</button></div>` : ""}
      </div>
    </section>
    <aside class="login-art"><div><p class="hero-label">UNHIA</p><h2>Enseña, estudia e investiga con mejores recursos.</h2><p>Guías y plantillas para cada etapa de tu trabajo académico.</p></div><img src="./hero.png" alt=""></aside>
  </main>`;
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

function homeView() {
  const featured = Object.keys(areas).map(area => state.resources.find(resource => resource.area === area)).filter(Boolean);
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-content"><span class="hero-label"><span></span> BIBLIOTECA ACADÉMICA</span>
      <h1 id="hero-title">Enseña, estudia<br> e investiga.</h1>
      <p>Guías prácticas y plantillas para preparar clases, desarrollar trabajos y avanzar en tu investigación.</p>
      <button class="button hero-button" type="button" data-action="page" data-page="biblioteca">Explorar recursos</button>
    </div><div class="hero-media"><img src="./hero.png" alt=""></div>
  </section>
  <section class="section-block" aria-labelledby="areas-title"><div class="section-head"><div><h2 id="areas-title">Áreas de trabajo</h2><p>Elige el área en la que necesitas avanzar hoy.</p></div></div>
    <div class="area-grid">${Object.entries(areas).map(([id, area]) => {
      const count = state.resources.filter(resource => resource.area === id).length;
      return `<button class="area-card" data-area="${id}" data-action="page" data-page="biblioteca" type="button"><span class="area-card-top"><span class="area-icon">${icon(area.icon)}</span><span class="area-count">${count} ${count === 1 ? "recurso" : "recursos"}</span></span><span class="area-card-name">${area.label}</span><span class="area-card-description">${area.description}</span></button>`;
    }).join("")}</div>
  </section>
  <section class="section-block" aria-labelledby="featured-title"><div class="section-head"><div><h2 id="featured-title">Recursos para empezar</h2><p>Abre una guía y adapta su plantilla a tu tarea.</p></div><button class="button quiet" type="button" data-action="page" data-page="biblioteca">Ver biblioteca</button></div>
    ${featured.length ? `<div class="resource-grid">${featured.map(resourceCard).join("")}</div>` : '<div class="empty">Todavía no hay recursos en la biblioteca.</div>'}
  </section>`;
}

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function filteredResources() {
  const query = normalize(state.query.trim());
  return state.resources.filter(resource => (!state.area || resource.area === state.area)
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
  return `<div class="page-intro"><h1>${saved ? "Mis guardados" : "Biblioteca de recursos"}</h1><p>${saved ? "Vuelve a las guías que guardaste en este navegador." : "Encuentra una guía o plantilla para tu próxima actividad académica."}</p></div>
    <div class="toolbar"><div class="filters" role="group" aria-label="Filtrar por área">${saved ? "" : [["", "Todas"], ...Object.entries(areas).map(([id, area]) => [id, area.label])].map(([id, label]) => `<button type="button" class="filter-button" data-action="filter" data-area="${id}" aria-pressed="${id === state.area}">${label}</button>`).join("")}</div>
      <label class="search">${icon("search")}<span class="sr-only">Buscar recursos</span><input id="resource-search" type="search" placeholder="Buscar recursos" value="${escapeHtml(state.query)}"></label>
    </div><div id="results" aria-live="polite">${renderResults()}</div>`;
}

function adminView() {
  const resources = state.adminTab === "resources";
  const resourceRows = state.resources.map(resource => `<tr><td><strong>${escapeHtml(resource.title)}</strong></td><td>${escapeHtml(areas[resource.area].label)}</td><td>${resourceLabel(resource)}</td><td><div class="row-actions"><button class="button quiet" type="button" data-action="edit-resource" data-id="${escapeHtml(resource.id)}">Editar</button><button class="button danger" type="button" data-action="delete-resource" data-id="${escapeHtml(resource.id)}">Eliminar</button></div></td></tr>`).join("");
  const userRows = state.users.map(user => `<tr><td><strong>${escapeHtml(user.name)}</strong></td><td>${escapeHtml(user.email)}</td><td>${user.role === "admin" ? "Administrador" : "Usuario"}</td><td>${user.role === "user" ? `<div class="row-actions"><button class="button danger" type="button" data-action="delete-user" data-id="${escapeHtml(user.id)}">Eliminar</button></div>` : "—"}</td></tr>`).join("");
  return `<div class="page-intro"><h1>Administración</h1><p>Gestiona la biblioteca y el acceso de las personas usuarias.</p></div>
    ${state.server && !state.demoServer ? "" : '<p class="notice">Modo demostración. Usa datos ficticios para probar el panel.</p>'}
    <div class="admin-grid"><div class="admin-tile">${icon("library")}<div><strong>${state.resources.length}</strong><span>Recursos en la biblioteca</span></div></div><div class="admin-tile">${icon("people")}<div><strong>${state.users.length}</strong><span>Cuentas registradas</span></div></div></div>
    <div class="toolbar"><div class="tabs" role="group" aria-label="Secciones administrativas"><button type="button" class="tab" data-action="admin-tab" data-id="resources" aria-pressed="${resources}">Recursos</button><button type="button" class="tab" data-action="admin-tab" data-id="users" aria-pressed="${!resources}">Usuarios</button></div><button class="button primary" type="button" data-action="${resources ? "edit-resource" : "new-user"}">${icon("plus")}${resources ? "Nuevo recurso" : "Crear usuario"}</button></div>
    <div class="table-wrap"><table><caption class="sr-only">${resources ? "Recursos académicos" : "Cuentas del portal"}</caption><thead><tr><th scope="col">Nombre</th><th scope="col">${resources ? "Área" : "Correo"}</th><th scope="col">${resources ? "Tipo" : "Rol"}</th><th scope="col">Acciones</th></tr></thead><tbody>${(resources ? resourceRows : userRows) || '<tr><td colspan="4">Sin registros.</td></tr>'}</tbody></table></div>`;
}

function renderApp() {
  if (!state.user) return loginView();
  const isAdmin = state.user.role === "admin";
  const demo = !state.server || state.demoServer;
  const titles = { inicio: "Inicio", biblioteca: "Biblioteca", guardados: "Mis guardados", admin: "Administración" };
  const initials = state.user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const view = state.page === "inicio" ? homeView() : state.page === "admin" ? adminView() : libraryView();
  root.innerHTML = `<div class="shell"><aside class="sidebar">${brand()}
    <nav class="nav" aria-label="Navegación principal"><span class="nav-label">Tu espacio</span>${pageButton("Inicio", "inicio", "home")}${pageButton("Biblioteca", "biblioteca", "library")}${pageButton("Mis guardados", "guardados", "bookmark")}
    <span class="nav-label">Áreas de trabajo</span>${Object.entries(areas).map(([id, area]) => pageButton(area.label, "biblioteca", area.icon, id)).join("")}${isAdmin ? `<span class="nav-label">Gestión</span>${pageButton("Administración", "admin", "shield")}` : ""}</nav>
    <div class="sidebar-bottom"><div class="side-note">${icon("sparkle")}<div><strong>IA al alcance de todos</strong><span>Recursos para la comunidad académica.</span></div></div></div></aside>
    <div class="workspace"><header class="topbar"><div class="topbar-title"><span>Mi espacio</span><span aria-hidden="true">/</span><strong>${titles[state.page]}</strong></div><div class="top-actions">${demo ? '<span class="preview-badge">Modo demo</span>' : ""}
        <button type="button" class="icon-button top-search" data-action="search" aria-label="Buscar en la biblioteca" title="Buscar en la biblioteca">${icon("search")}</button>
        <details class="profile-menu"><summary class="profile-button" aria-label="Menú de cuenta"><span class="avatar">${escapeHtml(initials)}</span><span class="profile-name"><strong>${escapeHtml(state.user.name)}</strong><small>${isAdmin ? "Administrador" : "Usuario"}</small></span>${icon("chevron")}</summary><div class="menu-panel"><button class="button quiet" type="button" data-action="logout">${icon("exit")}${demo ? "Cambiar cuenta" : "Cerrar sesión"}</button></div></details>
      </div></header><main id="main-content" tabindex="-1" class="main-content">${view}<footer class="portal-footer"><strong>UNHIA</strong><span>Espacio académico</span></footer></main></div></div>`;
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

function userEditor() {
  showDialog("Crear usuario", `<form id="user-form" class="stack">
    <label class="field">Nombre<input name="name" autocomplete="off" maxlength="100" required></label>
    <label class="field">Correo<input name="email" type="email" autocomplete="off" maxlength="254" required></label>
    <label class="field">Contraseña inicial<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><small>Usa al menos 12 caracteres.</small></label>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="button secondary" type="button" data-action="close-dialog">Cancelar</button><button type="submit" class="button primary">Crear usuario</button></div>
  </form>`);
}

function confirmation(kind, item) {
  const resource = kind === "resource";
  showDialog(resource ? "Eliminar recurso" : "Eliminar usuario", `<p>${resource ? "Se retirará de la biblioteca" : "Se revocará el acceso de"} <strong>${escapeHtml(resource ? item.title : item.name)}</strong>.</p>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button type="button" class="button secondary" data-action="close-dialog">Cancelar</button><button class="button danger" type="button" data-action="confirm-${kind}" data-id="${escapeHtml(item.id)}">Eliminar</button></div>`);
}

async function loadSession(user) {
  if (state.server) {
    const [library, accounts] = await Promise.all([api("resources"), user.role === "admin" ? api("users") : null]);
    state.resources = library.resources.map(publicResource);
    state.users = (accounts?.users ?? []).map(publicAccount);
  } else {
    state.resources = readStorage("sessionStorage", "recursos-demo", window.UNHIA_LIBRARY);
    state.users = user.role === "admin" ? demoAccounts.map(publicAccount) : [];
    writeStorage("sessionStorage", "sesion-demo", user.id);
  }
  state.user = publicAccount(user);
  state.favorites = new Set(readStorage("localStorage", favoritesKey(), []));
  state.page = user.role === "admin" ? "admin" : "inicio";
  state.area = "";
  state.query = "";
  state.adminTab = "resources";
  renderApp();
}

async function signIn(email, password) {
  const account = state.server ? (await api("login", "POST", { email, password })).user
    : demoAccounts.find(user => user.email === email.trim().toLowerCase() && user.password === password);
  if (!account) throw new Error("El correo o la contraseña no coinciden.");
  await loadSession(account);
}

function navigate(page, area = "") {
  if (page === "admin" && state.user?.role !== "admin") return;
  state.page = page;
  state.area = area;
  state.query = "";
  renderApp();
  window.scrollTo(0, 0);
  document.querySelector("#main-content").focus({ preventScroll: true });
}

function primaryError(env, error) {
  const field = env.querySelector(".form-error");
  if (!field) return notify(error.message);
  field.textContent = error.message;
  field.hidden = false;
}

function makeId() {
  return window.crypto?.randomUUID?.() ?? `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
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
  if (!state.server) storeDemoResources();
  dialog.close();
  renderApp();
  notify("Recurso guardado.");
}

async function createUser(form) {
  const fields = Object.fromEntries(new FormData(form));
  fields.name = fields.name.trim();
  fields.email = fields.email.trim().toLowerCase();
  if (!fields.name) throw new Error("Ingresa un nombre.");
  if (state.users.some(user => user.email === fields.email)) throw new Error("Ya hay una cuenta con ese correo.");
  const user = state.server ? (await api("users", "POST", fields)).user
    : { id: makeId(), name: fields.name, email: fields.email, password: fields.password, role: "user" };
  if (!state.server) demoAccounts.push(user);
  state.users = [...state.users, publicAccount(user)];
  dialog.close();
  renderApp();
  notify("Usuario creado.");
}

async function removeItem(kind, id) {
  const resource = kind === "resource";
  if (state.server) await api(`${resource ? "resources" : "users"}/${encodeURIComponent(id)}`, "DELETE");
  if (resource) {
    state.resources = state.resources.filter(item => item.id !== id);
    if (!state.server) storeDemoResources();
  } else {
    state.users = state.users.filter(item => item.id !== id);
    const index = demoAccounts.findIndex(user => user.id === id);
    if (!state.server && index !== -1) demoAccounts.splice(index, 1);
  }
  dialog.close();
  renderApp();
  notify(resource ? "Recurso eliminado." : "Usuario eliminado.");
}

async function copyTemplate(template) {
  try { await navigator.clipboard.writeText(template); }
  catch {
    const temporary = document.createElement("textarea");
    temporary.value = template;
    temporary.className = "sr-only";
    dialog.append(temporary);
    temporary.select();
    const copied = document.execCommand("copy");
    temporary.remove();
    if (!copied) throw new Error("Tu navegador no permitió copiar. Selecciona el texto o descarga la plantilla.");
  }
  notify("Plantilla copiada.");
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
      case "page": navigate(page, area); break;
      case "search": navigate("biblioteca"); document.querySelector("#resource-search").focus(); break;
      case "filter":
        state.area = area;
        renderApp();
        root.querySelector('[data-action="filter"][aria-pressed="true"]').focus();
        break;
      case "guide": if (resource) guideView(resource); break;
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
        loginView();
        break;
      case "admin-tab":
        if (admin) {
          state.adminTab = id;
          renderApp();
          root.querySelector('.tab[aria-pressed="true"]').focus();
        }
        break;
      case "edit-resource": if (admin) resourceEditor(resource); break;
      case "new-user": if (admin) userEditor(); break;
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
  if (event.target.id !== "resource-search") return;
  state.query = event.target.value;
  document.querySelector("#results").innerHTML = renderResults();
});

document.addEventListener("submit", async event => {
  const form = event.target;
  if (!["login-form", "resource-form", "user-form"].includes(form.id)) return;
  event.preventDefault();
  const send = form.querySelector('button[type="submit"]');
  if (send.disabled) return;
  send.disabled = true;
  form.querySelector(".form-error").hidden = true;
  try {
    if (form.id === "login-form") {
      const data = new FormData(form);
      await signIn(data.get("email"), data.get("password"));
    } else if (state.user?.role === "admin") {
      if (form.id === "resource-form") await saveResource(form);
      else await createUser(form);
    }
  } catch (error) {
    primaryError(form, error);
  } finally {
    send.disabled = false;
  }
});

async function start() {
  if (location.protocol !== "file:" && !location.hostname.endsWith(".github.io")) {
    try {
      const health = await api("health");
      state.server = health.mode === "server";
      state.demoServer = Boolean(health.demo);
    } catch { /* Static hosts have no service endpoint. */ }
  }
  try {
    if (state.server) {
      const { user } = await api("session");
      if (user) return await loadSession(user);
    } else {
      const id = readStorage("sessionStorage", "sesion-demo", demoAccounts[0].id);
      const user = demoAccounts.find(account => account.id === id);
      if (user) return await loadSession(user);
    }
    loginView();
  } catch (error) {
    loginView(error.message);
  }
}

start();
