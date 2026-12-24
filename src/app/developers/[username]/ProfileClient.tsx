"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  FileText,
  Flag,
  Globe2,
  MapPin,
  Maximize2,
  MessageSquare,
  Play,
  ShieldCheck,
  Star,
} from "lucide-react";
import { ReportModal } from "@/components/ReportModal";
import { developerTrustScore } from "@/lib/trust";
import { BASE_PATH } from "@/lib/base";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Avatar, Badge, Button, Chip, EmptyState, LinkButton, Modal, VerifiedCheck } from "@/components/ui";
import { useSpawn } from "@/lib/store";
import type { PortfolioItem } from "@/lib/types";
import { cn, formatCompact, formatDate, formatJoined, formatMoney } from "@/lib/utils";

type Tab = "overview" | "stats" | "reviews";
const TAB_KEYS: Tab[] = ["overview", "stats", "reviews"];

export default function ProfileClient() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const username = decodeURIComponent(params.username ?? "");

  const developers = useSpawn((s) => s.developers);
  const savedDevs = useSpawn((s) => s.savedDevs);
  const toggleSavedDev = useSpawn((s) => s.toggleSavedDev);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);
  const toast = useSpawn((s) => s.toast);

  const dev = developers.find((d) => d.username.toLowerCase() === username.toLowerCase());
  const [tab, setTab] = useState<Tab>("overview");
  const [selectedProject, setSelectedProject] = useState<PortfolioItem | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ overview: null, stats: null, reviews: null });

  const ratingBreakdown = useMemo(() => {
    if (!dev) return [];
    return [5, 4, 3, 2, 1].map((star) => {
      const count = dev.reviews.filter((r) => Math.round(r.rating) === star).length;
      return { star, count };
    });
  }, [dev]);

  if (!dev) {
    return (
      <div className="min-h-dvh bg-canvas">
        <SiteHeader />
        <main id="main" tabIndex={-1} className="shell py-20">
          <EmptyState
            headingLevel={1}
            title="Developer not found"
            description={`No verified developer has the handle @${username}.`}
            action={
              <LinkButton href="/developers" variant="secondary">
                Back to directory
              </LinkButton>
            }
          />
        </main>
        <SiteFooter />
      </div>
    );
  }

  const saved = savedDevs.includes(dev.id);
  const hasReviews = dev.reviews.length > 0;
  const ratingLabel = hasReviews ? dev.rating.toFixed(1) : "New";

  function messageDev() {
    if (!dev) return;
    const convoId = openDmWithDev(dev.id);
    router.push(`/messages?c=${convoId}`);
  }

  async function copyProfileLink() {
    if (!dev) return;
    const url = `${window.location.origin}${BASE_PATH}/developers/${dev.username}`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      toast("Link copied.", url, "success");
    } catch {
      toast("Could not copy", `Copy this link manually: ${url}`, "danger");
    }
  }

  async function copyHiringSummary() {
    if (!dev) return;
    const url = `${window.location.origin}${BASE_PATH}/developers/${dev.username}`;
    const summary = [
      `${dev.name} (@${dev.username}) — ${dev.role}`,
      `Status: ${dev.available ? "Available" : "Booked"} | Rate: ${formatMoney(dev.hourlyRate)}/hr (Projects from ${formatMoney(dev.projectRate)})`,
      `Stats: ${formatCompact(dev.stats.visitsContributed)}+ visits | ${dev.completedProjects} projects | ~${dev.stats.responseHours}h response`,
      `Skills: ${dev.skills.join(", ")}`,
      `Profile: ${url}`,
    ].join("\n");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(summary);
      toast("Hiring summary copied.", "Ready to paste in Discord or team chat.", "success");
    } catch {
      toast("Could not copy", "Clipboard access was blocked by the browser.", "danger");
    }
  }

  function onTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, key: Tab) {
    const i = TAB_KEYS.indexOf(key);
    let next: Tab | null = null;
    if (e.key === "ArrowRight") next = TAB_KEYS[(i + 1) % TAB_KEYS.length]!;
    else if (e.key === "ArrowLeft") next = TAB_KEYS[(i - 1 + TAB_KEYS.length) % TAB_KEYS.length]!;
    else if (e.key === "Home") next = TAB_KEYS[0]!;
    else if (e.key === "End") next = TAB_KEYS[TAB_KEYS.length - 1]!;
    if (!next) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  const tabs: { key: Tab; label: string; ariaLabel: string; count?: number }[] = [
    { key: "overview", label: "Portfolio", ariaLabel: "Overview and portfolio", count: dev.portfolio.length },
    { key: "stats", label: "Stats", ariaLabel: "Verified stats" },
    { key: "reviews", label: "Reviews", ariaLabel: "Reviews", count: dev.reviews.length },
  ];

  const statCards = [
    { label: "Visits contributed", value: formatCompact(dev.stats.visitsContributed) + "+" },
    { label: "Games published", value: String(dev.stats.gamesPublished) },
    { label: "Likes", value: formatCompact(dev.stats.likes) },
    { label: "Favorites", value: formatCompact(dev.stats.favorites) },
    { label: "Years of experience", value: `${dev.stats.experienceYears} yrs` },
    { label: "Avg. response time", value: `${dev.stats.responseHours}h` },
  ];

  const ribbon = [
    {
      label: "Rating",
      value: hasReviews ? dev.rating.toFixed(1) : "New",
      note: hasReviews ? `${dev.reviews.length} studio reviews` : "No reviews yet",
    },
    {
      label: "Visits contributed",
      value: formatCompact(dev.stats.visitsContributed) + "+",
      note: `${dev.stats.gamesPublished} games published`,
    },
    {
      label: "Completed projects",
      value: String(dev.completedProjects),
      note: `${formatCompact(dev.stats.likes)} likes across games`,
    },
    {
      label: "Avg. response time",
      value: `${dev.stats.responseHours}h`,
      note: `${dev.stats.experienceYears} yrs experience`,
    },
  ];

  const tabPanelProps = (key: Tab) => ({
    role: "tabpanel" as const,
    id: `panel-${key}`,
    "aria-labelledby": `tab-${key}`,
    tabIndex: 0,
  });

  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        {/* Profile header */}
        <section className="relative overflow-hidden border-b border-strong">
          <div className="page-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative shell pb-10 pt-6 sm:pb-12 2xl:pb-14 2xl:pt-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href="/developers"
                className="-mx-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                Directory
              </Link>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={copyHiringSummary}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                >
                  <FileText size={14} aria-hidden="true" />
                  Copy summary
                </button>
                <button
                  type="button"
                  onClick={copyProfileLink}
                  className="-mx-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                >
                  <Copy size={14} aria-hidden="true" />
                  Copy link
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-ink-3 transition-colors hover:bg-ink/[0.05] hover:text-danger"
                >
                  <Flag size={14} aria-hidden="true" />
                  Report
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12 2xl:mt-8 2xl:grid-cols-[minmax(0,1fr)_400px] 2xl:gap-16">
              <div className="min-w-0">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
                  <Avatar name={dev.name} accent={dev.accent} size={96} online={dev.online} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={dev.available ? "emerald" : "neutral"}>
                        <span
                          className={cn("h-1.5 w-1.5 rounded-full", dev.available ? "bg-emerald" : "bg-ink-3")}
                          aria-hidden="true"
                        />
                        {dev.available ? "Available now" : "Booked"}
                      </Badge>
                      <Badge>{dev.role}</Badge>
                      <Badge
                        tone={
                          developerTrustScore(dev).tier === "Trusted"
                            ? "emerald"
                            : developerTrustScore(dev).tier === "Verified"
                              ? "neutral"
                              : "amber"
                        }
                      >
                        <ShieldCheck size={12} aria-hidden="true" />
                        Trust {developerTrustScore(dev).score}/100
                      </Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <h1 className="font-display text-[44px] leading-[0.95] text-ink sm:text-[54px] lg:text-[62px] 2xl:text-[72px]">
                        {dev.name}
                      </h1>
                      {dev.verified && <VerifiedCheck size={20} />}
                    </div>
                    <p className="mt-2.5 font-mono text-xs text-ink-3">
                      @{dev.username} · Roblox User ID {dev.robloxId}
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-2">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} className="text-ink-3" aria-hidden="true" /> {dev.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Globe2 size={14} className="text-ink-3" aria-hidden="true" /> {dev.timezone}
                      </span>
                      <span>Joined {formatJoined(dev.joinedAt)}</span>
                    </div>
                  </div>
                </div>

                <p className="mt-6 max-w-[62ch] text-base leading-relaxed text-ink-2 sm:text-[17px] 2xl:text-lg">{dev.longBio}</p>

                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Star size={15} className="fill-sun text-sun" aria-hidden="true" />
                    <strong className="font-semibold text-ink">{ratingLabel}</strong>
                    {hasReviews && <span className="text-ink-3">from {dev.reviews.length} reviews</span>}
                  </span>
                  <span className="hidden h-4 w-px bg-strong sm:block" aria-hidden="true" />
                  <span>{dev.completedProjects} completed projects</span>
                  <span className="hidden h-4 w-px bg-strong sm:block" aria-hidden="true" />
                  <span>Replies in about {dev.stats.responseHours}h</span>
                </div>
              </div>

              {/* Rate card */}
              <aside className="rounded-[22px] border border-strong bg-elevated p-6 shadow-soft lg:self-start 2xl:p-8">
                <p className="label">Hourly rate · USD</p>
                <p className="font-display mt-2 text-[54px] leading-none text-ink 2xl:text-[60px]">
                  {formatMoney(dev.hourlyRate)}
                  <span className="font-sans text-base font-medium text-ink-3">/hr</span>
                </p>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-subtle pt-4">
                  <span className="text-xs text-ink-3">Projects from</span>
                  <span className="font-display text-[24px] leading-none text-ink">{formatMoney(dev.projectRate)} USD</span>
                </div>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Button variant="primary" className="w-full" onClick={messageDev}>
                    <MessageSquare size={15} aria-hidden="true" />
                    Message developer
                  </Button>
                  <Button variant="secondary" className="w-full" onClick={() => toggleSavedDev(dev.id)} aria-pressed={saved}>
                    {saved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
                    {saved ? "Saved to shortlist" : "Save to shortlist"}
                  </Button>
                </div>
                <p className="mt-4 border-t border-subtle pt-3.5 text-xs leading-relaxed text-ink-3">
                  Rates are in USD and set by the developer. You contract and pay them directly.
                </p>
              </aside>
            </div>

            {/* Stats ribbon */}
            <div className="focus-on-dark mt-10 overflow-hidden rounded-[20px] border border-feature-border bg-feature text-ondark 2xl:mt-12 2xl:rounded-[24px]">
              <dl className="grid grid-cols-2 gap-px bg-white/10 sm:grid-cols-4">
                {ribbon.map((r) => (
                  <div key={r.label} className="bg-feature px-5 py-5 sm:px-6 2xl:px-8 2xl:py-7">
                    <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ondark-3">{r.label}</dt>
                    <dd className="font-display mt-2.5 text-[34px] leading-none text-ondark 2xl:text-[40px]">{r.value}</dd>
                    <p className="mt-2 text-xs text-ondark-2 2xl:text-[13px]">{r.note}</p>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <div className="shell">
          {/* Tabs */}
          <div
            className="-mx-1 flex items-center gap-1 overflow-x-auto border-b border-strong px-1"
            role="tablist"
            aria-label="Profile sections"
          >
            {tabs.map((t) => {
              const selected = tab === t.key;
              return (
                <button
                  key={t.key}
                  ref={(el) => {
                    tabRefs.current[t.key] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${t.key}`}
                  aria-label={t.ariaLabel}
                  aria-selected={selected}
                  aria-controls={`panel-${t.key}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setTab(t.key)}
                  onKeyDown={(e) => onTabKeyDown(e, t.key)}
                  className={cn(
                    "-mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors sm:px-5",
                    selected
                      ? "border-cobalt text-ink"
                      : "border-transparent text-ink-2 hover:border-strong hover:text-ink"
                  )}
                >
                  {t.label}
                  {t.count !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none",
                        selected ? "bg-cobalt-soft text-cobalt-deep" : "bg-ink/[0.06] text-ink-3"
                      )}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {tab === "overview" && (
            <div {...tabPanelProps("overview")} className="mt-8 grid grid-cols-1 gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 2xl:grid-cols-[minmax(0,1fr)_360px] 2xl:gap-12">
              <div className="min-w-0">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="label">Selected work</p>
                    <h2 className="font-display mt-3 text-[34px] leading-[1.02] text-ink sm:text-[40px] 2xl:text-[46px]">
                      Shipped games and systems.
                    </h2>
                  </div>
                  <span className="text-xs text-ink-3">{dev.portfolio.length} case studies</span>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 wide:grid-cols-2 4xl:grid-cols-3">
                  {dev.portfolio.map((p) => (
                    <article
                      key={p.id}
                      className="group flex flex-col overflow-hidden rounded-[22px] border border-strong bg-elevated transition-all duration-300 hover:border-ink/25 hover:shadow-soft"
                    >
                      <div
                        className="relative flex aspect-[16/7] items-end bg-cover bg-center p-5 sm:aspect-[16/6] sm:p-7"
                        style={{ backgroundImage: p.cover }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" aria-hidden="true" />
                        <span className="absolute right-4 top-4 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-sm sm:right-6 sm:top-5">
                          {formatCompact(p.visits)} visits
                        </span>
                        <div className="relative min-w-0">
                          <p className="truncate text-[11px] font-bold uppercase tracking-[0.14em] text-white/75">{p.game}</p>
                          <p className="font-display mt-1 text-[36px] leading-none text-white sm:text-[44px]">{p.coverTag}</p>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col p-5 sm:p-7">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="font-display text-[26px] leading-[1.08] text-ink sm:text-[30px]">{p.title}</h3>
                          <span className="text-xs font-medium text-ink-3">{p.role}</span>
                        </div>
                        <p className="mb-5 mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-2 sm:text-[15px]">{p.description}</p>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4">
                          <div className="flex flex-wrap gap-1.5">
                            {p.stack.map((s) => (
                              <Chip key={s}>{s}</Chip>
                            ))}
                          </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedProject(p)}
                            className="inline-flex items-center gap-1 rounded-full text-xs font-semibold text-ink-2 transition-colors hover:text-ink"
                          >
                            <Maximize2 size={12} aria-hidden="true" />
                            Inspect
                          </button>
                          {p.gameUrl && (
                            <a
                              href={p.gameUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Play ${p.game} on Roblox (opens in a new tab)`}
                              className="group/play inline-flex items-center gap-1.5 rounded-full text-xs font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 transition-colors hover:text-cobalt-deep hover:decoration-cobalt"
                            >
                              <Play size={12} aria-hidden="true" /> Play on Roblox
                              <ArrowUpRight
                                size={13}
                                className="transition-transform group-hover/play:translate-x-0.5 group-hover/play:-translate-y-0.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
                <div className="rounded-[18px] border border-strong bg-surface p-5">
                  <h2 className="label">At a glance</h2>
                  <dl className="mt-4 space-y-3.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-2">Availability</dt>
                      <dd className="flex items-center gap-1.5 font-medium text-ink">
                        <span
                          className={cn("h-2 w-2 rounded-full", dev.available ? "bg-emerald" : "bg-ink-3")}
                          aria-hidden="true"
                        />
                        {dev.available ? "Open to work" : "Booked"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-2">Response time</dt>
                      <dd className="font-mono text-[13px] text-ink">~{dev.stats.responseHours}h</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-2">Timezone</dt>
                      <dd className="text-right font-medium text-ink">{dev.timezone}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-2">On Spawn since</dt>
                      <dd className="font-mono text-[13px] text-ink">{formatJoined(dev.joinedAt)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-[18px] border border-strong bg-surface p-5">
                  <h2 className="label">Skills</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {dev.skills.map((s) => (
                      <Chip key={s}>{s}</Chip>
                    ))}
                  </div>
                </div>

                <div className="rounded-[18px] border border-strong bg-surface p-5">
                  <h2 className="label">Verification</h2>
                  <ul className="mt-4 space-y-3 text-sm leading-snug text-ink-2">
                    {["Roblox account ownership confirmed", "Portfolio games and visits checked", "Studio reviews verified"].map(
                      (line) => (
                        <li key={line} className="flex gap-2.5">
                          <span
                            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald/10 text-emerald"
                            aria-hidden="true"
                          >
                            <Check size={10} strokeWidth={3} />
                          </span>
                          <span>{line}</span>
                        </li>
                      )
                    )}
                  </ul>
                  <p className="mt-4 border-t border-subtle pt-3.5 font-mono text-[11px] text-ink-3">
                    Roblox User ID: {dev.robloxId}
                  </p>
                </div>
              </aside>
            </div>
          )}

          {tab === "stats" && (
            <div {...tabPanelProps("stats")} className="mt-8 pb-20">
              <p className="label">Verified stats</p>
              <h2 className="font-display mt-3 text-[34px] leading-[1.02] text-ink sm:text-[40px] 2xl:text-[46px]">
                Numbers checked by Spawn.
              </h2>
              <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">
                Pulled from the linked Roblox account of the developer and confirmed by our team.
              </p>

              <dl className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6 2xl:gap-6">
                {statCards.map((s, i) => (
                  <div
                    key={s.label}
                    className={cn(
                      "rounded-[18px] border p-5 sm:p-6 2xl:rounded-[22px] 2xl:p-7",
                      i === 0 ? "focus-on-dark border-feature-border bg-feature text-ondark" : "border-strong bg-elevated"
                    )}
                  >
                    <dd
                      className={cn(
                        "font-display text-[34px] leading-none sm:text-[40px] 2xl:text-[42px]",
                        i === 0 ? "text-ondark" : "text-ink"
                      )}
                    >
                      {s.value}
                    </dd>
                    <dt className={cn("mt-2.5 text-xs sm:text-sm", i === 0 ? "text-ondark-2" : "text-ink-2")}>{s.label}</dt>
                  </div>
                ))}
              </dl>

              <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-2 2xl:gap-x-16">
                <div>
                  <h3 className="label">Account record</h3>
                  <dl className="mt-4 overflow-hidden rounded-[18px] border border-strong bg-elevated px-5 text-sm sm:px-6">
                    <div className="flex items-center justify-between gap-4 border-b border-subtle py-3.5">
                      <dt className="text-ink-2">Roblox User ID</dt>
                      <dd className="font-mono text-[13px] text-ink">{dev.robloxId}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-b border-subtle py-3.5">
                      <dt className="text-ink-2">Primary role</dt>
                      <dd className="font-medium text-ink">{dev.role}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-b border-subtle py-3.5">
                      <dt className="text-ink-2">Completed projects</dt>
                      <dd className="font-mono text-[13px] text-ink">{dev.completedProjects}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-b border-subtle py-3.5">
                      <dt className="text-ink-2">Average rating</dt>
                      <dd className="font-mono text-[13px] text-ink">{hasReviews ? `${dev.rating.toFixed(1)} / 5.0` : "No reviews yet"}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3.5">
                      <dt className="text-ink-2">On Spawn since</dt>
                      <dd className="font-mono text-[13px] text-ink">{formatJoined(dev.joinedAt)}</dd>
                    </div>
                  </dl>
                </div>
                <div>
                  <h3 className="label">Why this profile is verified</h3>
                  <ul className="mt-4 space-y-3.5 rounded-[18px] border border-strong bg-surface p-5 text-sm leading-relaxed text-ink-2 sm:p-6">
                    {[
                      "The developer proved control of the linked Roblox account with a one-time code.",
                      "Portfolio games were opened and play-checked by a curator. Visit counts were read from the live game page.",
                      "Every review comes from a studio with a confirmed Spawn account and a posted job.",
                      "Visits contributed is the combined live visit count of games listed in the portfolio.",
                    ].map((line) => (
                      <li key={line} className="flex gap-3">
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald/10 text-emerald"
                          aria-hidden="true"
                        >
                          <Check size={10} strokeWidth={3} />
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === "reviews" && (
            <div {...tabPanelProps("reviews")} className="mt-8 grid grid-cols-1 gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 2xl:grid-cols-[minmax(0,1fr)_360px] 2xl:gap-12">
              <div className="min-w-0">
                <p className="label">Studio reviews</p>
                <h2 className="font-display mt-3 text-[34px] leading-[1.02] text-ink sm:text-[40px] 2xl:text-[46px]">
                  What studios say after the handoff.
                </h2>
                <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">
                  Only studios that hired this developer on Spawn can leave a review.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 wide:grid-cols-2">
                  {!hasReviews ? (
                    <EmptyState title="No reviews yet" description="This developer has no completed Spawn projects yet." />
                  ) : (
                    dev.reviews.map((r) => (
                      <article key={r.id} className="rounded-[20px] border border-strong bg-elevated p-5 sm:p-7">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={r.author} accent="#bf4123" size={40} shape="square" />
                            <div>
                              <p className="text-sm font-semibold text-ink">{r.author}</p>
                              <p className="mt-0.5 text-xs text-ink-3">
                                {r.studio} · {r.project}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-2.5 py-1">
                            <span className="flex items-center gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  size={12}
                                  className={s <= Math.round(r.rating) ? "fill-sun text-sun" : "text-strong"}
                                  aria-hidden="true"
                                />
                              ))}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-ink">{r.rating.toFixed(1)}</span>
                          </div>
                        </div>
                        <p className="font-display mt-5 max-w-[40ch] text-[24px] leading-[1.22] text-ink sm:text-[27px]">
                          “{r.quote}”
                        </p>
                        <p className="mt-4 font-mono text-[11px] text-ink-3">{r.date}</p>
                      </article>
                    ))
                  )}
                </div>
              </div>

              <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
                {hasReviews && (
                  <div className="rounded-[20px] border border-strong bg-elevated p-6 shadow-soft">
                    <div className="flex items-end gap-3">
                      <p className="font-display text-[68px] leading-[0.85] text-ink">{dev.rating.toFixed(1)}</p>
                      <div className="pb-1">
                        <div className="flex items-center gap-0.5" aria-hidden="true">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={14}
                              className={s <= Math.round(dev.rating) ? "fill-sun text-sun" : "text-strong"}
                            />
                          ))}
                        </div>
                        <p className="mt-1.5 text-xs text-ink-3">out of 5.0</p>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-ink-2">
                      Based on {dev.reviews.length} verified studio {dev.reviews.length === 1 ? "review" : "reviews"}.
                    </p>
                    <div className="mt-5 space-y-2.5">
                      {ratingBreakdown.map((row) => (
                        <div
                          key={row.star}
                          role="img"
                          aria-label={`${row.star} stars: ${row.count} of ${dev.reviews.length} reviews`}
                          className="flex items-center gap-2.5 text-xs text-ink-2"
                        >
                          <span className="w-6 font-mono text-ink-3" aria-hidden="true">
                            {row.star}★
                          </span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas-deep" aria-hidden="true">
                            <span
                              className="block h-full rounded-full bg-cobalt"
                              style={{ width: `${(row.count / dev.reviews.length) * 100}%` }}
                            />
                          </span>
                          <span className="w-4 text-right font-mono text-ink-3" aria-hidden="true">
                            {row.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="rounded-[18px] border border-strong bg-surface p-5">
                  <p className="text-sm font-semibold text-ink">
                    {hasReviews ? `Last reviewed ${dev.reviews[0]?.date ?? ""}` : "Not reviewed yet"}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-2">
                    Reviews stay attached to the project and cannot be edited by the developer.
                  </p>
                  <p className="mt-4 border-t border-subtle pt-3.5 font-mono text-[11px] text-ink-3">
                    Profile created {formatDate(dev.joinedAt)}
                  </p>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>

      <Modal
        open={selectedProject !== null}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title ?? "Project details"}
        size="lg"
      >
        {selectedProject && (
          <div className="space-y-5">
            <div
              className="relative aspect-[16/9] w-full overflow-hidden rounded-[16px] bg-canvas-deep bg-cover bg-center"
              style={{ backgroundImage: selectedProject.cover }}
            >
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-white">
                <div>
                  <p className="text-xs font-medium text-white/80">{selectedProject.game}</p>
                  <p className="font-mono text-sm font-semibold">{formatCompact(selectedProject.visits)} visits</p>
                </div>
                <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                  {selectedProject.role}
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-ink-2 sm:text-[15px]">{selectedProject.description}</p>

            <div>
              <p className="label mb-2.5">Tech & tools used</p>
              <div className="flex flex-wrap gap-1.5">
                {selectedProject.stack.map((s) => (
                  <Chip key={s}>{s}</Chip>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-subtle pt-4">
              <Button variant="secondary" size="sm" onClick={() => setSelectedProject(null)}>
                Close
              </Button>
              {selectedProject.gameUrl && (
                <LinkButton href={selectedProject.gameUrl} variant="primary" size="sm" external>
                  <Play size={14} aria-hidden="true" />
                  Play on Roblox
                  <ArrowUpRight size={14} aria-hidden="true" />
                </LinkButton>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="developer"
        targetId={dev.id}
        targetName={dev.name}
      />

      <SiteFooter />
    </div>
  );
}
