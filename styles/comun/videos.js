// Lazy video demos: with autoplay the browser downloads the whole file on page
// load even with preload="metadata". Here the <source>s carry data-src and only
// get the path when the video nears the screen; the autoplay attribute is still
// there and starts it as soon as it loads. Off screen it's paused, so nothing
// is decoded that nobody sees.
//
// In light mode (html.ligero) nothing plays on its own: demos show their poster
// with the browser's controls and download only when the visitor presses play,
// and decorative videos (aria-hidden) stay as their poster.
(function () {
  const videos = [...document.querySelectorAll("video[data-perezoso]")];
  if (!videos.length) return;
  const raiz = document.documentElement;
  const ligero = () => raiz.classList.contains("ligero");
  const decorativo = (v) => v.getAttribute("aria-hidden") === "true";
  const visibles = new Set();

  /** Moves data-src to src and requests the load: autoplay does the rest. */
  function cargar(video) {
    video.querySelectorAll("source[data-src]").forEach((s) => {
      s.src = s.dataset.src;
      s.removeAttribute("data-src");
    });
    video.removeAttribute("data-perezoso");
    video.load();
  }

  /** Puts a video in the current mode: poster + controls when light, autoplay otherwise. */
  function ajustar(video) {
    if (ligero()) {
      video.pause();
      video.autoplay = false;
      if (decorativo(video)) return;
      video.controls = true;
      // preload="none": the sources get their path but nothing downloads until play.
      video.preload = "none";
      if (video.hasAttribute("data-perezoso")) cargar(video);
    } else {
      video.controls = false;
      video.autoplay = true;
      if (visibles.has(video)) mostrar(video);
    }
  }

  /** A video came into view: load it the first time, resume it afterwards. */
  function mostrar(video) {
    if (ligero()) return;
    if (video.hasAttribute("data-perezoso")) cargar(video);
    else video.play().catch(() => {});
  }

  document.addEventListener("modo", () => videos.forEach(ajustar));
  if (ligero()) videos.forEach(ajustar);

  // Without IntersectionObserver there's no cheap way to know what's visible: load them all.
  if (!("IntersectionObserver" in window)) {
    videos.forEach((v) => (visibles.add(v), mostrar(v)));
    return;
  }

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach(({ target: video, isIntersecting }) => {
        if (!isIntersecting) {
          visibles.delete(video);
          return video.pause();
        }
        visibles.add(video);
        mostrar(video);
      });
    },
    // Margin so the download starts a bit before the video shows up.
    { rootMargin: "200px 0px" }
  );
  videos.forEach((v) => observador.observe(v));
})();
