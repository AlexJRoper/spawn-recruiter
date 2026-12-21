"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Avatar, VerifiedCheck } from "@/components/ui";
import { formatJobPayShort, useSpawn } from "@/lib/store";
import { cn } from "@/lib/utils";

/**
 * Clean preview of the first stored shortlist (seed: Senior Luau Scripter at
 * Northstar Games, 5 ranked). Title, studio, pay and count come from the same
 * data as /shortlists.
 */
export function ShortlistPreview() {
  const router = useRouter();
  const developers = useSpawn((s) => s.developers);
  const shortlists = useSpawn((s) => s.shortlists);
  const jobs = useSpawn((s) => s.jobs);
  const studios = useSpawn((s) => s.studios);
  const inviteToJob = useSpawn((s) => s.inviteToJob);

  const shortlist = shortlists[0] ?? null;
  const job = shortlist ? jobs.find((j) => j.id === shortlist.jobId) ?? null : null;
  const studio = job ? studios.find((s) => s.id === job.studioId) ?? null : null;
  const entries = shortlist ? [...shortlist.entries].sort((a, b) => b.fitScore - a.fitScore) : [];

  if (!shortlist || !job) {
    return (
      <div className="rounded-[18px] border border-strong bg-surface p-6 text-sm text-ink-2">
        No shortlists yet. Post a job to get a ranked shortlist of five developers.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-subtle bg-elevated">
      {/* Sheet header */}
      <div className="flex items-center gap-3 border-b border-subtle px-4 py-3 sm:px-5 2xl:px-8 2xl:py-4">
        <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">
          <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
          Ranked shortlist
        </span>
        <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-3">
          Demo data
        </span>
      </div>

      <div className="border-b border-subtle px-4 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5 2xl:px-8 2xl:pb-7 2xl:pt-7">
        <p className="text-xs font-medium text-ink-3">
          {studio?.name ?? "Studio"} <span aria-hidden="true">·</span> {job.contractType}{" "}
          <span aria-hidden="true">·</span> <span className="font-mono">{formatJobPayShort(job)}</span>
        </p>
        <h3 className="mt-1.5 text-[22px] font-extrabold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[26px] 2xl:text-[30px]">
          {shortlist.title}
        </h3>
      </div>

      <ul className="divide-y divide-subtle">
        {entries.map((entry, i) => {
          const dev = developers.find((d) => d.id === entry.devId);
          if (!dev) return null;
          const isInvited = shortlist.invited.includes(dev.id);
          return (
            <li
              key={entry.devId}
              className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface/70 sm:gap-3.5 sm:px-5 2xl:gap-4 2xl:px-8 2xl:py-4"
            >
              <span
                className={cn(
                  "w-5 shrink-0 text-[17px] font-extrabold leading-none tracking-[-0.03em]",
                  i === 0 ? "text-cobalt" : "text-ink-3"
                )}
                aria-label={`Rank ${i + 1}`}
              >
                {i + 1}
              </span>
              <Avatar name={dev.name} accent={dev.accent} size={36} online={dev.online} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-ink">{dev.name}</p>
                  {dev.verified && <VerifiedCheck size={13} />}
                </div>
                <p className="truncate text-xs text-ink-3">
                  @{dev.username}
                  <span className="hidden lg:inline"> · {dev.role}</span>
                </p>
              </div>
              <div className="hidden w-[64px] shrink-0 text-right sm:block 2xl:w-[88px]">
                <p className="text-[17px] font-extrabold leading-none tracking-[-0.03em] text-ink">
                  {entry.fitScore}
                  <span className="text-[11px] font-semibold text-ink-3">%</span>
                </p>
                <span className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-canvas-deep" aria-hidden="true">
                  <span
                    className={cn("block h-full rounded-full", i === 0 ? "bg-cobalt" : "bg-ink/35")}
                    style={{ width: `${entry.fitScore}%` }}
                  />
                </span>
              </div>
              {isInvited ? (
                <span className="inline-flex w-[64px] shrink-0 items-center justify-center text-xs font-medium text-ink-3 2xl:w-[76px] 2xl:text-[13px]">
                  Invited
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const convoId = inviteToJob(shortlist.jobId, dev.id);
                    router.push(`/messages?c=${convoId}`);
                  }}
                  className="inline-flex w-[64px] shrink-0 items-center justify-center rounded-full border border-strong bg-elevated px-2 text-xs font-semibold text-ink transition-colors hover:border-ink/40 hover:bg-surface 2xl:w-[76px] 2xl:text-[13px]"
                  aria-label={`Invite ${dev.name} to ${shortlist.title}`}
                >
                  Invite
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 border-t border-subtle bg-surface px-4 py-3.5 sm:px-5 2xl:px-8 2xl:py-4">
        <span className="hidden items-center gap-2 text-xs text-ink-3 sm:inline-flex">
          <ShieldCheck size={14} className="text-emerald" aria-hidden="true" />
          Every profile checked by hand.
        </span>
        <span className="text-xs text-ink-3 sm:hidden">{entries.length} vetted developers</span>
        <button
          type="button"
          onClick={() => router.push("/shortlists")}
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-full px-1.5 text-xs font-semibold text-ink transition-colors hover:text-cobalt"
        >
          Open shortlist
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
