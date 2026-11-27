// Design wheel (3D cylinder), ← → navigation and the entrance cascade.
// Needs comun/opciones.js and comun/marca.js loaded first and a <nav data-rueda> on the page;
// the current design is worked out from the URL (window.opcionActual).
(function () {
  const opciones = window.OPCIONES;
  const n = opciones.length;
  const actual = Math.max(0, window.opcionActual());
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURACION = 420;

  const nav = document.querySelector("[data-rueda]");
  let items = [];
  let pista = null;
  let pos = actual;      // Continuous wheel position (an index with decimals).
  let saliendo = false;

  const flecha = (d) =>
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

  /** Shortest circular distance from i to p, in the range [-n/2, n/2). */
  function distancia(i, p) {
    return ((((i - p) % n) + n + n / 2) % n) - n / 2;
  }

  /** Builds the buttons and the wheel items inside the <nav>. */
  function montar() {
    nav.classList.add("rueda");
    nav.innerHTML = `
      <button class="rueda__flecha" type="button" data-dir="-1">${flecha("M19 12H5M11 18l-6-6 6-6")}</button>
      <div class="rueda__pista">${opciones
        .map((o, i) => `<a class="rueda__item" href="${window.urlOpcion(i)}"${i === actual ? ' aria-current="page"' : ""}></a>`)
        .join("")}</div>
      <button class="rueda__flecha" type="button" data-dir="1">${flecha("M5 12h14M13 6l6 6-6 6")}</button>`;
    pista = nav.querySelector(".rueda__pista");
    items = [...pista.querySelectorAll(".rueda__item")];
    rotular();

    nav.querySelectorAll("[data-dir]").forEach((b) =>
      b.addEventListener("click", () => ir(Number(b.dataset.dir)))
    );
    items.forEach((a, i) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const d = Math.round(distancia(i, pos));
        if (d) ir(d);
      })
    );
  }

  /** Sets titles and labels in the page's current language (set by comun/preferencias.js). */
  function rotular() {
    const t = window.textos.t;
    nav.setAttribute("aria-label", t("ui.rueda"));
    // The arrows name where they lead, so a screen reader user knows before leaving the page.
    const vecino = (dir) => window.nombreOpcion((((actual + dir) % n) + n) % n);
    nav.querySelector('[data-dir="-1"]').setAttribute("aria-label", t("ui.rueda_anterior", { nombre: vecino(-1) }));
    nav.querySelector('[data-dir="1"]').setAttribute("aria-label", t("ui.rueda_siguiente", { nombre: vecino(1) }));
    items.forEach((a, i) => (a.textContent = window.nombreOpcion(i)));
  }

  /** Places each item on the cylinder according to the wheel's continuous position. */
  function pintar() {
    const ancho = pista.clientWidth;
    // The narrower the track, the wider the angles, so items don't overlap.
    const paso = ancho < 360 ? 62 : ancho < 520 ? 48 : ancho < 800 ? 32 : 24;
    const radio = (ancho / 2) * 0.95;
    items.forEach((el, i) => {
      const ang = distancia(i, pos) * paso;
      const cos = Math.cos((ang * Math.PI) / 180);
      const visible = Math.abs(ang) < 90;
      const x = Math.sin((ang * Math.PI) / 180) * radio;
      el.style.transform = `translate(-50%, -50%) translateX(${x}px) rotateY(${ang * 0.55}deg) scale(${0.7 + 0.3 * cos})`;
      el.style.opacity = visible ? String(Math.max(0.15, cos ** 1.6)) : "0";
      el.style.zIndex = String(Math.round(cos * 100));
      el.style.pointerEvents = visible ? "" : "none";
      el.tabIndex = visible ? 0 : -1;
      el.classList.toggle("actual", Math.abs(distancia(i, pos)) < 0.5);
    });
  }

  /** Spins the wheel from the current position to `destino`, with easing. */
  function girar(destino) {
    const desde = pos;
    const t0 = performance.now();
    const paso = (t) => {
      const k = reduceMotion ? 1 : Math.min(1, (t - t0) / DURACION);
      pos = desde + (destino - desde) * (1 - (1 - k) ** 3);
      pintar();
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  /**
   * Switches design: spins the wheel while a record grows from the AC logo and
   * covers the page (comun/marca.js); the next design opens from its own AC logo.
   * @param {number} dir Steps to spin (positive = next), wrapping at both ends.
   */
  function ir(dir) {
    if (saliendo) return;
    saliendo = true;
    const destino = (((actual + dir) % n) + n) % n;
    const boton = nav.querySelector(`[data-dir="${Math.sign(dir)}"]`);
    if (boton) boton.classList.add("pulsada");
    girar(actual + dir);
    const logo = document.querySelector("[data-marca]") || pista;
    window.marca.salir(window.urlOpcion(destino), { efecto: "cubrir", desde: logo, abrir: "[data-marca]" });
  }

  /** Numbers the children of each [data-cascada] so they come in one after another. */
  function cascada() {
    let i = 0;
    document.querySelectorAll("[data-cascada]").forEach((cont) => {
      [...cont.children].forEach((hijo) => {
        hijo.classList.add("sube");
        hijo.style.setProperty("--orden", String(Math.min(i++, 12)));
      });
    });
  }

  addEventListener("keydown", (e) => {
    // Alt+← is the browser's "back", and in a text field the arrows move the caret.
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); ir(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); ir(-1); }
  });

  // Coming back with "back", the browser restores the page as it left (empty).
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    saliendo = false;
    pos = actual;
    nav.querySelectorAll(".pulsada").forEach((b) => b.classList.remove("pulsada"));
    pintar();
  });

  addEventListener("resize", () => pista && pintar());
  document.addEventListener("idioma", () => pista && rotular());

  if (nav) {
    montar();
    pintar();
  }
  cascada();
})();
