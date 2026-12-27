"use strict";

(() => {
  const avatar = '<span class="masi-face" aria-hidden="true"><i></i><i></i><b></b></span>';
  const guest = (demo = false) => `<details class="masi-guest"><summary class="masi-launcher" aria-label="Abrir ayuda de Masi">${avatar}<span>Masi</span></summary>
    <aside class="masi-guest-panel" aria-label="Ayuda de Masi">
      <h2>Hola, soy Masi</h2><p>En el portal puedo ayudarte a encontrar recursos y solicitar servicios.</p>
      <a href="./index.html">Volver a la portada</a><a href="./portal.html">Ir al portal</a>${demo ? "" : '<a href="./portal.html?registro=1">Crear cuenta Lite gratis</a>'}
    </aside></details>`;
  window.UNHIA_MASI = { avatar, guest };
  const footer = document.querySelector(".footer .wrap");
  if (footer) footer.insertAdjacentHTML("beforeend", guest());
})();
