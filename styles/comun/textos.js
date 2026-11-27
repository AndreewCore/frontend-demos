// Shared dictionary engine: every text of every design, inicio and the 404
// lives in comun/textos/es.json and en.json (same keys in both).
//
// In the HTML, Spanish stays written as the no-JS and search-engine fallback:
//   <p data-t="perfil.lede">Desarrollo web…</p>
//   <a data-ta="aria-label:nav.inicio; title:nav.inicio" aria-label="Inicio">
//   <p data-t="proyectos.n" data-v-n="5">5 proyectos</p>     ({n} in the text)
//   data-v-seccion="@nav.inicio"                              (another key's text)
// Scripts call window.textos.t("clave", { n: 5 }).
//
// Loaded in the <head> without defer, before preferencias.js: the dictionary
// request starts before the body exists, and the page stays hidden until the
// texts are applied (1.5 s at most), so neither the other language nor a text
// reflow ever shows. No-JS visitors never get the hiding class.
(function () {
  const raiz = document.documentElement;
  const base = new URL("textos/", document.currentScript.src);
  // Bump whenever es.json/en.json change, so browsers don't keep an old dictionary.
  const VERSION = 5;
  const pedidos = {};
  let dic = {};
  let idioma = null;

  // Hides the page until the first application; a class only JS adds.
  const estilo = document.createElement("style");
  estilo.textContent = "html.textos-espera body { visibility: hidden; }";
  document.head.appendChild(estilo);
  raiz.classList.add("textos-espera");
  const mostrar = () => raiz.classList.remove("textos-espera");
  setTimeout(mostrar, 1500);

  /** Requests a language's dictionary once; on failure it resolves to {}. */
  function cargar(lang) {
    if (!pedidos[lang]) {
      pedidos[lang] = fetch(new URL(`${lang}.json?v=${VERSION}`, base))
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}));
    }
    return pedidos[lang];
  }

  /**
   * Text for a key in the current language, with {var} filled from `vars`.
   * A value starting with "@" is another key, translated in turn.
   * @param {string} clave
   * @param {Record<string, string|number>} [vars]
   * @returns {string} "" while the dictionary isn't loaded or if the key is missing.
   */
  function t(clave, vars = {}) {
    const plantilla = dic[clave];
    if (plantilla === undefined) {
      if (idioma) console.warn(`[textos] missing key "${clave}" in ${idioma}.json`);
      return "";
    }
    return plantilla.replace(/\{(\w+)\}/g, (todo, v) => {
      const valor = vars[v];
      if (valor === undefined) return todo;
      return String(valor).startsWith("@") ? t(String(valor).slice(1)) : String(valor);
    });
  }

  /** The element's data-v-* attributes, as variables for t(). */
  function variables(el) {
    const vars = {};
    for (const { name, value } of el.attributes) if (name.startsWith("data-v-")) vars[name.slice(7)] = value;
    return vars;
  }

  /** Writes the current language's texts into the page (text and attributes). */
  function aplicar() {
    document.querySelectorAll("[data-t]").forEach((el) => {
      const texto = t(el.dataset.t, variables(el));
      if (texto) el.textContent = texto;
    });
    document.querySelectorAll("[data-ta]").forEach((el) => {
      const vars = variables(el);
      el.dataset.ta.split(";").forEach((par) => {
        const [attr, clave] = par.split(":").map((s) => s.trim());
        const texto = attr && clave ? t(clave, vars) : "";
        if (texto) el.setAttribute(attr, texto);
      });
    });
  }

  const dom = new Promise((ok) =>
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", ok) : ok()
  );

  /**
   * Switches the page to a language: loads its dictionary, applies it and fires
   * "idioma" so scripts that paint text themselves (wheel, rail, bento…) repaint.
   * @param {"es"|"en"} lang
   * @returns {Promise<void>}
   */
  async function usar(lang) {
    const [nuevo] = await Promise.all([cargar(lang), dom]);
    dic = nuevo;
    idioma = lang;
    raiz.lang = lang;
    aplicar();
    mostrar();
    document.dispatchEvent(new CustomEvent("idioma", { detail: lang }));
  }

  window.textos = { t, usar, cargar };
})();
