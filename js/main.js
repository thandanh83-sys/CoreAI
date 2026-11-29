/*
 * CoreAI workspace router.
 * Each major area is an independent view, not a section in a long scrolling page.
 */
document.documentElement.classList.add("js-enabled");

const menuButton = document.getElementById("menu-toggle");
const navigation = document.getElementById("site-nav");
const yearElement = document.getElementById("current-year");
const views = [...document.querySelectorAll(".view[id^='view-']")];
const viewIds = new Set(views.map((view) => view.id.replace("view-", "")));
const scrollPositions = new Map();
const titles = {
  home: "CoreAI — Trí tuệ có nền móng",
  architecture: "Kiến trúc | CoreAI",
  library: "Thư viện | CoreAI",
  repository: "Mã nguồn | CoreAI",
  principles: "Nguyên tắc | CoreAI",
  status: "Trạng thái | CoreAI"
};

if (yearElement) yearElement.textContent = String(new Date().getFullYear());

function setMenuOpen(open) {
  if (!menuButton || !navigation) return;
  navigation.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
}

menuButton?.addEventListener("click", () => {
  setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenuOpen(false);
});

function hashView() {
  const candidate = decodeURIComponent(window.location.hash.replace(/^#/, ""));
  return viewIds.has(candidate) ? candidate : "home";
}

function activateView(viewId, options = {}) {
  const { history = true, restoreScroll = true } = options;
  const target = document.getElementById(`view-${viewId}`);
  if (!target || !viewIds.has(viewId)) return false;

  const active = document.querySelector(".view.active");
  const activeId = active?.id.replace("view-", "");

  if (activeId && activeId !== viewId) {
    scrollPositions.set(activeId, window.scrollY);
  }

  views.forEach((view) => {
    const selected = view === target;
    view.hidden = !selected;
    view.classList.toggle("active", selected);
    view.setAttribute("aria-hidden", String(!selected));
  });

  navigation?.querySelectorAll("a[data-view]").forEach((link) => {
    const selected = link.dataset.view === viewId;
    link.classList.toggle("active", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  setMenuOpen(false);
  document.title = titles[viewId] || "CoreAI";

  if (history) {
    const nextUrl = viewId === "home"
      ? window.location.pathname
      : `${window.location.pathname}#${viewId}`;
    window.history.pushState({ view: viewId }, "", nextUrl);
  }

  const nextScroll = restoreScroll ? (scrollPositions.get(viewId) || 0) : 0;
  requestAnimationFrame(() => window.scrollTo({ top: nextScroll, behavior: "instant" }));
  return true;
}

// Use local fallback URLs if JavaScript is unavailable; otherwise switch the view in-place.
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-view]");
  if (!link) return;
  const targetId = link.dataset.view;
  if (!document.getElementById(`view-${targetId}`)) return;
  event.preventDefault();
  if (targetId !== document.querySelector(".view.active")?.id.replace("view-", "")) {
    activateView(targetId);
  } else {
    setMenuOpen(false);
  }
});

window.addEventListener("popstate", () => {
  activateView(hashView(), { history: false, restoreScroll: true });
});

// Direct links such as /CoreAI/#architecture open the matching workspace.
const initialView = hashView();
if (initialView !== "home") activateView(initialView, { history: false, restoreScroll: false });

window.addEventListener("resize", () => {
  if (window.innerWidth > 880) setMenuOpen(false);
});
