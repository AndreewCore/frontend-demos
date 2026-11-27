// Profundidad's space background: a 3D star field painted on a canvas.
// The camera moves forward with the tunnel's scroll (--p from [data-escena]);
// the faster it moves, the more the stars stretch into trails, like a jump to
// hyperspace. While moving they twinkle and now and then a shooting star
// crosses; without scroll the loop stops and the sky stays still so idle CPU isn't spent.
(function () {
  const caja = document.querySelector(".estrellas");
  if (!caja) return;
  const lienzo = document.createElement("canvas");
  caja.appendChild(lienzo);
  const ctx = lienzo.getContext("2d");
  const escena = document.querySelector("[data-escena]");
  const raiz = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Light mode (comun/preferencias.js): half the stars, a 1x canvas and ~30 fps.
  const ligero = () => raiz.classList.contains("ligero");
  const CUADRO_LIGERO = 30; // ms between painted frames in light mode
  let pintado = 0;          // When the last frame was painted.

  const HONDO = 1600;     // Depth of the star volume: when they exit at the front they reappear at the back.
  const POR_CAPA = 900;   // How far the camera moves from one layer to the next.
  const DERIVA = 0.012;   // Minimum progress per ms: without it, at rest, space would look like a photo.
  // Projection aperture: with this value the far stars cover the whole
  // screen and the near ones leave through the edges.
  const ABERTURA = 1.05;

  let w = 0, h = 0, dpr = 1, escalaX = 0, escalaY = 0;
  let estrellas = [];
  let camZ = 0;           // Accumulated camera position (drift + scroll).
  let pPrevio = null;
  let velocidad = 0;      // Smoothed progress per ms, so the trail doesn't flicker.
  let fugaz = null;
  let proximaFugaz = 0;
  let ultimo = performance.now();
  let enMarcha = false;   // A requestAnimationFrame is pending.
  let quietos = 0;        // Consecutive frames without scroll: on reaching QUIETOS the loop stops.
  const QUIETOS = 20;     // ~1/3 s: lets the trail settle before the sky freezes.

  /** A number between a and b. */
  const azar = (a, b) => a + Math.random() * (b - a);

  /**
   * Seeds the stars in a volume in front of the camera. The count depends on
   * the area so a phone isn't overcrowded nor a monitor empty, and it drops
   * with devicePixelRatio: on a dense screen each star fills more pixels, and
   * those tend to be phones with less CPU.
   */
  function sembrar() {
    const k = Math.sqrt(Math.max(1, devicePixelRatio || 1)) * (ligero() ? 2 : 1);
    const total = Math.round(Math.min(900 / k, (w * h) / (1700 * k)));
    estrellas = Array.from({ length: total }, () => {
      const tono = Math.random();
      return {
        x: azar(-1, 1), y: azar(-1, 1), z: azar(1, HONDO),
        r: Math.random() < 0.08 ? azar(1.3, 2) : azar(0.4, 1.1),
        // Mostly white; a few blue and violet ones so the sky isn't grey.
        c: tono < 0.12 ? 1 : tono < 0.18 ? 2 : 0,
        fase: azar(0, Math.PI * 2),
        ritmo: azar(0.0008, 0.003),
      };
    });
  }

  /** Fits the canvas to the screen's size and density. */
  function medir() {
    const r = caja.getBoundingClientRect();
    // Beyond 1.5x the dots don't look any sharper and the canvas costs twice as much.
    dpr = ligero() ? 1 : Math.min(1.5, devicePixelRatio || 1);
    w = r.width; h = r.height;
    lienzo.width = Math.round(w * dpr);
    lienzo.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    escalaX = w * ABERTURA * HONDO / 2;
    escalaY = h * ABERTURA * HONDO / 2;
    sembrar();
    // While stopped nothing else repaints: draw the new sky now.
    if (!enMarcha) pintar(ultimo);
  }

  /** Tunnel progress in layers (0 on the first), or 0 if the page has no tunnel. */
  function avanceTunel() {
    if (!escena) return 0;
    const n = escena.querySelectorAll(".capa").length;
    return (parseFloat(escena.style.getPropertyValue("--p")) || 0) * Math.max(0, n - 1);
  }

  /** Theme colors: by day, faint dark dots on pale blue. */
  function paleta() {
    return raiz.dataset.theme === "light"
      ? ["20,32,70", "47,107,255", "110,70,200"]
      : ["255,255,255", "140,185,255", "190,160,255"];
  }

  /** Launches a shooting star from the top half, diagonally downwards. */
  function lanzarFugaz(ahora) {
    const haciaIzq = Math.random() < 0.5;
    const ang = azar(0.25, 0.55);
    fugaz = {
      x: azar(w * 0.15, w * 0.85), y: azar(h * 0.05, h * 0.4),
      dx: Math.cos(ang) * (haciaIzq ? -1 : 1), dy: Math.sin(ang),
      largo: azar(90, 180), recorrido: azar(260, 480),
      inicio: ahora, dura: azar(650, 1000),
    };
  }

  /**
   * Draws a frame. Each star is projected at its current position and where it
   * was an instant before; the line between both is the warp trail.
   * @param {number} ahora Frame time in ms.
   */
  function pintar(ahora) {
    ctx.clearRect(0, 0, w, h);
    const colores = paleta();
    const cx = w / 2, cy = h * 0.45; // Same vanishing point as the tunnel's perspective-origin.
    // The trail spans what the camera travels in ~40 ms, capped so it doesn't cross the screen.
    const estela = Math.min(260, velocidad * 40);
    const claro = raiz.dataset.theme === "light";

    for (const s of estrellas) {
      let z = (s.z - camZ) % HONDO;
      if (z <= 0) z += HONDO;
      const px = cx + (s.x * escalaX) / z;
      const py = cy + (s.y * escalaY) / z;
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;

      // They appear from the back instead of switching on all at once.
      const cerca = 1 - z / HONDO;
      const titileo = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(ahora * s.ritmo + s.fase);
      const alfa = Math.min(1, 0.2 + cerca * 1.5) * titileo * (claro ? 0.55 : 1);
      const radio = s.r * (0.4 + cerca * 1.4);
      ctx.fillStyle = ctx.strokeStyle = `rgba(${colores[s.c]},${alfa.toFixed(3)})`;

      if (estela > 2) {
        const z2 = z + estela;
        const qx = cx + (s.x * escalaX) / z2;
        const qy = cy + (s.y * escalaY) / z2;
        ctx.lineWidth = Math.max(0.6, radio);
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, radio, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (fugaz) {
      const t = (ahora - fugaz.inicio) / fugaz.dura;
      if (t >= 1) {
        fugaz = null;
      } else {
        const hx = fugaz.x + fugaz.dx * fugaz.recorrido * t;
        const hy = fugaz.y + fugaz.dy * fugaz.recorrido * t;
        // It lights up and fades in the same stroke, like a burning meteor.
        const brillo = Math.sin(t * Math.PI) * (claro ? 0.5 : 0.9);
        const g = ctx.createLinearGradient(hx, hy, hx - fugaz.dx * fugaz.largo, hy - fugaz.dy * fugaz.largo);
        g.addColorStop(0, `rgba(${colores[0]},${brillo})`);
        g.addColorStop(1, `rgba(${colores[1]},0)`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx - fugaz.dx * fugaz.largo, hy - fugaz.dy * fugaz.largo);
        ctx.stroke();
      }
    }
  }

  /** Animation loop: adds drift and scroll to the camera and paints. */
  function frame(ahora) {
    const dt = Math.min(64, ahora - ultimo); // Cap: coming back from another tab there's no huge jump.
    ultimo = ahora;
    const p = avanceTunel() * POR_CAPA;
    const delta = pPrevio === null ? 0 : p - pPrevio;
    pPrevio = p;
    // Going back also moves forward: the tunnel never seems to rewind the stars.
    const paso = DERIVA * dt + Math.abs(delta);
    camZ += paso;
    velocidad += (paso / Math.max(dt, 1) - velocidad) * 0.18;

    if (!fugaz && ahora > proximaFugaz) {
      if (proximaFugaz) lanzarFugaz(ahora);
      proximaFugaz = ahora + azar(4000, 9000);
    }
    // The camera keeps its pace every frame; in light mode only every other one is painted.
    if (!ligero() || ahora - pintado >= CUADRO_LIGERO) {
      pintado = ahora;
      pintar(ahora);
    }

    // With the camera settled and no shooting star in flight, the sky no longer
    // changes: stop until the next scroll instead of repainting the same thing 60 times a second.
    quietos = delta === 0 ? quietos + 1 : 0;
    if (quietos >= QUIETOS && !fugaz && Math.abs(velocidad - DERIVA) < 0.002) {
      enMarcha = false;
      return;
    }
    requestAnimationFrame(frame);
  }

  /** Starts the loop if it was stopped; the first dt is measured from now. */
  function despertar() {
    if (enMarcha || reduceMotion) return;
    enMarcha = true;
    quietos = 0;
    ultimo = performance.now();
    requestAnimationFrame(frame);
  }

  addEventListener("resize", medir);
  document.addEventListener("modo", medir);
  medir();
  // Stopped or with reduced motion, the sky only changes color when the theme changes.
  new MutationObserver(() => enMarcha || pintar(ultimo)).observe(raiz, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("scroll", despertar, { passive: true });
  // A short first run so the trail settles; then it waits for scroll.
  despertar();
})();
