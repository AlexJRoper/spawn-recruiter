"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Briefcase, Building2, Flag, Search, Send, ShieldAlert, X } from "lucide-react";
import { ReportModal } from "@/components/ReportModal";
import { analyzeJobRisk } from "@/lib/trust";
import { AppShell, PageHeader } from "@/components/AppShell";
import {
  Avatar,
  Badge,
  Button,
  Chip,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Field,
  LinkButton,
  Modal,
  inputClass,
  selectClass,
  textareaClass,
} from "@/components/ui";
import { BASE_PATH } from "@/lib/base";
import { CONTRACTS } from "@/lib/constants";
import { formatJobPayHeadline, formatJobPayShort, useSpawn } from "@/lib/store";
import { DEV_ROLES, type ContractType, type DevRole, type Job } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn, timeAgo } from "@/lib/utils";

type RoleFilter = "All" | DevRole;
type PayRange = "All" | "under3k" | "3k-6k" | "6kplus";

const CONTRACT_FILTERS: ("All" | ContractType)[] = ["All", ...CONTRACTS];

/** Normalised USD budget. Hourly is rate x 160; Robux has no USD value (null). */
function payUsd(job: Job): number | null {
  if (job.payUnit === "robux") return null;
  return job.payUnit === "hourly" ? job.payAmount * 160 : job.payAmount;
}

function payUnitLabel(job: Job) {
  if (job.payUnit === "fixed") return "fixed budget · USD";
  if (job.payUnit === "hourly") return "hourly rate · USD";
  return "Robux payout";
}

