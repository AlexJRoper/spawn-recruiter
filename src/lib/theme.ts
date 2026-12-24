export type Theme = "dark" | "light";

export const THEME_KEY = "spawn-theme";
export const THEME_EVENT = "spawn:theme-change";
const CUSTOMISE_KEY = "spawn-customise";
const CUSTOMISE_TOKENS_KEY = "spawn-customise-tokens";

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
  // Toggling the base theme clears any dev customisation so the default look
  // is honest and predictable.
  try {
    window.localStorage.removeItem(CUSTOMISE_KEY);
    window.localStorage.removeItem(CUSTOMISE_TOKENS_KEY);
  } catch {
    // Storage can be blocked.
  }
  document.documentElement.removeAttribute("style");
  document.documentElement.removeAttribute("data-skin");
  document.querySelectorAll('link[data-spawn-custom-font="true"]').forEach((el) => el.remove());
  document.documentElement.dataset.theme = next;
  updateThemeColor(next);
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be blocked; the switch still works for this page view.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

function readStoredCustomisation(): { mode: Theme; themeColor?: string } | null {
  try {
    const raw = window.localStorage.getItem(CUSTOMISE_TOKENS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { mode?: unknown; themeColor?: unknown };
    if (parsed && (parsed.mode === "dark" || parsed.mode === "light")) {
      return {
        mode: parsed.mode,
        themeColor: typeof parsed.themeColor === "string" ? parsed.themeColor : undefined,
      };
    }
  } catch {
    // Ignore malformed or blocked storage.
  }
  return null;
}

/**
 * Bring the document in line with the saved choice. Runs on mount and when
 * another tab changes the theme, so every tab and route shows the same mode.
 */
export function syncThemeFromStorage(): Theme {
  const custom = readStoredCustomisation();
  const next = custom?.mode ?? readStoredTheme() ?? "dark";
  if (readDomTheme() !== next) {
    document.documentElement.dataset.theme = next;
    window.dispatchEvent(new Event(THEME_EVENT));
  }
  if (custom?.themeColor) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", custom.themeColor);
  } else {
    updateThemeColor(next);
  }
  return next;
}
