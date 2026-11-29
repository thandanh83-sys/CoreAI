/* OpenMind — independent view navigation modeled on Văn Hiến's ViewManager. */
document.documentElement.classList.add("js-enabled");

try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}

const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const themeMedia = window.matchMedia?.("(prefers-color-scheme: dark)");
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
let userSelectedTheme = false;
try {
  const saved = localStorage.getItem("openmind-theme");
  userSelectedTheme = saved === "light" || saved === "dark";
} catch {}

function applyTheme(theme, persist = false) {
  const dark = theme === "dark";
  root.dataset.theme = dark ? "dark" : "light";
  themeToggle?.setAttribute("aria-pressed", String(dark));
  themeToggle?.setAttribute("aria-label", dark ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeToggle?.setAttribute("title", dark ? "Bật chế độ sáng" : "Bật chế độ tối");
  themeColorMeta?.setAttribute("content", dark ? "#07152b" : "#f3f9ff");
  const favicon = document.getElementById("favicon");
  if (favicon) favicon.href = dark ? "assets/illustrations/openmind-logo-dark.svg" : "assets/illustrations/openmind-logo-light.svg";
  if (persist) {
    userSelectedTheme = true;
    try { localStorage.setItem("openmind-theme", dark ? "dark" : "light"); } catch {}
  }
}
applyTheme(root.dataset.theme || "light");
themeToggle?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));
themeMedia?.addEventListener?.("change", event => {
  if (!userSelectedTheme) applyTheme(event.matches ? "dark" : "light");
});

const menuToggle = document.getElementById("btn-toggle-menu");
const navMenu = document.getElementById("navMenu");
function closeMobileMenu() {
  navMenu?.classList.remove("show");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Mở menu");
}
menuToggle?.addEventListener("click", () => {
  const opened = navMenu?.classList.toggle("show") ?? false;
  menuToggle.setAttribute("aria-expanded", String(opened));
  menuToggle.setAttribute("aria-label", opened ? "Đóng menu" : "Mở menu");
});
document.addEventListener("click", event => {
  if (!navMenu?.classList.contains("show")) return;
  if (navMenu.contains(event.target) || menuToggle?.contains(event.target)) return;
  closeMobileMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeMobileMenu();
});

const views = [...document.querySelectorAll("[data-view]")];
const viewLinks = [...document.querySelectorAll("[data-view-link]")];
const viewIds = new Set(views.map(view => view.dataset.view));
const scrollPositions = Object.fromEntries(views.map(view => [view.dataset.view, 0]));
let activeView = views.find(view => view.classList.contains("active"))?.dataset.view || "intro";
let switchToken = 0;

