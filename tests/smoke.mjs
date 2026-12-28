import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { readFileSync } from "node:fs";
import vm from "node:vm";

Object.assign(process.env, {
  HOST: "127.0.0.1", PORT: "0", UNHIA_DB: ":memory:",
  UNHIA_ADMIN_EMAIL: "audit-admin@example.invalid",
  UNHIA_ADMIN_PASSWORD: "LocalAudit-2026-Only!",
  NODE_ENV: "test", UNHIA_ORIGIN: ""
});
delete process.env.UNHIA_INITIAL_USERS;
const { handleRequest, sendError, server } = await import("../server.mjs");
let count = 0;
async function request(method, path, body, cookie = "") {
  const input = body === undefined ? [] : [Buffer.from(JSON.stringify(body))];
  const req = Object.assign(Readable.from(input), { method, url: path, headers: {
    host: "unhia.local", cookie, ...(body === undefined ? {} : { "content-type": "application/json", origin: "http://unhia.local" })
  }, socket: {} });
  const response = { status: 0, headers: {}, raw: "", headersSent: false,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    writeHead(status, headers) { this.status = status; this.headersSent = true; Object.assign(this.headers, headers); },
    end(data) { this.raw = data || ""; }
  };
  try { await handleRequest(req, response); } catch (err) { sendError(response, err); }
  return { status: response.status, data: response.raw ? JSON.parse(response.raw) : null,
    cookie: response.headers["set-cookie"]?.split(";")[0] || "" };
}
async function expectStatus(method, path, status, body, cookie) {
  const result = await request(method, path, body, cookie);
  assert.equal(result.status, status, method + " " + path);
  count++;
  return result;
}

