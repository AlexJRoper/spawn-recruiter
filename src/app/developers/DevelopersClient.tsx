"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bookmark, GitCompareArrows, Link2, MessageSquare, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { CompareDevelopersModal } from "@/components/CompareDevelopersModal";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Avatar, Badge, Button, EmptyState, LinkButton, VerifiedCheck, inputClass, selectClass } from "@/components/ui";
import { BASE_PATH } from "@/lib/base";
import { useSpawn } from "@/lib/store";
import { DEV_ROLES, type DevRole } from "@/lib/types";
import { cn, formatCompact, formatMoney } from "@/lib/utils";

type RoleFilter = "All" | DevRole;
type SortKey = "rating" | "recent" | "projects";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "rating", label: "Rating" },
  { key: "recent", label: "Most recent" },
  { key: "projects", label: "Completed projects" },
];

export default function DevelopersClient() {
  const router = useRouter();
  const developers = useSpawn((s) => s.developers);
  const savedDevs = useSpawn((s) => s.savedDevs);
  const toggleSavedDev = useSpawn((s) => s.toggleSavedDev);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);
  const toast = useSpawn((s) => s.toast);

  const [query, setQuery] = useState("");
  const [role, setRole] = useState<RoleFilter>("All");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("rating");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [restored, setRestored] = useState(false);

  // Restore filters from the URL on first load, then keep the URL in sync so
  // Back and refresh keep the same view.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const q = p.get("q");
    const r = p.get("role");
    const s = p.get("sort");
    if (q) setQuery(q);
    if (r && (["All", ...DEV_ROLES] as string[]).includes(r)) setRole(r as RoleFilter);
    if (p.get("available") === "1") setAvailableOnly(true);
    if (p.get("saved") === "1") setSavedOnly(true);
    if (s === "recent" || s === "projects" || s === "rating") setSort(s);
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    const p = new URLSearchParams();
    if (query.trim()) p.set("q", query.trim());
    if (role !== "All") p.set("role", role);
    if (availableOnly) p.set("available", "1");
    if (savedOnly) p.set("saved", "1");
    if (sort !== "rating") p.set("sort", sort);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `${BASE_PATH}/developers?${qs}` : `${BASE_PATH}/developers`);
  }, [restored, query, role, availableOnly, savedOnly, sort]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = developers.filter((d) => {
      if (role !== "All" && d.role !== role) return false;
      if (availableOnly && !d.available) return false;
      if (savedOnly && !savedDevs.includes(d.id)) return false;
      if (!q) return true;
      const haystack = [d.name, d.username, d.role, d.bio, ...d.skills, ...d.portfolio.flatMap((p) => [p.game, ...p.stack])]
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((term) => haystack.includes(term));
    });
    return [...list].sort((a, b) => {
      if (sort === "recent") return b.joinedAt - a.joinedAt;
      if (sort === "projects") return b.completedProjects - a.completedProjects;
      return b.rating - a.rating;
    });
  }, [developers, savedDevs, query, role, availableOnly, savedOnly, sort]);

  const filtersActive = query.trim() !== "" || role !== "All" || availableOnly || savedOnly;
  const ratedDevs = developers.filter((d) => d.reviews.length > 0);
  const avgRating = ratedDevs.length
    ? (ratedDevs.reduce((sum, d) => sum + d.rating, 0) / ratedDevs.length).toFixed(1)
    : "—";

  function clearFilters() {
    setQuery("");
    setRole("All");
    setAvailableOnly(false);
    setSavedOnly(false);
  }

  function messageDev(devId: string) {
    const convoId = openDmWithDev(devId);
    router.push(`/messages?c=${convoId}`);
  }

  async function copyProfileLink(username: string, name: string) {
    const url = `${window.location.origin}${BASE_PATH}/developers/${username}`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      toast("Link copied.", `${name}'s profile link is ready to share.`, "success");
    } catch {
      toast("Could not copy", `Copy this link manually: ${url}`, "danger");
    }
  }

  function toggleCompare(devId: string) {
    setCompareIds((prev) => {
      if (prev.includes(devId)) return prev.filter((id) => id !== devId);
      if (prev.length >= 3) {
        toast("Limit reached", "You can compare up to 3 developers at a time.", "warning");
        return prev;
      }
      return [...prev, devId];
    });
  }

  const comparedDevelopers = useMemo(
    () => compareIds.map((id) => developers.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [compareIds, developers]
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        {/* Directory hero */}
        <section className="relative overflow-hidden border-b border-strong">
          <div className="page-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative shell pb-10 pt-12 sm:pb-12 sm:pt-16 lg:pt-20 2xl:pb-16 2xl:pt-24">
            <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-10 2xl:gap-16">
              <div className="max-w-3xl 2xl:max-w-4xl">
                <p className="label flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
                  Developer directory
                </p>
                <h1 className="font-display mt-5 text-[44px] leading-[0.96] text-ink sm:text-[60px] lg:text-[66px] 2xl:text-[84px]">
                  Find your next <span className="text-cobalt">Roblox hire.</span>
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-[17px] 2xl:text-lg">
                  {developers.length} vetted creators with checked Roblox stats, playable portfolios and studio
                  reviews. Filter by craft, availability and rate.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <LinkButton href="/shortlists" variant="secondary" className="whitespace-nowrap">
                  See a ranked shortlist
                </LinkButton>
              </div>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-2 gap-6 border-t border-ink/80 pt-6 min-[360px]:grid-cols-3 2xl:mt-12 2xl:max-w-xl 2xl:gap-10 2xl:pt-8">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Creators</dt>
                <dd className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums 2xl:text-[32px]">{developers.length}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Avg rating</dt>
                <dd className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums 2xl:text-[32px]">{avgRating}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Disciplines</dt>
                <dd className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums 2xl:text-[32px]">{DEV_ROLES.length}</dd>
              </div>
            </dl>
          </div>
        </section>

        <div className="shell pb-20 pt-8 2xl:pt-10">
          {/* Filter panel */}
          <section aria-label="Filter developers" className="rounded-[20px] border border-strong bg-surface p-4 sm:p-5 2xl:p-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
                  aria-hidden="true"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search names, skills, games…"
                  className={cn(inputClass, "rounded-full pl-10! pr-11!")}
                  aria-label="Search developers"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-nowrap sm:items-center sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setAvailableOnly((v) => !v)}
                  aria-pressed={availableOnly}
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors sm:w-auto sm:flex-none",
                    availableOnly
                      ? "border-ink bg-ink text-inverse"
                      : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                  )}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", availableOnly ? "bg-lime" : "bg-emerald")} aria-hidden="true" />
                  Available only
                </button>
                <button
                  type="button"
                  onClick={() => setSavedOnly((v) => !v)}
                  aria-pressed={savedOnly}
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors sm:w-auto sm:flex-none",
                    savedOnly
                      ? "border-ink bg-ink text-inverse"
                      : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                  )}
                >
                  <Bookmark size={14} aria-hidden="true" className={savedOnly ? "fill-current" : undefined} />
                  Saved{savedDevs.length > 0 ? ` (${savedDevs.length})` : ""}
                </button>
                <div className="relative min-w-0 sm:w-[210px] sm:flex-none">
                  <SlidersHorizontal
                    size={14}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
                    aria-hidden="true"
                  />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortKey)}
                    aria-label="Sort developers"
                    className={cn(selectClass, "w-full rounded-full pl-9! text-sm")}
                  >
                    {SORTS.map((s) => (
                      <option key={s.key} value={s.key}>
                        Sort: {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-3.5 flex flex-col gap-3 border-t border-subtle pt-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
                {(["All", ...DEV_ROLES] as RoleFilter[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    aria-pressed={role === r}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                      role === r
                        ? "border-ink bg-ink text-inverse"
                        : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
              {filtersActive && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-1.5 text-xs font-semibold text-ink-2 transition-colors hover:text-cobalt"
                >
                  <X size={14} aria-hidden="true" /> Clear filters
                </button>
              )}
            </div>
          </section>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <p role="status" aria-live="polite" className="text-xs text-ink-3">
              Showing {results.length} of {developers.length} developers
            </p>
            <Badge>Demo data · sample profiles</Badge>
          </div>

          {results.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title={savedOnly && savedDevs.length === 0 ? "No saved developers yet" : "No developers match those filters"}
                description={
                  savedOnly && savedDevs.length === 0
                    ? "Bookmark a developer from their card or profile to keep them here."
                    : "Try a broader search, another role, or turn off Available only or Saved."
                }
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6 2xl:mt-6 2xl:grid-cols-4 3xl:grid-cols-6">
              {results.map((d) => {
                const cover = d.portfolio[0];
                const saved = savedDevs.includes(d.id);
                return (
                  <article
                    key={d.id}
                    className="group flex flex-col overflow-hidden rounded-[20px] border border-strong bg-elevated transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-soft"
                  >
                    <Link
                      href={`/developers/${d.username}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="relative block aspect-[16/9] w-full shrink-0 overflow-hidden bg-canvas-deep"
                    >
                      <span
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.04]"
                        style={{ backgroundImage: cover?.cover }}
                      />
                      <span className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
                      <span className="absolute left-3.5 top-3.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                        {cover?.game}
                      </span>
                      <span className="absolute bottom-3.5 left-3.5 font-mono text-[11px] text-white/90">
                        {cover?.coverTag} · {formatCompact(cover?.visits ?? 0)} visits
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <div className="flex items-start gap-3.5">
                        <Avatar name={d.name} accent={d.accent} size={46} online={d.online} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Link
                              href={`/developers/${d.username}`}
                              className="font-display rounded-sm text-[25px] leading-none text-ink transition-colors hover:text-cobalt 2xl:text-[27px] 3xl:text-[25px]"
                            >
                              {d.name}
                            </Link>
                            {d.verified && <VerifiedCheck size={14} />}
                          </div>
                          <p className="mt-1.5 truncate text-xs text-ink-3">
                            @{d.username} · {d.location}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <Badge>{d.role}</Badge>
                            {d.available ? (
                              <Badge tone="emerald">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald" aria-hidden="true" />
                                Available
                              </Badge>
                            ) : (
                              <Badge>Booked</Badge>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="flex items-center justify-end gap-1 text-sm font-semibold leading-5 text-ink">
                            {d.reviews.length > 0 ? (
                              <>
                                {d.rating.toFixed(1)}
                                <Star size={13} className="fill-sun text-sun" aria-hidden="true" />
                              </>
                            ) : (
                              "New"
                            )}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-3">
                            {d.reviews.length > 0 ? `${d.reviews.length} reviews` : "No reviews yet"}
                          </p>
                        </div>
                      </div>

                      <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-2">{d.bio}</p>

                      <div className="mt-4 grid grid-cols-3 divide-x divide-subtle rounded-[12px] border border-subtle bg-surface/70">
                        <div className="px-3 py-2.5">
                          <p className="font-display text-[21px] leading-none text-ink">
                            {formatMoney(d.hourlyRate)}
                            <span className="font-sans text-[11px] font-medium text-ink-3"> USD/hr</span>
                          </p>
                          <p className="mt-1.5 text-[11px] text-ink-3">hourly rate</p>
                        </div>
                        <div className="px-3 py-2.5">
                          <p className="font-display text-[21px] leading-none text-ink">
                            {formatCompact(d.stats.visitsContributed)}+
                          </p>
                          <p className="mt-1.5 text-[11px] text-ink-3">visits</p>
                        </div>
                        <div className="px-3 py-2.5">
                          <p className="font-display text-[21px] leading-none text-ink">{d.completedProjects}</p>
                          <p className="mt-1.5 text-[11px] text-ink-3">projects</p>
                        </div>
                      </div>

                      <div className="mb-5 mt-3.5 flex flex-wrap gap-1.5">
                        {d.skills.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="rounded-full border border-subtle bg-canvas px-2.5 py-1 text-xs font-medium text-ink-2"
                          >
                            {s}
                          </span>
                        ))}
                        {d.skills.length > 4 && (
                          <span className="px-1 py-1 text-xs text-ink-3">+{d.skills.length - 4}</span>
                        )}
                      </div>

                      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4">
                        <p className="text-xs text-ink-3">
                          From <span className="font-semibold text-ink">{formatMoney(d.projectRate)} USD</span> / project
                        </p>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleCompare(d.id)}
                            aria-pressed={compareIds.includes(d.id)}
                            aria-label={compareIds.includes(d.id) ? `Remove ${d.name} from comparison` : `Compare ${d.name}`}
                            title={compareIds.includes(d.id) ? "Remove from comparison" : "Add to comparison"}
                            className={cn(
                              "inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                              compareIds.includes(d.id)
                                ? "border-cobalt bg-cobalt text-inverse"
                                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                            )}
                          >
                            <GitCompareArrows size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSavedDev(d.id)}
                            aria-pressed={saved}
                            aria-label={saved ? `Remove ${d.name} from saved` : `Save ${d.name}`}
                            title={saved ? "Remove from saved" : "Save developer"}
                            className={cn(
                              "inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                              saved
                                ? "border-ink bg-ink text-inverse"
                                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                            )}
                          >
                            <Bookmark size={14} aria-hidden="true" className={saved ? "fill-current" : undefined} />
                          </button>
                          <button
                            type="button"
                            onClick={() => copyProfileLink(d.username, d.name)}
                            aria-label={`Copy link to ${d.name}'s profile`}
                            title="Copy profile link"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-strong bg-elevated text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
                          >
                            <Link2 size={14} aria-hidden="true" />
                          </button>
                          <Link
                            href={`/developers/${d.username}`}
                            aria-label={`View ${d.name}'s profile`}
                            className="group/link inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                          >
                            Profile
                            <ArrowUpRight
                              size={14}
                              className="transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label={`Message ${d.name}`}
                            onClick={() => messageDev(d.id)}
                          >
                            <MessageSquare size={14} aria-hidden="true" />
                            Message
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {comparedDevelopers.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-strong bg-elevated px-4 py-2.5 shadow-2xl">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
            <GitCompareArrows size={15} className="text-cobalt" aria-hidden="true" />
            {comparedDevelopers.length} selected
          </span>
          <Button variant="primary" size="sm" onClick={() => setCompareOpen(true)}>
            Compare ({comparedDevelopers.length}/3)
          </Button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label="Clear comparison"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <CompareDevelopersModal
        open={compareOpen}
        developers={comparedDevelopers}
        onClose={() => setCompareOpen(false)}
        onRemove={(devId) => setCompareIds((prev) => prev.filter((id) => id !== devId))}
        onMessage={(devId) => {
          setCompareOpen(false);
          messageDev(devId);
        }}
      />

      <SiteFooter />
    </div>
  );
}
