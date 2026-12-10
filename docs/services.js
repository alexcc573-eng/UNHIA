"use strict";

(() => {
  const catalog = {
    netflix: { name: "Netflix", section: "entretenimiento", description: "Películas, series y documentales.", logo: "netflix" },
    youtube: { name: "YouTube Premium", section: "entretenimiento", description: "Videos y música con los beneficios de Premium.", logo: "youtube" },
    disney: { name: "Disney+", section: "entretenimiento", description: "Películas y series de Disney, Pixar, Marvel y más.", logo: "disney" },
    prime: { name: "Amazon Prime Video", section: "entretenimiento", description: "Películas, series y producciones de Amazon.", logo: "prime" },
    crunchyroll: { name: "Crunchyroll", section: "entretenimiento", description: "Anime, desde estrenos hasta series clásicas.", logo: "crunchyroll" },
    canva: { name: "Canva", section: "extras", description: "Diseña presentaciones, infografías y materiales para clase.", logo: "canva" },
    capcut: { name: "CapCut", section: "extras", description: "Edita videos para exposiciones, clases y proyectos.", logo: "capcut" },
  };
  if (typeof module !== "undefined") module.exports = catalog;
  else window.UNHIA_SERVICES = catalog;
})();
