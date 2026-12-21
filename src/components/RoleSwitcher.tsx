"use client";

import { useSpawn } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/constants";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Role; short: string }[] = [
  { value: "studio", short: "Studio" },
  { value: "developer", short: "Dev" },
  { value: "admin", short: "Cur" },
];

export function RoleSwitcher({ className }: { className?: string }) {
  const role = useSpawn((s) => s.role);
  const setRole = useSpawn((s) => s.setRole);
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="label hidden lg:inline">View as</span>
      <div
        className="flex items-center gap-0.5 rounded-full border border-strong bg-elevated p-1"
        role="group"
        aria-label="Demo role switcher"
      >
        {OPTIONS.map((o) => {
          const active = role === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              aria-label={ROLE_LABELS[o.value]}
              onClick={() => setRole(o.value)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                active ? "bg-ink text-inverse" : "text-ink-2 hover:bg-ink/[0.05] hover:text-ink"
              )}
              title={`Demo role: ${ROLE_LABELS[o.value]}`}
            >
              <span className="hidden sm:inline">{ROLE_LABELS[o.value]}</span>
              <span className="sm:hidden">{o.short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
