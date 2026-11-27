// Escaparate's own behavior: the header floats over the hero and turns solid
// once you scroll past it, sections fade in as they enter the screen, and the
// [data-copiar] buttons copy the email address.
(function () {
  const top = document.querySelector(".top");
  const hero = document.querySelector(".hero");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Keeps the header transparent while the dark hero is underneath. */
  function cabecera() {
    top.classList.toggle("over", scrollY < hero.offsetHeight - top.offsetHeight);
  }

  /**
   * Marks the blocks that should appear on scroll and reveals them on entry.
   * .revela is added from here so that, without JS, nothing stays invisible.
   */
  function revelar() {
    const bloques = document.querySelectorAll(".band li, .proyectos .sec-head, .card, .sobre .sec-head, .sobre-cards > *, .cta-caja, .contacto .sec-head, .contacto-list li");
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("visto");
        obs.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    bloques.forEach((el) => {
      // Siblings in the same row come in staggered, not all at once.
      const i = [...el.parentElement.children].indexOf(el);
      el.style.setProperty("--retardo", `${Math.min(i, 5) * 80}ms`);
      el.classList.add("revela");
      obs.observe(el);
    });
  }

  /** Copies data-copiar's text to the clipboard and confirms it on the button itself. */
  function copiar(btn) {
    navigator.clipboard.writeText(btn.dataset.copiar).then(() => {
      // The original label is read on click: the language may have changed since load.
      const original = btn.textContent;
      btn.textContent = window.textos.t("contacto.copiado");
      btn.classList.add("hecho");
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove("hecho");
      }, 1800);
    });
  }

  document.querySelectorAll("[data-copiar]").forEach((btn) => {
    // Without the clipboard API (http or an old browser) the button would do nothing: remove it.
    if (!navigator.clipboard) return btn.remove();
    btn.addEventListener("click", () => copiar(btn));
  });

  revelar();

  // On narrow screens the calendar scrolls: it opens at the end, which is the most recent.
  const calendario = document.querySelector(".gh-chart");
  const ghchart = calendario && calendario.querySelector("img");
  if (ghchart) {
    const alFinal = () => (calendario.scrollLeft = calendario.scrollWidth);
    ghchart.complete ? alFinal() : ghchart.addEventListener("load", alFinal);
  }

  // Pages without a hero keep a solid header at all times.
  if (!top || !hero) return;
  addEventListener("scroll", cabecera, { passive: true });
  addEventListener("resize", cabecera);
  cabecera();
})();
