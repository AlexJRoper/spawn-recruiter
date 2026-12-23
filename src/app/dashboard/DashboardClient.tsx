"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  FileText,
  Handshake,
  ListChecks,
  MessageSquare,
  PlusCircle,
  Users,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Avatar, Badge, LinkButton, VerifiedCheck } from "@/components/ui";
import { formatJobPayHeadline, myName, useSpawn } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { formatCompact, formatMoney, timeAgo } from "@/lib/utils";

export default function DashboardClient() {
  const role = useSpawn((s) => s.role);
  const jobs = useSpawn((s) => s.jobs);
  const developers = useSpawn((s) => s.developers);
  const applications = useSpawn((s) => s.applications);
  const shortlists = useSpawn((s) => s.shortlists);
  const conversations = useSpawn((s) => s.conversations);
  const savedDevs = useSpawn((s) => s.savedDevs);
  const savedJobs = useSpawn((s) => s.savedJobs);
  const hired = useSpawn((s) => s.hired);
  const now = useNow();

  const isDev = role === "developer";
  const openJobs = jobs.filter((j) => j.status === "open");
  const unreadCount = conversations.reduce((sum, c) => sum + c.unread, 0);

  const offers = useMemo(() => {
    return conversations.flatMap((c) =>
      c.messages
        .filter((m) => m.kind === "offer" && m.offer)
        .map((m) => ({ convo: c, msg: m, offer: m.offer! }))
    );
  }, [conversations]);

  const pendingOffers = offers.filter((o) => o.offer.status === "pending").length;
  const acceptedOffers = offers.filter((o) => o.offer.status === "accepted").length;
  const myApps = isDev ? applications.filter((a) => a.devId === "dev-riley") : applications;

  const recentApps = useMemo(() => {
    return [...myApps].sort((a, b) => b.ts - a.ts).slice(0, 4);
  }, [myApps]);

  const kpis = isDev
    ? [
        { label: "Open jobs", value: openJobs.length, href: "/jobs", icon: Briefcase },
        { label: "My applications", value: myApps.length, href: "/applications", icon: FileText },
        { label: "Saved jobs", value: savedJobs.length, href: "/saved", icon: Bookmark },
        { label: "Pending offers", value: pendingOffers, href: "/offers", icon: Handshake },
        { label: "Unread messages", value: unreadCount, href: "/messages", icon: MessageSquare },
      ]
    : [
        { label: "Open briefs", value: openJobs.length, href: "/jobs", icon: Briefcase },
        { label: "Applications", value: applications.length, href: "/applications", icon: FileText },
        { label: "Saved devs", value: savedDevs.length, href: "/saved", icon: Bookmark },
        { label: "Active offers", value: pendingOffers + acceptedOffers, href: "/offers", icon: Handshake },
        { label: "Hired roster", value: hired.length, href: "/offers", icon: CheckCircle2 },
      ];

  const featuredDevs = developers.slice(0, 3);

  return (
    <AppShell>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Workspace overview
          </>
        }
        title={`Welcome back, ${myName(role)}`}
        description={
          isDev
            ? "Here is your snapshot of open studio briefs, active applications, saved jobs, and offers."
            : "Here is your studio hiring command center — briefs, incoming applications, shortlists, and offers in one view."
        }
        actions={
          <>
            <LinkButton href="/saved" variant="secondary">
              Saved ({savedDevs.length + savedJobs.length})
            </LinkButton>
            {role === "studio" ? (
              <LinkButton href="/jobs/new" variant="primary">
                <PlusCircle size={16} aria-hidden="true" />
                Post a job
              </LinkButton>
            ) : (
              <LinkButton href="/jobs" variant="primary">
                Browse open jobs
              </LinkButton>
            )}
          </>
        }
      />

      {/* KPI Strip */}
      <section aria-label="Workspace metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="group rounded-[18px] border border-strong bg-elevated p-4 transition-colors hover:border-ink/30 sm:p-5"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3 group-hover:text-ink-2">
                <Icon size={14} aria-hidden="true" />
                {kpi.label}
              </span>
              <p className="font-display mt-3 text-[34px] leading-none text-ink">{kpi.value}</p>
            </Link>
          );
        })}
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left column */}
        <div className="space-y-6">
          {/* Recent applications */}
          <section className="rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[24px] leading-tight text-ink">
                  {isDev ? "Recent applications" : "Latest applicants"}
                </h2>
                <p className="mt-0.5 text-xs text-ink-3">
                  {recentApps.length} most recent {recentApps.length === 1 ? "entry" : "entries"}
                </p>
              </div>
              <LinkButton href="/applications" variant="ghost" size="sm">
                View all
                <ArrowUpRight size={14} aria-hidden="true" />
              </LinkButton>
            </div>

            {recentApps.length === 0 ? (
              <p className="mt-5 rounded-[14px] border border-subtle bg-surface/60 p-4 text-sm text-ink-3">
                No applications yet. Head to{" "}
                <Link href="/jobs" className="font-semibold text-cobalt hover:underline">
                  Jobs
                </Link>{" "}
                to get started.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-subtle">
                {recentApps.map((app) => {
                  const job = jobs.find((j) => j.id === app.jobId);
                  const dev = developers.find((d) => d.id === app.devId);
                  return (
                    <li key={app.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={isDev ? job?.title ?? "Job" : dev?.name ?? "Dev"}
                          accent={dev?.accent}
                          size={38}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {isDev ? job?.title ?? "Untitled job" : dev?.name ?? "Developer"}
                          </p>
                          <p className="truncate text-xs text-ink-3">
                            {isDev ? job?.contractType : `Applied to ${job?.title ?? "a brief"}`} ·{" "}
                            <span suppressHydrationWarning>{timeAgo(app.ts, now)}</span>
                          </p>
                        </div>
                      </div>
                      <Badge
                        tone={
                          app.status === "shortlisted"
                            ? "emerald"
                            : app.status === "reviewing"
                              ? "amber"
                              : app.status === "declined"
                                ? "danger"
                                : "neutral"
                        }
                      >
                        {app.status === "reviewing"
                          ? "In review"
                          : app.status
                            ? app.status.charAt(0).toUpperCase() + app.status.slice(1)
                            : "Submitted"}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Featured open briefs */}
          <section className="rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[24px] leading-tight text-ink">Open studio briefs</h2>
                <p className="mt-0.5 text-xs text-ink-3">{openJobs.length} live roles accepting applicants</p>
              </div>
              <LinkButton href="/jobs" variant="ghost" size="sm">
                Browse jobs
                <ArrowUpRight size={14} aria-hidden="true" />
              </LinkButton>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {openJobs.slice(0, 4).map((job) => (
                <Link
                  key={job.id}
                  href={`/jobs?job=${job.id}`}
                  className="rounded-[16px] border border-subtle bg-surface/60 p-4 transition-colors hover:border-ink/25"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{job.role}</Badge>
                    <span className="font-mono text-xs text-cobalt">{formatJobPayHeadline(job)}</span>
                  </div>
                  <p className="mt-2.5 truncate text-sm font-semibold text-ink">{job.title}</p>
                  <p className="mt-1 text-xs text-ink-3">
                    {job.contractType} · {job.applicants} applicants
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right column */}
        <aside className="space-y-6">
          {/* Quick actions */}
          <section className="rounded-[20px] border border-strong bg-surface p-5">
            <h2 className="label">Quick actions</h2>
            <div className="mt-3.5 grid grid-cols-1 gap-2">
              {[
                { href: "/messages", label: "Open Messages", sub: `${unreadCount} unread`, icon: MessageSquare },
                { href: "/offers", label: "Offers & Hired Roster", sub: `${offers.length} total offers`, icon: Handshake },
                { href: "/shortlists", label: "Ranked Shortlists", sub: `${shortlists.length} active`, icon: ListChecks },
                { href: "/developers", label: "Compare Developers", sub: `${developers.length} vetted devs`, icon: Users },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 rounded-[14px] border border-subtle bg-elevated px-3.5 py-3 transition-colors hover:border-ink/25"
                  >
                    <Icon size={16} className="shrink-0 text-cobalt" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{item.label}</span>
                      <span className="block text-xs text-ink-3">{item.sub}</span>
                    </span>
                    <ArrowUpRight size={14} className="shrink-0 text-ink-3" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Featured vetted developers */}
          <section className="rounded-[20px] border border-strong bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="label">Top vetted devs</h2>
              <Link href="/developers" className="text-xs font-semibold text-cobalt hover:underline">
                See all
              </Link>
            </div>
            <ul className="mt-3.5 space-y-3">
              {featuredDevs.map((dev) => (
                <li key={dev.id}>
                  <Link
                    href={`/developers/${dev.username}`}
                    className="flex items-center gap-3 rounded-[14px] p-1.5 transition-colors hover:bg-ink/[0.04]"
                  >
                    <Avatar name={dev.name} accent={dev.accent} size={38} online={dev.online} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 truncate text-sm font-semibold text-ink">
                        {dev.name}
                        {dev.verified && <VerifiedCheck size={13} />}
                      </p>
                      <p className="truncate text-xs text-ink-3">
                        {dev.role} · {formatMoney(dev.hourlyRate)}/hr · {formatCompact(dev.stats.visitsContributed)}+
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
