// Carril's own behavior (a pixel-art platformer level):
//  - injects the SVG sprite sheet the pages use (<use href="#s-…">),
//  - turns vertical scroll into horizontal progress along the track,
//  - moves the far layers (clouds, hills) slower than the track,
//  - and labels the section in the center on the scoreboard (only when it changes).
(function () {
  // ---------- Sprites ----------
  // Colors are CSS variables (estilo.css): the dark theme swaps the palette
  // without touching the drawings. Inside a <use> they inherit from the document.
  const C = {
    k: "var(--negro)", c: "currentColor", w: "#fff", W: "#fff8d0", o: "#9a3a00",
    y: "#f6cf2a", g: "#5eaa2e", n: "#ff8a16", l: "#bfe6ff",
  };

  /**
   * Turns a character map into SVG rectangles, merging horizontal runs of the
   * same color so it doesn't emit one rect per pixel.
   * @param {string[]} filas One string per row; "." is transparent.
   * @returns {string}
   */
  function pixeles(filas) {
    let out = "";
    filas.forEach((fila, yy) => {
      let x = 0;
      while (x < fila.length) {
        const ch = fila[x];
        let fin = x;
        while (fin < fila.length && fila[fin] === ch) fin++;
        if (ch !== ".") out += `<rect x="${x}" y="${yy}" width="${fin - x}" height="1" style="fill:${C[ch]}"/>`;
        x = fin;
      }
    });
    return out;
  }

  // Castle guard: a green-shelled koopa in profile facing the goal, with light
  // blue glasses by its eye. A single frame: the step is a bounce in CSS.
  const KOOPA = [
    "...........kk...",
    "..........kwwk..",
    "..........kwwk..",
    ".........kkwwwk.",
    "........kkkllkk.",
    ".......knnkllkk.",
    ".......knnkllkk.",
    ".......knnnnkwk.",
    "....kk..knnnnnnk",
    "...kggkkknnkknnk",
    "..kgggykwknk.knk",
    ".kkggygkwknk..kk",
    "kggyyggkwknnk...",
    "kgyggygkwwknnkk.",
    "kyggggykwwknnnk.",
    "kgyggyggkwknkk..",
    "kggyygggkwknk...",
    "kkyggyggkwkk....",
    ".kggggygkwk.....",
    "..kkkkkkwwk.....",
    ".kwwwwwwkkk.....",
    ".kkkknnwnnnk....",
    "..knnnnknnnnk...",
    ".kkkkkkkkkkkkk..",
    ".kkkkk...kkkkk..",
  ];

  // The block's "?" sign, light with a dark shadow one pixel down and to the right.
  const INTERROGACION = [
    ".....WWWW.......",
    "....WWooWW......",
    "........WWo.....",
    ".......WWo......",
    "......WWo.......",
    "......WWo.......",
    ".......o........",
    "......WW........",
    "......WWo.......",
  ];

  const escalera = [0, 1, 2, 3]
    .map((i) => Array.from({ length: i + 1 }, (_, j) => `<use href="#s-duro" x="${i * 24}" y="${196 - j * 24}" width="24" height="24"/>`).join(""))
    .join("");

  const SPRITES = `
    <svg class="sprites" aria-hidden="true" focusable="false"><defs>
      <pattern id="p-ladrillo" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" style="fill:var(--ladrillo)"/><rect y="7" width="16" height="1" style="fill:var(--negro)"/><rect x="7" width="1" height="7" style="fill:var(--negro)"/><rect width="16" height="1" style="fill:var(--ladrillo-claro)"/></pattern>
      <symbol id="s-q" viewBox="0 0 16 16"><rect width="16" height="16" style="fill:var(--negro)"/><rect x="1" y="1" width="14" height="14" fill="currentColor"/>
        <g style="fill:var(--negro)"><rect x="2" y="2" width="1" height="1"/><rect x="13" y="2" width="1" height="1"/><rect x="2" y="13" width="1" height="1"/><rect x="13" y="13" width="1" height="1"/></g>
        <g transform="translate(0 3)">${pixeles(INTERROGACION)}</g></symbol>
      <symbol id="s-ladrillo" viewBox="0 0 16 16"><rect width="16" height="16" fill="url(#p-ladrillo)"/><rect x="0" y="0" width="16" height="16" fill="none" style="stroke:var(--negro)" stroke-width="1"/></symbol>
      <symbol id="s-duro" viewBox="0 0 16 16"><rect width="16" height="16" style="fill:var(--ladrillo)"/><rect width="16" height="2" style="fill:var(--ladrillo-claro)"/><rect width="2" height="16" style="fill:var(--ladrillo-claro)"/><rect y="14" width="16" height="2" style="fill:var(--negro)"/><rect x="14" width="2" height="16" style="fill:var(--negro)"/><rect x="4" y="4" width="8" height="8" style="fill:var(--ladrillo);stroke:var(--negro)" stroke-width=".6"/></symbol>
      <symbol id="s-moneda" viewBox="0 0 8 14"><rect x="1" y="0" width="6" height="14" style="fill:var(--negro)"/><rect x="0" y="1" width="8" height="12" style="fill:var(--negro)"/><rect x="2" y="1" width="4" height="12" fill="#fc9838"/><rect x="1" y="2" width="6" height="10" fill="#fc9838"/><rect x="3" y="3" width="1" height="8" fill="#fff8d0"/></symbol>
      <symbol id="s-nube" viewBox="0 0 64 24"><path d="M2 23 v-6 h4 v-6 h8 v-5 h8 v-4 h14 v4 h8 v5 h6 v6 h8 v6 z" style="fill:var(--nube);stroke:var(--negro)" stroke-width="1.5"/><rect x="30" y="10" width="2" height="5" style="fill:var(--nube-sombra)"/><rect x="36" y="10" width="2" height="5" style="fill:var(--nube-sombra)"/></symbol>
      <symbol id="s-arbusto" viewBox="0 0 72 24"><path d="M1 23 v-7 h5 v-6 h8 v-5 h11 v-4 h10 v4 h9 v4 h10 v6 h8 v8 z" style="fill:var(--arbusto);stroke:var(--negro)" stroke-width="1.5"/></symbol>
      <symbol id="s-colina-grande" viewBox="0 0 80 36"><path d="M1 36 v-10 h6 v-6 h6 v-6 h6 v-6 h6 v-6 h30 v6 h6 v6 h6 v6 h6 v6 h6 v10" style="fill:var(--colina);stroke:var(--negro)" stroke-width="1.5"/><g style="fill:var(--colina-osc)"><rect x="34" y="8" width="3" height="7"/><rect x="44" y="12" width="3" height="7"/><rect x="38" y="20" width="3" height="7"/></g></symbol>
      <symbol id="s-colina-chica" viewBox="0 0 48 22"><path d="M1 22 v-8 h6 v-6 h6 v-6 h22 v6 h6 v6 h6 v8" style="fill:var(--colina);stroke:var(--negro)" stroke-width="1.5"/><rect x="22" y="7" width="3" height="6" style="fill:var(--colina-osc)"/></symbol>
      <symbol id="s-koopa" viewBox="0 0 16 25">${pixeles(KOOPA)}</symbol>
      <symbol id="s-meta" viewBox="0 0 420 220">
        ${escalera}
        <use href="#s-duro" x="112" y="196" width="24" height="24"/>
        <rect x="121" y="40" width="6" height="156" fill="#80d010" style="stroke:var(--negro)" stroke-width="2"/>
        <rect x="116" y="26" width="16" height="16" fill="#00a800" style="stroke:var(--negro)" stroke-width="2"/>
        <path d="M121 50 H83 L101 64 L83 78 H121 Z" fill="#fff" style="stroke:var(--negro)" stroke-width="2"/>
        <rect x="100" y="58" width="12" height="12" fill="#00a800"/>
        <rect x="270" y="124" width="150" height="96" fill="url(#p-ladrillo)" style="stroke:var(--negro)" stroke-width="2"/>
        <path d="M270 124 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h16 v14 h20 v-14 h10 v14" style="fill:var(--ladrillo);stroke:var(--negro)" stroke-width="2"/>
        <rect x="306" y="64" width="78" height="60" fill="url(#p-ladrillo)" style="stroke:var(--negro)" stroke-width="2"/>
        <path d="M306 64 v-12 h14 v12 h18 v-12 h14 v12 h18 v-12 h14 v12" style="fill:var(--ladrillo);stroke:var(--negro)" stroke-width="2"/>
        <rect x="320" y="80" width="12" height="26" style="fill:var(--negro)"/><rect x="358" y="80" width="12" height="26" style="fill:var(--negro)"/>
        <path d="M328 220 v-32 a17 17 0 0 1 34 0 v32 z" style="fill:var(--negro)"/>
      </symbol>
    </defs></svg>`;
  document.body.insertAdjacentHTML("afterbegin", SPRITES);

  // ---------- "?" blocks ----------
  // A detail with no function: clicking a block makes it jump and pop a coin
  // that rises and fades. It can be repeated; it counts nothing and changes nothing.
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /**
   * Animates a hit block and launches a coin from its top edge.
   * @param {SVGElement} bloque
   */
  function golpear(bloque) {
    if (reduceMotion) return;
    // Removing and re-adding the class restarts the animation on repeated clicks.
    bloque.classList.remove("golpe");
    void bloque.getBoundingClientRect();
    bloque.classList.add("golpe");
    const r = bloque.getBoundingClientRect();
    const salto = document.createElement("span");
    salto.className = "salto";
    salto.setAttribute("aria-hidden", "true");
    salto.style.left = `${r.left + r.width / 2 - 11}px`;
    salto.style.top = `${r.top - 40}px`;
    salto.innerHTML = '<svg class="moneda" viewBox="0 0 8 14"><use href="#s-moneda"/></svg>';
    salto.addEventListener("animationend", () => salto.remove());
    document.body.appendChild(salto);
  }

  document.addEventListener("click", (e) => {
    const bloque = e.target.closest && e.target.closest("svg.q");
    if (bloque) golpear(bloque);
  });

  // ---------- Rail ----------
  const escena = document.querySelector(".carril");
  if (!escena) return;
  const fijo = escena.querySelector(".fijo");
  const pista = escena.querySelector(".pista");
  const actual = escena.querySelector(".tira-actual");
  const barraAvance = escena.querySelector(".progreso i");
  const cuadros = [...pista.querySelectorAll(".cuadro")];
  const n = cuadros.length;
  const dos = (v) => String(v).padStart(2, "0");

  // Far layers: [class, speed relative to the track, content generator].
  const CAPAS = [
    ["nubes", 0.25, (ancho) => repartir(ancho, 420, (x, i) => `<svg class="nube" style="left:${x}px; top:${[70, 118, 90][i % 3]}px"><use href="#s-nube"/></svg>`)],
    ["colinas", 0.55, (ancho) => repartir(ancho, 560, (x, i) => `<svg class="colina ${i % 2 ? "chica" : "grande"}" style="left:${x}px"><use href="#s-colina-${i % 2 ? "chica" : "grande"}"/></svg>`)],
  ].map(([clase, vel, pintar]) => {
    const el = document.createElement("div");
    el.className = `lejos ${clase}`;
    el.setAttribute("aria-hidden", "true");
    fijo.insertBefore(el, pista);
    return { el, vel, pintar, ancho: 0 };
  });

  /**
   * Spreads items across with a fixed step and a deterministic offset, so the
   * layer doesn't look like a repeating pattern and doesn't change between reloads.
   * @param {number} ancho Width to cover, in px.
   * @param {number} paso Average distance between items.
   * @param {(x: number, i: number) => string} html Markup of each item.
   * @returns {string}
   */
  function repartir(ancho, paso, html) {
    let out = "";
    for (let i = 0, x = 40; x < ancho; i++, x += paso + ((i * 97) % 140) - 70) out += html(x, i);
    return out;
  }

  let recorrido = 0;
  let geometria = []; // [left, width] of each frame, measured without transform

  /** Measures the track, sets the scene height (1px of scroll = 1px of progress) and fills the layers. */
  function medir() {
    const ancho = fijo.clientWidth;
    recorrido = Math.max(0, pista.scrollWidth - ancho);
    geometria = cuadros.map((c) => [c.offsetLeft, c.offsetWidth]);
    escena.style.height = `${recorrido + innerHeight}px`;
    CAPAS.forEach((capa) => {
      // Each layer only needs to cover what can peek in at its speed.
      const necesario = Math.ceil(ancho + recorrido * capa.vel + 200);
      if (necesario === capa.ancho) return;
      capa.ancho = necesario;
      capa.el.style.width = `${necesario}px`;
      capa.el.innerHTML = capa.pintar(necesario);
    });
    window.avance.medir();
  }

  let rotulado = -1; // Section shown on the scoreboard: only rewritten when it changes.

  /** Moves the track and layers and labels the section in the center on the scoreboard. */
  function mover() {
    const p = parseFloat(escena.style.getPropertyValue("--p")) || 0;
    const x = p * recorrido;
    const ancho = fijo.clientWidth;
    pista.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
    if (barraAvance) barraAvance.style.transform = `scaleX(${p.toFixed(4)})`;
    CAPAS.forEach((capa) => (capa.el.style.transform = `translate3d(${(-x * capa.vel).toFixed(1)}px, 0, 0)`));
    // Only the frame closest to the center is looked up: writing anything to every
    // frame on every tick forces a style recalc of all its pixel art.
    const centro = x + ancho / 2;
    let masCerca = 0;
    let mejor = Infinity;
    geometria.forEach(([izq, w], i) => {
      const d = Math.abs(izq + w / 2 - centro);
      if (d < mejor) { mejor = d; masCerca = i; }
    });
    if (actual && masCerca !== rotulado) {
      rotulado = masCerca;
      actual.textContent = `${dos(masCerca + 1)} / ${dos(n)} · ${cuadros[masCerca].dataset.nombre}`;
    }
  }

  // Tabbing to an off-screen link, the browser would scroll .fijo internally
  // (overflow: hidden is still scrollable) and throw the track out of place.
  // Instead, the page scroll is taken to that frame.
  fijo.addEventListener("focusin", (e) => {
    const cuadro = e.target.closest(".cuadro");
    fijo.scrollLeft = 0;
    if (!cuadro) return;
    const [izq, w] = geometria[cuadros.indexOf(cuadro)];
    const destino = Math.max(0, Math.min(recorrido, izq - (fijo.clientWidth - w) / 2));
    const arriba = escena.getBoundingClientRect().top + scrollY;
    scrollTo({ top: arriba + destino, behavior: "instant" });
  });

  let t;
  addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(medir, 120);
  });
  // Fonts and the logo strip change widths on load.
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(medir);
  addEventListener("load", medir);

  medir();
  window.avance.cada(mover);
  // The label comes from data-nombre, which changes with the language: force a rewrite.
  document.addEventListener("idioma", () => { rotulado = -1; mover(); });
})();
