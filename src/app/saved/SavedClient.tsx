"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bookmark, Briefcase, Building2, MessageSquare, Star, Users } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Avatar, Badge, Button, Chip, EmptyState, LinkButton, VerifiedCheck } from "@/components/ui";
import { formatJobPayHeadline, useSpawn } from "@/lib/store";
import { cn, formatCompact, formatMoney } from "@/lib/utils";

type SavedTab = "developers" | "jobs";

export default function SavedClient() {
  const router = useRouter();
  const developers = useSpawn((s) => s.developers);
  const jobs = useSpawn((s) => s.jobs);
  const studios = useSpawn((s) => s.studios);
  const savedDevs = useSpawn((s) => s.savedDevs);
  const savedJobs = useSpawn((s) => s.savedJobs);
  const toggleSavedDev = useSpawn((s) => s.toggleSavedDev);
  const toggleSavedJob = useSpawn((s) => s.toggleSavedJob);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);

  const [tab, setTab] = useState<SavedTab>(savedDevs.length === 0 && savedJobs.length > 0 ? "jobs" : "developers");

  const bookmarkedDevelopers = developers.filter((d) => savedDevs.includes(d.id));
  const bookmarkedJobs = jobs.filter((j) => savedJobs.includes(j.id));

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
            Saved hub
          </>
        }
        title="Saved"
        description="Keep all your bookmarked developers and jobs together in one place."
        actions={
          <>
            <LinkButton href="/developers" variant="secondary">
              Browse developers
            </LinkButton>
            <LinkButton href="/jobs" variant="secondary">
              Browse jobs
            </LinkButton>
          </>
        }
      />

      {/* Tabs */}
      <div role="tablist" aria-label="Saved items" className="flex flex-wrap items-center gap-2 border-b border-strong pb-4">
        <button
          role="tab"
          type="button"
          aria-selected={tab === "developers"}
          onClick={() => setTab("developers")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            tab === "developers"
              ? "border-ink bg-ink text-inverse"
              : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
          )}
        >
          <Users size={15} aria-hidden="true" />
          Developers ({bookmarkedDevelopers.length})
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={tab === "jobs"}
          onClick={() => setTab("jobs")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            tab === "jobs"
              ? "border-ink bg-ink text-inverse"
              : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
          )}
        >
          <Briefcase size={15} aria-hidden="true" />
          Jobs ({bookmarkedJobs.length})
        </button>
      </div>

      {tab === "developers" ? (
        bookmarkedDevelopers.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={<Bookmark size={18} />}
              title="No saved developers yet"
              description="Bookmark developers from the directory or their profile to compare and message them later."
              action={
                <LinkButton href="/developers" variant="primary">
                  Browse developers
                </LinkButton>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {bookmarkedDevelopers.map((d) => (
              <article
                key={d.id}
                className="flex flex-col rounded-[20px] border border-strong bg-elevated p-5 transition-colors hover:border-ink/25"
              >
                <div className="flex items-start gap-3">
                  <Avatar name={d.name} accent={d.accent} size={46} online={d.online} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/developers/${d.username}`}
                        className="font-display text-[22px] leading-none text-ink transition-colors hover:text-cobalt"
                      >
                        {d.name}
                      </Link>
                      {d.verified && <VerifiedCheck size={14} />}
                    </div>
                    <p className="mt-1 truncate text-xs text-ink-3">
                      @{d.username} · {d.location}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge>{d.role}</Badge>
                      {d.available ? (
                        <Badge tone="emerald">Available</Badge>
                      ) : (
                        <Badge>Booked</Badge>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSavedDev(d.id)}
                    aria-label={`Remove ${d.name} from saved`}
                    title="Remove from saved"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink bg-ink text-inverse transition-opacity hover:opacity-90"
                  >
                    <Bookmark size={14} aria-hidden="true" className="fill-current" />
                  </button>
                </div>

                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-2">{d.bio}</p>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
                  <span className="font-semibold text-ink">{formatMoney(d.hourlyRate)} USD/hr</span>
                  <span>{formatCompact(d.stats.visitsContributed)}+ visits</span>
                  {d.reviews.length > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-ink">
                      {d.rating.toFixed(1)}
                      <Star size={12} className="fill-sun text-sun" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-subtle pt-4">
                  <LinkButton href={`/developers/${d.username}`} variant="ghost" size="sm">
                    Profile
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </LinkButton>
                  <Button variant="secondary" size="sm" className="ml-auto" onClick={() => messageDev(d.id)}>
                    <MessageSquare size={14} aria-hidden="true" />
                    Message
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : bookmarkedJobs.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Bookmark size={18} />}
            title="No saved jobs yet"
            description="Bookmark jobs on the job board to keep track of roles you want to apply to."
            action={
              <LinkButton href="/jobs" variant="primary">
                Browse jobs
              </LinkButton>
            }
          />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 wide:grid-cols-2">
          {bookmarkedJobs.map((job) => {
            const studio = studios.find((s) => s.id === job.studioId);
            return (
              <article
                key={job.id}
                className="flex flex-col gap-4 rounded-[20px] border border-strong bg-elevated p-5 transition-colors hover:border-ink/25 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <Avatar name={studio?.name ?? "Studio"} accent={studio?.accent} size={46} shape="square" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge>{job.role}</Badge>
                      {job.status === "closed" && <Badge>Closed</Badge>}
                    </div>
                    <h2 className="font-display mt-2 text-[22px] leading-tight text-ink">
                      <Link href={`/jobs?job=${job.id}`} className="transition-colors hover:text-cobalt">
                        {job.title}
                      </Link>
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                        <Building2 size={13} aria-hidden="true" /> {studio?.name}
                      </span>
                      <span>{job.contractType}</span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.skills.slice(0, 4).map((s) => (
                        <Chip key={s}>{s}</Chip>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-subtle pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <p className="font-display text-[24px] leading-none text-cobalt">{formatJobPayHeadline(job)}</p>
                  <div className="flex items-center gap-2">
                    <LinkButton href={`/jobs?job=${job.id}`} variant="secondary" size="sm">
                      View job
                    </LinkButton>
                    <button
                      type="button"
                      onClick={() => toggleSavedJob(job.id)}
                      aria-label={`Remove ${job.title} from saved`}
                      title="Remove from saved"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink bg-ink text-inverse transition-opacity hover:opacity-90"
                    >
                      <Bookmark size={14} aria-hidden="true" className="fill-current" />
                    </button>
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
