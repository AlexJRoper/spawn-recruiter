"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  Calculator,
  CreditCard,
  FileText,
  Handshake,
  LayoutDashboard,
  ListChecks,
  Menu,
  MessageSquare,
  PlusCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { openCommandPalette } from "./CommandPalette";
import { Logo } from "./Logo";
import { RoleSwitcher } from "./RoleSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { ConfirmDialog, useDialog } from "./ui";
import { useAuth } from "@/components/auth/AuthProvider";
import { displayNameFor } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { myName, useSpawn } from "@/lib/store";
import { cn } from "@/lib/utils";

const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/shortlists", label: "Shortlists", icon: ListChecks },
  { href: "/offers", label: "Offers", icon: Handshake },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/calculator", label: "DevEx Calc", icon: Calculator },
  { href: "/safety", label: "Trust & Safety", icon: ShieldCheck },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/developers", label: "Developers", icon: Users },
];

function normalizePath(rawPathname: string) {
  // usePathname can include the deployment base path and a trailing slash.
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  let pathname = rawPathname;
  if (base && (pathname === base || pathname.startsWith(base + "/"))) pathname = pathname.slice(base.length) || "/";
  if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);
  return pathname;
}

function NavList({ onNavigate, onReset }: { onNavigate?: () => void; onReset: () => void }) {
  const pathname = normalizePath(usePathname());
  const conversations = useSpawn((s) => s.conversations);
  const unread = conversations.reduce((sum, c) => sum + c.unread, 0);
  const savedCount = useSpawn((s) => s.savedDevs.length + s.savedJobs.length);
  const role = useSpawn((s) => s.role);
  const { user, loading: authLoading, signOut } = useAuth();
  const accountLabel = user ? displayNameFor(user) : "";

  const itemClass = (active: boolean) =>
    cn(
      "group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition-colors",
      active
        ? "bg-elevated font-semibold text-ink shadow-soft ring-1 ring-strong/70"
        : "font-medium text-ink-2 hover:bg-ink/[0.045] hover:text-ink"
    );

  const groupLabel = "px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3";

  return (
    <nav className="flex flex-1 flex-col gap-7" aria-label="Workspace">
      {role === "studio" && (
        <Link
          href="/jobs/new"
          onClick={onNavigate}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-inverse transition-colors hover:bg-ink-hover"
        >
          <PlusCircle size={16} aria-hidden="true" />
          Post a job
        </Link>
      )}

      <div>
        <p className={groupLabel}>Workspace</p>
        <ul className="space-y-0.5">
          {WORKSPACE_NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/jobs" && pathname.startsWith(item.href + "/")) ||
              (item.href === "/jobs" && pathname.startsWith("/jobs/") && pathname !== "/jobs/new");
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link href={item.href} onClick={onNavigate} className={itemClass(active)} aria-current={active ? "page" : undefined}>
                  {active && <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-cobalt" aria-hidden="true" />}
                  <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.href === "/messages" && unread > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-cobalt px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-inverse">
                      {unread}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                  {item.href === "/saved" && savedCount > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full border border-strong bg-canvas px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-ink-2">
                      {savedCount}
                      <span className="sr-only"> saved</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <p className={groupLabel}>Plans</p>
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/pricing"
              onClick={onNavigate}
              className={itemClass(pathname === "/pricing")}
              aria-current={pathname === "/pricing" ? "page" : undefined}
            >
              {pathname === "/pricing" && (
                <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-cobalt" aria-hidden="true" />
              )}
              <CreditCard size={17} strokeWidth={1.8} aria-hidden="true" />
              <span className="flex-1">Pricing and plans</span>
            </Link>
          </li>
        </ul>
      </div>

      <div className="mt-auto space-y-1.5 pt-4">
        {!authLoading && (
          <div className="rounded-[14px] border border-strong bg-elevated p-3">
            {user ? (
              <>
                <p className="truncate text-xs font-semibold text-ink" title={user.email ?? undefined}>
                  {accountLabel}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-3">Signed in</p>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <Link
                    href="/account"
                    onClick={onNavigate}
                    className="rounded-full px-2 py-1 text-xs font-semibold text-cobalt transition-colors hover:bg-ink/[0.05]"
                  >
                    Account
                  </Link>
                  <button
                    onClick={() => void signOut()}
                    className="rounded-full px-2 py-1 text-xs font-medium text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                  >
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-ink">Account</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Link
                    href="/account/sign-in"
                    onClick={onNavigate}
                    className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-inverse transition-colors hover:bg-ink-hover"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/account/sign-up"
                    onClick={onNavigate}
                    className="rounded-full px-2.5 py-1 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                  >
                    Create account
                  </Link>
                </div>
              </>
            )}
          </div>
        )}
        <Link
          href="/pricing"
          onClick={onNavigate}
          className="group block rounded-[14px] border border-strong bg-elevated p-4 transition-colors hover:border-ink/25"
        >
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            {role === "studio" ? "Studio Pro" : role === "developer" ? "Developer plan" : "Curator tools"}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
            {role === "studio"
              ? "0% platform fee. Ranked shortlists within 48 hours."
              : role === "developer"
                ? "Free forever. Apply to any studio job."
                : "Add, rank and annotate shortlist candidates."}
          </p>
          <p className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-ink group-hover:text-cobalt">
            {role === "studio" ? "Compare plans" : role === "developer" ? "View plan" : "View pricing"}
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
          </p>
        </Link>
        <button
          onClick={onReset}
          className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-xs font-medium text-ink-3 transition-colors hover:bg-ink/[0.045] hover:text-ink"
          title="Restore the seeded demo data"
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset demo data
        </button>
      </div>
    </nav>
  );
}

function MobileDrawer({ open, onClose, onReset }: { open: boolean; onClose: () => void; onReset: () => void }) {
  const panelRef = useDialog(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden" data-dialog-portal>
      <div className="fade-in absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className="pop-in absolute bottom-0 left-0 top-0 flex w-[300px] max-w-[86vw] flex-col overflow-y-auto overscroll-contain border-r border-strong bg-surface p-4 shadow-float"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        tabIndex={-1}
      >
        <div className="mb-5 flex items-center justify-between px-1">
          <Logo height={23} />
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-full p-2 text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
            aria-label="Close navigation"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="mb-3 flex items-center justify-between gap-2 rounded-[14px] border border-subtle bg-elevated px-3 py-2">
          <span className="label whitespace-nowrap">View as</span>
          <RoleSwitcher />
        </div>
        <ThemeToggle showLabel className="mb-6" />
        <NavList onNavigate={onClose} onReset={onReset} />
      </div>
    </div>,
    document.body
  );
}

export function AppShell({ children, flush = false }: { children: React.ReactNode; flush?: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const resetDemo = useSpawn((s) => s.resetDemo);
  const role = useSpawn((s) => s.role);
  const name = myName(role);
  const roleLabel = role === "studio" ? "Studio Pro" : role === "developer" ? "@rileybuilds · Free plan" : "Spawn Curator";

  function confirmReset() {
    resetDemo();
    setResetOpen(false);
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 border-b border-strong bg-canvas/90 backdrop-blur-md">
        <div className="shell flex h-16 items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            className="-ml-1 inline-flex items-center justify-center rounded-full p-2 text-ink transition-colors hover:bg-ink/[0.06] lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Logo href="/" height={23} />
          <span className="mx-1 hidden h-4 w-px bg-strong sm:block" aria-hidden="true" />
          <span className="label hidden sm:inline">Workspace</span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Quick search (Ctrl+K)"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-strong bg-elevated px-3 text-xs font-medium text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
          >
            <Search size={14} aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden rounded border border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-3 lg:inline">
              Ctrl+K
            </kbd>
          </button>
          <div className="hidden sm:block">
            <RoleSwitcher />
          </div>
          <ThemeToggle />
          <div className="hidden items-center gap-2.5 border-l border-subtle pl-3 lg:flex">
            <span className="font-display flex h-9 w-9 items-center justify-center rounded-full border border-strong bg-elevated text-[17px] leading-none text-ink">
              {name.slice(0, 1)}
            </span>
            <span className="hidden leading-tight xl:block">
              <span className="block text-xs font-semibold text-ink">{name}</span>
              <span className="mt-0.5 block text-[11px] text-ink-3">{roleLabel}</span>
            </span>
          </div>
        </div>
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="fixed bottom-0 left-0 top-16 z-30 hidden w-[252px] flex-col overflow-y-auto border-r border-strong bg-surface p-4 lg:flex 2xl:w-[280px]">
        <NavList onReset={() => setResetOpen(true)} />
      </aside>

      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} onReset={() => setResetOpen(true)} />

      <main
        id="main"
        tabIndex={-1}
        className={cn("lg:pl-[252px] 2xl:pl-[280px]", flush ? "h-[calc(100dvh-64px)] overflow-hidden" : "min-h-[calc(100dvh-64px)]")}
      >
        {flush ? children : <div className="shell py-4 md:py-6 lg:py-8">{children}</div>}
      </main>

      <ConfirmDialog
        open={resetOpen}
        title="Reset demo data?"
        description="This deletes your posted jobs, messages and shortlist edits, and restores the seeded demo data."
        confirmLabel="Reset demo data"
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
      />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 border-b border-strong pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="label mb-3 flex items-center gap-2">{eyebrow}</div>}
        <h1 className="text-[32px] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[38px]">
          {title}
        </h1>
        {description && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink-2 sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export { ROLE_LABELS };
