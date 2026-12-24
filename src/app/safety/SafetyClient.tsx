"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Flag, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Avatar, Badge, Button, EmptyState, LinkButton, VerifiedCheck, selectClass, textareaClass } from "@/components/ui";
import { useSpawn } from "@/lib/store";
import { analyzeJobRisk, analyzeTextRisk, developerTrustScore } from "@/lib/trust";
import type { ReportStatus } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn, timeAgo } from "@/lib/utils";

type SafetyTab = "scanner" | "scores" | "reports";

const SAMPLE_SCAM =
  "Urgent pay today! First send me your HAR file and a 500 Robux verification fee. We only pay via crypto or PayPal Friends & Family — DM me on Telegram.";
const SAMPLE_SAFE =
  "Looking for a senior Luau scripter to build a round-based combat system. Budget is $3,500 USD fixed with 3 milestone payments via invoice.";

export default function SafetyClient() {
  const developers = useSpawn((s) => s.developers);
  const jobs = useSpawn((s) => s.jobs);
  const reports = useSpawn((s) => s.reports);
  const setReportStatus = useSpawn((s) => s.setReportStatus);
  const now = useNow();

  const [tab, setTab] = useState<SafetyTab>("scanner");
  const [scanText, setScanText] = useState("");
  const [reportFilter, setReportFilter] = useState<"all" | ReportStatus>("all");

  const scanResult = useMemo(() => analyzeTextRisk(scanText), [scanText]);

  const devScores = useMemo(
    () =>
      developers
        .map((dev) => ({ dev, trust: developerTrustScore(dev) }))
        .sort((a, b) => b.trust.score - a.trust.score),
    [developers]
  );

  const jobRisks = useMemo(
    () => jobs.map((job) => ({ job, risk: analyzeJobRisk(job) })).sort((a, b) => b.risk.score - a.risk.score),
    [jobs]
  );

  const filteredReports = useMemo(() => {
    const sorted = [...reports].sort((a, b) => b.ts - a.ts);
    if (reportFilter === "all") return sorted;
    return sorted.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const openReports = reports.filter((r) => r.status === "open").length;
  const flaggedJobs = jobRisks.filter((j) => j.risk.level !== "low").length;
  const avgTrust = devScores.length
    ? Math.round(devScores.reduce((sum, item) => sum + item.trust.score, 0) / devScores.length)
    : 0;

  return (
    <AppShell>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Trust & safety
          </>
        }
        title="Scam Detection & Safety"
        description="Paste any Discord DM or job brief to detect common Roblox hiring scams, inspect trust scores, and review user reports."
        actions={
          <LinkButton href="/jobs" variant="secondary">
            Browse jobs
          </LinkButton>
        }
      />

      {/* Summary strip */}
      <section aria-label="Safety metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Avg trust score", value: `${avgTrust}/100`, icon: ShieldCheck },
          { label: "Flagged briefs", value: flaggedJobs, icon: ShieldAlert },
          { label: "Open reports", value: openReports, icon: Flag },
          { label: "Total reports", value: reports.length, icon: Shield },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-[16px] border border-strong bg-elevated p-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3">
                <Icon size={14} aria-hidden="true" />
                {item.label}
              </span>
              <p className="font-display mt-2 text-[30px] leading-none text-ink">{item.value}</p>
            </div>
          );
        })}
      </section>

      {/* Tabs */}
      <div role="tablist" aria-label="Trust and safety tools" className="mt-6 flex flex-wrap items-center gap-2 border-b border-strong pb-4">
        {[
          { id: "scanner" as const, label: "Scam scanner", icon: ShieldAlert },
          { id: "scores" as const, label: "Risk & trust scores", icon: ShieldCheck },
          { id: "reports" as const, label: `Reports (${reports.length})`, icon: Flag },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                tab === t.id
                  ? "border-ink bg-ink text-inverse"
                  : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
              )}
            >
              <Icon size={15} aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "scanner" && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="space-y-4 rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="scam-scan-input" className="text-sm font-semibold text-ink">
                Paste a job post, offer, or Discord DM
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setScanText(SAMPLE_SCAM)}
                  className="rounded-full border border-subtle bg-surface px-3 py-1 text-xs font-medium text-ink-2 hover:border-ink/40 hover:text-ink"
                >
                  Try scam sample
                </button>
                <button
                  type="button"
                  onClick={() => setScanText(SAMPLE_SAFE)}
                  className="rounded-full border border-subtle bg-surface px-3 py-1 text-xs font-medium text-ink-2 hover:border-ink/40 hover:text-ink"
                >
                  Try safe sample
                </button>
                {scanText && (
                  <button
                    type="button"
                    onClick={() => setScanText("")}
                    className="rounded-full px-2 py-1 text-xs font-medium text-ink-3 hover:text-ink"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="scam-scan-input"
              rows={6}
              value={scanText}
              onChange={(e) => setScanText(e.target.value)}
              placeholder="Paste any suspicious message here to check for phishing, cookie requests, unpaid work, or off-platform payment traps..."
              className={textareaClass}
            />

            <p className="text-xs text-ink-3">
              Scans locally in your browser — nothing you paste is sent anywhere.
            </p>
          </section>

          <aside className="rounded-[20px] border border-strong bg-surface p-5 lg:self-start">
            <div className="flex items-center justify-between gap-2">
              <h2 className="label">Risk analysis</h2>
              <Badge
                tone={
                  scanResult.level === "high"
                    ? "danger"
                    : scanResult.level === "medium"
                      ? "amber"
                      : "emerald"
                }
              >
                {scanResult.level === "high" ? "High risk" : scanResult.level === "medium" ? "Medium risk" : "Low risk"}
              </Badge>
            </div>

            <p className="font-display mt-2 text-[44px] leading-none text-ink">
              {scanResult.score}
              <span className="font-sans text-base font-medium text-ink-3"> / 100</span>
            </p>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas-deep">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  scanResult.level === "high"
                    ? "bg-danger"
                    : scanResult.level === "medium"
                      ? "bg-amber"
                      : "bg-emerald"
                )}
                style={{ width: `${Math.max(4, scanResult.score)}%` }}
              />
            </div>

            {scanResult.flags.length === 0 ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-emerald/20 bg-emerald/[0.08] p-3 text-xs text-emerald">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {scanText.trim()
                    ? "No known scam patterns detected. Still verify Roblox ownership and use milestones."
                    : "Paste a message or click a sample button to run an instant safety check."}
                </span>
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {scanResult.flags.map((flag) => (
                  <li
                    key={flag.id}
                    className={cn(
                      "rounded-[12px] border p-3 text-xs",
                      flag.severity === "high"
                        ? "border-danger/25 bg-danger/[0.08] text-danger"
                        : "border-amber/25 bg-amber/[0.08] text-amber"
                    )}
                  >
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle size={13} aria-hidden="true" />
                      {flag.label}
                    </p>
                    <p className="mt-1 leading-relaxed text-ink-2">{flag.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {tab === "scores" && (
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <h2 className="font-display text-[22px] text-ink">Developer trust scores</h2>
            <p className="mt-0.5 text-xs text-ink-3">Calculated from Roblox verification, reviews, projects, and response time.</p>
            <ul className="mt-4 divide-y divide-subtle">
              {devScores.map(({ dev, trust }) => (
                <li key={dev.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                  <Link href={`/developers/${dev.username}`} className="flex min-w-0 items-center gap-3 hover:opacity-90">
                    <Avatar name={dev.name} accent={dev.accent} size={36} online={dev.online} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 truncate text-sm font-semibold text-ink">
                        {dev.name}
                        {dev.verified && <VerifiedCheck size={13} />}
                      </p>
                      <p className="truncate text-xs text-ink-3">{dev.role} · {dev.completedProjects} projects</p>
                    </div>
                  </Link>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone={trust.tier === "Trusted" ? "emerald" : trust.tier === "Verified" ? "neutral" : "amber"}>
                      {trust.tier}
                    </Badge>
                    <span className="w-11 text-right font-mono text-sm font-semibold text-ink">{trust.score}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[20px] border border-strong bg-elevated p-5 sm:p-6">
            <h2 className="font-display text-[22px] text-ink">Job brief risk scan</h2>
            <p className="mt-0.5 text-xs text-ink-3">Automated check across every live and closed brief on Spawn.</p>
            <ul className="mt-4 divide-y divide-subtle">
              {jobRisks.map(({ job, risk }) => (
                <li key={job.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
                  <Link href={`/jobs?job=${job.id}`} className="min-w-0 flex-1 hover:text-cobalt">
                    <p className="truncate text-sm font-semibold text-ink">{job.title}</p>
                    <p className="truncate text-xs text-ink-3">
                      {risk.flags.length === 0 ? "No flags detected" : `${risk.flags.length} flag(s): ${risk.flags.map((f) => f.label).join(", ")}`}
                    </p>
                  </Link>
                  <Badge tone={risk.level === "high" ? "danger" : risk.level === "medium" ? "amber" : "emerald"}>
                    {risk.level === "low" ? "Safe" : `${risk.score}/100`}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {tab === "reports" && (
        <div className="mt-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {(["all", "open", "reviewed", "resolved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setReportFilter(st)}
                aria-pressed={reportFilter === st}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
                  reportFilter === st
                    ? "border-ink bg-ink text-inverse"
                    : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                )}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <EmptyState
              icon={<Flag size={18} />}
              title={reports.length === 0 ? "No reports submitted yet" : "No reports match that filter"}
              description={
                reports.length === 0
                  ? "Use the Report button on any developer profile or job listing to flag suspicious activity."
                  : "Switch to All to view every logged report."
              }
              action={
                <LinkButton href="/jobs" variant="secondary">
                  Browse jobs
                </LinkButton>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => (
                <article key={rep.id} className="rounded-[18px] border border-strong bg-elevated p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={rep.status === "open" ? "amber" : rep.status === "resolved" ? "emerald" : "neutral"}>
                          {rep.status}
                        </Badge>
                        <Badge>{rep.targetType}</Badge>
                        <span className="font-mono text-xs text-ink-3" suppressHydrationWarning>
                          {timeAgo(rep.ts, now)}
                        </span>
                      </div>
                      <h3 className="font-display mt-2 text-[21px] text-ink">{rep.targetName}</h3>
                      <p className="mt-1 text-xs font-semibold text-ink-2">{rep.reason}</p>
                      <p className="mt-2 rounded-[10px] border border-subtle bg-surface px-3 py-2 text-sm text-ink-2">
                        {rep.details}
                      </p>
                      <p className="mt-2 text-[11px] text-ink-3">Reported by {rep.reporter}</p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-2 sm:w-[170px]">
                      <select
                        value={rep.status}
                        onChange={(e) => setReportStatus(rep.id, e.target.value as ReportStatus)}
                        aria-label={`Update status for report on ${rep.targetName}`}
                        className={cn(selectClass, "w-full rounded-full text-xs")}
                      >
                        <option value="open">Open</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="resolved">Resolved</option>
                      </select>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setReportStatus(rep.id, "resolved")}
                        disabled={rep.status === "resolved"}
                      >
                        Mark resolved
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
