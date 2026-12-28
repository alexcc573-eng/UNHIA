"use strict";
if (location.hostname.endsWith(".github.io")) {
  for (const link of document.querySelectorAll('a[href^="./portal.html"]:not([data-demo-link])')) {
    const url = new URL(link.href);
    link.href = "https://unhia-portal-production.up.railway.app/portal.html" + url.search + url.hash;
  }
  const demoLink = document.querySelector("[data-demo-link]");
  if (demoLink) demoLink.hidden = false;
}
const menuButton = document.querySelector(".mobile-menu-toggle");
const siteNav = document.querySelector("#site-nav");
if (menuButton && siteNav) {
  const desktop = window.matchMedia("(min-width: 1120px)");
  const setMenu = open => {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    siteNav.classList.toggle("is-open", open);
  };
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
  siteNav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    setMenu(false);
    const target = link.hash && document.getElementById(link.hash.slice(1));
    if (target && !desktop.matches && link.origin === location.origin && link.pathname === location.pathname) {
      target.setAttribute("tabindex", "-1");
      target.focus({preventScroll:true});
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenu(false); menuButton.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!siteNav.contains(event.target) && !menuButton.contains(event.target) && menuButton.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  desktop.addEventListener("change", () => setMenu(false));
}
const form = document.querySelector("#demo-form");
const output = document.querySelector("#demo-output");
const status = document.querySelector("#copy-status");
const copy = document.querySelector("#copy-demo");
const templates = {
  estudio: topic => "Explícame el tema de " + topic + " en palabras sencillas. Incluye ejemplos prácticos y tres preguntas para comprobar lo aprendido.",
  docencia: topic => "Diseña una sesión de aprendizaje sobre " + topic + ". Incluye propósito, inicio, desarrollo, cierre y criterios de evaluación. Adapta las actividades al nivel de mis estudiantes.",
  investigacion: topic => "Ayúdame a delimitar una investigación sobre " + topic + ". Propón preguntas, objetivos y una ruta metodológica. Distingue sugerencias de hechos verificables y no inventes fuentes.",
  trabajo: topic => "Ayúdame a planificar un proyecto sobre " + topic + ". Define el objetivo, los pasos, los recursos, los posibles riesgos y cómo evaluar los resultados."
};
if (form && output && copy && status) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    const task = document.querySelector("#demo-task").value;
    const topic = document.querySelector("#demo-topic").value.trim() || "energías renovables";
    output.textContent = (templates[task] || templates.estudio)(topic);
    status.textContent = "";
  });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(output.textContent);
      status.textContent = "Prompt copiado.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      status.textContent = "Prompt seleccionado. Usa la opción de copiar de tu dispositivo.";
    }
  });
}

