/*
 * CoreAI presentation interactions: theme control, slide navigation and reveals.
 */
document.documentElement.classList.add("js-enabled");

const themeToggle = document.getElementById("theme-toggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const themeMedia = window.matchMedia?.("(prefers-color-scheme: dark)");
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
let userSelectedTheme = false;

try {
  const savedTheme = localStorage.getItem("coreai-theme");
  userSelectedTheme = savedTheme === "light" || savedTheme === "dark";
} catch {
  userSelectedTheme = false;
}

function applyTheme(theme, persist = false) {
  const nextTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = nextTheme;
  const darkEnabled = nextTheme === "dark";
  if (persist && darkEnabled && !reduceMotion && document.body) {
    document.body.classList.remove("theme-illuminating");
    void document.body.offsetWidth;
    document.body.classList.add("theme-illuminating");
    window.setTimeout(() => document.body?.classList.remove("theme-illuminating"), 1000);
  }
  themeToggle?.setAttribute("aria-pressed", String(darkEnabled));
  themeToggle?.setAttribute("aria-label", darkEnabled ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeToggle?.setAttribute("title", darkEnabled ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeColorMeta?.setAttribute("content", darkEnabled ? "#071421" : "#dcecf8");
  if (persist) {
    userSelectedTheme = true;
    try { localStorage.setItem("coreai-theme", nextTheme); } catch {}
  }
}
applyTheme(document.documentElement.dataset.theme || "light");
themeToggle?.addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true));

if (themeMedia?.addEventListener) {
  themeMedia.addEventListener("change", event => {
    if (!userSelectedTheme) applyTheme(event.matches ? "dark" : "light");
  });
}

const navLinks = [...document.querySelectorAll(".slide-nav a")];
const slides = [...document.querySelectorAll("[data-slide]")];
if ("IntersectionObserver" in window) {
  const slideObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach(link => {
        const active = link.getAttribute("href") === "#" + id;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-28% 0px -58% 0px", threshold: 0 });
  slides.forEach(slide => slideObserver.observe(slide));
}

const revealElements = [...document.querySelectorAll(".reveal")];
if (reduceMotion || !("IntersectionObserver" in window)) {
  revealElements.forEach(element => element.classList.add("visible"));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealElements.forEach(element => revealObserver.observe(element));
}
