"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  Calculator,
  CornerDownLeft,
  CreditCard,
  FileText,
  Handshake,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Palette,
  PlusCircle,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useSpawn } from "@/lib/store";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  group: "Pages" | "Developers" | "Jobs" | "Shortlists" | "Messages";
  label: string;
  subtitle?: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
}

const STATIC_PAGES: CommandItem[] = [
  { id: "page-dashboard", group: "Pages", label: "Dashboard", subtitle: "Workspace overview & metrics", href: "/dashboard", icon: LayoutDashboard },
  { id: "page-jobs", group: "Pages", label: "Jobs board", subtitle: "Browse open studio briefs", href: "/jobs", icon: Briefcase },
  { id: "page-post-job", group: "Pages", label: "Post a job", subtitle: "Create a new brief", href: "/jobs/new", icon: PlusCircle },
  { id: "page-developers", group: "Pages", label: "Developer directory", subtitle: "Browse vetted Roblox creators", href: "/developers", icon: Users },
  { id: "page-shortlists", group: "Pages", label: "Shortlists", subtitle: "Ranked matches in 48 hours", href: "/shortlists", icon: ListChecks },
  { id: "page-applications", group: "Pages", label: "Applications", subtitle: "Track submitted & incoming applications", href: "/applications", icon: FileText },
  { id: "page-offers", group: "Pages", label: "Offers & Roster", subtitle: "Track offers and hired developers", href: "/offers", icon: Handshake },
  { id: "page-saved", group: "Pages", label: "Saved", subtitle: "Bookmarked developers and jobs", href: "/saved", icon: Bookmark },
  { id: "page-calculator", group: "Pages", label: "DevEx & Quote Calculator", subtitle: "2026 Robux ↔ USD converter & quotes", href: "/calculator", icon: Calculator },
  { id: "page-safety", group: "Pages", label: "Trust & Safety", subtitle: "Scam scanner, risk scores & user reports", href: "/safety", icon: ShieldCheck },
  { id: "page-messages", group: "Pages", label: "Messages", subtitle: "Rooms and direct messages", href: "/messages", icon: MessageSquare },
  { id: "page-pricing", group: "Pages", label: "Pricing & plans", subtitle: "Studio Pro & one-time shortlists", href: "/pricing", icon: CreditCard },
  { id: "page-customise", group: "Pages", label: "Customisation menu", subtitle: "Dev picker: palettes & font pairings", href: "/customise", icon: Palette },
];

export const OPEN_COMMAND_PALETTE_EVENT = "spawn:open-command-palette";

export function openCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
  }
}

export function CommandPalette() {
  const router = useRouter();
  const developers = useSpawn((s) => s.developers);
  const jobs = useSpawn((s) => s.jobs);
  const shortlists = useSpawn((s) => s.shortlists);
  const conversations = useSpawn((s) => s.conversations);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      }
    }
    function onOpenEvent() {
      setOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      const id = window.setTimeout(() => inputRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const devItems: CommandItem[] = developers.map((d) => ({
      id: `dev-${d.id}`,
      group: "Developers",
      label: d.name,
      subtitle: `${d.role} · @${d.username}`,
      href: `/developers/${d.username}`,
      icon: Users,
    }));
    const jobItems: CommandItem[] = jobs.map((j) => ({
      id: `job-${j.id}`,
      group: "Jobs",
      label: j.title,
      subtitle: `${j.role} · ${j.contractType} · ${j.status}`,
      href: `/jobs?job=${j.id}`,
      icon: Briefcase,
    }));
    const shortlistItems: CommandItem[] = shortlists.map((sl) => ({
      id: `sl-${sl.id}`,
      group: "Shortlists",
      label: sl.title,
      subtitle: `${sl.entries.length} ranked developers`,
      href: "/shortlists",
      icon: ListChecks,
    }));
    const convoItems: CommandItem[] = conversations.map((c) => ({
      id: `msg-${c.id}`,
      group: "Messages",
      label: c.name,
      subtitle: c.topic ?? (c.kind === "dm" ? "Direct message" : "Channel"),
      href: `/messages?c=${c.id}`,
      icon: MessageSquare,
    }));

    const all = [...STATIC_PAGES, ...devItems, ...jobItems, ...shortlistItems, ...convoItems];
    const q = query.trim().toLowerCase();
    if (!q) return [...STATIC_PAGES, ...devItems.slice(0, 4), ...jobItems.slice(0, 4)];
    return all
      .filter((item) => `${item.label} ${item.subtitle ?? ""} ${item.group}`.toLowerCase().includes(q))
      .slice(0, 18);
  }, [developers, jobs, shortlists, conversations, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function selectItem(item: CommandItem) {
    setOpen(false);
    router.push(item.href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length === 0 ? 0 : (i + 1) % items.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (items.length === 0 ? 0 : (i - 1 + items.length) % items.length));
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      selectItem(items[activeIndex]);
    }
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-[20px] border border-strong bg-elevated shadow-2xl">
        <div className="flex items-center gap-3 border-b border-subtle px-4 py-3">
          <Search size={18} className="shrink-0 text-ink-3" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to a page, developer, job, or chat..."
            aria-label="Search Spawn"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-ink-3">No results for &ldquo;{query}&rdquo;</p>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition-colors",
                        active ? "bg-ink text-inverse" : "text-ink hover:bg-ink/[0.05]"
                      )}
                    >
                      <Icon
                        size={16}
                        aria-hidden="true"
                        className={cn("shrink-0", active ? "text-inverse/80" : "text-ink-3")}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{item.label}</span>
                        {item.subtitle && (
                          <span className={cn("block truncate text-xs", active ? "text-inverse/75" : "text-ink-3")}>
                            {item.subtitle}
                          </span>
                        )}
                      </span>
                      <span className={cn("shrink-0 text-[11px] font-medium", active ? "text-inverse/75" : "text-ink-3")}>
                        {item.group}
                      </span>
                      {active && <CornerDownLeft size={14} className="shrink-0 text-inverse/80" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-subtle px-4 py-2 text-[11px] text-ink-3">
          <span>Use arrow keys to navigate · Enter to open</span>
          <span className="font-mono">Esc to close</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
