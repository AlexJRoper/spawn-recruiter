import {
  DEFAULT_FONT_ID,
  FONT_IDS,
  FONT_PAIRINGS,
  PALETTE_GROUPS,
  PALETTE_IDS,
  PALETTES,
  getFontPairing,
  getPalette,
  type FontPairing,
  type Palette,
  type PaletteMode,
} from "./theme-presets";
import { applyTheme, readStoredTheme } from "./theme";

export { FONT_PAIRINGS, PALETTES, PALETTE_GROUPS, getFontPairing, getPalette };
export type { FontPairing, Palette, PaletteMode };

export const CUSTOMISE_KEY = "spawn-customise";
export const CUSTOMISE_TOKENS_KEY = "spawn-customise-tokens";
export const CUSTOMISE_EVENT = "spawn:customise-change";

export interface Selection {
  paletteId: string;
  fontId: string;
}

export interface AppliedCustomisation {
  version: 1;
  selected: Selection;
  mode: PaletteMode;
  themeColor: string;
  fontUrl: string;
  /** Optional full-page skin id, painted on the html element. */
  skinId?: string | null;
  cssVars: Record<string, string>;
}

/* ------------------------------- colour maths ------------------------------ */

interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

function toHex({ r, g, b }: RGB): string {
  const part = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** Mix colour a with colour b. t=0 returns a, t=1 returns b. */
function mixHex(a: string, b: string, t: number): string {
  const from = parseHex(a);
  const to = parseHex(b);
  return toHex({
    r: from.r + (to.r - from.r) * t,
    g: from.g + (to.g - from.g) * t,
    b: from.b + (to.b - from.b) * t,
  });
}

function alpha(hex: string, a: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function luminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Move a colour toward `toward` until it reaches 4.5:1 on `bg`. */
function ensureReadable(base: string, bg: string, toward: string): string {
  if (contrastRatio(base, bg) >= 4.5) return base;
  for (let t = 0.04; t <= 1; t += 0.04) {
    const next = mixHex(base, toward, t);
    if (contrastRatio(next, bg) >= 4.5) return next;
  }
  return toward;
}

/** Pick a legible label colour for the primary button. */
function pickOnColour(primary: string, text: string, bg: string): string {
  const paletteCandidates = [text, bg];
  const passing = paletteCandidates.filter((c) => contrastRatio(c, primary) >= 4.5);
  if (passing.length > 0) {
    return passing.reduce((best, c) => (contrastRatio(c, primary) > contrastRatio(best, primary) ? c : best));
  }
  return contrastRatio("#ffffff", primary) >= contrastRatio("#000000", primary) ? "#ffffff" : "#000000";
}

export function paletteSurface(palette: Palette): string {
  if (palette.surface) return palette.surface;
  return palette.mode === "dark" ? mixHex(palette.bg, palette.text, 0.07) : mixHex(palette.bg, "#ffffff", 0.55);
}

export function paletteAccent(palette: Palette): string {
  return palette.accent ?? palette.primary;
}

export function getContrastReport(palette: Palette): {
  textOnBg: number;
  primaryOnBg: number;
  onPrimary: number;
  passes: boolean;
} {
  const primary = palette.mode === "dark"
    ? ensureReadable(palette.primary, palette.bg, "#ffffff")
    : ensureReadable(palette.primary, palette.bg, "#000000");
  const onPrimary = pickOnColour(primary, palette.text, palette.bg);
  const textOnBg = contrastRatio(palette.text, palette.bg);
  const primaryOnBg = contrastRatio(primary, palette.bg);
  const onPrimaryRatio = contrastRatio(onPrimary, primary);
  return {
    textOnBg,
    primaryOnBg,
    onPrimary: onPrimaryRatio,
    passes: textOnBg >= 4.5 && primaryOnBg >= 4.5 && onPrimaryRatio >= 4.5,
  };
}

/* --------------------------------- tokens ---------------------------------- */

const DARK_STATUS = {
  emerald: "#58c9a0",
  emeraldHover: "#7cdbb8",
  amber: "#e6b057",
  sun: "#eabb61",
  danger: "#f07666",
  dangerHover: "#ff9484",
  blue: "#93a5ff",
  roles: ["#ff9273", "#5bcda4", "#9aa8ff", "#e09de7", "#67d0e0", "#ebbd66"],
};

const LIGHT_STATUS = {
  emerald: "#1e6b52",
  emeraldHover: "#175440",
  amber: "#855610",
  sun: "#b07c28",
  danger: "#b3382c",
  dangerHover: "#992e24",
  blue: "#1e44d8",
  roles: ["#b23c1e", "#166b53", "#3b4bc8", "#8a3b8f", "#0b6675", "#8a5a0b"],
};

const DARK_SHADOWS = {
  soft: "0 1px 2px rgba(0, 0, 0, 0.45), 0 18px 44px -24px rgba(0, 0, 0, 0.8)",
  float: "0 2px 8px rgba(0, 0, 0, 0.5), 0 28px 70px -24px rgba(0, 0, 0, 0.85)",
  modal: "0 2px 10px rgba(0, 0, 0, 0.55), 0 32px 90px -24px rgba(0, 0, 0, 0.9)",
};

const LIGHT_SHADOWS = {
  soft: "0 1px 2px rgba(15, 17, 16, 0.04), 0 10px 30px -18px rgba(15, 17, 16, 0.2)",
  float: "0 2px 6px rgba(15, 17, 16, 0.05), 0 28px 70px -28px rgba(15, 17, 16, 0.38)",
  modal: "0 2px 6px rgba(15, 17, 16, 0.06), 0 32px 80px -24px rgba(15, 17, 16, 0.4)",
};

function buildPaletteVars(palette: Palette): Record<string, string> {
  const dark = palette.mode === "dark";
  const bg = palette.bg;
  const text = palette.text;
  const surface = paletteSurface(palette);
  const elevated = dark ? mixHex(surface, text, 0.055) : mixHex(surface, "#ffffff", 0.55);
  const canvasDeep = dark ? mixHex(bg, text, 0.13) : mixHex(bg, text, 0.07);
  const input = dark ? mixHex(bg, surface, 0.5) : mixHex(surface, "#ffffff", 0.6);
  const primary = dark ? ensureReadable(palette.primary, bg, "#ffffff") : ensureReadable(palette.primary, bg, "#000000");
  const secondary = paletteAccent(palette);
  const onAccent = pickOnColour(primary, text, bg);
  const inverse = dark ? bg : "#ffffff";
  const ink2 = mixHex(text, bg, 0.22);
  const ink3 = mixHex(text, bg, 0.42);
  const status = dark ? DARK_STATUS : LIGHT_STATUS;
  const shadow = dark ? DARK_SHADOWS : LIGHT_SHADOWS;
  const linkVisited = dark
    ? ensureReadable(mixHex(secondary, "#ffffff", 0.2), bg, "#ffffff")
    : ensureReadable(mixHex(secondary, "#000000", 0.18), bg, "#000000");

  const vars: Record<string, string> = {
    "--color-canvas": bg,
    "--color-canvas-deep": canvasDeep,
    "--color-surface": surface,
    "--color-elevated": elevated,
    "--color-input": input,
    "--color-subtle": alpha(text, dark ? 0.1 : 0.08),
    "--color-strong": alpha(text, dark ? 0.18 : 0.14),
    "--color-field": mixHex(text, bg, 0.5),
    "--color-ink": text,
    "--color-ink-hover": mixHex(text, dark ? bg : "#ffffff", 0.12),
    "--color-ink-2": ink2,
    "--color-ink-3": ink3,
    "--color-inverse": inverse,
    "--color-on-accent": onAccent,
    "--color-ondark": dark ? text : "#f6f5f0",
    "--color-ondark-2": dark ? mixHex(text, bg, 0.25) : "#c4c2b8",
    "--color-ondark-3": dark ? mixHex(text, bg, 0.42) : "#98968b",
    "--color-emerald": status.emerald,
    "--color-emerald-hover": status.emeraldHover,
    "--color-amber": status.amber,
    "--color-sun": status.sun,
    "--color-danger": status.danger,
    "--color-danger-hover": status.dangerHover,
    "--color-link": primary,
    "--color-link-visited": linkVisited,
    "--color-blue": status.blue,
    "--color-cobalt": primary,
    "--color-cobalt-deep": dark ? mixHex(primary, "#ffffff", 0.18) : mixHex(primary, "#000000", 0.18),
    "--color-cobalt-soft": dark ? alpha(primary, 0.16) : mixHex(bg, primary, 0.12),
    "--color-lime": mixHex(secondary, "#ffffff", dark ? 0.35 : 0.5),
    "--color-orange": secondary,
    "--color-orange-deep": dark ? mixHex(secondary, "#ffffff", 0.2) : mixHex(secondary, "#000000", 0.2),
    "--color-orange-soft": alpha(secondary, dark ? 0.16 : 0.12),
    "--color-role-scripter": status.roles[0],
    "--color-role-builder": status.roles[1],
    "--color-role-modeler": status.roles[2],
    "--color-role-ui": status.roles[3],
    "--color-role-vfx": status.roles[4],
    "--color-role-animator": status.roles[5],
    "--color-feature": dark ? mixHex(surface, primary, 0.12) : text,
    "--color-feature-border": dark ? alpha(text, 0.12) : "transparent",
    "--color-onbright": "#0f1110",
    "--color-scrim": dark ? "rgba(0, 0, 0, 0.68)" : alpha(text, 0.5),
    "--logo-filter": dark ? "brightness(0) invert(1)" : "brightness(0)",
    "--glow-ember": alpha(primary, dark ? 0.13 : 0.08),
    "--glow-ember-soft": alpha(primary, dark ? 0.11 : 0.09),
    "--glow-blue": alpha(secondary, dark ? 0.08 : 0.05),
    "--glow-green": alpha(mixHex(primary, secondary, 0.5), dark ? 0.07 : 0.06),
    "--avatar-base": dark ? mixHex(surface, text, 0.08) : "#f3ece0",
    "--avatar-empty": dark ? mixHex(surface, text, 0.13) : "#e9e1d2",
    "--avatar-border": alpha(text, 0.14),
    "--dot-texture": alpha(text, dark ? 0.05 : 0.04),
    "--scroll-thumb": alpha(text, 0.22),
    "--shadow-soft": shadow.soft,
    "--shadow-float": shadow.float,
    "--shadow-modal": shadow.modal,
  };
  return vars;
}

/* ---------------------------------- fonts ---------------------------------- */

// Families that only ship a 400 weight on Google Fonts.
const SINGLE_WEIGHT_FAMILIES = new Set(["DM Serif Display", "Archivo Black", "Instrument Serif", "Bebas Neue"]);
const BODY_WEIGHTS = [400, 500, 600, 700];

export function googleFontUrl(font: FontPairing): string {
  if (font.system) return "";
  const families = new Map<string, Set<number>>();
  const add = (family: string, weights: number[]) => {
    const set = families.get(family) ?? new Set<number>();
    for (const w of weights) set.add(w);
    families.set(family, set);
  };
  add(font.body, BODY_WEIGHTS);
  add(font.display, SINGLE_WEIGHT_FAMILIES.has(font.display) ? [400] : [font.displayWeight]);

  const query = [...families.entries()]
    .map(([family, weights]) => {
      const name = encodeURIComponent(family).replace(/%20/g, "+");
      const list = [...weights].sort((a, b) => a - b).join(";");
      return `family=${name}:wght@${list}`;
    })
    .join("&");
  return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

function buildFontVars(font: FontPairing): Record<string, string> {
  if (font.system) {
    return {
      "--font-sans": `system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif`,
      "--font-display": `system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif`,
      "--font-display-weight": String(font.displayWeight),
      "--font-display-tracking": "-0.04em",
    };
  }
  const fallback = `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  return {
    "--font-sans": `"${font.body}", ${fallback}`,
    "--font-display": `"${font.display}", ${fallback}`,
    "--font-display-weight": String(font.displayWeight),
    "--font-display-tracking": font.displayWeight >= 700 ? "-0.035em" : "-0.015em",
  };
}

const FONT_VAR_KEYS = ["--font-sans", "--font-display", "--font-display-weight", "--font-display-tracking"];

/* ------------------------------ persistence/apply --------------------------- */

export function resolveSelection(selection: Selection): { palette: Palette; font: FontPairing } | null {
  const palette = getPalette(selection.paletteId);
  if (!palette) return null;
  const font =
    getFontPairing(selection.fontId) ??
    getFontPairing(palette.fontId) ??
    getFontPairing(DEFAULT_FONT_ID) ??
    FONT_PAIRINGS[0];
  return { palette, font };
}

export function buildCustomisation(selection: Selection): AppliedCustomisation | null {
  const resolved = resolveSelection(selection);
  if (!resolved) return null;
  const { palette, font } = resolved;
  return {
    version: 1,
    selected: { paletteId: palette.id, fontId: font.id },
    mode: palette.mode,
    themeColor: palette.bg,
    fontUrl: googleFontUrl(font),
    skinId: palette.skin ?? null,
    cssVars: { ...buildPaletteVars(palette), ...buildFontVars(font) },
  };
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function readStoredTokens(): AppliedCustomisation | null {
  const tokens = readJson<AppliedCustomisation>(CUSTOMISE_TOKENS_KEY);
  if (
    !tokens ||
    typeof tokens !== "object" ||
    (tokens.mode !== "dark" && tokens.mode !== "light") ||
    typeof tokens.fontUrl !== "string" ||
    !tokens.cssVars ||
    typeof tokens.cssVars !== "object"
  ) {
    return null;
  }
  return tokens;
}

export function readStoredSelection(): Selection | null {
  const stored = readJson<Selection>(CUSTOMISE_KEY);
  if (
    !stored ||
    typeof stored.paletteId !== "string" ||
    typeof stored.fontId !== "string" ||
    !PALETTE_IDS.has(stored.paletteId) ||
    !FONT_IDS.has(stored.fontId)
  ) {
    return null;
  }
  return { paletteId: stored.paletteId, fontId: stored.fontId };
}

function ensureFontLink(url: string) {
  const existing = document.querySelector<HTMLLinkElement>('link[data-spawn-custom-font="true"]');
  if (!url) {
    document.querySelectorAll('link[data-spawn-custom-font="true"]').forEach((el) => el.remove());
    return;
  }
  if (existing && existing.href === url) return;
  if (existing) existing.remove();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = url;
  link.dataset.spawnCustomFont = "true";
  document.head.appendChild(link);
}

function updateThemeColor(color: string) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", color);
}

function paint(result: AppliedCustomisation) {
  const root = document.documentElement;
  root.dataset.theme = result.mode;
  if (result.skinId) root.dataset.skin = result.skinId;
  else root.removeAttribute("data-skin");
  for (const [key, value] of Object.entries(result.cssVars)) {
    root.style.setProperty(key, value);
  }
  updateThemeColor(result.themeColor);
  ensureFontLink(result.fontUrl);
}

/** Apply a palette + font pairing live, save it for this browser, and keep it across routes. */
export function applyCustomisation(selection: Selection): AppliedCustomisation | null {
  if (typeof window === "undefined") return null;
  const result = buildCustomisation(selection);
  if (!result) return null;
  try {
    window.localStorage.setItem(CUSTOMISE_KEY, JSON.stringify(result.selected));
    window.localStorage.setItem(CUSTOMISE_TOKENS_KEY, JSON.stringify(result));
  } catch {
    // Storage can be blocked; live preview still works for this page view.
  }
  paint(result);
  window.dispatchEvent(new Event(CUSTOMISE_EVENT));
  return result;
}

function removePaintedOverrides(tokens: AppliedCustomisation | null) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const keys = new Set<string>(FONT_VAR_KEYS);
  if (tokens) for (const key of Object.keys(tokens.cssVars)) keys.add(key);
  for (const key of keys) root.style.removeProperty(key);
  root.removeAttribute("data-skin");
  document.querySelectorAll('link[data-spawn-custom-font="true"]').forEach((el) => el.remove());
}

/** Remove the custom palette/font and return to the saved base Spawn theme. */
export function resetCustomisation() {
  if (typeof window === "undefined") return;
  const oldTokens = readStoredTokens();
  try {
    window.localStorage.removeItem(CUSTOMISE_KEY);
    window.localStorage.removeItem(CUSTOMISE_TOKENS_KEY);
  } catch {
    // Ignore blocked storage.
  }
  removePaintedOverrides(oldTokens);
  applyTheme(readStoredTheme() ?? "dark");
  window.dispatchEvent(new Event(CUSTOMISE_EVENT));
}

/** Re-read saved customisation after navigation or a change from another tab. */
export function syncCustomisationFromStorage(): AppliedCustomisation | null {
  if (typeof window === "undefined") return null;
  const selection = readStoredSelection();
  if (!selection) {
    const oldTokens = readStoredTokens();
    if (oldTokens) {
      removePaintedOverrides(oldTokens);
      try {
        window.localStorage.removeItem(CUSTOMISE_TOKENS_KEY);
      } catch {
        // Ignore blocked storage.
      }
    }
    return null;
  }
  const storedTokens = readStoredTokens();
  if (
    storedTokens &&
    storedTokens.selected?.paletteId === selection.paletteId &&
    storedTokens.selected?.fontId === selection.fontId
  ) {
    paint(storedTokens);
    return storedTokens;
  }
  const result = buildCustomisation(selection);
  if (!result) return null;
  try {
    window.localStorage.setItem(CUSTOMISE_TOKENS_KEY, JSON.stringify(result));
  } catch {
    // Ignore blocked storage.
  }
  paint(result);
  return result;
}

/** CSS text for the current customisation, ready to paste into a review or handoff. */
export function customisationCss(tokens: AppliedCustomisation): string {
  const lines = Object.entries(tokens.cssVars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");
  const skin = tokens.skinId ? `[data-skin="${tokens.skinId}"]` : "";
  return `:root[data-theme="${tokens.mode}"]${skin} {\n${lines}\n}`;
}
