/* CoreAI presentation: theme, reliable opening position and slide navigation. */
document.documentElement.classList.add("js-enabled");

/* Ignore a previous browser scroll position and stale section hash on reload. */
try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}
if (location.hash) history.replaceState(null, "", location.pathname + location.search);
const root = document.documentElement;
const oldScrollBehavior = root.style.scrollBehavior;
root.style.scrollBehavior = "auto";
window.scrollTo(0, 0);
requestAnimationFrame(() => { root.style.scrollBehavior = oldScrollBehavior; });

const themeToggle = document.getElementById("theme-toggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const themeMedia = window.matchMedia?.("(prefers-color-scheme: dark)");
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
let userSelectedTheme = false;
try {
  const saved = localStorage.getItem("coreai-theme");
  userSelectedTheme = saved === "light" || saved === "dark";
} catch {}

function applyTheme(theme, persist = false) {
  const dark = theme === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  if (persist && dark && !reduceMotion && document.body) {
    document.body.classList.remove("theme-illuminating");
    void document.body.offsetWidth;
    document.body.classList.add("theme-illuminating");
    window.setTimeout(() => document.body?.classList.remove("theme-illuminating"), 1000);
  }
  themeToggle?.setAttribute("aria-pressed", String(dark));
  themeToggle?.setAttribute("aria-label", dark ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeToggle?.setAttribute("title", dark ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeColorMeta?.setAttribute("content", dark ? "#101d17" : "#f7fcf9");
  if (persist) {
    userSelectedTheme = true;
    try { localStorage.setItem("coreai-theme", dark ? "dark" : "light"); } catch {}
  }
}
applyTheme(root.dataset.theme || "light");
themeToggle?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));
if (themeMedia?.addEventListener) {
  themeMedia.addEventListener("change", event => {
    if (!userSelectedTheme) applyTheme(event.matches ? "dark" : "light");
  });
}

const menuToggle = document.getElementById("btn-toggle-menu");
const navMenu = document.getElementById("navMenu");
function closeMobileMenu() {
  navMenu?.classList.remove("show");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Mở menu");
}
menuToggle?.addEventListener("click", () => {
  const isOpen = navMenu?.classList.toggle("show") ?? false;
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Đóng menu" : "Mở menu");
});
navMenu?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMobileMenu));
document.addEventListener("click", event => {
  if (!navMenu?.classList.contains("show")) return;
  if (navMenu.contains(event.target) || menuToggle?.contains(event.target)) return;
  closeMobileMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMobileMenu();
});

const links = [...document.querySelectorAll(".slide-nav a")];
const slides = [...document.querySelectorAll("[data-slide]")];
function activate(id) {
  links.forEach(link => {
    const active = link.getAttribute("href") === "#" + id;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
activate("intro");
slides[0]?.querySelectorAll(".reveal").forEach(node => node.classList.add("visible"));

if ("IntersectionObserver" in window) {
  const slideObserver = new IntersectionObserver(entries => {
    const candidates = entries.filter(entry => entry.isIntersecting);
    candidates.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (candidates[0]) activate(candidates[0].target.id);
  }, { rootMargin: "-84px 0px -58% 0px", threshold: [0, .1, .25, .5] });
  slides.forEach(slide => slideObserver.observe(slide));

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: .08, rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll(".reveal:not(.visible)").forEach(node => revealObserver.observe(node));
} else {
  document.querySelectorAll(".reveal").forEach(node => node.classList.add("visible"));
}
