// Project viewer as an assembly line: the list picks the project, the conveyor
// belt swaps the panel and an arm hanging from a rail comes down to
// "assemble" it. It advances on its own every TURNO ms unless the user picks one.
(function () {
  const visor = document.querySelector("[data-visor]");
  if (!visor) return;
  const tabs = [...visor.querySelectorAll("[role=tab]")];
  const estacion = visor.querySelector(".estacion");
  const svg = visor.querySelector(".brazo");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const TURNO = 7000;

  // Arm measurements in px: rail, upper arm, forearm and gripper.
  const RIEL_Y = 19;
  const HOMBRO_Y = 34;
  const L1 = 56;
  const L2 = 50;

  // Poses: angles in degrees (clockwise positive) and gripper opening.
  const REPOSO = { s: -65, e: 120, c: 18 };
  const VIAJE = { s: -28, e: 48, c: 18 };
  const ABAJO = { s: 0, e: 0, c: 18 };
  const AGARRE = { s: 0, e: 0, c: 2 };

  let actual = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
  let pose = { x: 0, ...REPOSO };
  let turnoCambio = 0; // Each change invalidates the previous one's animations.
  const partes = {};

  /** Creates an SVG element with its attributes. */
  function el(tag, attrs, padre) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (padre) padre.appendChild(n);
    return n;
  }

  /**
   * Builds the arm: carriage on the rail, upper arm, forearm and gripper, each
   * joint in its own group so it can be rotated separately.
   */
  function montarBrazo() {
    const carro = el("g", {}, svg);
    el("rect", { class: "acento", x: -20, y: RIEL_Y - 8, width: 40, height: 16 }, carro);
    el("circle", { class: "eje", cx: -10, cy: RIEL_Y, r: 3 }, carro);
    el("circle", { class: "eje", cx: 10, cy: RIEL_Y, r: 3 }, carro);
    el("rect", { class: "pieza", x: -4, y: RIEL_Y + 8, width: 8, height: HOMBRO_Y - RIEL_Y - 8 }, carro);

    const hombro = el("g", {}, carro);
    el("rect", { class: "pieza", x: -6, y: HOMBRO_Y, width: 12, height: L1, rx: 6 }, hombro);
    el("circle", { class: "eje", cx: 0, cy: HOMBRO_Y, r: 5 }, hombro);

    const codo = el("g", {}, hombro);
    const cy = HOMBRO_Y + L1;
    el("rect", { class: "pieza", x: -5, y: cy, width: 10, height: L2, rx: 5 }, codo);
    el("circle", { class: "eje", cx: 0, cy, r: 5 }, codo);

    const my = cy + L2;
    el("rect", { class: "acento", x: -11, y: my - 2, width: 22, height: 7 }, codo);
    const izq = el("path", { class: "pieza", d: `M -8 ${my + 5} L -10 ${my + 16} L -4 ${my + 20}` , fill: "none" }, codo);
    const der = el("path", { class: "pieza", d: `M 8 ${my + 5} L 10 ${my + 16} L 4 ${my + 20}`, fill: "none" }, codo);
    // Welding sparks at the gripper's tip.
    const chispa = el("path", {
      class: "chispa",
      d: `M 0 ${my + 22} l -12 6 M 0 ${my + 22} l 12 6 M 0 ${my + 22} l -6 12 M 0 ${my + 22} l 6 12 M 0 ${my + 22} l 0 13`,
    }, codo);
    Object.assign(partes, { carro, hombro, codo, izq, der, chispa, cy, my });
  }

  /** Applies the current pose to the SVG groups. */
  function pintar() {
    const { carro, hombro, codo, izq, der, cy, my } = partes;
    carro.setAttribute("transform", `translate(${pose.x.toFixed(1)} 0)`);
    hombro.setAttribute("transform", `rotate(${pose.s.toFixed(1)} 0 ${HOMBRO_Y})`);
    codo.setAttribute("transform", `rotate(${pose.e.toFixed(1)} 0 ${cy})`);
    izq.setAttribute("transform", `rotate(${pose.c.toFixed(1)} -8 ${my + 5})`);
    der.setAttribute("transform", `rotate(${(-pose.c).toFixed(1)} 8 ${my + 5})`);
  }

  /** Resting X: at the end of the rail, away from the demo. */
  const xReposo = () => estacion.clientWidth - 80;

  /**
   * X above the center of the visible panel's demo. offsetLeft is summed up to
   * the station instead of measuring with getBoundingClientRect: the panel is
   * sliding in on the belt and that measurement would include the offset.
   */
  function xDemo() {
    const media = visor.querySelector(".panel:not([hidden]):not(.saliendo) .media");
    if (!media) return xReposo();
    let x = media.offsetWidth / 2;
    for (let n = media; n && n !== estacion; n = n.offsetParent) x += n.offsetLeft;
    return x;
  }

  /**
   * Interpolates the pose towards the target.
   * @param {object} destino Pose fields to reach.
   * @param {number} ms Duration.
   * @param {number} id Change turn that started it; if it's no longer current, it's dropped.
   * @returns {Promise<boolean>} true if it finished, false if another change interrupted it.
   */
  function mover(destino, ms, id) {
    const inicio = { ...pose };
    const t0 = performance.now();
    const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    return new Promise((fin) => {
      function paso(ahora) {
        if (id !== turnoCambio) return fin(false);
        const t = Math.min(1, (ahora - t0) / ms);
        const k = suave(t);
        for (const c in destino) pose[c] = inicio[c] + (destino[c] - inicio[c]) * k;
        pintar();
        if (t < 1) requestAnimationFrame(paso);
        else fin(true);
      }
      requestAnimationFrame(paso);
    });
  }

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Spark at the gripper and a light sweep across the demo. */
  function soldar() {
    const media = visor.querySelector(".panel:not([hidden]):not(.saliendo) .media");
    partes.chispa.animate([{ opacity: 1, transform: "scale(.6)" }, { opacity: 0, transform: "scale(1.3)" }], { duration: 420, easing: "ease-out" });
    if (!media) return;
    media.classList.remove("soldando");
    void media.offsetWidth; // Reflow so the animation can repeat.
    media.classList.add("soldando");
  }

  /** The arm's choreography: travels over the demo, goes down, welds, goes up and returns. */
  async function ensamblar(id) {
    estacion.classList.add("trabajando");
    if (!(await mover({ x: xDemo(), ...VIAJE }, 520, id))) return;
    if (!(await mover(ABAJO, 260, id))) return;
    if (!(await mover(AGARRE, 110, id))) return;
    soldar();
    await espera(380);
    if (id !== turnoCambio) return;
    if (!(await mover({ ...VIAJE, c: 18 }, 260, id))) return;
    estacion.classList.remove("trabajando");
    await mover({ x: xReposo(), ...REPOSO }, 560, id);
  }

  /**
   * Switches to project i: the old panel leaves on the belt, the new one comes
   * in and the arm assembles it.
   * @param {number} i Project index.
   * @param {boolean} foco Move focus to the tab (keyboard navigation).
   */
  function elegir(i, foco) {
    if (i === actual) return;
    const viejo = document.getElementById(tabs[actual].getAttribute("aria-controls"));
    const nuevo = document.getElementById(tabs[i].getAttribute("aria-controls"));
    tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", String(i === j));
      t.tabIndex = i === j ? 0 : -1;
    });
    if (foco) tabs[i].focus();
    // On mobile the chosen tab may end up outside the scrollable selector.
    tabs[i].scrollIntoView({ block: "nearest", inline: "nearest" });
    actual = i;
    const id = ++turnoCambio;

    visor.querySelectorAll(".panel.saliendo").forEach((p) => {
      p.getAnimations().forEach((a) => a.cancel());
      p.classList.remove("saliendo");
      p.hidden = true;
    });
    nuevo.hidden = false;
    if (reduceMotion) {
      viejo.hidden = true;
      return;
    }

    viejo.classList.add("saliendo");
    viejo.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(-45%)", opacity: 0 }], { duration: 420, easing: "cubic-bezier(.5,0,.75,0)" })
      .finished.then(() => {
        viejo.classList.remove("saliendo");
        if (actual !== tabs.findIndex((t) => t.getAttribute("aria-controls") === viejo.id)) viejo.hidden = true;
      }).catch(() => {});
    nuevo.animate([{ transform: "translateX(45%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 180, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    ensamblar(id);
  }

  // ---------- Auto-advance ----------
  // The active row's fill is a CSS animation; when it ends, it's the next one's turn.
  visor.style.setProperty("--turno", `${TURNO}ms`);
  const pausas = new Set();
  /** Pauses or resumes the turn for a reason; one active reason is enough to pause. */
  function pausa(motivo, activa) {
    activa ? pausas.add(motivo) : pausas.delete(motivo);
    visor.classList.toggle("pausa", pausas.size > 0);
  }
  if (reduceMotion) visor.classList.add("manual");
  visor.addEventListener("animationend", (e) => {
    if (e.animationName !== "turno" || visor.classList.contains("manual")) return;
    elegir((actual + 1) % tabs.length, false);
  });
  visor.addEventListener("mouseenter", () => pausa("raton", true));
  visor.addEventListener("mouseleave", () => pausa("raton", false));
  visor.addEventListener("focusin", () => pausa("foco", true));
  visor.addEventListener("focusout", () => pausa("foco", false));
  // Off screen it doesn't advance: when you come back, the viewer is where you left it.
  new IntersectionObserver(([e]) => pausa("fuera", !e.isIntersecting), { threshold: 0.3 }).observe(visor);

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => {
      visor.classList.add("manual");
      elegir(i);
    });
    // ↑↓ inside the viewer (← → would be the natural choice on the mobile
    // horizontal selector, but ← → are reserved for switching designs).
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); visor.classList.add("manual"); elegir((i + 1) % tabs.length, true); }
      if (e.key === "ArrowUp") { e.preventDefault(); visor.classList.add("manual"); elegir((i - 1 + tabs.length) % tabs.length, true); }
    });
  });

  montarBrazo();
  pose.x = xReposo();
  pintar();
  addEventListener("resize", () => {
    // A resize mid-choreography would leave the arm out of place: it's reset to rest.
    turnoCambio++;
    estacion.classList.remove("trabajando");
    pose = { x: xReposo(), ...REPOSO };
    pintar();
  });
})();
