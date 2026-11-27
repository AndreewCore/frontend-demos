// Logo strip, shared by every design. The logo list lives here, once: each
// page only writes empty lists marked [data-bucle="<group>"], and this script
// fills them and clones the items so a CSS animation can translate the list by
// -50% seamlessly. Contract with each design's own CSS:
//   - the list gets --bucle-duracion, so every strip moves at the same speed;
//   - its parent gets the class "lista" once it may start moving.
// The script tag goes right after the strips, not at the end of <body>: it
// runs before anything below them is painted, so filling them pushes nothing.
(function () {
  const VELOCIDAD = 60; // px per second, the same in every design

  // Resolved from this file, so it holds for any page depth.
  const RUTA_LOGOS = new URL("../../assets/logos/", document.currentScript.src).href;

  // [name, logo file in assets/logos]
  const LOGOS = {
    lenguajes: [
      ["HTML", "html.png"],
      ["CSS", "css.png"],
      ["JavaScript", "javascript.png"],
      ["Java", "java.png"],
      ["Python", "python.png"],
      ["C", "c.png"],
      ["SQL", "sql.png"],
    ],
    herramientas: [
      ["Claude Code", "claude-code.png"],
      ["Node.js", "nodejs.png"],
      ["NPM", "npm.png"],
      ["PNPM", "pnpm.png"],
      ["React", "react.png"],
      ["Django", "django.png"],
      ["Vite", "vite.png"],
      ["Bootstrap", "bootstrap.png"],
      ["Tailwind", "tailwind.png"],
      ["PostgreSQL", "postgresql.png"],
      ["Cloudflare", "cloudflare.png"],
      ["Arch Linux", "archlinux.png"],
      ["Debian", "debian.png"],
      ["Ubuntu", "ubuntu.png"],
      ["Linux Mint", "linuxmint.png"],
    ],
  };

  // Class names per markup family. Papers styles its own "marquee" in its own
  // CSS; every other design uses the shared "cinta" from cinta.css.
  const CLASES = {
    cinta: { item: "cinta__item", logo: "cinta__logo", img: "", nombre: "cinta__nombre" },
    marquee: { item: "marquee__item", logo: "marquee__logo", img: "marquee__img", nombre: "marquee__name" },
  };

  /**
   * Builds one logo item with the class names of the list's markup family.
   * @param {string} nombre
   * @param {string} archivo Logo file in assets/logos.
   * @param {typeof CLASES.cinta} c
   * @returns {HTMLLIElement}
   */
  function crearItem(nombre, archivo, c) {
    const li = document.createElement("li");
    li.className = c.item;
    const logo = document.createElement("span");
    logo.className = c.logo;
    const img = document.createElement("img");
    if (c.img) img.className = c.img;
    img.src = RUTA_LOGOS + archivo;
    img.alt = ""; // the name below already says it
    img.loading = "lazy";
    logo.appendChild(img);
    const etiqueta = document.createElement("span");
    etiqueta.className = c.nombre;
    etiqueta.textContent = nombre;
    li.append(logo, etiqueta);
    return li;
  }

  /**
   * Fills an empty list with the logos of the group it names in data-bucle.
   * @param {HTMLElement} pista
   */
  function llenar(pista) {
    const c = pista.classList.contains("marquee__track") ? CLASES.marquee : CLASES.cinta;
    (LOGOS[pista.dataset.bucle] || []).forEach(([nombre, archivo]) => pista.appendChild(crearItem(nombre, archivo, c)));
  }

  /**
   * Width of one full set, counting the last item's margin.
   * scrollWidth leaves that margin out while the -50% loop does travel it, so
   * measuring with scrollWidth throws the speed off between rows.
   * @param {Element[]} originales
   * @returns {number}
   */
  function anchoDeSet(originales) {
    const ultimo = originales[originales.length - 1];
    const margen = parseFloat(getComputedStyle(ultimo).marginRight) || 0;
    return ultimo.offsetLeft + ultimo.offsetWidth + margen - originales[0].offsetLeft;
  }

  /**
   * Clones a track's items until they cover the visible width twice, and sets
   * its duration so the -50% loop is seamless.
   * @param {HTMLElement} pista
   * @param {Element[]} originales
   * @param {boolean} arrancar Marks the row as ready to animate.
   */
  function rellenar(pista, originales, arrancar) {
    const anchoSet = anchoDeSet(originales);
    if (!anchoSet) return;
    const repeticiones = Math.max(1, Math.ceil(pista.parentElement.clientWidth / anchoSet));

    // Rebuilding the clones restarts the animation and the strip jerks back.
    // If the number of repeats doesn't change, there's nothing to rebuild.
    if (Number(pista.dataset.repeticiones) === repeticiones) {
      if (arrancar) pista.parentElement.classList.add("lista");
      return;
    }

    // Rebuilding does restart it: keep the progress to resume where it was.
    const animacion = pista.getAnimations()[0];
    const previa = animacion ? Number(animacion.effect.getTiming().duration) : 0;
    const avance = previa ? (Number(animacion.currentTime) % previa) / previa : 0;

    while (pista.children.length > originales.length) pista.lastElementChild.remove();
    const copia = document.createDocumentFragment();
    for (let r = 0; r < repeticiones * 2 - 1; r++) {
      originales.forEach((el) => {
        const c = el.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        copia.appendChild(c);
      });
    }
    pista.appendChild(copia);
    pista.dataset.repeticiones = String(repeticiones);

    const duracion = (anchoSet * repeticiones) / VELOCIDAD;
    pista.style.setProperty("--bucle-duracion", `${duracion}s`);
    if (arrancar) pista.parentElement.classList.add("lista");

    const nueva = pista.getAnimations()[0];
    if (nueva && avance) nueva.currentTime = avance * duracion * 1000;
  }

  const pistas = [];
  document.querySelectorAll("[data-bucle]").forEach((p) => {
    llenar(p);
    pistas.push([p, [...p.children]]);
  });

  const montar = (arrancar) => pistas.forEach(([p, o]) => rellenar(p, o, arrancar));

  // Measured once, with fonts already loaded: measuring earlier gives a width
  // that changes later, and correcting it on the fly is what caused the jump.
  // Until then the row stays still, which is how it starts anyway.
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => montar(true));

  let t;
  addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(() => montar(true), 150);
  });
})();
