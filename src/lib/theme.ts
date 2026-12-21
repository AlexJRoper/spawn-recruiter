export type Theme = "dark" | "light";

export const THEME_KEY = "spawn-theme";
export const THEME_EVENT = "spawn:theme-change";

const THEME_COLORS: Record<Theme, string> = {
  dark: "#0c0e0d",
  light: "#ffffff",
};

/** The theme currently applied to the document. Dark is the fallback. */
export function readDomTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/** The saved choice, or null when the visitor has not picked a theme yet. */
export function readStoredTheme(): Theme | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function updateThemeColor(theme: Theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLORS[theme]);
}

/** Apply a theme chosen by the visitor and remember it for later visits. */
export function applyTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  updateThemeColor(next);
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be blocked; the switch still works for this page view.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

/**
 * Bring the document in line with the saved choice. Runs on mount and when
 * another tab changes the theme, so every tab and route shows the same mode.
 */
export function syncThemeFromStorage(): Theme {
  const next = readStoredTheme() ?? "dark";
  if (readDomTheme() !== next) {
    document.documentElement.dataset.theme = next;
    window.dispatchEvent(new Event(THEME_EVENT));
  }
  updateThemeColor(next);
  return next;
}
