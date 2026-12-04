import { initWaterRipple } from "../assets/effects/effect-water-ripple.js";
import { initScrollReveal } from "../assets/effects/effect-scroll-reveal.js";
import { playSilkViewTransition } from "../assets/effects/effect-view-transition.js";

document.documentElement.classList.add("js-enabled");
try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}

const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const themeColor = document.getElementById("theme-color");
const favicon = document.getElementById("favicon");
const themePreference = window.matchMedia?.("(prefers-color-scheme: dark)");
let userThemeChoice = false;
try {
  const stored = localStorage.getItem("openmind-theme");
  userThemeChoice = stored === "light" || stored === "dark";
} catch {}

function applyTheme(theme, persist = false) {
  const dark = theme === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  themeToggle?.setAttribute("aria-pressed", String(dark));
  themeToggle?.setAttribute("aria-label", dark ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeToggle?.setAttribute("title", dark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối");
  themeColor?.setAttribute("content", dark ? "#08172c" : "#eef6ff");
  if (favicon) favicon.href = dark ? "assets/svg-library/brand-mark-dark.svg" : "assets/svg-library/brand-mark-light.svg";
  if (persist) {
    userThemeChoice = true;
    try { localStorage.setItem("openmind-theme", dark ? "dark" : "light"); } catch {}
  }
}
const firstTheme = (() => {
  try {
    const stored = localStorage.getItem("openmind-theme");
    if (stored === "light" || stored === "dark") return stored;
  } catch {}
  return themePreference?.matches ? "dark" : "light";
})();
applyTheme(firstTheme);
themeToggle?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));
themePreference?.addEventListener?.("change", event => {
  if (!userThemeChoice) applyTheme(event.matches ? "dark" : "light");
});

const views = [...document.querySelectorAll("[data-view]")];
const viewLinks = [...document.querySelectorAll("[data-view-link]")];
const viewIds = new Set(views.map(view => view.dataset.view));
const scrollPositions = Object.fromEntries(views.map(view => [view.dataset.view, 0]));
let activeView = views.find(view => view.classList.contains("active"))?.dataset.view || "home";
let viewChangeToken = 0;
const scrollReveal = initScrollReveal();
initWaterRipple();

const menuToggle = document.getElementById("menu-toggle");
const dropdownMenu = document.getElementById("dropdown-menu");
const menuOverlay = document.getElementById("menu-overlay");
let closeTimer = 0;
function openMenu() {
  if (!dropdownMenu || !menuOverlay) return;
  window.clearTimeout(closeTimer);
  dropdownMenu.hidden = false;
  menuOverlay.hidden = false;
  dropdownMenu.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => dropdownMenu.classList.add("is-open"));
  menuOverlay.classList.add("is-visible");
  menuToggle?.setAttribute("aria-expanded", "true");
  menuToggle?.setAttribute("aria-label", "Đóng menu");
}
function closeMenu(immediate = false) {
  if (!dropdownMenu || !menuOverlay) return;
  window.clearTimeout(closeTimer);
  dropdownMenu.classList.remove("is-open");
  dropdownMenu.setAttribute("aria-hidden", "true");
  menuOverlay.classList.remove("is-visible");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Mở menu");
  if (immediate) {
    dropdownMenu.hidden = true;
    menuOverlay.hidden = true;
  } else {
    closeTimer = window.setTimeout(() => {
      dropdownMenu.hidden = true;
      menuOverlay.hidden = true;
    }, 190);
  }
}
menuToggle?.addEventListener("click", event => {
  event.stopPropagation();
  if (dropdownMenu?.hidden) openMenu();
  else closeMenu();
});
menuOverlay?.addEventListener("click", () => closeMenu());
document.addEventListener("click", event => {
  if (dropdownMenu?.hidden) return;
  if (dropdownMenu?.contains(event.target) || menuToggle?.contains(event.target)) return;
  closeMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMenu();
});

function updateMenu(viewId) {
  document.querySelectorAll(".menu-item").forEach(link => {
    const selected = link.dataset.viewLink === viewId;
    link.classList.toggle("active", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
async function switchView(viewId, options = {}) {
  if (!viewIds.has(viewId)) return false;
  const { updateHistory = true, restoreScroll = true } = options;
  const token = ++viewChangeToken;
  if (viewId === activeView) {
    closeMenu();
    return true;
  }
  playSilkViewTransition();
  const current = views.find(view => view.dataset.view === activeView);
  if (current) {
    scrollPositions[activeView] = current.scrollTop;
    current.classList.remove("active");
    current.setAttribute("aria-hidden", "true");
    current.hidden = true;
  }
  const next = views.find(view => view.dataset.view === viewId);
  if (!next) return false;
  next.hidden = false;
  next.setAttribute("aria-hidden", "false");
  next.classList.add("active");
  activeView = viewId;
  updateMenu(viewId);
  closeMenu();
  if (updateHistory) {
    const url = new URL(window.location.href);
    url.hash = viewId;
    history.pushState({ view: viewId }, "", url);
  }
  await new Promise(resolve => requestAnimationFrame(resolve));
  if (token !== viewChangeToken) return false;
  next.scrollTop = restoreScroll ? (scrollPositions[viewId] || 0) : 0;
  scrollReveal.observe(next);
  return true;
}
viewLinks.forEach(link => {
  link.addEventListener("click", event => {
    const target = link.dataset.viewLink;
    if (!viewIds.has(target)) return;
    event.preventDefault();
    switchView(target);
  });
});
window.addEventListener("popstate", () => {
  const requested = decodeURIComponent(window.location.hash.slice(1));
  switchView(viewIds.has(requested) ? requested : "home", { updateHistory: false });
});
const initialHash = decodeURIComponent(window.location.hash.slice(1));
if (viewIds.has(initialHash) && initialHash !== activeView) {
  const selectedView = views.find(view => view.dataset.view === initialHash);
  views.forEach(view => {
    const selected = view === selectedView;
    view.hidden = !selected;
    view.classList.toggle("active", selected);
    view.setAttribute("aria-hidden", String(!selected));
  });
  activeView = initialHash;
}
updateMenu(activeView);
if (!window.location.hash) {
  const url = new URL(window.location.href);
  url.hash = activeView;
  history.replaceState({ view: activeView }, "", url);
}
const initialView = views.find(view => view.dataset.view === activeView);
initialView?.scrollTo(0, 0);
scrollReveal.observe(initialView);
