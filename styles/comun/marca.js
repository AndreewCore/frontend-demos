// Brand identity shared by every design and inicio: the AC record.
//  - The logo: every [data-marca] link gets the same record as inicio's disc.
//    Clicking it spins it and closes the page into it on the way back to inicio,
//    which opens with the wheel already on this design (?d=<folder>).
//  - The record transition: a vinyl that grows from a record (the AC logo when
//    switching designs, inicio's disc on Enter) and opens the next page from
//    its own AC logo, instead of a plain page load.
//
// Loaded in the <head> without defer, after comun/preferencias.js: an incoming
// transition must cover the page from its very first paint.
(function () {
  const raiz = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The record is a full-screen animated mask: on a slow device (light mode,
  // set by comun/preferencias.js just before this file) it's a plain page load.
  const sinDisco = () => reduceMotion || raiz.classList.contains("ligero");
  const CLAVE = "disco-transicion";
  const DURACION = 560;
  const EASE = "cubic-bezier(.65, 0, .35, 1)";

  // "AC" from inicio's label (Bricolage Grotesque 800, slanted) as outlines, so
  // the record looks the same in every design without loading that font.
  const AC =
    "M0.33 0 11.98 -19.8H18.86L20.59 0H15.32L14.66 -15.98H14.27L5.59 0ZM5.17 -3.66 5.99 -6.95H19.1L18.27 -3.66Z" +
    "M30.9 0.42Q28.51 0.42 26.84 -0.26Q25.16 -0.94 24.24 -2.26Q23.31 -3.59 23.14 -5.46Q22.96 -7.34 23.56 -9.73Q24.17 -12.18 25.31 -14.12" +
    "Q26.46 -16.05 28.05 -17.42Q29.65 -18.79 31.6 -19.51Q33.55 -20.22 35.8 -20.22Q37.62 -20.22 38.96 -19.74Q40.31 -19.27 41.11 -18.39" +
    "Q41.9 -17.5 42.13 -16.28Q42.36 -15.06 41.96 -13.59L37.23 -12.55Q37.55 -13.78 37.28 -14.6Q37 -15.42 36.31 -15.86Q35.62 -16.29 34.65 -16.29" +
    "Q33.83 -16.29 32.96 -15.96Q32.09 -15.62 31.28 -14.87Q30.47 -14.13 29.81 -12.94Q29.14 -11.75 28.71 -10.03Q28.15 -7.79 28.41 -6.35" +
    "Q28.67 -4.9 29.61 -4.19Q30.55 -3.48 31.99 -3.48Q33.5 -3.48 34.5 -4.15Q35.5 -4.81 36.12 -5.85Q36.73 -6.9 37 -8.04L41.16 -7.44" +
    "Q40.78 -5.81 39.99 -4.38Q39.21 -2.95 37.96 -1.87Q36.71 -0.79 34.96 -0.18Q33.21 0.42 30.9 0.42Z";

  /**
   * The AC record as SVG: grooves (they spin), then the still label. The label
   * is bigger than on inicio's disc (55 % of the radius, not 33 %) so "AC" still
   * reads at logo size.
   */
  function disco() {
    const surcos = [];
    for (let r = 64; r <= 92; r += 6.5) {
      surcos.push(`<circle r="${r}" fill="none" stroke="${r % 13 < 6.5 ? "#232326" : "#18181a"}" stroke-width="1.6"/>`);
    }
    return (
      `<svg class="marca-ac__disco" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">` +
      `<g class="marca-ac__surcos"><circle r="99" fill="#0c0c0d" stroke="#3b3b3d" stroke-width="2"/>${surcos.join("")}` +
      `<path d="M 66 -44 A 79 79 0 0 1 79 0" fill="none" stroke="#3a3a3e" stroke-width="5" stroke-linecap="round"/></g>` +
      `<circle r="58" fill="#050506"/><circle r="55" fill="#7cc8ff"/>` +
      `<circle r="49" fill="none" stroke="#050506" stroke-opacity=".22" stroke-width="1.5"/>` +
      `<path d="${AC}" fill="#050506" transform="scale(1.75) translate(-22.3 10.6)"/></svg>`
    );
  }

  /* ---------- Record transition ---------- */

  let velo = null;

  /** Center of an element, or of the screen if it's missing or hidden. */
  function centro(el) {
    const r = el && el.getBoundingClientRect();
    if (!r || (!r.width && !r.height && !r.left && !r.top)) return { x: innerWidth / 2, y: innerHeight / 2 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /** Distance from a point to the farthest corner of the screen. */
  const alcance = ({ x, y }) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2;

  /**
   * The full-screen vinyl, centered on a point. With `hueco` it's a sheet with a
   * round hole (the page shows through it); without it, a round record.
   */
  function prepararVelo(p, hueco) {
    if (!velo) {
      velo = document.createElement("div");
      velo.className = "disco-velo";
      velo.setAttribute("aria-hidden", "true");
      raiz.appendChild(velo);
    }
    velo.classList.toggle("disco-velo--hueco", hueco);
    velo.style.setProperty("--velo-x", `${p.x}px`);
    velo.style.setProperty("--velo-y", `${p.y}px`);
    return velo;
  }

  /** Animates the vinyl's radius; resolves when it's done. */
  function animar(p, hueco, desde, hasta) {
    const el = prepararVelo(p, hueco);
    el.style.setProperty("--velo-r", `${hasta}px`);
    const anim = el.animate([{ "--velo-r": `${desde}px` }, { "--velo-r": `${hasta}px` }], { duration: DURACION, easing: EASE });
    return anim.finished.catch(() => {});
  }

  /**
   * Leaves for another page with the record transition.
   * @param {string} url Destination.
   * @param {object} o
   * @param {"cubrir"|"cerrar"} o.efecto "cubrir": a record grows from `desde` until it
   *   covers the screen. "cerrar": the page shrinks into `desde`.
   * @param {Element} [o.desde] Where the transition starts (screen center if missing).
   * @param {string} o.abrir Selector of what the next page opens from.
   */
  function salir(url, { efecto, desde, abrir }) {
    if (sinDisco()) {
      location.href = url;
      return;
    }
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify({ abrir, t: Date.now() }));
    } catch (e) {}
    const p = centro(desde);
    const fin = efecto === "cerrar" ? animar(p, true, alcance(p), 0) : animar(p, false, 0, alcance(p));
    fin.then(() => (location.href = url));
  }

  // An incoming transition: the page starts covered (also before its body
  // exists) and opens once its texts are in, from the element the last page asked for.
  let entrada = null;
  try {
    entrada = JSON.parse(sessionStorage.getItem(CLAVE));
    sessionStorage.removeItem(CLAVE);
  } catch (e) {}
  if (entrada && Date.now() - entrada.t < 4000 && !sinDisco()) {
    raiz.classList.add("disco-entrando");
    let abierto = false;
    const abrir = () => {
      if (abierto) return;
      abierto = true;
      const p = centro(document.querySelector(entrada.abrir));
      prepararVelo(p, true).style.setProperty("--velo-r", "0px");
      raiz.classList.remove("disco-entrando");
      document.dispatchEvent(new CustomEvent("disco-abre"));
      animar(p, true, 0, alcance(p)).then(() => velo && velo.remove());
    };
    // comun/textos.js fires "idioma" once the page has its texts; the timeout
    // matches its own, in case the dictionary never arrives.
    document.addEventListener("idioma", () => requestAnimationFrame(abrir), { once: true });
    setTimeout(abrir, 1600);
  }

  // Coming back with "back", the browser restores the page as it left: covered.
  addEventListener("pageshow", (e) => {
    if (!e.persisted || !velo) return;
    velo.remove();
    velo = null;
    document.querySelectorAll(".marca-ac--gira").forEach((a) => a.classList.remove("marca-ac--gira"));
  });

  /* ---------- The logo ---------- */

  /** Fills every [data-marca] link with the record and makes it spin back to inicio. */
  function montar() {
    const actual = window.opcionActual ? window.opcionActual() : -1;
    document.querySelectorAll("[data-marca]").forEach((a) => {
      a.classList.add("marca-ac");
      a.insertAdjacentHTML("afterbegin", disco());
      if (actual >= 0) a.href = `${document.body.dataset.raiz || "../"}../index.html?d=${window.OPCIONES[actual].carpeta}`;
      a.addEventListener("click", (e) => {
        // A new tab or window keeps the browser's behavior.
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        a.classList.add("marca-ac--gira");
        salir(a.href, { efecto: "cerrar", desde: a, abrir: "#disc" });
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();

  window.marca = { salir };
})();
