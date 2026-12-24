"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

interface RobloxButtonProps {
  label?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function RobloxButton({
  label = "Continue with Roblox",
  disabled = false,
  onError,
}: RobloxButtonProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onPageShow() {
      setBusy(false);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  async function handleRobloxSignIn() {
    if (busy || disabled) return;
    setBusy(true);
    try {
      const origin = window.location.origin;
      const result = await authClient.signIn.social({
        provider: "roblox",
        callbackURL: `${origin}/dashboard`,
        newUserCallbackURL: `${origin}/account`,
        errorCallbackURL: `${origin}/account/sign-in`,
        disableRedirect: true,
      });
      if (result.error) {
        onError?.(result.error.message || "Roblox sign-in is not configured yet.");
        setBusy(false);
        return;
      }
      const redirectUrl = result.data?.url;
      if (redirectUrl) {
        window.location.assign(redirectUrl);
        return;
      }
      onError?.("Roblox did not return an authorization link. Check your Worker secrets.");
      setBusy(false);
    } catch {
      onError?.("Could not reach the auth server for Roblox sign-in.");
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      className="w-full"
      loading={busy}
      disabled={disabled}
      aria-busy={busy}
      onClick={() => void handleRobloxSignIn()}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M5.164 0L0 18.836L18.836 24L24 5.164L5.164 0ZM14.66 15.66L8.34 13.94L10.06 7.62L16.38 9.34L14.66 15.66Z" />
      </svg>
      {busy ? "Redirecting to Roblox…" : label}
    </Button>
  );
}
