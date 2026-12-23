"use client";

import { useEffect } from "react";
import { CommandPalette } from "./CommandPalette";
import { Toaster } from "./Toaster";
import { AuthProvider } from "./auth/AuthProvider";
import { useSpawn } from "@/lib/store";

export function Providers({ children }: { children: React.ReactNode }) {
  // Server HTML and the first client render both use the seed data, so the app
  // paints immediately. Persisted edits rehydrate right after mount.
  useEffect(() => {
    void useSpawn.persist.rehydrate();
  }, []);

  return (
    <AuthProvider>
      {children}
      <CommandPalette />
      <Toaster />
    </AuthProvider>
  );
}