export default function JobsClient() {
  const router = useRouter();
  const jobs = useSpawn((s) => s.jobs);
  const studios = useSpawn((s) => s.studios);
  const developers = useSpawn((s) => s.developers);
  const applications = useSpawn((s) => s.applications);
  const shortlists = useSpawn((s) => s.shortlists);
  const role = useSpawn((s) => s.role);
  const savedJobs = useSpawn((s) => s.savedJobs);
  const toggleSavedJob = useSpawn((s) => s.toggleSavedJob);
  const applyToJob = useSpawn((s) => s.applyToJob);
  const closeJob = useSpawn((s) => s.closeJob);
  const reopenJob = useSpawn((s) => s.reopenJob);
  const now = useNow();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");
  const [studioFilter, setStudioFilter] = useState<string>("All");
  const [payRange, setPayRange] = useState<PayRange>("All");
  const [contract, setContract] = useState<"All" | ContractType>("All");
  const [openOnly, setOpenOnly] = useState(true);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<"newest" | "pay">("newest");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [applyJob, setApplyJob] = useState<Job | null>(null);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [reportJob, setReportJob] = useState<Job | null>(null);
  const [restored, setRestored] = useState(false);

  // Deep link from Messages: /jobs?job=<id> opens that job's drawer. Wait for
  // persisted data first so links to newly posted jobs still resolve.
  useEffect(() => {
    const apply = () => {
      const p = new URLSearchParams(window.location.search);
      const id = p.get("job");
      if (id && useSpawn.getState().jobs.some((j) => j.id === id)) {
        setDetailId(id);
      }
      const q = p.get("q");
      if (q) setQuery(q);
      const rf = p.get("role");
      if (rf && (["All", ...DEV_ROLES] as string[]).includes(rf)) setRoleFilter(rf as RoleFilter);
      const sf = p.get("studio");
      if (sf && useSpawn.getState().studios.some((s) => s.id === sf)) setStudioFilter(sf);
      const pr = p.get("pay");
      if (pr === "under3k" || pr === "3k-6k" || pr === "6kplus") setPayRange(pr);
      const c = p.get("contract");
      if (c && (CONTRACT_FILTERS as string[]).includes(c)) setContract(c as "All" | ContractType);
      const o = p.get("open");
      if (o === "0") setOpenOnly(false);
      if (p.get("saved") === "1") setSavedOnly(true);
      const s = p.get("sort");
      if (s === "pay") setSort("pay");
      setRestored(true);
    };
    if (useSpawn.persist.hasHydrated()) {
      apply();
      return;
    }
    return useSpawn.persist.onFinishHydration(apply);
  }, []);

  // Keep filters in the URL so a filtered view can be shared or reloaded.
  useEffect(() => {
    if (!restored) return;
    const p = new URLSearchParams();
    if (query.trim()) p.set("q", query.trim());
    if (roleFilter !== "All") p.set("role", roleFilter);
    if (studioFilter !== "All") p.set("studio", studioFilter);
    if (payRange !== "All") p.set("pay", payRange);
    if (contract !== "All") p.set("contract", contract);
    if (!openOnly) p.set("open", "0");
    if (savedOnly) p.set("saved", "1");
    if (sort !== "newest") p.set("sort", sort);
    if (detailId) p.set("job", detailId);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `${BASE_PATH}/jobs?${qs}` : `${BASE_PATH}/jobs`);
  }, [restored, query, roleFilter, studioFilter, payRange, contract, openOnly, savedOnly, sort, detailId]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = jobs.filter((j) => {
      const studio = studios.find((s) => s.id === j.studioId);
      if (roleFilter !== "All" && j.role !== roleFilter) return false;
      if (studioFilter !== "All" && j.studioId !== studioFilter) return false;
      if (payRange !== "All") {
        const usd = payUsd(j);
        if (usd === null) return false;
        if (payRange === "under3k" && usd >= 3000) return false;
        if (payRange === "3k-6k" && (usd < 3000 || usd >= 6000)) return false;
        if (payRange === "6kplus" && usd < 6000) return false;
      }
      if (contract !== "All" && j.contractType !== contract) return false;
      if (openOnly && j.status !== "open") return false;
      if (savedOnly && !savedJobs.includes(j.id)) return false;
      if (!q) return true;
      const hay = [j.title, j.description, j.role, studio?.name ?? "", ...j.skills].join(" ").toLowerCase();
      return q.split(/\s+/).every((t) => hay.includes(t));
    });
    return out.sort((a, b) => {
      if (sort === "pay") {
        const av = a.payUnit === "fixed" ? a.payAmount : a.payUnit === "hourly" ? a.payAmount * 160 : 0;
        const bv = b.payUnit === "fixed" ? b.payAmount : b.payUnit === "hourly" ? b.payAmount * 160 : 0;
        return bv - av;
      }
      return b.postedAt - a.postedAt;
    });
  }, [jobs, studios, savedJobs, query, roleFilter, studioFilter, payRange, contract, openOnly, savedOnly, sort]);

  const detail = jobs.find((j) => j.id === detailId) ?? null;
  const detailStudio = detail ? studios.find((s) => s.id === detail.studioId) : null;
  const detailShortlist = detail ? shortlists.find((sl) => sl.jobId === detail.id) : null;

  const filtersActive =
    query.trim() !== "" ||
    roleFilter !== "All" ||
    studioFilter !== "All" ||
    payRange !== "All" ||
    contract !== "All" ||
    !openOnly ||
    savedOnly;

  function clearFilters() {
    setQuery("");
    setRoleFilter("All");
    setStudioFilter("All");
    setPayRange("All");
    setContract("All");
    setOpenOnly(true);
    setSavedOnly(false);
  }

  const hasOpen = list.some((j) => j.status === "open");

  return (
    <AppShell>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Job board
          </>
        }
        title="Open studio jobs"
        description="Live jobs from verified Roblox studios, including commissions, part-time and full-time roles. Applications are posted to #job-alerts in Messages."
        actions={
          <>
            <LinkButton href="/shortlists" variant="secondary">
              View shortlists
            </LinkButton>
            {role === "studio" && (
              <LinkButton href="/jobs/new" variant="primary">
                Post a job
              </LinkButton>
            )}
          </>
        }
      />

      {/* Filters */}
      <section aria-label="Filter jobs" className="rounded-[20px] border border-strong bg-surface p-4 sm:p-5 2xl:p-6">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search jobs, studios or skills…"
              className={inputClass + " rounded-full pl-10! pr-11!"}
              aria-label="Search jobs"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                aria-label="Clear search"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:grid-cols-3 xl:flex xl:flex-wrap xl:items-center">
            <select
              id="filter-studio"
              value={studioFilter}
              onChange={(e) => setStudioFilter(e.target.value)}
              aria-label="Filter by studio"
              className={cn(selectClass, "rounded-full xl:w-[154px]")}
            >
              <option value="All">All studios</option>
              {studios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              id="filter-pay"
              value={payRange}
              onChange={(e) => setPayRange(e.target.value as PayRange)}
              aria-label="Filter by pay range"
              className={cn(selectClass, "rounded-full xl:w-[136px]")}
            >
              <option value="All">All budgets</option>
              <option value="under3k">Under $3k</option>
              <option value="3k-6k">$3k–$6k</option>
              <option value="6kplus">$6k+</option>
            </select>
            <select
              value={contract}
              onChange={(e) => setContract(e.target.value as "All" | ContractType)}
              aria-label="Filter by contract type"
              className={cn(selectClass, "rounded-full xl:w-[138px]")}
            >
              {CONTRACT_FILTERS.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All contracts" : c}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "pay")}
              aria-label="Sort jobs"
              className={cn(selectClass, "rounded-full xl:w-[142px]")}
            >
              <option value="newest">Newest first</option>
              <option value="pay">Highest budget</option>
            </select>
            <button
              onClick={() => setOpenOnly((v) => !v)}
              aria-pressed={openOnly}
              className={cn(
                "col-span-full inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors min-[380px]:col-span-2 sm:col-span-1 xl:w-auto",
                openOnly
                  ? "border-ink bg-ink text-inverse"
                  : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", openOnly ? "bg-lime" : "bg-emerald")} aria-hidden="true" />
              Open only
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex flex-col gap-3 border-t border-subtle pt-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
            {(["All", ...DEV_ROLES] as RoleFilter[]).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                aria-pressed={roleFilter === r}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  roleFilter === r
                    ? "border-ink bg-ink text-inverse"
                    : "border-strong bg-elevated text-ink-2 hover:border-ink hover:text-ink"
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            aria-pressed={savedOnly}
            className={cn(
              "inline-flex w-fit shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              savedOnly
                ? "border-ink bg-ink text-inverse"
                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
            )}
          >
            <Bookmark size={14} aria-hidden="true" className={savedOnly ? "fill-current" : undefined} />
            Saved{savedJobs.length > 0 ? ` (${savedJobs.length})` : ""}
          </button>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p role="status" aria-live="polite" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-3">
          <span className="font-medium text-ink-2">
            {list.length} {list.length === 1 ? "job" : "jobs"} found
          </span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span>
            {role === "developer"
              ? "Applying as Riley Chen"
              : role === "studio"
                ? "Posting as Northstar Games"
                : "Curator view"}
          </span>
        </p>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-full px-1.5 text-xs font-semibold text-ink-2 transition-colors hover:text-cobalt"
          >
            <X size={14} aria-hidden="true" /> Reset filters
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<Briefcase size={18} />}
            title={savedOnly && savedJobs.length === 0 ? "No saved jobs yet" : "No jobs match those filters"}
            description={
              savedOnly && savedJobs.length === 0
                ? "Bookmark a job card to keep track of roles you want to come back to."
                : "Try a different role, contract type, or reset the filters."
            }
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Reset filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 wide:grid-cols-2">
          {list.map((job) => {
            const studio = studios.find((s) => s.id === job.studioId);
            const applied = applications.some((a) => a.jobId === job.id && a.devId === "dev-riley");
            const isSaved = savedJobs.includes(job.id);
            return (
              <article
                key={job.id}
                className={cn(
                  "group grid grid-cols-1 gap-4 rounded-[20px] border p-5 transition-all duration-300 sm:p-6 lg:grid-cols-[minmax(0,1fr)_200px] lg:gap-0",
                  job.status === "closed"
                    ? "border-subtle bg-surface/60"
                    : "border-strong bg-elevated hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-soft"
                )}
              >
                <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
                  <Avatar name={studio?.name ?? "Studio"} accent={studio?.accent} size={48} shape="square" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge>{job.role}</Badge>
                      {job.status === "closed" && <Badge>Closed</Badge>}
                      <span className="font-mono text-xs text-ink-3" suppressHydrationWarning>
                        {timeAgo(job.postedAt, now)}
                      </span>
                    </div>
                    <button
                      onClick={() => setDetailId(job.id)}
                      className="mt-2.5 block rounded-md text-left font-display text-[24px] leading-[1.08] text-ink transition-colors hover:text-cobalt sm:text-[28px] 2xl:text-[30px]"
                    >
                      {job.title}
                    </button>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                        <Building2 size={13} aria-hidden="true" /> {studio?.name}
                      </span>
                      <span>{job.contractType}</span>
                      <span>
                        {job.applicants} {job.applicants === 1 ? "applicant" : "applicants"}
                      </span>
                    </p>
                    <p className="mt-3 line-clamp-2 max-w-[72ch] text-sm leading-relaxed text-ink-2">{job.description}</p>
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      {job.skills.slice(0, 4).map((s) => (
                        <Chip key={s}>{s}</Chip>
                      ))}
                      {job.skills.length > 4 && (
                        <span className="px-1 font-mono text-xs text-ink-3">+{job.skills.length - 4}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4 lg:flex-col lg:items-stretch lg:justify-center lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                  <div className="min-w-0 lg:text-right">
                    <p className="font-display text-[30px] leading-none text-cobalt">
                      {formatJobPayHeadline(job)}
                    </p>
                    <p className="mt-1.5 text-xs text-ink-3">{payUnitLabel(job)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => setDetailId(job.id)}
                        aria-label={`View details for ${job.title}`}
                      >
                        View details
                      </Button>
                      <button
                        type="button"
                        onClick={() => toggleSavedJob(job.id)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${job.title} from saved` : `Save ${job.title}`}
                        title={isSaved ? "Remove from saved" : "Save job"}
                        className={cn(
                          "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors",
                          isSaved
                            ? "border-ink bg-ink text-inverse"
                            : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                        )}
                      >
                        <Bookmark size={14} aria-hidden="true" className={isSaved ? "fill-current" : undefined} />
                      </button>
                    </div>
                    {role === "developer" && job.status === "open" ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={applied}
                        onClick={() => {
                          setDetailId(null);
                          setApplyJob(job);
                        }}
                        aria-label={applied ? `Applied to ${job.title}` : `Apply to ${job.title}`}
                      >
                        {applied ? "Applied" : "Apply"}
                      </Button>
                    ) : job.status !== "open" ? (
                      <Button variant="secondary" size="sm" disabled>
                        Closed
                      </Button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!hasOpen && list.length > 0 && (
        <p className="mt-5 text-center text-sm text-ink-2">No open roles right now. Check back soon or post a job.</p>
      )}

      <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-strong pt-5 text-xs text-ink-3 sm:flex-row sm:items-center">
        <span>Hiring for a role? See how a ranked shortlist works.</span>
        <Link
          href="/shortlists"
          className="rounded-full font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 transition-colors hover:text-cobalt-deep hover:decoration-cobalt"
        >
          View shortlists
        </Link>
      </div>

      {/* Detail drawer */}
      <Drawer
        open={detail !== null}
        onClose={() => setDetailId(null)}
        title={detail?.title ?? ""}
        subtitle={detailStudio ? `${detailStudio.name} in ${detailStudio.location}` : undefined}
        width="max-w-xl"
        footer={
          detail ? (
            <>
              {detailShortlist && (
                <LinkButton href="/shortlists" variant="ghost" size="md">
                  View shortlist
                </LinkButton>
              )}
              <Button variant="ghost" onClick={() => setReportJob(detail)}>
                <Flag size={14} aria-hidden="true" />
                Report
              </Button>
              {role === "studio" && detail.status === "open" && (
                <Button variant="ghost" onClick={() => setConfirmCloseOpen(true)}>
                  Close job
                </Button>
              )}
              {role === "studio" && detail.status === "closed" && (
                <Button variant="secondary" onClick={() => reopenJob(detail.id)}>
                  Reopen job
                </Button>
              )}
              {role === "developer" && detail.status === "open" && (
                <Button
                  variant="primary"
                  onClick={() => {
                    const target = detail;
                    setDetailId(null);
                    setApplyJob(target);
                  }}
                >
                  <Send size={14} aria-hidden="true" /> Apply now
                </Button>
              )}
            </>
          ) : null
        }
      >
        {detail && detailStudio && (
          <div className="space-y-6">
            <div className="rounded-[16px] border border-subtle bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{detail.role}</Badge>
                <Badge>{detail.contractType}</Badge>
                {detail.status === "open" ? <Badge tone="emerald">Open</Badge> : <Badge>Closed</Badge>}
                {analyzeJobRisk(detail).level !== "low" && (
                  <Badge tone={analyzeJobRisk(detail).level === "high" ? "danger" : "amber"}>
                    <ShieldAlert size={12} aria-hidden="true" />
                    Risk {analyzeJobRisk(detail).score}/100
                  </Badge>
                )}
              </div>
              <p className="mt-3 font-display text-[36px] leading-none text-cobalt">
                {formatJobPayHeadline(detail)}
              </p>
              <p className="mt-1.5 text-xs text-ink-3">{payUnitLabel(detail)}</p>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 border-y border-subtle py-1">
              <InfoCell label="Studio" value={detailStudio.name} />
              <InfoCell label="Posted" value={timeAgo(detail.postedAt, now)} />
              <InfoCell label="Studio base" value={detailStudio.location} />
              <InfoCell label="Applicants" value={`${detail.applicants}`} />
            </dl>

            <section>
              <h3 className="label">About the job</h3>
              <p className="mt-2 max-w-[65ch] whitespace-pre-line text-sm leading-relaxed text-ink-2">{detail.description}</p>
            </section>

            <section>
              <h3 className="label">Timeline</h3>
              <p className="mt-2 text-sm text-ink-2">{detail.timeline}</p>
            </section>

            <section>
              <h3 className="label">Requirements</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2 marker:text-ink-3">
                {detail.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="label">Skills</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detail.skills.map((s) => (
                  <Chip key={s}>{s}</Chip>
                ))}
              </div>
            </section>

            {detail.applicantIds.length > 0 && (
              <section>
                <h3 className="label">Applicants</h3>
                <ul className="mt-2 divide-y divide-subtle overflow-hidden rounded-[12px] border border-subtle bg-surface">
                  {detail.applicantIds.map((id) => {
                    const d = developers.find((x) => x.id === id);
                    if (!d) return null;
                    const app = applications.find((a) => a.jobId === detail.id && a.devId === id);
                    return (
                      <li key={id} className="flex items-start gap-2.5 p-3">
                        <Avatar name={d.name} accent={d.accent} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                              href={`/developers/${d.username}`}
                              className="rounded text-sm font-semibold text-ink transition-colors hover:text-cobalt"
                            >
                              {d.name}
                            </Link>
                            {app && (
                              <span className="font-mono text-xs text-ink-3" suppressHydrationWarning>
                                {timeAgo(app.ts, now)}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{app?.note ?? d.role}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {detailShortlist && detailShortlist.invited.filter((id) => !detail.applicantIds.includes(id)).length > 0 && (
              <section>
                <h3 className="label">Invited</h3>
                <ul className="mt-2 divide-y divide-subtle overflow-hidden rounded-[12px] border border-subtle bg-surface">
                  {detailShortlist.invited
                    .filter((id) => !detail.applicantIds.includes(id))
                    .map((id) => {
                      const d = developers.find((x) => x.id === id);
                      if (!d) return null;
                      return (
                        <li key={id} className="flex items-start gap-2.5 p-3">
                          <Avatar name={d.name} accent={d.accent} size={32} />
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/developers/${d.username}`}
                              className="rounded text-sm font-semibold text-ink transition-colors hover:text-cobalt"
                            >
                              {d.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-ink-2">{d.role}, invited by the studio</p>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </section>
            )}
          </div>
        )}
      </Drawer>

      {detail && (
        <ConfirmDialog
          open={confirmCloseOpen}
          title="Close this job?"
          description={`"${detail.title}" will stop accepting applications. You can reopen it from the job page.`}
          confirmLabel="Close job"
          cancelLabel="Keep open"
          onConfirm={() => {
            closeJob(detail.id);
            setConfirmCloseOpen(false);
          }}
          onCancel={() => setConfirmCloseOpen(false)}
        />
      )}

      <ApplyModal
        job={applyJob}
        onClose={() => setApplyJob(null)}
        onSubmit={(job, note) => {
          const app = applyToJob(job.id, note);
          if (app) {
            setApplyJob(null);
            router.push("/messages?c=room-alerts");
          }
        }}
        alreadyApplied={applyJob ? applications.some((a) => a.jobId === applyJob.id && a.devId === "dev-riley") : false}
      />

      {reportJob && (
        <ReportModal
          open={reportJob !== null}
          onClose={() => setReportJob(null)}
          targetType="job"
          targetId={reportJob.id}
          targetName={reportJob.title}
        />
      )}
    </AppShell>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-subtle py-2.5">
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="break-words text-right font-mono text-xs text-ink" suppressHydrationWarning>
        {value}
      </dd>
    </div>
  );
}

function ApplyModal({
  job,
  onClose,
  onSubmit,
  alreadyApplied,
}: {
  job: Job | null;
  onClose: () => void;
  onSubmit: (job: Job, note: string) => void;
  alreadyApplied: boolean;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const studios = useSpawn((s) => s.studios);

  function finishClose() {
    setConfirmDiscard(false);
    onClose();
    window.setTimeout(() => {
      setNote("");
      setError("");
    }, 150);
  }

  function requestClose() {
    if (note.trim()) {
      setConfirmDiscard(true);
      return;
    }
    finishClose();
  }

  if (!job) return null;
  const studio = studios.find((s) => s.id === job.studioId);

  function submit() {
    if (!job) return;
    const trimmed = note.trim();
    if (trimmed.length < 20) {
      setError("Write at least 20 characters so the studio knows why you fit.");
      window.setTimeout(() => document.getElementById("apply-note")?.focus(), 0);
      return;
    }
    if (trimmed.length > 600) {
      setError("Keep the note under 600 characters.");
      window.setTimeout(() => document.getElementById("apply-note")?.focus(), 0);
      return;
    }
    onSubmit(job, trimmed);
    setNote("");
    setError("");
  }

  return (
    <>
      <Modal
        open={job !== null}
        onClose={requestClose}
        title="Apply for this job"
        description={`${job.title} at ${studio?.name}. ${formatJobPayShort(job)}.`}
        footer={
          <>
            <Button variant="ghost" onClick={requestClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit} disabled={alreadyApplied}>
              <Send size={14} aria-hidden="true" /> {alreadyApplied ? "Already applied" : "Send application"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {alreadyApplied && (
            <p className="rounded-[12px] border border-amber/25 bg-amber/10 px-3.5 py-2.5 text-sm leading-relaxed text-amber" role="status">
              You already applied to this job. Your application card is in #job-alerts.
            </p>
          )}
          <div className="flex items-center gap-3 rounded-[12px] border border-subtle bg-surface p-3">
            <Avatar name="Riley Chen" accent="#bf4123" size={36} online />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">Applying as Riley Chen</p>
              <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-3">
                <span className="font-mono">@rileybuilds</span>
                <span>Scripter / Luau</span>
                <span>Available</span>
              </p>
            </div>
          </div>
          <Field label="Why are you a good fit?" htmlFor="apply-note" hint={`${note.trim().length}/600`} error={error} required>
            <textarea
              id="apply-note"
              className={textareaClass}
              rows={5}
              maxLength={600}
              placeholder="Share the closest project you shipped and how you would approach this job."
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError("");
              }}
            />
          </Field>
          <p className="text-xs leading-relaxed text-ink-3">
            Sending posts a structured application card in #job-alerts and alerts the studio.
          </p>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmDiscard}
        title="Discard this draft?"
        description="Your application note has not been sent and will be lost."
        confirmLabel="Discard draft"
        cancelLabel="Keep writing"
        onConfirm={finishClose}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  );
}
