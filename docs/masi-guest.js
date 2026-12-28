"use strict";
(() => {
  const avatar = '<span class="masi-mascot" aria-hidden="true"><img src="./masi-avatar.png" width="120" height="120" alt=""></span>';
  const guest = (demo = false) => `<details class="masi-guest"><summary class="masi-launcher" aria-label="Abrir ayuda de Masi">${avatar}<span>Masi</span></summary>
    <aside class="masi-guest-panel" aria-label="Ayuda de Masi">
      <div class="masi-greeting"><img src="./masi.png" alt="" width="344" height="530" loading="lazy"><div><h2>¡Hola, soy Masi!</h2><p>Tu compañero de aprendizaje. ¿Qué vamos a crear hoy?</p></div></div>
      <p>En el portal puedo orientarte para encontrar recursos, crear prompts y solicitar servicios.</p>
      <a href="./index.html">Volver a la portada</a><a href="./portal.html?page=ayuda">Ir a Masi</a>${demo ? "" : '<a href="./portal.html?registro=1">Crear cuenta Lite gratis</a>'}
    </aside></details>`;
  window.UNHIA_MASI = { avatar, guest };
  const host = document.querySelector("[data-masi-host]") || document.querySelector(".footer .wrap");
  if (host) host.insertAdjacentHTML("beforeend", guest());
})();

