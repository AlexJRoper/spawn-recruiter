"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  applyTheme,
  readDomTheme,
  syncThemeFromStorage,
  THEME_EVENT,
  THEME_KEY,
  type Theme,
} from "@/lib/theme";

/**
 * Dark is the default for a first visit. The switch stores the chosen theme
 * in localStorage and keeps every toggle, route and open tab in step.
 */
export function ThemeToggle({ showLabel = false, className }: { showLabel?: boolean; className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const sync = () => setTheme(readDomTheme());
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === THEME_KEY) {
        syncThemeFromStorage();
        sync();
      }
    };

    syncThemeFromStorage();
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const dark = theme === "dark";
  const action = dark ? "Switch to light mode" : "Switch to dark mode";

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={() => applyTheme(dark ? "light" : "dark")}
        aria-label={action}
        title={action}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-[12px] border border-strong bg-elevated px-3.5 py-2 text-left text-ink transition-colors hover:border-ink/30",
          className
        )}
      >
        <span className="label">Appearance</span>
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          {dark ? "Light mode" : "Dark mode"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => applyTheme(dark ? "light" : "dark")}
      aria-label={action}
      title={action}
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink",
        className
      )}
    >
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
