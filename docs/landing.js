"use strict";

// The public GitHub Pages cover links to the authenticated companion service.
// Opening a local copy or the hosted portal keeps navigation on the same site.
if (location.hostname.endsWith(".github.io")) {
  const portalOrigin = "https://unhia-portal-production.up.railway.app";
  for (const link of document.querySelectorAll('a[href^="./portal.html"]:not([data-demo-link])')) {
    const area = new URL(link.href).search;
    link.href = `${portalOrigin}/portal.html${area}`;
  }
  document.querySelector("[data-demo-link]").hidden = false;
}

// A single set of links for both desktop and mobile.
const menuButton = document.querySelector(".mobile-menu-toggle");
const siteNav = document.querySelector("#site-nav");
if (menuButton && siteNav) {
  const setMenu = open => {
    menuButton.setAttribute("aria-expanded", String(open));
    siteNav.classList.toggle("is-open", open);
  };
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
  siteNav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    setMenu(false);
    const target = link.hash && document.getElementById(link.hash.slice(1));
    if (target && window.matchMedia("(max-width: 767px)").matches) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuButton.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!siteNav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
  });
  window.matchMedia("(min-width: 768px)").addEventListener("change", () => setMenu(false));
}

