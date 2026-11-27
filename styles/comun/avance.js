// Scroll engine for the animated designs: turns the scroll position into CSS
// variables so each design animates with calc() in its own stylesheet.
//  - [data-escena]: a tall section with a sticky child. Gets --p, from 0 when
//    its top edge meets the viewport's to 1 when the sticky child reaches the end.
//  - [data-entra]: gets --e, from 0 when it peeks in at the bottom to 1 when it
//    leaves at the top. To reveal something on entry, multiply it (calc(var(--e) * 3)).
// Whatever CSS can't do hooks in with window.avance.cada(fn).
(function () {
  const escenas = [...document.querySelectorAll("[data-escena]")];
  const entradas = [...document.querySelectorAll("[data-entra]")];
  const ganchos = [];
  let pendiente = false;

  const recorte = (v) => Math.min(1, Math.max(0, v));

  /** Reads every position first, then writes: interleaving both forces a layout per element. */
  function medir() {
    pendiente = false;
    const vh = innerHeight;
    const pe = escenas.map((el) => {
      const r = el.getBoundingClientRect();
      const recorrido = r.height - vh;
      return recorrido > 0 ? recorte(-r.top / recorrido) : r.top <= 0 ? 1 : 0;
    });
    const ee = entradas.map((el) => {
      const r = el.getBoundingClientRect();
      return recorte((vh - r.top) / (vh + r.height));
    });

    escenas.forEach((el, i) => el.style.setProperty("--p", pe[i].toFixed(4)));
    entradas.forEach((el, i) => el.style.setProperty("--e", ee[i].toFixed(4)));
    ganchos.forEach((fn) => fn(vh));
  }

  /** Batches scroll events into a single computation per frame. */
  function pedir() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(medir);
  }

  window.avance = {
    /**
     * Registers a function that runs on every frame with scroll.
     * @param {(vh: number) => void} fn Receives the viewport height.
     */
    cada(fn) {
      ganchos.push(fn);
      pedir();
    },
    medir: pedir,
  };

  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  // Videos and fonts change heights after they load.
  addEventListener("load", pedir);
  medir();
})();
