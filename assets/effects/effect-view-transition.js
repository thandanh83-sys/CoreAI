/* Triggers the short silk sweep when switching the two existing OpenMind views.
   Based on van_hien's silk-transition timing, without replacing the router. */
let transitionTimer = 0;

export function playSilkViewTransition() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const layer = document.getElementById("view-transition");
  if (!layer) return;

  window.clearTimeout(transitionTimer);
  layer.classList.remove("is-active");
  void layer.offsetWidth;
  layer.classList.add("is-active");
  transitionTimer = window.setTimeout(() => {
    layer.classList.remove("is-active");
  }, 680);
}
