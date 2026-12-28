"use strict";

// Use the visual viewport when the on-screen keyboard shrinks it. Do not
// interfere with pinch zoom; native page/dialog scrolling remains available.
(() => {
  const viewport = window.visualViewport;
  const style = document.documentElement.style;
  let frame = 0;
  let previousHeight = 0;
  const ensureFocused = (height, top) => {
    const active = document.activeElement;
    if (!active?.matches("input, select, textarea, button, a[href], summary, [contenteditable=true]")) return;
    const bounds = active.getBoundingClientRect();
    if (bounds.bottom > top + height - 12 || bounds.top < top + 12) {
      active.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
  };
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
    if (previousHeight && height < previousHeight - 40) ensureFocused(height, top);
    previousHeight = height;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  viewport?.addEventListener("resize", schedule);
  viewport?.addEventListener("scroll", schedule);
  window.addEventListener("resize", schedule);
  update();

  // Preserve keyboard focus visibility in short/keyboard-reduced viewports.
  document.addEventListener("focusin", () => {
    if (window.innerHeight < 550 && (!viewport || Math.abs(viewport.scale - 1) < .05)) {
      requestAnimationFrame(() => ensureFocused(viewport?.height ?? window.innerHeight, viewport?.offsetTop ?? 0));
    }
  });

  // Label stacked table cells and preserve the table's semantic relationships.
  const enhance = () => {
    document.querySelectorAll(".table-wrap:not([tabindex])").forEach(region => {
      region.tabIndex = 0;
      region.setAttribute("role", "region");
      const caption = region.querySelector("caption")?.textContent.trim();
      region.setAttribute("aria-label", caption || "Tabla de datos");
      const table = region.querySelector("table");
      if (!table) return;
      table.setAttribute("role", "table");
      table.querySelectorAll("thead, tbody").forEach(group => group.setAttribute("role", "rowgroup"));
      const headers = [...table.querySelectorAll("thead th")].map(th => th.textContent.trim());
      table.querySelectorAll("tr").forEach(row => {
        row.setAttribute("role", "row");
        [...row.cells].forEach((cell, index) => {
          cell.setAttribute("role", cell.tagName === "TH" ? (cell.scope === "row" ? "rowheader" : "columnheader") : "cell");
          if (row.parentElement.tagName === "TBODY" && cell.colSpan === 1 && headers[index]) {
            cell.dataset.cellLabel = headers[index];
          }
        });
      });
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
