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
