"use client";

import { useEffect, useRef, useState } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/constants";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      remove: (widgetId?: string) => void;
      reset: (widgetId?: string) => void;
    };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("Turnstile failed to load")));
        return;
      }
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "true";
      script.addEventListener("load", () => resolve());
      script.addEventListener("error", () => {
        scriptPromise = null;
        reject(new Error("Turnstile failed to load"));
      });
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Cloudflare Turnstile widget. The Worker checks the token on sign-up,
 * sign-in, password reset and resend emails. Bump `resetKey` after each
 * attempt to get a new token.
 */
export function Turnstile({
  onToken,
  resetKey = 0,
  className,
}: {
  onToken: (token: string) => void;
  resetKey?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    let widgetId: string | undefined;
    setFailed(false);
    loadTurnstile()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "auto",
          language: "en",
          callback: (token: string) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(""),
          "error-callback": () => {
            onTokenRef.current("");
            setFailed(true);
          },
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [resetKey]);

  if (!TURNSTILE_SITE_KEY) {
    return (
      <p role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-danger">
        The security check is not set up. Try again later or contact the owner.
      </p>
    );
  }

  return (
    <div className={cn("min-h-[65px]", className)}>
      <div ref={containerRef} />
      {failed && (
        <p role="alert" className="mt-2 text-xs text-danger">
          The security check could not load. Refresh the page and try again.
        </p>
      )}
    </div>
  );
}
