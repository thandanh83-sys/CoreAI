/* Click/touch ripple adapted from van_hien/js/main.js initWaterCanvas().
   Reworked with pointer events, bounded frame work and device-pixel scaling. */
export function initWaterRipple() {
  if (typeof window === "undefined" || typeof document === "undefined") return () => {};
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return () => {};

  const target = document.getElementById("main-content");
  if (!target) return () => {};

  const canvas = document.createElement("canvas");
  canvas.className = "water-ripple-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    canvas.remove();
    return () => {};
  }

  const rings = [];
  const maxRings = 5;
  let frame = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  const resize = () => {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const draw = () => {
    frame = 0;
    context.clearRect(0, 0, width, height);

    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const ring = rings[i];
      ring.radius += 1.05;
      ring.opacity -= 0.018;

      if (ring.opacity <= 0 || ring.radius > ring.maxRadius) {
        rings.splice(i, 1);
        continue;
      }

      context.beginPath();
      context.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      context.strokeStyle = ring.color;
      context.globalAlpha = ring.opacity;
      context.lineWidth = 1.15;
      context.stroke();

      context.beginPath();
      context.arc(ring.x, ring.y, ring.radius * 0.62, 0, Math.PI * 2);
      context.strokeStyle = "rgba(255,255,255,.92)";
      context.globalAlpha = ring.opacity * 0.34;
      context.lineWidth = 0.75;
      context.stroke();
    }

    context.globalAlpha = 1;
    if (rings.length) frame = window.requestAnimationFrame(draw);
  };

  const addRipple = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (!target.contains(event.target)) return;
    if (event.target.closest("input, textarea, select")) return;

    if (rings.length >= maxRings) rings.shift();
    const blue = getComputedStyle(document.documentElement)
      .getPropertyValue("--blue-deep").trim() || "#2367b2";

    rings.push({
      x: event.clientX,
      y: event.clientY,
      radius: 0,
      maxRadius: 35,
      opacity: 0.28,
      color: blue
    });

    if (!frame) frame = window.requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener("resize", resize, { passive: true });
  target.addEventListener("pointerdown", addRipple, { passive: true });

  return () => {
    window.removeEventListener("resize", resize);
    target.removeEventListener("pointerdown", addRipple);
    if (frame) window.cancelAnimationFrame(frame);
    canvas.remove();
  };
}
