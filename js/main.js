/*
 * CoreAI landing page interactions:
 * persisted theme, accessible mobile navigation and reduced-motion reveal.
 */
const root = document.documentElement;
const themeButton = document.getElementById("theme-toggle");
const menuButton = document.getElementById("menu-toggle");
const navigation = document.getElementById("site-nav");
const yearElement = document.getElementById("current-year");

root.classList.add("js-enabled");

if (yearElement) {
  yearElement.textContent = String(new Date().getFullYear());
}

const moonIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const sunIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v2m0 14v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M3 12h2m14 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.7"/></svg>';

function readSavedTheme() {
  try {
    const saved = localStorage.getItem("coreai-theme");
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("coreai-theme", theme);
  } catch {
    // Theme switching still works when browser storage is unavailable.
  }
}

function updateThemeButton() {
  if (!themeButton) return;
  const isLight = root.dataset.theme === "light";
  themeButton.setAttribute("aria-label", isLight ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng");
  themeButton.title = isLight ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng";
  themeButton.innerHTML = isLight ? sunIcon : moonIcon;
}

const savedTheme = readSavedTheme();
if (savedTheme) {
  root.dataset.theme = savedTheme;
} else if (window.matchMedia?.("(prefers-color-scheme: light)").matches) {
  root.dataset.theme = "light";
}
updateThemeButton();

themeButton?.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  saveTheme(root.dataset.theme);
  updateThemeButton();
});

function setMenuOpen(open) {
  if (!menuButton || !navigation) return;
  navigation.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
}

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  setMenuOpen(!isOpen);
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenuOpen(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenuOpen(false);
});

const revealTargets = document.querySelectorAll(".reveal");
const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

if (!reduceMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      activeObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  revealTargets.forEach((target) => observer.observe(target));
} else {
  revealTargets.forEach((target) => target.classList.add("visible"));
}
