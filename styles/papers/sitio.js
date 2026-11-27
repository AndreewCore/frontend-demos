// Actual's page behavior, evolved from the published site's /script.js.
// Theme and language come from comun/preferencias.js and the logo strips
// from comun/cinta.js, like in every other design.

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Current year in the footer.
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

// Project viewer (home): accessible tabs. The HTML ships every panel visible
// so no project is lost without JS.
document.querySelectorAll("[data-viewer]").forEach((viewer) => {
  const tabs = [...viewer.querySelectorAll('[role="tab"]')];

  /**
   * Shows one tab's panel and hides the rest.
   *
   * @param {number} index Position of the tab to activate.
   * @param {boolean} focus Moves focus to the tab (keyboard navigation).
   */
  const select = (index, focus) => {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      // Roving tabindex: Tab enters the group once and the arrows move inside it.
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
    });
    if (focus) tabs[index].focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i, false));
    tab.addEventListener("keydown", (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (step) {
        e.preventDefault();
        select((i + step + tabs.length) % tabs.length, true);
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        select(e.key === "Home" ? 0 : tabs.length - 1, true);
      }
    });
  });

  select(0, false);
  viewer.classList.add("is-ready");
});

// Reveal on scroll. With reduced motion (or no IntersectionObserver) everything
// is shown at once.
const revealEls = document.querySelectorAll(".reveal");

if (reduceMotion || !("IntersectionObserver" in window)) {
  revealEls.forEach((el) => el.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));
}

// Nav state. Two cases: a link to another route (marked active by URL) and a
// link to a section of the home page (marked active by scroll position).
const navAnchors = Array.from(document.querySelectorAll(".nav a"));
const here = location.pathname.replace(/index\.html$/, "");

navAnchors.forEach((a) => {
  if (a.hash) return; // section links are handled by the scroll-spy
  if (a.pathname.replace(/index\.html$/, "") === here) {
    a.classList.add("is-active");
    a.setAttribute("aria-current", "page");
  }
});

// Scroll-spy: only for hash links, and only on the page that actually holds
// those sections (home).
const navLinks = new Map();
navAnchors.forEach((a) => {
  if (a.hash && a.pathname.replace(/index\.html$/, "") === here) {
    navLinks.set(a.hash.slice(1), a);
  }
});

const sections = document.querySelectorAll("main section[id]");
if (navLinks.size && "IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const link = navLinks.get(entry.target.id);
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach((l) => l.classList.remove("is-active"));
          link.classList.add("is-active");
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => navObserver.observe(s));
}
