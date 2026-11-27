// Profundidad's own behavior: places each layer on the Z axis according to
// the tunnel's progress, like a camera flying towards the back.
(function () {
  const escena = document.querySelector(".tunel");
  if (!escena) return;
  const capas = [...escena.querySelectorAll(".capa")];
  const hudNum = escena.querySelector(".hud-num");
  const hudNombre = escena.querySelector(".hud-nombre");
  const medidor = escena.querySelector(".medidor");
  const n = capas.length;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PROFUNDIDAD = 1100; // px of Z between one layer and the next
  // Margin around each layer in which it holds still in front, so it can be read.
  const QUIETO = 0.18;

  escena.style.setProperty("--n", String(n));
  const dos = (v) => String(v).padStart(2, "0");

  // One mark per layer on the gauge, at the point of the journey where that layer is in front.
  const marcas = capas.map((_, i) => {
    const b = document.createElement("b");
    b.style.top = `${n > 1 ? (i / (n - 1)) * 100 : 0}%`;
    medidor.appendChild(b);
    return b;
  });

  /** Brings each layer closer, holds it or leaves it behind by its distance to the camera. */
  function colocar() {
    const t = (parseFloat(escena.style.getPropertyValue("--p")) || 0) * (n - 1);
    const activa = Math.min(n - 1, Math.round(t));
    capas.forEach((capa, i) => {
      const d = t - i; // < 0: still at the back; > 0: already passed by the camera
      const fuera = Math.max(0, Math.abs(d) - QUIETO) / (1 - QUIETO);
      const z = reduceMotion ? 0 : Math.sign(d) * fuera * PROFUNDIDAD;
      // Towards the back it fades slowly (the next ones show through); when passing,
      // quickly, because up close the layer would cover the whole screen.
      const opacidad = Math.min(1, Math.max(0, d < 0 ? 1 - fuera / 2.4 : 1 - fuera * 6));
      capa.style.transform = `translate3d(0, 0, ${z.toFixed(1)}px)`;
      capa.style.opacity = opacidad.toFixed(3);
      capa.style.visibility = opacidad < 0.01 ? "hidden" : "";
      capa.style.zIndex = String(Math.round(500 + d * 100));
      // Only the front layer is interactive: the ones behind show through and
      // would get clicks or focus without being in view.
      capa.inert = i !== activa;
    });
    marcas.forEach((b, i) => b.classList.toggle("on", i === activa));
    hudNum.textContent = `${dos(activa + 1)} / ${dos(n)}`;
    hudNombre.textContent = capas[activa].dataset.nombre;
  }

  window.avance.cada(colocar);
})();
