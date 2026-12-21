"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useSpawn } from "@/lib/store";
import type { Toast } from "@/lib/types";

const TONE: Record<Toast["tone"], { icon: React.ReactNode; label: string; className: string }> = {
  success: { icon: <CheckCircle2 size={16} aria-hidden="true" />, label: "Success", className: "text-emerald" },
  info: { icon: <Info size={16} aria-hidden="true" />, label: "Info", className: "text-ink-2" },
  warning: { icon: <AlertTriangle size={16} aria-hidden="true" />, label: "Warning", className: "text-amber" },
  danger: { icon: <AlertTriangle size={16} aria-hidden="true" />, label: "Error", className: "text-danger" },
};

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const timer = useRef<number | null>(null);
  const remaining = useRef(toast.detail ? 6500 : 4500);
  const startedAt = useRef(0);

  function start() {
    startedAt.current = Date.now();
    timer.current = window.setTimeout(onDismiss, remaining.current);
  }
  function pause() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(1200, remaining.current - (Date.now() - startedAt.current));
  }

  useEffect(() => {
    start();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tone = TONE[toast.tone];
  return (
    <div
      className="toast-in float-shadow pointer-events-auto flex items-start gap-3 rounded-[16px] border border-strong bg-elevated px-4 py-3.5"
      role={toast.tone === "danger" ? "alert" : "status"}
      onMouseEnter={pause}
      onMouseLeave={start}
      onFocus={pause}
      onBlur={start}
    >
      <span className={"mt-0.5 shrink-0 " + tone.className}>{tone.icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-ink">
          <span className="sr-only">{tone.label}: </span>
          {toast.title}
        </p>
        {toast.detail && <p className="mt-0.5 text-xs leading-snug text-ink-2">{toast.detail}</p>}
      </div>
      <button
        onClick={onDismiss}
        className="inline-flex shrink-0 items-center justify-center rounded-full p-1.5 text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
        aria-label="Dismiss notification"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useSpawn((s) => s.toasts);
  const dismiss = useSpawn((s) => s.dismissToast);
  return (
    <div
      className="pointer-events-none fixed right-4 top-[72px] z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:top-20"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  );
}
