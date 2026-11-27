// Actual: the graph-paper desk (a grid with a magnifier under the cursor),
// the rulers along the edges and the sheets that stack up on scroll.

(function () {
  const raiz = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Light mode (comun/preferencias.js): the magnifier repaints the whole desk on
  // every pointer move, so there the grid stays still and at 1x.
  const ligero = () => raiz.classList.contains("ligero");
  const barra = document.querySelector(".topbar");
  const CELDA = 28;       // same as the CSS grid and the ruler ticks
  const MAYOR = 4;        // a strong line every 4 cells
  const RADIO = 120;      // magnifier reach, in px
  const AUMENTO = 0.5;    // how far the magnifier pushes outwards at its center
  const PASO_PILA = 12;   // step by which the edge of each covered sheet peeks out

  /* ---------- desk ---------- */

  const lienzo = document.createElement("canvas");
  const ctx = lienzo.getContext("2d");
  if (!ctx) return;
  lienzo.className = "mesa";
  lienzo.setAttribute("aria-hidden", "true");
  document.body.prepend(lienzo);
  raiz.classList.add("mesa-lista");

  const lectura = document.createElement("div");
  lectura.className = "mesa__lectura";
  lectura.setAttribute("aria-hidden", "true");
  document.body.append(lectura);

  // x/y follow the target with easing; "fuerza" fades in and out the same way.
  const lupa = { x: -999, y: -999, ox: -999, oy: -999, fuerza: 0, meta: 0 };
  let ancho = 0, alto = 0, colores = {}, animando = false, finToque;

  /** Reads the current theme's colors to paint with them. */
  const leerColores = () => {
    const css = getComputedStyle(raiz);
    colores = {
      linea: css.getPropertyValue("--line").trim(),
      acento: css.getPropertyValue("--accent").trim(),
      marca: css.getPropertyValue("--marca").trim(),
    };
  };

  /** Fits the canvas to the window size and the screen density. */
  const medirLienzo = () => {
    const dpr = ligero() ? 1 : Math.min(devicePixelRatio || 1, 2);
    ancho = innerWidth;
    alto = innerHeight;
    lienzo.width = ancho * dpr;
    lienzo.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  /**
   * Displaces a grid point the way a magnifier at (lupa.x, lupa.y) would see it.
   * @returns {[number, number]}
   */
  const deformar = (x, y) => {
    const dx = x - lupa.x, dy = y - lupa.y, d = Math.hypot(dx, dy);
    if (!lupa.fuerza || d >= RADIO || d === 0) return [x, y];
    const k = 1 + AUMENTO * lupa.fuerza * (1 - d / RADIO) ** 2;
    return [lupa.x + dx * k, lupa.y + dy * k];
  };

  /**
   * Draws one grid line; only the stretch crossing the magnifier is subdivided,
   * the rest stays straight so we don't pay for hundreds of points for nothing.
   * @param {boolean} vertical Line at x = pos (otherwise at y = pos).
   * @param {number} pos Fixed coordinate of the line.
   */
  const trazar = (vertical, pos) => {
    const largo = vertical ? alto : ancho;
    const centro = vertical ? lupa.y : lupa.x;
    const cerca = lupa.fuerza > 0 && Math.abs(pos - (vertical ? lupa.x : lupa.y)) < RADIO;
    const puntos = [0];
    if (cerca) {
      for (let t = Math.max(0, centro - RADIO); t < Math.min(largo, centro + RADIO); t += 6) puntos.push(t);
    }
    puntos.push(largo);
    ctx.beginPath();
    puntos.forEach((t, i) => {
      const [x, y] = deformar(vertical ? pos : t, vertical ? t : pos);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  };

  /** Paints the grid and, when active, the magnifier's crosshair. */
  const pintar = () => {
    ctx.clearRect(0, 0, ancho, alto);
    ctx.strokeStyle = colores.linea;
    for (const vertical of [true, false]) {
      const fin = vertical ? ancho : alto;
      for (let i = 0; i * CELDA <= fin; i++) {
        const mayor = i % MAYOR === 0;
        ctx.globalAlpha = mayor ? 0.7 : 0.32;
        ctx.lineWidth = mayor ? 1 : 0.6;
        trazar(vertical, i * CELDA + 0.5);
      }
    }
    if (lupa.fuerza > 0.01) {
      ctx.globalAlpha = lupa.fuerza * 0.55;
      ctx.lineWidth = 1;
      ctx.strokeStyle = colores.acento;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(lupa.x, lupa.y, RADIO, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = lupa.fuerza;
      ctx.strokeStyle = colores.marca;
      ctx.beginPath();
      ctx.moveTo(lupa.x - 14, lupa.y); ctx.lineTo(lupa.x + 14, lupa.y);
      ctx.moveTo(lupa.x, lupa.y - 14); ctx.lineTo(lupa.x, lupa.y + 14);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  /** Moves the magnifier towards its target frame by frame and stops on arrival. */
  const animar = () => {
    lupa.x += (lupa.ox - lupa.x) * 0.2;
    lupa.y += (lupa.oy - lupa.y) * 0.2;
    lupa.fuerza += (lupa.meta - lupa.fuerza) * 0.12;
    pintar();
    const quieta =
      Math.abs(lupa.ox - lupa.x) < 0.3 &&
      Math.abs(lupa.oy - lupa.y) < 0.3 &&
      Math.abs(lupa.meta - lupa.fuerza) < 0.005;
    if (quieta) {
      lupa.fuerza = lupa.meta;
      pintar();
      animando = false;
    } else {
      requestAnimationFrame(animar);
    }
  };

  /** Starts the animation if it was stopped. */
  const despertar = () => {
    if (animando || reduceMotion || ligero()) return;
    animando = true;
    requestAnimationFrame(animar);
  };

  /**
   * Moves the magnifier to a point in the window.
   * @param {boolean} saltar Put it there without travelling (when entering from outside).
   */
  const apuntar = (x, y, saltar) => {
    lupa.ox = x;
    lupa.oy = y;
    if (saltar || lupa.fuerza < 0.01) { lupa.x = x; lupa.y = y; }
    lupa.meta = 1;
    despertar();
  };

  const soltar = () => { lupa.meta = 0; despertar(); };

  /* ---------- rulers ---------- */

  const reglaX = document.createElement("div");
  const reglaY = document.createElement("div");
  reglaX.className = "regla regla--x";
  reglaY.className = "regla regla--y";
  [reglaX, reglaY].forEach((r) => {
    r.setAttribute("aria-hidden", "true");
    r.innerHTML = '<span class="regla__cursor"></span>';
    document.body.append(r);
  });
  const cursorX = reglaX.firstChild;
  const cursorY = reglaY.firstChild;
  const vista = document.createElement("span");
  vista.className = "regla__vista";
  reglaY.prepend(vista);

  const hojas = [...document.querySelectorAll(".hoja")];
  let inicios = [];   // each sheet's natural position in the document
  let ratonY = null;  // last mouse y in the window, for the reading on scroll

  /** Numbers the top ruler at every strong grid line. */
  const numerarReglaX = () => {
    reglaX.querySelectorAll(".regla__num").forEach((n) => n.remove());
    for (let x = CELDA * MAYOR; x < ancho; x += CELDA * MAYOR) {
      const n = document.createElement("span");
      n.className = "regla__num";
      n.style.left = x + "px";
      n.textContent = x;
      reglaX.append(n);
    }
  };

  /** Marks on the side ruler where each sheet starts within the page. */
  const marcarHojas = () => {
    reglaY.querySelectorAll(".regla__hoja").forEach((m) => m.remove());
    const total = document.documentElement.scrollHeight;
    const altoRegla = reglaY.clientHeight;
    inicios.forEach((y, i) => {
      const m = document.createElement("span");
      m.className = "regla__hoja";
      m.style.top = (y / total) * altoRegla + "px";
      m.innerHTML = `<span>${String(i + 1).padStart(2, "0")}</span>`;
      reglaY.append(m);
    });
  };

  /** Moves the scroll window and the cursor mark on the side ruler. */
  const actualizarReglaY = () => {
    const total = document.documentElement.scrollHeight;
    const altoRegla = reglaY.clientHeight;
    vista.style.top = (scrollY / total) * altoRegla + "px";
    vista.style.height = (innerHeight / total) * altoRegla + "px";
    if (ratonY !== null) cursorY.style.top = ((ratonY + scrollY) / total) * altoRegla + "px";
  };

  /* ---------- sheets ---------- */

  // Each [data-hojas] container is an independent stack.
  const pilas = [...document.querySelectorAll("[data-hojas]")]
    .map((c) => [...c.children].filter((h) => h.classList.contains("hoja")))
    .filter((p) => p.length > 1);

  /**
   * Works out where each sheet sticks and its natural positions. Measured with
   * sticky off: once stuck, a sheet reports where it is, not where it starts.
   */
  const medirHojas = () => {
    const altoBarra = barra ? barra.offsetHeight : 0;
    const conRegla = getComputedStyle(reglaX).display !== "none";
    raiz.style.setProperty("--barra", altoBarra + "px");
    const base = altoBarra + (conRegla ? 16 : 0) + 18;

    raiz.classList.remove("hojas-listas");
    inicios = hojas.map((h) => h.getBoundingClientRect().top + scrollY);
    pilas.forEach((pila) =>
      pila.forEach((h, i) => {
        const tope = base + i * PASO_PILA;
        h.style.setProperty("--pegar", Math.min(tope, innerHeight - h.offsetHeight - 16) + "px");
      })
    );
    raiz.classList.add("hojas-listas");
  };

  /** Darkens and pushes back each sheet by how much the next one covers it. */
  const taparHojas = () => {
    pilas.forEach((pila) =>
      pila.forEach((h, i) => {
        const sig = pila[i + 1];
        if (!sig) return;
        // offsetHeight ignores the scale: measuring the already shrunk height would
        // feed the covering effect back into itself.
        const fondo = h.getBoundingClientRect().top + h.offsetHeight;
        const t = Math.min(1, Math.max(0, (fondo - sig.getBoundingClientRect().top) / h.offsetHeight));
        h.style.setProperty("--tapado", t.toFixed(3));
      })
    );
  };

  /* ---------- events ---------- */

  let pendiente = false;
  /** Batches the scroll work into a single frame. */
  const alDesplazar = () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      taparHojas();
      actualizarReglaY();
      if (ratonY !== null && lectura.classList.contains("is-visible")) escribirLectura();
    });
  };

  let ratonX = 0;
  /** Writes the cursor's coordinate on the page (and accounts for scroll). */
  const escribirLectura = () => {
    const enPagina = Math.round(ratonY + scrollY);
    lectura.textContent = `x ${String(Math.round(ratonX)).padStart(4, "0")} · y ${String(enPagina).padStart(4, "0")}`;
    // Near the right or bottom edge, the label flips to the other side of the cursor.
    const x = ratonX + 16 + lectura.offsetWidth > ancho ? ratonX - 16 - lectura.offsetWidth : ratonX + 16;
    const y = ratonY + 16 + lectura.offsetHeight > alto ? ratonY - 16 - lectura.offsetHeight : ratonY + 16;
    lectura.style.transform = `translate(${x}px, ${y}px)`;
  };

  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    ratonX = e.clientX;
    ratonY = e.clientY;
    apuntar(e.clientX, e.clientY, false);
    reglaX.classList.add("is-activa");
    reglaY.classList.add("is-activa");
    cursorX.style.left = e.clientX + "px";
    actualizarReglaY();
    // The reading shows only over the desk: on top of the text it would get in the way.
    const libre = !e.target.closest(".hoja, .topbar, .rueda, .footer, .regla, a, button");
    lectura.classList.toggle("is-visible", libre);
    if (libre) escribirLectura();
  }, { passive: true });

  // No relatedTarget: the mouse left the window.
  document.addEventListener("mouseout", (e) => {
    if (e.relatedTarget) return;
    ratonY = null;
    lectura.classList.remove("is-visible");
    reglaX.classList.remove("is-activa");
    reglaY.classList.remove("is-activa");
    soltar();
  });

  // On touch the magnifier follows the finger and fades shortly after release.
  const alTocar = (e) => {
    const t = e.touches[0];
    if (!t) return;
    clearTimeout(finToque);
    apuntar(t.clientX, t.clientY, e.type === "touchstart");
  };
  addEventListener("touchstart", alTocar, { passive: true });
  addEventListener("touchmove", alTocar, { passive: true });
  addEventListener("touchend", () => { finToque = setTimeout(soltar, 900); }, { passive: true });

  addEventListener("scroll", alDesplazar, { passive: true });

  /** Redoes everything that depends on the window or content size. */
  const rehacer = () => {
    medirLienzo();
    pintar();
    numerarReglaX();
    medirHojas();
    marcarHojas();
    taparHojas();
    actualizarReglaY();
  };

  let esperaResize;
  addEventListener("resize", () => {
    clearTimeout(esperaResize);
    esperaResize = setTimeout(rehacer, 120);
  });

  // The theme changes the canvas colors, which don't pick up CSS changes by themselves.
  new MutationObserver(() => { leerColores(); pintar(); })
    .observe(raiz, { attributes: true, attributeFilter: ["data-theme"] });

  document.addEventListener("modo", () => {
    lupa.fuerza = lupa.meta = 0;
    medirLienzo();
    pintar();
  });

  leerColores();
  rehacer();
  // Fonts and video posters change the sheets' heights.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rehacer);
  addEventListener("load", rehacer);
})();
