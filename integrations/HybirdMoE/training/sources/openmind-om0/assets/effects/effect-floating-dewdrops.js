/* Optional floating particle generator adapted from van_hien/js/main.js
   initDewdrops(). This library recipe is archived, not called by OpenMind:
   a still, clean AI landing page was preferred over continuous particles. */
export function createFloatingDewdrops(container, count = 12) {
  if (!container || typeof document === "undefined") return () => {};
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return () => {};

  const safeCount = Math.max(0, Math.min(24, Math.floor(count)));
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < safeCount; index += 1) {
    const drop = document.createElement("span");
    const duration = 26 + Math.random() * 18;
    drop.className = "effect-dewdrop";
    drop.style.left = `${Math.random() * 100}%`;
    drop.style.setProperty("--drop-size", `${3 + Math.random() * 3}px`);
    drop.style.setProperty("--drop-duration", `${duration}s`);
    drop.style.setProperty("--drop-delay", `${-Math.random() * duration}s`);
    fragment.appendChild(drop);
  }

  container.appendChild(fragment);
  return () => container.replaceChildren();
}
