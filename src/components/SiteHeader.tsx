"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { LinkButton, useDialog } from "./ui";
import { useAuth } from "@/components/auth/AuthProvider";
import { displayNameFor } from "@/lib/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/developers", label: "Developers" },
  { href: "/jobs", label: "Jobs" },
  { href: "/shortlists", label: "Shortlists" },
  { href: "/pricing", label: "Pricing" },
];

function isActive(rawPathname: string, href: string) {
  // usePathname can include the deployment base path and a trailing slash.
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  let pathname = rawPathname;
  if (base && (pathname === base || pathname.startsWith(base + "/"))) pathname = pathname.slice(base.length) || "/";
  if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);
  return pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
}

function MobileMenu({
  open,
  onClose,
  signedIn,
  accountLabel,
  onSignOut,
}: {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  accountLabel: string;
  onSignOut: () => void | Promise<void>;
}) {
  const pathname = usePathname();
  const panelRef = useDialog(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-canvas md:hidden" data-dialog-portal>
      <div
        ref={panelRef}
        className="pop-in flex min-h-dvh flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        tabIndex={-1}
      >
        <div className="shell flex h-[72px] shrink-0 items-center justify-between border-b border-strong">
          <Logo height={26} />
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-full p-2 text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
            aria-label="Close navigation"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="shell flex flex-1 flex-col pb-8 pt-4">
          <p className="label">Menu</p>
          <ul className="mt-1 flex flex-col">
          {LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between gap-3 border-b border-subtle px-1 py-3.5 text-[23px] font-bold leading-none tracking-[-0.035em] transition-colors",
                    active ? "text-cobalt" : "text-ink hover:text-cobalt"
                  )}
                >
                  {l.label}
                  <ArrowUpRight size={19} className={active ? "text-cobalt" : "text-ink-3"} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
          <div className="mt-6 flex flex-col gap-2.5">
            <LinkButton href="/jobs/new" variant="primary" size="lg" onClick={onClose} className="w-full">
              Post a job
              <ArrowRight size={15} aria-hidden="true" />
            </LinkButton>
            <ThemeToggle showLabel />
            {signedIn ? (
              <>
                <Link
                  href="/account"
                  onClick={onClose}
                  className="w-full rounded-full border border-strong bg-elevated px-4 py-2.5 text-center text-sm font-semibold text-ink transition-colors hover:border-ink/40"
                >
                  Account · {accountLabel}
                </Link>
                <button
                  onClick={() => {
                    onClose();
                    void onSignOut();
                  }}
                  className="w-full rounded-full border border-strong bg-elevated px-4 py-2.5 text-sm font-semibold text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/account/sign-in"
                  onClick={onClose}
                  className="w-full rounded-full border border-strong bg-elevated px-4 py-2.5 text-center text-sm font-semibold text-ink transition-colors hover:border-ink/40"
                >
                  Sign in
                </Link>
                <Link
                  href="/account/sign-up"
                  onClick={onClose}
                  className="w-full rounded-full px-4 py-2 text-center text-sm font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-ink"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const signedIn = !!user;
  const label = user ? displayNameFor(user) : "";

  function toggleMobile() {
    setMobileOpen((v) => !v);
  }

  async function handleSignOut() {
    await signOut();
  }

  return (
    <>
      <div className="border-b border-subtle bg-surface">
        <p className="shell flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 py-1.5 text-center text-xs leading-snug text-ink-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Roblox Talent Hub has closed.
          </span>
          <span>
            <span className="sm:hidden">Hire on Spawn.</span>
            <span className="hidden sm:inline">Spawn is open for studio briefs.</span>
          </span>
        </p>
      </div>
      <header id="site-header" className="sticky top-0 z-40 border-b border-strong bg-canvas/90 backdrop-blur-md">
        <div className="shell flex h-[72px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1">
            <button
              className="-ml-2 inline-flex items-center justify-center rounded-full p-2 text-ink transition-colors hover:bg-ink/[0.06] md:hidden"
              onClick={toggleMobile}
              aria-label={mobileOpen ? "Navigation menu is open" : "Open navigation"}
              aria-expanded={mobileOpen}
            >
              <Menu size={21} aria-hidden="true" />
            </button>
            <Logo height={26} />
          </div>

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-0.5">
              {LINKS.map((l) => {
                const active = isActive(pathname, l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "rounded-full px-3.5 py-2 text-sm transition-colors",
                        active
                          ? "bg-surface font-semibold text-ink"
                          : "font-medium text-ink-2 hover:bg-surface hover:text-ink"
                      )}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            {!loading && signedIn ? (
              <>
                <Link
                  href="/account"
                  className="hidden max-w-[150px] truncate rounded-full px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface sm:inline-block"
                  title={user?.email ?? undefined}
                >
                  {label}
                </Link>
                <button
                  className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-ink sm:inline-flex"
                  onClick={() => void handleSignOut()}
                >
                  Sign out
                </button>
              </>
            ) : !loading ? (
              <Link
                href="/account/sign-in"
                className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface sm:inline-flex"
              >
                Sign in
              </Link>
            ) : null}
            <LinkButton href="/jobs/new" variant="primary" size="md" className="px-4 text-[13px]">
              Post a job
            </LinkButton>
          </div>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        signedIn={signedIn}
        accountLabel={label}
        onSignOut={handleSignOut}
      />
    </>
  );
}

export function SiteFooter() {
  const explore = [
    { href: "/developers", label: "Developers" },
    { href: "/jobs", label: "Open jobs" },
    { href: "/shortlists", label: "Live shortlists" },
    { href: "/pricing", label: "Pricing and plans" },
  ];
  const studio = [
    { href: "/jobs/new", label: "Post a job" },
    { href: "/pricing", label: "Compare studio plans" },
  ];
  const legal = [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ];
  return (
    <footer className="border-t border-strong bg-surface text-ink">
      <div className="shell">
        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_0.8fr_1fr_1fr] lg:gap-12 lg:py-16 2xl:gap-16">
          <div>
            <Logo height={26} />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-2">
              Roblox hiring for studios and developers. Post a brief, meet five vetted developers, and hire in one
              thread.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-xs text-ink-3">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald" aria-hidden="true" />
              Demo workspace with seeded data
            </p>
          </div>

          <nav aria-label="Explore">
            <p className="label">Explore</p>
            <ul className="mt-4 flex flex-col gap-1">
              {explore.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="-mx-2 rounded-md px-2 text-sm font-medium text-ink-2 transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="For studios">
            <p className="label">For studios</p>
            <ul className="mt-4 flex flex-col gap-1">
              {studio.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="-mx-2 rounded-md px-2 text-sm font-medium text-ink-2 transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-3">Free to start. Paid plans from $35 USD/mo.</p>
          </nav>

          <div>
            <p className="label">For developers</p>
            <p className="mt-4 text-sm leading-relaxed text-ink-2">
              One verified profile for your shipped games. Apply to any job and message studios directly.
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">Free forever. 0% fee on your pay.</p>
            <LinkButton href="/jobs" size="md" className="mt-4 px-4 text-[13px]">
              Browse open jobs
            </LinkButton>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-strong py-6 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Spawn Labs. All prices are in USD.</p>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5">
            {legal.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-md text-ink-2 transition-colors hover:text-ink">
                {l.label}
              </Link>
            ))}
            <span className="hidden sm:inline">Spawn v1.0</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
