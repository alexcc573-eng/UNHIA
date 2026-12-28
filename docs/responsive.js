"use strict";

// Use the visual viewport when the on-screen keyboard shrinks it. Do not
// interfere with pinch zoom; native page/dialog scrolling remains available.
(() => {
  const viewport = window.visualViewport;
  const style = document.documentElement.style;
  let frame = 0;
  let previousHeight = 0;
  const update = () => {
    frame = 0;
    const zoomed = viewport && Math.abs(viewport.scale - 1) > .05;
    if (zoomed) {
      style.removeProperty("--unhia-vv-height");
      style.removeProperty("--unhia-vv-top");
      previousHeight = 0;
      return;
    }
    const height = viewport?.height ?? window.innerHeight;
    const top = viewport?.offsetTop ?? 0;
    style.setProperty("--unhia-vv-height", `${Math.round(height)}px`);
    style.setProperty("--unhia-vv-top", `${Math.round(top)}px`);
    const active = document.activeElement;
    if (previousHeight && height < previousHeight - 40 &&
        active?.matches("input:not([type=checkbox]):not([type=radio]), select, textarea, [contenteditable=true]")) {
      const bounds = active.getBoundingClientRect();
      if (bounds.bottom > top + height - 12 || bounds.top < top + 12) {
        active.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      }
    }
    previousHeight = height;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  viewport?.addEventListener("resize", schedule);
  viewport?.addEventListener("scroll", schedule);
  window.addEventListener("resize", schedule);
  update();

  // Make horizontal data-table regions keyboard-scrollable, not the page.
  const enhance = () => {
    document.querySelectorAll(".table-wrap:not([tabindex])").forEach(region => {
      region.tabIndex = 0;
      region.setAttribute("role", "region");
      const caption = region.querySelector("caption")?.textContent.trim();
      region.setAttribute("aria-label", caption ? `${caption}: tabla desplazable` : "Tabla desplazable");
    });
  };
  enhance();
  const app = document.getElementById("app");
  if (app) new MutationObserver(enhance).observe(app, { childList: true, subtree: true });

  // Native details provide keyboard activation. Escape and outside clicks
  // dismiss menus; the focus returns to their original summary on Escape.
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
    const open = event.target.closest?.("details[open]") || document.querySelector("details.masi-guest[open]");
    if (open) {
      open.open = false;
      open.querySelector("summary")?.focus();
    }
  });
  document.addEventListener("click", event => {
    document.querySelectorAll(".portal-mobile-menu[open], .profile-menu[open], .masi-guest[open]").forEach(menu => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });
})();
