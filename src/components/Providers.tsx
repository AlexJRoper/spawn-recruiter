"use client";

import { useEffect } from "react";
import { CommandPalette } from "./CommandPalette";
import { Toaster } from "./Toaster";
import { AuthProvider } from "./auth/AuthProvider";
import { useSpawn } from "@/lib/store";
import { CUSTOMISE_KEY, CUSTOMISE_TOKENS_KEY, syncCustomisationFromStorage } from "@/lib/customise";

export function Providers({ children }: { children: React.ReactNode }) {
  // Server HTML and the first client render both use the seed data, so the app
  // paints immediately. Persisted edits rehydrate right after mount.
  useEffect(() => {
    void useSpawn.persist.rehydrate();
  }, []);

  // Repair the dev customisation if the head script could not run, and keep
  // other tabs in step when the picker changes it.
  useEffect(() => {
    syncCustomisationFromStorage();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CUSTOMISE_KEY || event.key === CUSTOMISE_TOKENS_KEY) {
        syncCustomisationFromStorage();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <AuthProvider>
      {children}
      <CommandPalette />
      <Toaster />
    </AuthProvider>
  );
}