function updateNavigation(viewId) {
  document.querySelectorAll(".nav-btn, .sidebar-link").forEach(link => {
    const selected = link.dataset.viewLink === viewId;
    link.classList.toggle("active", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function revealView(view) {
  view.querySelectorAll(".reveal").forEach(element => element.classList.add("visible"));
}

async function switchView(viewId, options = {}) {
  if (!viewIds.has(viewId)) return false;
  const { updateHistory = true, restoreScroll = true } = options;
  const token = ++switchToken;
  if (viewId === activeView) {
    closeMobileMenu();
    return true;
  }

  scrollPositions[activeView] = views.find(view => view.dataset.view === activeView)?.scrollTop || 0;
  const previous = views.find(view => view.dataset.view === activeView);
  if (previous) {
    previous.classList.remove("active");
    previous.setAttribute("aria-hidden", "true");
    previous.hidden = true;
  }

  const next = views.find(view => view.dataset.view === viewId);
  if (!next) return false;
  next.hidden = false;
  next.setAttribute("aria-hidden", "false");
  next.classList.add("active");
  activeView = viewId;
  revealView(next);
  updateNavigation(viewId);
  closeMobileMenu();

  if (updateHistory) {
    const url = new URL(window.location.href);
    url.hash = viewId;
    history.pushState({ view: viewId }, "", url);
  }

  await new Promise(resolve => requestAnimationFrame(resolve));
  if (token !== switchToken) return false;
  next.scrollTop = restoreScroll ? (scrollPositions[viewId] || 0) : 0;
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
  const requested = decodeURIComponent(location.hash.slice(1));
  switchView(viewIds.has(requested) ? requested : "intro", { updateHistory: false });
});

const initialHash = decodeURIComponent(location.hash.slice(1));
if (viewIds.has(initialHash) && initialHash !== activeView) {
  const initial = views.find(view => view.dataset.view === initialHash);
  views.forEach(view => {
    const selected = view === initial;
    view.hidden = !selected;
    view.classList.toggle("active", selected);
    view.setAttribute("aria-hidden", String(!selected));
  });
  activeView = initialHash;
}
updateNavigation(activeView);
revealView(views.find(view => view.dataset.view === activeView));
if (!location.hash) {
  const url = new URL(location.href);
  url.hash = activeView;
  history.replaceState({ view: activeView }, "", url);
}
views.find(view => view.dataset.view === activeView)?.scrollTo(0, 0);


// Compact AI workspace header: global search + independent-space sidebar.
const searchOpen = document.getElementById("search-open");
const searchPanel = document.getElementById("search-panel");
const searchInput = document.getElementById("site-search");
const searchResults = document.getElementById("search-results");
const sidebar = document.getElementById("app-sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebarClose = document.getElementById("sidebar-close");
const uiBackdrop = document.getElementById("ui-backdrop");

function closeSearch() {
  if (!searchPanel) return;
  searchPanel.hidden = true;
  searchOpen?.setAttribute("aria-expanded", "false");
}
function openSearch() {
  closeSidebar();
  if (!searchPanel) return;
  searchPanel.hidden = false;
  searchOpen?.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => searchInput?.focus());
}
function openSidebar() {
  closeSearch();
  if (!sidebar) return;
  sidebar.hidden = false;
  sidebar.setAttribute("aria-hidden", "false");
  sidebar.classList.add("is-open");
  sidebarToggle?.setAttribute("aria-expanded", "true");
  sidebarToggle?.setAttribute("aria-label", "Đóng thanh bên");
  if (uiBackdrop) uiBackdrop.hidden = false;
}
function closeSidebar() {
  if (!sidebar) return;
  sidebar.classList.remove("is-open");
  sidebar.setAttribute("aria-hidden", "true");
  sidebar.hidden = true;
  sidebarToggle?.setAttribute("aria-expanded", "false");
  sidebarToggle?.setAttribute("aria-label", "Mở thanh bên");
  if (uiBackdrop) uiBackdrop.hidden = true;
}
function closePanels() {
  closeSearch();
  closeSidebar();
}
searchOpen?.addEventListener("click", () => {
  if (searchPanel?.hidden) openSearch();
  else closeSearch();
});
sidebarToggle?.addEventListener("click", () => {
  if (sidebar?.classList.contains("is-open")) closeSidebar();
  else openSidebar();
});
sidebarClose?.addEventListener("click", closeSidebar);
uiBackdrop?.addEventListener("click", closePanels);

function renderSearchResults(query) {
  if (!searchResults) return;
  searchResults.replaceChildren();
  const normalized = query.trim().toLocaleLowerCase("vi");
  if (!normalized) {
    const hint = document.createElement("p");
    hint.className = "search-hint";
    hint.textContent = "Nhập từ khóa để tìm trong các không gian của OpenMind.";
    searchResults.append(hint);
    return;
  }
  const matches = views.map(view => {
    const heading = view.querySelector("h1,h2")?.textContent?.trim() || view.dataset.view;
    const content = (view.innerText || view.textContent || "").replace(/\\s+/g, " ").trim();
    const position = content.toLocaleLowerCase("vi").indexOf(normalized);
    return { view, heading, content, position };
  }).filter(item => item.position >= 0)
    .sort((a,b) => (a.position === 0 ? -1 : 0) - (b.position === 0 ? -1 : 0));
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "search-hint";
    empty.textContent = "Không tìm thấy nội dung phù hợp.";
    searchResults.append(empty);
    return;
  }
  matches.forEach(item => {
    const result = document.createElement("button");
    result.type = "button";
    result.className = "search-result";
    const title = document.createElement("strong");
    title.textContent = item.heading;
    const excerpt = document.createElement("span");
    const start = Math.max(0, item.position - 48);
    excerpt.textContent = (start ? "… " : "") + item.content.slice(start, start + 150) + (item.content.length > start + 150 ? "…" : "");
    result.append(title, excerpt);
    result.addEventListener("click", async () => {
      await switchView(item.view.dataset.view);
      closePanels();
      searchInput.value = "";
    });
    searchResults.append(result);
  });
}
searchInput?.addEventListener("input", () => renderSearchResults(searchInput.value));
searchInput?.addEventListener("keydown", event => {
  if (event.key === "Enter") searchResults?.querySelector(".search-result")?.click();
});
document.addEventListener("click", event => {
  if (!searchPanel || searchPanel.hidden) return;
  if (searchPanel.contains(event.target) || searchOpen?.contains(event.target)) return;
  closeSearch();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closePanels();
  if ((event.key === "/" || (event.ctrlKey && event.key.toLowerCase() === "k")) &&
      !["INPUT","TEXTAREA"].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    openSearch();
  }
});
document.querySelectorAll(".sidebar-link").forEach(link => {
  link.addEventListener("click", () => closeSidebar());
});
document.querySelectorAll(".nav-btn").forEach(link => link.remove());
