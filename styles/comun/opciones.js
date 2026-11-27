// Single list of designs: both the disc (inicio/) and every page's wheel read
// it, so they never drift apart. The order is the wheel's order. Names live in
// the shared dictionary under disenos.<carpeta> (see window.nombreOpcion).
window.OPCIONES = ["bento", "factory", "dashboard", "showcase", "stars", "platformer", "papers"].map(
  (carpeta) => ({ carpeta })
);

/**
 * A design's name in the current language.
 * @param {number} i Index in OPCIONES.
 * @returns {string}
 */
window.nombreOpcion = (i) => window.textos.t(`disenos.${window.OPCIONES[i].carpeta}`);

/**
 * Path to a design's main page from the current page.
 * Relative (based on the <body>'s data-raiz) so it also works over file://.
 * @param {number} i Index in OPCIONES.
 * @returns {string}
 */
window.urlOpcion = (i) =>
  `${document.body.dataset.raiz || "../"}${window.OPCIONES[i].carpeta}/index.html`;

/**
 * Index in OPCIONES of the design the current page belongs to, read from the
 * URL (its folder is a path segment), so reordering the wheel never breaks it.
 * Whole segments are compared: "proyectos/" must not match "factory".
 * @returns {number} The index, or -1 outside a design (inicio, 404).
 */
window.opcionActual = () => {
  const segmentos = location.pathname.split("/");
  return window.OPCIONES.findIndex((o) => segmentos.includes(o.carpeta));
};
