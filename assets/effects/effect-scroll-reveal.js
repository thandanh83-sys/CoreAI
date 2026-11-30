/* Scroll reveal adapted from van_hien/js/render.js PerformanceEngine.
   The observer is scoped to the currently visible OpenMind view so hidden
   sections do not get revealed before navigation opens them. */
export function initScrollReveal() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { observe() {}, destroy() {} };
  }

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const seen = new WeakSet();

  if (reducedMotion || !("IntersectionObserver" in window)) {
    return {
      observe(scope) {
        if (!scope) return;
        if (scope.matches?.("[data-reveal]")) scope.classList.add("is-revealed");
        scope.querySelectorAll?.("[data-reveal]").forEach(node => node.classList.add("is-revealed"));
      },
      destroy() {}
    };
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-revealed");
      observer.unobserve(entry.target);
    });
  }, {
    root: null,
    rootMargin: "0px 0px -5% 0px",
    threshold: 0.08
  });

  const observe = (scope) => {
    if (!scope) return;
    const targets = [];
    if (scope.matches?.("[data-reveal]")) targets.push(scope);
    scope.querySelectorAll?.("[data-reveal]").forEach(node => targets.push(node));

    targets.forEach((node) => {
      if (seen.has(node)) return;
      seen.add(node);
      const delay = Number(node.getAttribute("data-reveal-delay"));
      if (Number.isFinite(delay) && delay > 0 && delay <= 800) {
        node.style.setProperty("--reveal-delay", `${delay}ms`);
      }
      observer.observe(node);
    });
  };

  return {
    observe,
    destroy() { observer.disconnect(); }
  };
}
