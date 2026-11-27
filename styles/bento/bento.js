// Bento: the tiles drop in and snap into place on load, and visitors can build
// their own bento. They drag tiles to swap them (the size stays with the slot,
// so the grid never breaks), move them with the keyboard from the handle,
// shuffle them or restore the original order. The order is remembered per page.
// The grid sits in a wooden box with a cat peeking over the edge (in the HTML).
(function () {
  const grid = document.querySelector(".bento");
  if (!grid) return;

  const raiz = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURACION = reduceMotion ? 0 : 480;
  const UMBRAL = 6;       // px the mouse must move for a click to become a drag
  const BORDE = 80;       // area next to the window's edge that scrolls while dragging
  const CLAVE = "bento-orden:" + location.pathname.replace(/index\.html$/, "");
  const TAM = /^s\d+$/;

  const piezas = [...grid.children].filter((t) => t.classList.contains("tile"));
  // The size belongs to the slot, not the tile: it's read once from the HTML.
  const huecos = piezas.map((p) => [...p.classList].find((c) => TAM.test(c)));
  const original = piezas.map((_, i) => i);
  let orden = original.slice(); // orden[slot] = index of the tile in it

  const t = window.textos.t;
  const iguales = (a, b) => a.every((v, i) => v === b[i]);

  /** Short text that identifies a tile, for the handle and the announcements. */
  const nombre = (p) => {
    // By priority, not HTML order: the small label comes before the title.
    const el = ["h1", "h2", ".serif", ".lbl"].map((s) => p.querySelector(s)).find(Boolean);
    return (el?.textContent || "").replace(/\s+/g, " ").trim();
  };

  /* ---------- build bar ---------- */

  // The bar, the box, the cat and the chopsticks come in the HTML: if this
  // script created them, they'd arrive after the first paint and push the grid (CLS).
  const barra = document.querySelector(".armado");
  const botonRestaurar = barra.querySelector("[data-restaurar]");
  const aviso = barra.querySelector("[data-aviso]");

  /** Reads a change aloud for screen reader users. */
  const avisar = (clave, vars) => { aviso.textContent = t(clave, vars); };

  /* ---------- handles ---------- */

  const GRIP = '<svg width="16" height="8" viewBox="0 0 16 8" aria-hidden="true" fill="currentColor"><circle cx="2" cy="2" r="1.3"/><circle cx="8" cy="2" r="1.3"/><circle cx="14" cy="2" r="1.3"/><circle cx="2" cy="6" r="1.3"/><circle cx="8" cy="6" r="1.3"/><circle cx="14" cy="6" r="1.3"/></svg>';
  piezas.forEach((p, i) => {
    p.dataset.pieza = i;
    const asa = document.createElement("button");
    asa.type = "button";
    asa.className = "asa";
    asa.setAttribute("aria-pressed", "false");
    asa.setAttribute("aria-describedby", "asa-ayuda");
    asa.innerHTML = GRIP;
    p.prepend(asa);
  });

  /** Labels each handle in the current language. */
  const rotularAsas = () =>
    piezas.forEach((p) => {
      const n = nombre(p);
      p.querySelector(".asa").setAttribute("aria-label", t("bento.asa", { n }));
    });

  /* ---------- placing with FLIP ---------- */

  /** On-screen position of each tile, to animate from there. */
  const medir = () => new Map(piezas.map((p) => [p, p.getBoundingClientRect()]));

  /**
   * Reorders the grid. Each tile takes the size of the slot it lands in and, if
   * the previous positions are given, flies from them to its new spot.
   * @param {number[]} nuevo Tile order per slot.
   * @param {Map<Element, DOMRect>} [antes] Previous positions (without them it doesn't animate).
   */
  function colocar(nuevo, antes) {
    orden = nuevo.slice();
    orden.forEach((indice, hueco) => {
      const p = piezas[indice];
      p.classList.remove(...[...p.classList].filter((c) => TAM.test(c)));
      p.classList.add(huecos[hueco]);
      // Only what changes moves: moving a node drops its focus and pauses its videos.
      if (grid.children[hueco] !== p) grid.insertBefore(p, grid.children[hueco] || null);
    });
    // A <video> taken out of the document pauses, and autoplay doesn't resume it.
    grid.querySelectorAll("video[autoplay]").forEach((v) => v.paused && v.play().catch(() => {}));

    if (antes && DURACION) {
      piezas.forEach((p) => {
        const a = antes.get(p), b = p.getBoundingClientRect();
        if (!a || (Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1)) return;
        p.animate(
          [
            { transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` },
            { transformOrigin: "0 0", transform: "none" },
          ],
          { duration: DURACION, easing: "cubic-bezier(.22, 1, .36, 1)" }
        );
      });
    }
    guardar();
    botonRestaurar.disabled = iguales(orden, original);
  }

  /** Remembers the order; the original isn't stored, so it doesn't stick if the HTML changes. */
  function guardar() {
    try {
      if (iguales(orden, original)) localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, JSON.stringify({ n: piezas.length, orden }));
    } catch (e) {}
  }

  /** Stored order, only if it still fits the page's tiles. */
  function leer() {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE));
      if (d && d.n === piezas.length && [...d.orden].sort((a, b) => a - b).every((v, i) => v === i)) return d.orden;
    } catch (e) {}
    return null;
  }

  /** Swaps the slots of two tiles. */
  const intercambio = (a, b) => {
    const nuevo = orden.slice();
    const ha = nuevo.indexOf(+a.dataset.pieza), hb = nuevo.indexOf(+b.dataset.pieza);
    [nuevo[ha], nuevo[hb]] = [nuevo[hb], nuevo[ha]];
    return nuevo;
  };

  /* ---------- box and cat ---------- */

  // The grid sits inside a box: behind it, the tablecloth (CSS) and the cat's
  // head; in front, its paws resting on the wooden edge.
  const caja = grid.closest(".caja");
  // The exit when switching designs (rueda.js) must take the whole box; the
  // entrance already numbered the tiles, so the attribute can move.
  grid.removeAttribute("data-cascada");
  caja.setAttribute("data-cascada", "");
  const gato = caja.querySelector(".gato");

  // The pupils look at the cursor; computed at most once per frame.
  // The eyes are located from the <svg>, not from the pupil: an already moved
  // pupil would give a different center and drift away on its own.
  const lienzoGato = gato.querySelector("svg");
  const pupilas = [...gato.querySelectorAll(".pupila")];
  const OJOS_X = [66, 92], OJOS_Y = 52, VISTA = [140, 90];
  let pendiente = false, px = 0, py = 0;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduceMotion) return;
    px = e.clientX; py = e.clientY;
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      const r = lienzoGato.getBoundingClientRect();
      const oy = r.top + (OJOS_Y / VISTA[1]) * r.height;
      pupilas.forEach((pu, i) => {
        const ox = r.left + (OJOS_X[i] / VISTA[0]) * r.width;
        const dx = px - ox, dy = py - oy;
        const d = Math.hypot(dx, dy) || 1, k = Math.min(4, d / 40);
        pu.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k * 0.4}px)`;
      });
    });
  }, { passive: true });

  // Click the cat: it jumps and says something in a speech bubble.
  const FRASES = ["bento.gato_1", "bento.gato_2", "bento.gato_3", "bento.gato_4"];
  let frase = 0, finGlobo;
  const botonGato = gato.querySelector(".gato__boton");
  const globo = gato.querySelector(".gato__globo");
  botonGato.addEventListener("click", () => {
    globo.textContent = t(FRASES[frase % FRASES.length]);
    frase++;
    globo.classList.add("visible");
    gato.classList.remove("salta");
    void gato.offsetWidth; // restarts the animation on repeated clicks
    gato.classList.add("salta");
    clearTimeout(finGlobo);
    finGlobo = setTimeout(() => globo.classList.remove("visible"), 1600);
  });

  /**
   * Ducks the cat behind the edge while the tiles move.
   * @param {number} [ms] When it peeks out again; without it, it stays down.
   */
  const agacharGato = (ms) => {
    caja.classList.add("gato-fuera");
    clearTimeout(agacharGato.t);
    if (ms !== undefined) agacharGato.t = setTimeout(() => caja.classList.remove("gato-fuera"), ms);
  };

  /* ---------- shuffle and restore ---------- */

  /** Shuffles the tiles at random (always different from the current order). */
  function barajar() {
    if (piezas.length < 2) return;
    let nuevo;
    do {
      nuevo = orden.slice();
      for (let i = nuevo.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [nuevo[i], nuevo[j]] = [nuevo[j], nuevo[i]];
      }
    } while (iguales(nuevo, orden));
    agacharGato(DURACION + 250);
    colocar(nuevo, medir());
    avisar("bento.aviso_barajado");
  }
  barra.querySelector("[data-barajar]").addEventListener("click", barajar);

  // Chopsticks to the left of the box: on click they clack twice and shuffle.
  const palillos = caja.querySelector(".palillos");
  palillos.addEventListener("click", () => {
    palillos.classList.remove("pinzan");
    void palillos.offsetWidth;
    palillos.classList.add("pinzan");
    setTimeout(barajar, reduceMotion ? 0 : 700);
  });
  // The <svg> lift is the longest animation: when it ends, it resets.
  palillos.addEventListener("animationend", (e) => {
    if (e.target.tagName === "svg") palillos.classList.remove("pinzan");
  });

  botonRestaurar.addEventListener("click", () => {
    agacharGato(DURACION + 250);
    colocar(original, medir());
    avisar("bento.aviso_restaurado");
  });

  /* ---------- pointer dragging ---------- */

  let arr = null;
  let hueco = null;
  let destino = null;

  /** Stops highlighting the tile that would receive the piece. */
  const quitarDestino = () => { destino?.classList.remove("destino"); destino = null; };

  /** Lifts the tile: marks the slot it leaves and detaches it from the grid. */
  function empezar() {
    arr.activo = true;
    getSelection()?.removeAllRanges();
    raiz.classList.add("moviendo");
    const r = arr.pieza.getBoundingClientRect(), g = grid.getBoundingClientRect();
    hueco = document.createElement("div");
    hueco.className = "hueco";
    Object.assign(hueco.style, { left: r.left - g.left + "px", top: r.top - g.top + "px", width: r.width + "px", height: r.height + "px" });
    grid.append(hueco);
    arr.pieza.classList.remove("cae");
    arr.pieza.classList.add("arrastrando");
    agacharGato();
    requestAnimationFrame(desplazar);
  }

  /** Follows the pointer and looks for the tile underneath. */
  function mover() {
    arr.pieza.style.translate = `${arr.px - arr.x0}px ${arr.py - arr.y0 + scrollY - arr.s0}px`;
    const bajo = document.elementFromPoint(arr.px, arr.py)?.closest(".bento > .tile");
    const nuevo = bajo && bajo !== arr.pieza ? bajo : null;
    if (nuevo === destino) return;
    quitarDestino();
    destino = nuevo;
    destino?.classList.add("destino");
  }

  /** Scrolls when the pointer nears the window's edge while dragging. */
  function desplazar() {
    if (!arr || !arr.activo) return;
    const y = arr.py;
    const v = y < BORDE ? -(BORDE - y) / 4 : y > innerHeight - BORDE ? (y - innerHeight + BORDE) / 4 : 0;
    if (v) { scrollBy(0, v); mover(); }
    requestAnimationFrame(desplazar);
  }

  /** Drops the tile: swaps it with the target or returns it to its slot. */
  function soltar() {
    if (!arr) return;
    const { pieza, activo } = arr;
    arr = null;
    if (!activo) return;
    // The click that follows the drop must not open the dragged tile's link.
    const anular = (e) => { e.preventDefault(); e.stopPropagation(); };
    addEventListener("click", anular, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", anular, { capture: true }), 0);

    const antes = medir();
    const objetivo = destino;
    quitarDestino();
    pieza.classList.remove("arrastrando");
    pieza.style.translate = "";
    hueco?.remove();
    hueco = null;
    raiz.classList.remove("moviendo");
    colocar(objetivo ? intercambio(pieza, objetivo) : orden, antes);
    agacharGato(DURACION + 150);
  }

  grid.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || arr) return;
    const pieza = e.target.closest(".bento > .tile");
    if (!pieza) return;
    const desdeAsa = !!e.target.closest(".asa");
    // On touch only the handle drags: the rest of the tile must scroll.
    if (e.pointerType !== "mouse" && !desdeAsa) return;
    if (desdeAsa) e.preventDefault();
    arr = { pieza, id: e.pointerId, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, s0: scrollY, activo: false };
  });

  addEventListener("pointermove", (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    arr.px = e.clientX;
    arr.py = e.clientY;
    if (!arr.activo) {
      if (Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < UMBRAL) return;
      empezar();
    }
    mover();
  });
  addEventListener("pointerup", soltar);
  addEventListener("pointercancel", () => { quitarDestino(); soltar(); });
  // Links and images are draggable by default and would compete with ours.
  grid.addEventListener("dragstart", (e) => e.preventDefault());

  /* ---------- keyboard ---------- */

  let agarrado = null; // { pieza, asa, inicio }
  let recolocando = false;

  /**
   * Places tiles and gives focus back to the handle: moving the node in the DOM drops it.
   * @param {number[]} nuevo
   */
  function colocarConFoco(nuevo) {
    recolocando = true;
    colocar(nuevo, medir());
    agarrado.asa.focus({ preventScroll: true });
    agarrado.pieza.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    recolocando = false;
  }

  /** Human position (1…n) of a tile. */
  const puesto = (p) => orden.indexOf(+p.dataset.pieza) + 1;

  /**
   * Ends grab mode.
   * @param {boolean} cancelar Returns the tile to where it was when grabbed.
   */
  function dejar(cancelar) {
    if (!agarrado) return;
    const { pieza, asa, inicio } = agarrado;
    if (cancelar && !iguales(inicio, orden)) colocarConFoco(inicio);
    asa.setAttribute("aria-pressed", "false");
    pieza.classList.remove("agarrado");
    const n = nombre(pieza), pos = puesto(pieza), total = piezas.length;
    avisar(cancelar ? "bento.aviso_cancelado" : "bento.aviso_soltado", { n, pos, total });
    agarrado = null;
  }

  grid.addEventListener("keydown", (e) => {
    const asa = e.target.closest(".asa");
    if (!asa) return;
    const pieza = asa.closest(".tile");
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (agarrado) return dejar(false);
      agarrado = { pieza, asa, inicio: orden.slice() };
      asa.setAttribute("aria-pressed", "true");
      pieza.classList.add("agarrado");
      const n = nombre(pieza);
      avisar("bento.aviso_agarrado", { n, pos: puesto(pieza), total: piezas.length });
      return;
    }
    if (!agarrado) return;
    if (e.key === "Escape") { e.preventDefault(); dejar(true); return; }
    const paso = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!paso) return;
    // Without this, rueda.js would hear ← → and switch designs.
    e.preventDefault();
    e.stopPropagation();
    const h = orden.indexOf(+pieza.dataset.pieza), h2 = h + paso;
    if (h2 < 0 || h2 >= orden.length) return;
    const nuevo = orden.slice();
    [nuevo[h], nuevo[h2]] = [nuevo[h2], nuevo[h]];
    colocarConFoco(nuevo);
    avisar("bento.aviso_posicion", { pos: h2 + 1, total: piezas.length });
  });

  // Leaving the handle with Tab or a click elsewhere drops the tile where it is.
  grid.addEventListener("focusout", (e) => {
    if (agarrado && !recolocando && e.target === agarrado.asa) dejar(false);
  });

  /* ---------- startup ---------- */

  colocar(leer() || original);
  // The drop replaces rueda.js's generic cascade on the tiles.
  orden.forEach((indice, h) => {
    const p = piezas[indice];
    p.classList.remove("sube");
    p.style.setProperty("--caida", h);
    p.style.setProperty("--giro", (h % 2 ? 4 : -4) + "deg");
    p.classList.add("cae");
    // animationend also bubbles up from children (the pulsing dot): only its own counts.
    const fin = (e) => {
      if (e.target !== p) return;
      p.classList.remove("cae");
      p.removeEventListener("animationend", fin);
    };
    p.addEventListener("animationend", fin);
  });
  rotularAsas();
  document.addEventListener("idioma", rotularAsas);
})();
