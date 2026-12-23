"use client";

import Link from "next/link";
import { ArrowUpRight, MessageSquare, Star, X } from "lucide-react";
import { Avatar, Badge, Button, Chip, Modal, VerifiedCheck } from "@/components/ui";
import type { Developer } from "@/lib/types";
import { cn, formatCompact, formatMoney } from "@/lib/utils";

interface CompareDevelopersModalProps {
  open: boolean;
  developers: Developer[];
  onClose: () => void;
  onRemove: (devId: string) => void;
  onMessage: (devId: string) => void;
}

export function CompareDevelopersModal({
  open,
  developers,
  onClose,
  onRemove,
  onMessage,
}: CompareDevelopersModalProps) {
  if (!open || developers.length === 0) return null;

  const lowestHourly = Math.min(...developers.map((d) => d.hourlyRate));
  const highestVisits = Math.max(...developers.map((d) => d.stats.visitsContributed));
  const highestRating = Math.max(...developers.map((d) => (d.reviews.length > 0 ? d.rating : 0)));
  const highestProjects = Math.max(...developers.map((d) => d.completedProjects));
  const fastestResponse = Math.min(...developers.map((d) => d.stats.responseHours));

  // Skills shared by 2+ selected developers
  const skillCounts = new Map<string, number>();
  for (const dev of developers) {
    for (const skill of new Set(dev.skills)) {
      skillCounts.set(skill, (skillCounts.get(skill) ?? 0) + 1);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Compare developers (${developers.length}/3)`} size="xl">
      <p className="mb-4 text-sm text-ink-2">
        Side-by-side breakdown of rates, shipped game stats, availability, and overlapping skills.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm lg:min-w-0 lg:table-fixed">
          <thead>
            <tr className="border-b border-strong">
              <th className="w-[150px] py-3 pr-4 text-xs font-semibold uppercase tracking-[0.08em] text-ink-3">
                Metric
              </th>
              {developers.map((d) => (
                <th key={d.id} className="px-3 py-3 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={d.name} accent={d.accent} size={38} online={d.online} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/developers/${d.username}`}
                            onClick={onClose}
                            className="font-display truncate text-[19px] font-normal leading-tight text-ink hover:text-cobalt"
                          >
                            {d.name}
                          </Link>
                          {d.verified && <VerifiedCheck size={13} />}
                        </div>
                        <p className="truncate text-xs font-normal text-ink-3">@{d.username}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(d.id)}
                      aria-label={`Remove ${d.name} from comparison`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle">
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Role</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-3">
                  <Badge>{d.role}</Badge>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Availability</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-3">
                  {d.available ? <Badge tone="emerald">Available</Badge> : <Badge>Booked</Badge>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Hourly rate</td>
              {developers.map((d) => (
                <td
                  key={d.id}
                  className={cn(
                    "px-3 py-3 font-mono text-sm",
                    d.hourlyRate === lowestHourly && developers.length > 1 ? "font-semibold text-emerald" : "text-ink"
                  )}
                >
                  {formatMoney(d.hourlyRate)} USD/hr
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Project rate</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-3 font-mono text-sm text-ink">
                  From {formatMoney(d.projectRate)} USD
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Rating</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-3">
                  {d.reviews.length > 0 ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 font-semibold",
                        d.rating === highestRating && developers.length > 1 ? "text-emerald" : "text-ink"
                      )}
                    >
                      {d.rating.toFixed(1)}
                      <Star size={13} className="fill-sun text-sun" aria-hidden="true" />
                      <span className="text-xs font-normal text-ink-3">({d.reviews.length})</span>
                    </span>
                  ) : (
                    <span className="text-xs text-ink-3">New</span>
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Visits contributed</td>
              {developers.map((d) => (
                <td
                  key={d.id}
                  className={cn(
                    "px-3 py-3 font-mono text-sm",
                    d.stats.visitsContributed === highestVisits && developers.length > 1
                      ? "font-semibold text-emerald"
                      : "text-ink"
                  )}
                >
                  {formatCompact(d.stats.visitsContributed)}+
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Completed projects</td>
              {developers.map((d) => (
                <td
                  key={d.id}
                  className={cn(
                    "px-3 py-3 font-mono text-sm",
                    d.completedProjects === highestProjects && developers.length > 1
                      ? "font-semibold text-emerald"
                      : "text-ink"
                  )}
                >
                  {d.completedProjects}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Response time</td>
              {developers.map((d) => (
                <td
                  key={d.id}
                  className={cn(
                    "px-3 py-3 font-mono text-sm",
                    d.stats.responseHours === fastestResponse && developers.length > 1
                      ? "font-semibold text-emerald"
                      : "text-ink"
                  )}
                >
                  ~{d.stats.responseHours}h
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 text-xs font-medium text-ink-3">Location</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-3 text-xs text-ink-2">
                  {d.location} · {d.timezone}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-4 align-top text-xs font-medium text-ink-3">Skills</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-3 align-top">
                  <div className="flex flex-wrap gap-1">
                    {d.skills.map((skill) => {
                      const shared = (skillCounts.get(skill) ?? 0) > 1 && developers.length > 1;
                      return (
                        <Chip key={skill} className={shared ? "border-cobalt/50 text-cobalt" : undefined}>
                          {skill}
                        </Chip>
                      );
                    })}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-4 pr-4 text-xs font-medium text-ink-3">Actions</td>
              {developers.map((d) => (
                <td key={d.id} className="px-3 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="primary" size="sm" onClick={() => onMessage(d.id)}>
                      <MessageSquare size={14} aria-hidden="true" />
                      Message
                    </Button>
                    <Link
                      href={`/developers/${d.username}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                    >
                      Profile
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
