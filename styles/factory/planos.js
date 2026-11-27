// Plotter stroke: each box on the drawing is drawn when it enters the screen. An
// SVG traces its border, the dimension line beside it extends and then the content
// appears. If the system asks for less motion, the boxes show up already drawn.
(function () {
  const cajas = [...document.querySelectorAll(".box")];
  const NS = "http://www.w3.org/2000/svg";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Adds the box's side dimension line, which has no figures: it only marks the height. */
  function cota(caja) {
    const c = document.createElement("span");
    c.className = "cota";
    c.setAttribute("aria-hidden", "true");
    c.innerHTML = "<i></i><i></i>";
    caja.appendChild(c);
  }

  /** Draws the box's border and, once done, removes the SVG and restores the real border. */
  function trazar(caja) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "trazo");
    svg.setAttribute("aria-hidden", "true");
    const rect = document.createElementNS(NS, "rect");
    for (const [k, v] of Object.entries({ x: 0, y: 0, width: "100%", height: "100%", pathLength: 1 })) rect.setAttribute(k, v);
    svg.appendChild(rect);
    caja.appendChild(svg);
    // One frame with .por-trazar applied before animating: otherwise the transition doesn't start.
    requestAnimationFrame(() => requestAnimationFrame(() => caja.classList.add("trazando")));
    setTimeout(() => {
      caja.classList.remove("por-trazar", "trazando");
      svg.remove();
    }, 1500);
  }

  cajas.forEach(cota);
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      trazar(e.target);
    });
  }, { threshold: 0.15 });

  cajas.forEach((caja) => {
    caja.classList.add("por-trazar");
    obs.observe(caja);
  });
})();
