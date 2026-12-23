"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Briefcase, Building2, CheckCircle2, Clock3, FileText, MessageSquare, XCircle } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Avatar, Badge, Button, EmptyState, LinkButton, VerifiedCheck, selectClass } from "@/components/ui";
import { formatJobPayHeadline, useSpawn } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn, timeAgo } from "@/lib/utils";

const STATUS_META: Record<ApplicationStatus, { label: string; tone: "neutral" | "amber" | "emerald" | "danger" }> = {
  submitted: { label: "Submitted", tone: "neutral" },
  reviewing: { label: "In review", tone: "amber" },
  shortlisted: { label: "Shortlisted", tone: "emerald" },
  declined: { label: "Declined", tone: "danger" },
};

const STATUS_ORDER: ApplicationStatus[] = ["submitted", "reviewing", "shortlisted", "declined"];

export default function ApplicationsClient() {
  const router = useRouter();
  const role = useSpawn((s) => s.role);
  const applications = useSpawn((s) => s.applications);
  const jobs = useSpawn((s) => s.jobs);
  const studios = useSpawn((s) => s.studios);
  const developers = useSpawn((s) => s.developers);
  const setApplicationStatus = useSpawn((s) => s.setApplicationStatus);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);
  const now = useNow();

  const [statusFilter, setStatusFilter] = useState<"all" | ApplicationStatus>("all");
  const [jobFilter, setJobFilter] = useState<string>("all");

  const isDevView = role === "developer";

  const enriched = useMemo(() => {
    const base = applications.map((app) => {
      const job = jobs.find((j) => j.id === app.jobId);
      const studio = studios.find((st) => st.id === job?.studioId);
      const dev = developers.find((d) => d.id === app.devId);
      const status: ApplicationStatus = app.status ?? "submitted";
      return { app, job, studio, dev, status };
    });
    const scoped = isDevView ? base.filter((item) => item.app.devId === "dev-riley") : base;
    return scoped.sort((a, b) => b.app.ts - a.app.ts);
  }, [applications, jobs, studios, developers, isDevView]);

  const counts = useMemo(() => {
    const map: Record<ApplicationStatus, number> = {
      submitted: 0,
      reviewing: 0,
      shortlisted: 0,
      declined: 0,
    };
    for (const item of enriched) map[item.status] += 1;
    return map;
  }, [enriched]);

  const filtered = useMemo(() => {
    return enriched.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!isDevView && jobFilter !== "all" && item.app.jobId !== jobFilter) return false;
      return true;
    });
  }, [enriched, statusFilter, jobFilter, isDevView]);

  const uniqueJobs = useMemo(() => {
    const ids = new Set(enriched.map((i) => i.app.jobId));
    return jobs.filter((j) => ids.has(j.id));
  }, [enriched, jobs]);

  function messageDev(devId: string) {
    const convoId = openDmWithDev(devId);
    router.push(`/messages?c=${convoId}`);
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Applications tracker
          </>
        }
        title={isDevView ? "My applications" : "Incoming applications"}
        description={
          isDevView
            ? "Track every role you've applied to as Riley Chen, including review status and notes."
            : "Review developer applications across studio briefs, update their stage, and message top candidates."
        }
        actions={
          <>
            <LinkButton href="/jobs" variant="secondary">
              Browse jobs
            </LinkButton>
            {role === "studio" && (
              <LinkButton href="/jobs/new" variant="primary">
                Post a job
              </LinkButton>
            )}
          </>
        }
      />

      {/* Summary metrics */}
      <section aria-label="Application summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { key: "all" as const, label: "Total", count: enriched.length, icon: FileText },
          { key: "reviewing" as const, label: "In review", count: counts.reviewing, icon: Clock3 },
          { key: "shortlisted" as const, label: "Shortlisted", count: counts.shortlisted, icon: CheckCircle2 },
          { key: "declined" as const, label: "Declined", count: counts.declined, icon: XCircle },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter(card.key)}
              aria-pressed={active}
              className={cn(
                "flex flex-col items-start rounded-[16px] border p-4 text-left transition-colors",
                active
                  ? "border-ink bg-ink text-inverse"
                  : "border-strong bg-elevated text-ink hover:border-ink/30"
              )}
            >
              <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", active ? "text-inverse/80" : "text-ink-3")}>
                <Icon size={14} aria-hidden="true" />
                {card.label}
              </span>
              <span className="font-display mt-2 text-[30px] leading-none">{card.count}</span>
            </button>
          );
        })}
      </section>

      {/* Filter bar */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {(["all", ...STATUS_ORDER] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              aria-pressed={statusFilter === st}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                statusFilter === st
                  ? "border-ink bg-ink text-inverse"
                  : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
              )}
            >
              {st === "all" ? `All (${enriched.length})` : `${STATUS_META[st].label} (${counts[st]})`}
            </button>
          ))}
        </div>

        {!isDevView && uniqueJobs.length > 1 && (
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            aria-label="Filter by job"
            className={cn(selectClass, "w-full rounded-full sm:w-[240px]")}
          >
            <option value="all">All jobs ({uniqueJobs.length})</option>
            {uniqueJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Briefcase size={18} />}
            title={enriched.length === 0 ? "No applications yet" : "No applications match those filters"}
            description={
              enriched.length === 0
                ? isDevView
                  ? "Browse open jobs and submit your first application to track it here."
                  : "Applications submitted to studio briefs will appear here for review."
                : "Try another status filter or reset to see all applications."
            }
            action={
              enriched.length === 0 ? (
                <LinkButton href="/jobs" variant="primary">
                  Browse open jobs
                </LinkButton>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStatusFilter("all");
                    setJobFilter("all");
                  }}
                >
                  Show all applications
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {filtered.map(({ app, job, studio, dev, status }) => {
            const meta = STATUS_META[status];
            return (
              <article
                key={app.id}
                className="rounded-[20px] border border-strong bg-elevated p-5 transition-colors hover:border-ink/25 sm:p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    {isDevView ? (
                      <Avatar name={studio?.name ?? "Studio"} accent={studio?.accent} size={46} shape="square" />
                    ) : (
                      <Avatar name={dev?.name ?? "Developer"} accent={dev?.accent} size={46} online={dev?.online} />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {job && <Badge>{job.role}</Badge>}
                        <span className="font-mono text-xs text-ink-3" suppressHydrationWarning>
                          {timeAgo(app.ts, now)}
                        </span>
                      </div>

                      {isDevView ? (
                        <>
                          <h2 className="font-display mt-2 text-[22px] leading-tight text-ink sm:text-[25px]">
                            <Link href={`/jobs?job=${app.jobId}`} className="transition-colors hover:text-cobalt">
                              {job?.title ?? "Untitled job"}
                            </Link>
                          </h2>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                            <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                              <Building2 size={13} aria-hidden="true" /> {studio?.name ?? "Studio"}
                            </span>
                            {job && <span>{formatJobPayHeadline(job)}</span>}
                            {job && <span>{job.contractType}</span>}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <h2 className="font-display text-[22px] leading-tight text-ink sm:text-[25px]">
                              {dev ? (
                                <Link href={`/developers/${dev.username}`} className="transition-colors hover:text-cobalt">
                                  {dev.name}
                                </Link>
                              ) : (
                                "Developer"
                              )}
                            </h2>
                            {dev?.verified && <VerifiedCheck size={14} />}
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                            <span>Applied to</span>
                            <Link href={`/jobs?job=${app.jobId}`} className="font-semibold text-ink-2 hover:text-cobalt">
                              {job?.title ?? "Untitled job"}
                            </Link>
                            {dev && <span>@{dev.username}</span>}
                          </p>
                        </>
                      )}

                      <p className="mt-3 max-w-[75ch] rounded-[12px] border border-subtle bg-surface/70 px-3.5 py-2.5 text-sm leading-relaxed text-ink-2">
                        {app.note || "No cover note provided."}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2.5 border-t border-subtle pt-4 lg:w-[220px] lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    {!isDevView && (
                      <div>
                        <label htmlFor={`status-${app.id}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">
                          Stage
                        </label>
                        <select
                          id={`status-${app.id}`}
                          value={status}
                          onChange={(e) => setApplicationStatus(app.id, e.target.value as ApplicationStatus)}
                          className={cn(selectClass, "w-full rounded-full text-sm")}
                        >
                          {STATUS_ORDER.map((st) => (
                            <option key={st} value={st}>
                              {STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
                      <LinkButton href={`/jobs?job=${app.jobId}`} variant="secondary" size="sm">
                        View job
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </LinkButton>
                      {!isDevView && dev && (
                        <Button variant="primary" size="sm" onClick={() => messageDev(dev.id)}>
                          <MessageSquare size={14} aria-hidden="true" />
                          Message {dev.name.split(" ")[0]}
                        </Button>
                      )}
                      {isDevView && (
                        <LinkButton href="/messages" variant="ghost" size="sm">
                          <MessageSquare size={14} aria-hidden="true" />
                          Open Messages
                        </LinkButton>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