try {
  await expectStatus("GET", "/api/health", 200);
  assert.equal((await expectStatus("GET", "/api/session", 200)).data.user, null);
  await expectStatus("GET", "/api/resources", 401);
  await expectStatus("POST", "/api/login", 401, { email: "not-an-email", password: "wrong" });
  const registration = { name: "Cuenta de prueba", email: "audit-user@example.invalid", password: "LocalAudit-User-2026!", area: "estudio" };
  const reg = await expectStatus("POST", "/api/register", 201, registration);
  assert.equal(reg.data.user.plan, "lite");
  await expectStatus("POST", "/api/register", 409, registration);
  const user = await expectStatus("POST", "/api/login", 200, { email: registration.email, password: registration.password });
  assert.equal((await expectStatus("GET", "/api/session", 200, undefined, user.cookie)).data.user.email, registration.email);
  const userData = {};
  for (const path of ["resources", "prompts", "support", "account-requests", "uni"]) userData[path] = (await expectStatus("GET", "/api/" + path, 200, undefined, user.cookie)).data;
  for (const path of ["users", "activity", "masi-credits"]) await expectStatus("GET", "/api/" + path, 403, undefined, user.cookie);
  await expectStatus("POST", "/api/account-requests", 201, { kind: "subscription", note: "Solicitud ficticia de prueba." }, user.cookie);
  const admin = await expectStatus("POST", "/api/login", 200, { email: process.env.UNHIA_ADMIN_EMAIL, password: process.env.UNHIA_ADMIN_PASSWORD });
  const adminData = {};
  for (const path of ["resources", "prompts", "support", "account-requests", "uni", "users", "activity", "masi-credits"]) adminData[path] = (await expectStatus("GET", "/api/" + path, 200, undefined, admin.cookie)).data;
  await expectStatus("GET", "/api/unknown", 404, undefined, admin.cookie);
  await expectStatus("POST", "/api/logout", 200, undefined, user.cookie);
  assert.equal((await expectStatus("GET", "/api/session", 200, undefined, user.cookie)).data.user, null);
  for (const path of ["/", "/index.html", "/portal.html", "/portal.html?registro=1", "/portal.html?page=prompts", "/styles.css", "/portal-ui.css", "/services.css", "/app.js", "/masi-guest.js", "/landing.js", "/responsive.css", "/responsive.js", "/landing-hero-mobile.jpg", "/hero-responsive.jpg", "/masi.css", "/masi.png", "/masi-avatar.png", "/unhia-aprendizaje.jpg", "/landing.css"]) await expectStatus("HEAD", path, 200);

  const landing = readFileSync(new URL("../docs/index.html", import.meta.url), "utf8");
  for (const id of ["herramientas","servicios","beneficios","funcionamiento","demo","planes","preguntas","equipo","contacto"]) assert.ok(landing.includes('id="' + id + '"'), "Sección " + id);
  assert.ok(landing.includes("S/ 10") && landing.includes("S/ 15") && landing.includes("Incluye ChatGPT"));
  assert.ok(landing.includes('id="demo-form"') && landing.includes('data-masi-host'));
  for (const match of landing.matchAll(/href="#([^"]+)"/g)) assert.ok(landing.includes('id="' + match[1] + '"'), "Enlace interno " + match[1]);
  // Renderización de todas las vistas con datos de prueba y sin un navegador real.
  const loginCard = { innerHTML: "" };
  const root = { innerHTML: "", querySelector(sel) { return sel === ".login-card" ? loginCard : null; }, querySelectorAll() { return []; } };
  const dialog = { open: false };
  const context = vm.createContext({ console, URL, URLSearchParams, setTimeout, clearTimeout,
    document: { querySelector(sel) { return sel === "#app" ? root : sel === "#dialog" ? dialog : null; }, addEventListener() {} },
    location: { href: "https://unhia.local/portal.html", search: "", protocol: "https:", hostname: "unhia.local" },
    history: { pushState() {}, replaceState() {} }, addEventListener() {}, scrollTo() {}
  });
  context.window = context;
  for (const file of ["library.js", "services.js", "masi-guest.js", "support.js", "uni.js", "prompts.js", "app.js"]) {
    let source = readFileSync(new URL("../docs/" + file, import.meta.url), "utf8");
    if (file === "app.js") source = source.replace(/\bstart\(\);\s*$/, "");
    vm.runInContext(source, context, { filename: file });
  }
  const values = { user: user.data.user, admin: admin.data.user, userData, adminData };
  context.fixtures = values;
  context.loginCard = loginCard;
  vm.runInContext(`
    const checkMarkup = label => {
      if (!root.innerHTML.includes('id="main-content"')) throw new Error("No main: " + label);
      const ids = [...root.innerHTML.matchAll(/\\sid="([^"]+)"/g)].map(x=>x[1]);
      if (new Set(ids).size !== ids.length) throw new Error("ID duplicado: " + label);
    };
    state.server = true; loginView(); checkMarkup("login");
    if (!root.innerHTML.includes('Correo electrónico<input name="email" type="email"')) throw new Error("Etiqueta incorrecta");
    registerView();
    if (!loginCard.innerHTML.includes('id="register-form"') || !loginCard.innerHTML.includes('href="./portal.html"')) throw new Error("Registro incorrecto");
    const data = fixtures.userData;
    Object.assign(state, { user: publicAccount(fixtures.user), resources: data.resources.resources.map(publicResource), prompts: data.prompts.prompts, promptCategories: data.prompts.categories, accountRequests: data["account-requests"].requests });
    for (const page of ["inicio","biblioteca","prompts","cuentas","ayuda","guardados","avisos","entretenimiento","extras"]) {
      state.page = page; state.area = page === "biblioteca" ? "estudio" : ""; renderApp(); checkMarkup(page);
    }
    if (normalizePortalRoute("admin").page !== "inicio") throw new Error("Acceso incorrecto");
    if (normalizePortalRoute("biblioteca","docencia").area !== "estudio") throw new Error("Área incorrecta");
    const d = fixtures.adminData;
    Object.assign(state, { user: publicAccount(fixtures.admin), resources: d.resources.resources.map(publicResource), prompts: d.prompts.prompts, promptCategories: d.prompts.categories, users: d.users.users.map(publicAccount), activity: d.activity.activity.map(publicActivity), accountRequests: d["account-requests"].requests, masiAdmin: d["masi-credits"], page: "admin", area: "" });
    for (const tab of ["overview","resources","users","requests","credits","activity","support"]) { state.adminTab = tab; renderApp(); checkMarkup("admin/" + tab); }
    state.page = "extras"; state.masiOpen = true; renderApp(); checkMarkup("Masi abierto");
    if (!root.innerHTML.includes('masi-avatar.png') || !root.innerHTML.includes('masi.png')) throw new Error("Nuevo Masi no renderizado");
    if (!root.innerHTML.includes('id="masi-drawer"')) throw new Error("Asistente no renderizado");
    if (root.innerHTML.indexOf('id="masi-drawer"') < root.innerHTML.indexOf('id="main-content"')) throw new Error("Masi debe estar dentro del contenido, no superpuesto al encabezado");
    state.masiOpen = false; renderApp(); checkMarkup("Masi cerrado");
    if (root.innerHTML.includes('id="masi-drawer"')) throw new Error("Masi cerrado no debe ocupar espacio");
  `, context);
  console.log("OK: " + count + " comprobaciones de rutas/API; 9 vistas de usuario, 7 secciones admin, login, registro y Masi, sin IDs duplicados.");
} finally {
  await new Promise(resolve => server.close(resolve));
}

