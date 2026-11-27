// Light/dark theme and ES/EN language for every design, with the same rules
// as the original site (script.js): whatever the visitor picked before and, if
// they never picked, what their system/browser asks for. Uses the same
// localStorage keys ("theme" and "lang"), so the choice is shared with the site.
//
// Also the light mode (class "ligero" on <html>): each design drops its
// costliest effects under it. It turns on by itself on modest hardware or when
// the page can't keep a smooth frame rate, and a third button lets the visitor
// override it either way. Scripts check the class and listen for "modo".
//
// Loaded in the <head> without defer, right after comun/textos.js: the theme
// is set before the first paint so the wrong mode never flashes, and the
// language's dictionary is requested at once. The buttons are mounted in the
// page's first [data-prefs] once the DOM is ready; pages without one (inicio,
// the 404) still get their language. Texts come from comun/textos.js.
(function () {
  const raiz = document.documentElement;

  /** Initial theme: the stored one or, if none, the system's. */
  function temaInicial() {
    try {
      const t = localStorage.getItem("theme");
      if (t === "dark" || t === "light") return t;
    } catch (e) {}
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  // Spanish only for Spanish speakers, English for everyone else: the site
  // targets international remote work.
  /** Initial language: the stored one or, if none, the browser's. */
  function idiomaInicial() {
    try {
      const l = localStorage.getItem("lang");
      if (l === "es" || l === "en") return l;
    } catch (e) {}
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    return /^es\b/i.test(nav) ? "es" : "en";
  }

  /** Stores a preference; without storage (private mode) it only lasts the visit. */
  function guardar(clave, valor) {
    try {
      localStorage.setItem(clave, valor);
    } catch (e) {}
  }

  /** Reads a stored value; without storage (private mode) there is none. */
  function leer(clave) {
    try {
      return localStorage.getItem(clave);
    } catch (e) {
      return null;
    }
  }

  /**
   * Hardware hints of a low-end device, available before the first paint.
   * deviceMemory only exists in Chromium; elsewhere the frame-rate probe decides.
   */
  function equipoModesto() {
    const nucleos = navigator.hardwareConcurrency || 8;
    const memoria = navigator.deviceMemory || 8;
    const ahorro = navigator.connection && navigator.connection.saveData;
    return Boolean(ahorro) || nucleos <= 2 || memoria <= 2 || (nucleos <= 4 && memoria <= 4);
  }

  // The visitor's own choice ("ligero" / "completo") always wins; without one,
  // an earlier detection ("modo-auto") or the hardware hints decide.
  const elegido = leer("modo");
  let detectado = !elegido && (leer("modo-auto") === "ligero" || equipoModesto());

  const textos = window.textos;
  raiz.dataset.theme = temaInicial();
  raiz.classList.toggle("ligero", elegido ? elegido === "ligero" : detectado);
  raiz.lang = idiomaInicial();
  textos.cargar(raiz.lang); // start the request now; it's applied once the DOM exists

  const icono = (d) =>
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const LUNA = icono('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>');
  const SOL = icono('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');

  const PLUMA = icono('<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5zM16 8 2 22M17.5 15H9"/>');

  let botonTema = null;
  let botonIdioma = null;
  let botonModo = null;

  /** Applies the theme and syncs the button. */
  function aplicarTema(tema) {
    raiz.dataset.theme = tema;
    if (!botonTema) return;
    const oscuro = tema === "dark";
    botonTema.setAttribute("aria-pressed", String(oscuro));
    // SVG instead of ☀/☾: not every font has those glyphs, and they showed up as boxes.
    botonTema.innerHTML = oscuro ? SOL : LUNA;
    botonTema.setAttribute("aria-label", textos.t(oscuro ? "ui.tema_claro" : "ui.tema_oscuro"));
    botonTema.title = textos.t("ui.tema");
  }

  /** Labels the language button in the current language. */
  function rotularIdioma() {
    if (!botonIdioma) return;
    botonIdioma.textContent = textos.t("ui.boton_idioma");
    botonIdioma.setAttribute("aria-label", textos.t("ui.cambiar_idioma"));
  }

  /** Syncs the light-mode button; it warns when leaving a mode chosen for this device. */
  function rotularModo() {
    if (!botonModo) return;
    const ligero = raiz.classList.contains("ligero");
    botonModo.setAttribute("aria-pressed", String(ligero));
    botonModo.setAttribute("aria-label", textos.t("ui.modo"));
    botonModo.title = textos.t(ligero ? (detectado ? "ui.modo_detectado" : "ui.modo_activo") : "ui.modo_inactivo");
  }

  /**
   * Turns light mode on or off and tells the page's scripts ("modo" event).
   * @param {boolean} ligero
   */
  function aplicarModo(ligero) {
    raiz.classList.toggle("ligero", ligero);
    rotularModo();
    document.dispatchEvent(new CustomEvent("modo", { detail: { ligero } }));
  }

  /** Shows a short notice that light mode turned on by itself, with a way back. */
  function avisarModo() {
    const aviso = document.createElement("div");
    aviso.className = "aviso-modo";
    aviso.setAttribute("role", "status");
    aviso.innerHTML = '<p></p><button type="button"></button>';
    aviso.querySelector("p").textContent = textos.t("ui.modo_aviso");
    const volver = aviso.querySelector("button");
    volver.textContent = textos.t("ui.modo_completo");
    volver.addEventListener("click", () => {
      guardar("modo", "completo");
      detectado = false;
      aplicarModo(false);
      aviso.remove();
    });
    document.body.appendChild(aviso);
    // Long enough to read it; it stays while the visitor is using it.
    const cerrar = () => (aviso.matches(":hover, :focus-within") ? setTimeout(cerrar, 2000) : aviso.remove());
    setTimeout(cerrar, 9000);
  }

  /**
   * Measures real frame times while the page is busy (the load and each
   * scroll) and switches to light mode after two choppy windows. An idle page
   * runs at full rate even on slow machines, so only busy moments count; and
   * one slow window may be a one-off hitch (a video decoding), not the device.
   */
  function vigilarFluidez() {
    const MINIMO = 20;      // samples a window needs to be judged
    const LENTO = 28;       // median ms per frame above which it feels choppy
    // Frames that miss two refreshes: without a GPU the scroll stays smooth on
    // the main thread while these pile up, and the median never notices them.
    const TIRON = 34;
    const TIRONES = 0.1;    // share of those that makes a window choppy (a fine device stays under 2%)
    const VENTANAS = 4;     // after this many smooth windows, stop watching
    const LENTAS = 2;       // slow windows needed to switch
    let muestras = [];
    let previo = 0;
    let hasta = 0;
    let midiendo = false;
    let fluidas = 0;
    let lentas = 0;

    /** Collects one frame time while the window lasts. */
    const tick = (t) => {
      // Above 250 ms it's a tab switch or a hitch, not the frame rate.
      if (previo && t - previo < 250) muestras.push(t - previo);
      previo = t;
      if (t < hasta && !document.hidden) return requestAnimationFrame(tick);
      midiendo = false;
      previo = 0;
      juzgar();
    };

    /** Judges a finished window and frees the listener once it's settled. */
    const juzgar = () => {
      if (muestras.length < MINIMO) return;
      const orden = muestras.sort((a, b) => a - b);
      const mediana = orden[orden.length >> 1];
      const tirones = orden.filter((d) => d > TIRON).length / orden.length;
      muestras = [];
      if (mediana > LENTO || tirones >= TIRONES) lentas++;
      else fluidas++;
      if (lentas >= LENTAS) {
        removeEventListener("scroll", alDesplazar);
        detectado = true;
        guardar("modo-auto", "ligero");
        aplicarModo(true);
        avisarModo();
      } else if (fluidas >= VENTANAS) {
        removeEventListener("scroll", alDesplazar);
      }
    };

    /** Opens (or extends) a measuring window of ms milliseconds. */
    const medir = (ms) => {
      hasta = performance.now() + ms;
      if (midiendo || document.hidden) return;
      midiendo = true;
      requestAnimationFrame(tick);
    };

    const alDesplazar = () => medir(400);
    addEventListener("scroll", alDesplazar, { passive: true });
    if (document.readyState === "complete") medir(2000);
    else addEventListener("load", () => medir(2000), { once: true });
  }

  document.addEventListener("idioma", () => {
    rotularIdioma();
    rotularModo();
    aplicarTema(raiz.dataset.theme);
    if (window.avance) window.avance.medir();
  });

  /** Creates both buttons inside the [data-prefs] container. */
  function montar() {
    const caja = document.querySelector("[data-prefs]");
    if (caja) {
      caja.classList.add("prefs");
      caja.innerHTML =
        '<button class="prefs__btn prefs__btn--idioma" type="button"></button>' +
        '<button class="prefs__btn" type="button"></button>' +
        `<button class="prefs__btn prefs__btn--modo" type="button">${PLUMA}</button>`;
      [botonIdioma, botonTema, botonModo] = caja.querySelectorAll("button");
      botonIdioma.addEventListener("click", () => {
        const siguiente = raiz.lang === "en" ? "es" : "en";
        guardar("lang", siguiente);
        textos.usar(siguiente);
      });
      botonTema.addEventListener("click", () => {
        const siguiente = raiz.dataset.theme === "dark" ? "light" : "dark";
        guardar("theme", siguiente);
        aplicarTema(siguiente);
      });
      botonModo.addEventListener("click", () => {
        const ligero = !raiz.classList.contains("ligero");
        guardar("modo", ligero ? "ligero" : "completo");
        // A choice made by hand is no longer "detected": the warning goes away.
        if (!ligero) detectado = false;
        aplicarModo(ligero);
        document.querySelectorAll(".aviso-modo").forEach((a) => a.remove());
      });
    }
    textos.usar(raiz.lang);
    // Already light, or the visitor chose: nothing to find out.
    if (!elegido && !raiz.classList.contains("ligero")) vigilarFluidez();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();
})();
