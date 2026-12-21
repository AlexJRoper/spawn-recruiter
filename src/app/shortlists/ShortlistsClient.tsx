"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  ExternalLink,
  ListChecks,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Star,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import {
  Avatar,
  Badge,
  Button,
  Chip,
  ConfirmDialog,
  EmptyState,
  Field,
  LinkButton,
  Modal,
  VerifiedCheck,
  selectClass,
  textareaClass,
} from "@/components/ui";
import { formatJobPayShort, useSpawn } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { cn, formatCompact, timeAgo } from "@/lib/utils";

export default function ShortlistsClient() {
  const router = useRouter();
  const shortlists = useSpawn((s) => s.shortlists);
  const jobs = useSpawn((s) => s.jobs);
  const studios = useSpawn((s) => s.studios);
  const developers = useSpawn((s) => s.developers);
  const role = useSpawn((s) => s.role);
  const setRole = useSpawn((s) => s.setRole);
  const inviteToJob = useSpawn((s) => s.inviteToJob);
  const addToShortlist = useSpawn((s) => s.addToShortlist);
  const removeFromShortlist = useSpawn((s) => s.removeFromShortlist);
  const moveShortlistEntry = useSpawn((s) => s.moveShortlistEntry);
  const updateCuratorNote = useSpawn((s) => s.updateCuratorNote);
  const setShortlistStatus = useSpawn((s) => s.setShortlistStatus);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);
  const now = useNow();

  const [selectedId, setSelectedId] = useState<string>(shortlists[0]?.id ?? "");
  const [inviteTarget, setInviteTarget] = useState<{ slId: string; devId: string; jobId: string } | null>(null);
  const [editTarget, setEditTarget] = useState<{ slId: string; devId: string } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ slId: string; devId: string; name: string } | null>(null);

  useEffect(() => {
    const apply = () => {
      const sl = new URLSearchParams(window.location.search).get("sl");
      if (sl && useSpawn.getState().shortlists.some((s) => s.id === sl)) setSelectedId(sl);
    };
    if (useSpawn.persist.hasHydrated()) {
      apply();
      return;
    }
    return useSpawn.persist.onFinishHydration(apply);
  }, []);

  const selected = shortlists.find((s) => s.id === selectedId) ?? shortlists[0] ?? null;
  const job = selected ? jobs.find((j) => j.id === selected.jobId) : null;
  const studio = job ? studios.find((s) => s.id === job.studioId) : null;
  const isAdmin = role === "admin";
  const isDeveloper = role === "developer";

  const ranked = selected ? [...selected.entries].sort((a, b) => b.fitScore - a.fitScore) : [];

  function selectShortlist(id: string) {
    setSelectedId(id);
    const url = new URL(window.location.href);
    if (url.searchParams.get("sl") !== id) {
      url.searchParams.set("sl", id);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }

  function openChat(devId: string) {
    const convoId = openDmWithDev(devId);
    router.push(`/messages?c=${convoId}`);
  }

  function confirmRemove() {
    if (!removeTarget) return;
    removeFromShortlist(removeTarget.slId, removeTarget.devId);
    setRemoveTarget(null);
  }

  const emptyDescription = isAdmin
    ? "No candidates yet. Add vetted developers to build this ranking."
    : isDeveloper
      ? "No candidates yet. This shortlist is still being curated."
      : "No candidates yet. Curators add vetted developers to build the ranking.";

  return (
    <AppShell>
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            {isAdmin ? "Curator mode" : isDeveloper ? "Developer view" : "Studio view"}
          </>
        }
        title="Ranked shortlists"
        description="A shortlist of five developers for each open job, with fit scores and curator notes. Invite a candidate or open a chat from here."
        actions={
          isAdmin ? (
            <Button variant="secondary" onClick={() => setRole("studio")}>
              Exit curator mode
            </Button>
          ) : role === "studio" ? (
            <LinkButton href="/jobs/new" variant="primary">
              Post a job
            </LinkButton>
          ) : undefined
        }
      />

      {isAdmin && (
        <div className="mb-6 flex items-start gap-3 rounded-[16px] border border-amber/20 bg-orange-soft px-4 py-3.5">
          <span
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-feature-border bg-feature text-lime"
            aria-hidden="true"
          >
            <Pencil size={13} />
          </span>
          <p className="text-sm leading-relaxed text-ink">
            Curator mode is on. Add developers, move ranks, edit notes and set delivery status on any shortlist.
          </p>
        </div>
      )}

      {!selected ? (
        <EmptyState
          icon={<ListChecks size={18} />}
          title="No shortlists yet"
          description="Post a job and Spawn will build a ranked shortlist of five vetted developers."
          action={
            <LinkButton href="/jobs/new" variant="primary">
              Post a job
            </LinkButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[300px_minmax(0,1fr)] 2xl:grid-cols-[340px_minmax(0,1fr)] 2xl:gap-8">
          {/* Shortlist switcher */}
          <aside className="min-w-0 xl:sticky xl:top-24 xl:self-start">
            <p className="label mb-3">Open jobs ({shortlists.length})</p>
            <p className="mb-2 text-xs text-ink-3 xl:hidden">Swipe sideways to switch jobs.</p>
            <div className="-mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-2 xl:mx-0 xl:flex-col xl:overflow-visible xl:px-0 xl:pb-0">
              {shortlists.map((sl) => {
                const j = jobs.find((x) => x.id === sl.jobId);
                const st = j ? studios.find((x) => x.id === j.studioId) : null;
                const active = sl.id === selected.id;
                return (
                  <button
                    key={sl.id}
                    onClick={() => selectShortlist(sl.id)}
                    className={cn(
                      "w-[270px] min-w-[270px] shrink-0 snap-start rounded-[16px] border p-4 text-left transition-all sm:w-[300px] sm:min-w-[300px] xl:w-full xl:min-w-0 2xl:p-5",
                      active
                        ? "border-ink bg-ink text-inverse"
                        : "border-strong bg-surface hover:border-ink/25 hover:bg-elevated"
                    )}
                    aria-pressed={active}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-xs font-medium",
                          active ? "text-inverse/70" : "text-ink-3"
                        )}
                      >
                        {st?.name ?? "Studio"}
                      </span>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-5",
                          sl.status === "delivered"
                            ? active
                              ? "bg-lime text-onbright"
                              : "bg-emerald/10 text-emerald"
                            : active
                              ? "bg-orange text-onbright"
                              : "bg-amber/10 text-amber"
                        )}
                      >
                        {sl.status === "delivered" ? "Delivered" : "Pending"}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "mt-2.5 block font-display text-[20px] leading-[1.14]",
                        active ? "text-inverse" : "text-ink"
                      )}
                    >
                      {sl.title}
                    </span>
                    <span
                      className={cn(
                        "mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs",
                        active ? "text-inverse/70" : "text-ink-3"
                      )}
                    >
                      <span>{sl.entries.length} ranked</span>
                      <span aria-hidden="true">·</span>
                      <span>{sl.invited.length} invited</span>
                      <span aria-hidden="true">·</span>
                      <span suppressHydrationWarning>{timeAgo(sl.createdAt, now)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Crew sheet */}
          <section className="min-w-0" aria-label={`Shortlist: ${selected.title}`}>
            <div className="overflow-hidden rounded-[22px] border border-strong bg-elevated">
              <div className="border-b border-strong bg-surface/70 px-4 py-5 sm:px-6 2xl:px-8 2xl:py-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge>{job?.role ?? "Role"}</Badge>
                      {job && <Badge>{job.contractType}</Badge>}
                      {job && (
                        <span className="inline-flex items-center rounded-full border border-feature-border bg-feature px-2.5 py-0.5 font-mono text-xs font-medium leading-5 text-lime">
                          {formatJobPayShort(job)}
                        </span>
                      )}
                      <Badge tone={selected.status === "delivered" ? "emerald" : "amber"}>
                        {selected.status === "delivered" ? "Delivered" : "Pending curation"}
                      </Badge>
                    </div>
                    <h2 className="mt-3.5 font-display text-[30px] leading-[1.04] text-ink sm:text-[36px] 2xl:text-[42px]">
                      {selected.title}
                    </h2>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                        <Building2 size={13} aria-hidden="true" /> {studio?.name ?? "Studio"}
                      </span>
                      <span suppressHydrationWarning>Built {timeAgo(selected.createdAt, now)}</span>
                      <span>
                        {selected.entries.length} {selected.entries.length === 1 ? "candidate" : "candidates"}
                      </span>
                      <span>0% hiring fee</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col lg:items-stretch">
                    <LinkButton href="/jobs" variant="secondary" size="sm">
                      <ExternalLink size={14} aria-hidden="true" /> View on job board
                    </LinkButton>
                    {isAdmin && (
                      <>
                        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
                          <UserPlus size={14} aria-hidden="true" /> Add developer
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setShortlistStatus(selected.id, selected.status === "delivered" ? "pending" : "delivered")
                          }
                        >
                          {selected.status === "delivered" ? "Mark pending" : "Mark delivered"}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <ol>
                {ranked.map((entry, i) => {
                  const dev = developers.find((d) => d.id === entry.devId);
                  if (!dev) return null;
                  const invited = selected.invited.includes(dev.id);
                  return (
                    <li
                      key={entry.devId}
                      className="border-b border-subtle px-4 py-5 transition-colors last:border-b-0 hover:bg-canvas/40 sm:px-6 2xl:px-8 2xl:py-6"
                    >
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_176px] lg:gap-6 2xl:grid-cols-[minmax(0,1fr)_196px] 2xl:gap-8">
                        {/* Candidate */}
                        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                          <span
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[22px] leading-none",
                              i === 0
                                ? "border border-feature-border bg-feature text-lime"
                                : "border border-strong bg-canvas text-ink-3"
                            )}
                            aria-label={`Rank ${i + 1}`}
                          >
                            {i + 1}
                          </span>
                          <Avatar name={dev.name} accent={dev.accent} size={52} online={dev.online} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <Link
                                href={`/developers/${dev.username}`}
                                className="break-words font-display text-[25px] leading-none text-ink transition-colors hover:text-cobalt 2xl:text-[27px]"
                              >
                                {dev.name}
                              </Link>
                              {dev.verified && <VerifiedCheck size={15} />}
                              <Badge>{dev.role}</Badge>
                              {invited && <Badge tone="emerald">Invited</Badge>}
                              {!dev.available && <Badge>Booked</Badge>}
                            </div>
                            <p className="mt-1 break-all font-mono text-xs text-ink-3">@{dev.username}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                              <span className="inline-flex items-center gap-1 font-medium text-ink-2">
                                <Star size={13} className="fill-sun text-sun" aria-hidden="true" />
                                {dev.reviews.length > 0 ? dev.rating.toFixed(1) : "New"}
                              </span>
                              <span>{formatCompact(dev.stats.visitsContributed)}+ visits</span>
                              <span>{dev.completedProjects} projects</span>
                              <span className="hidden sm:inline">{dev.location}</span>
                            </div>

                            {!isDeveloper && (
                              <div className="mt-3.5 rounded-[14px] border border-subtle bg-surface px-4 py-3.5">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="label">Curator note</p>
                                  {isAdmin && (
                                    <button
                                      onClick={() => setEditTarget({ slId: selected.id, devId: dev.id })}
                                      className="-my-2 inline-flex items-center gap-1 rounded-full px-2 text-xs font-semibold text-link underline decoration-link/40 underline-offset-2 transition-colors hover:decoration-link"
                                    >
                                      <Pencil size={12} aria-hidden="true" /> Edit
                                    </button>
                                  )}
                                </div>
                                <p className="mt-1.5 text-sm leading-relaxed text-ink-2 2xl:text-[15px]">{entry.note}</p>
                              </div>
                            )}

                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {dev.skills.slice(0, 4).map((s) => (
                                <Chip key={s}>{s}</Chip>
                              ))}
                              {dev.skills.length > 4 && (
                                <span className="px-1 py-0.5 font-mono text-xs text-ink-3">+{dev.skills.length - 4}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Fit score and actions, in a true right-hand column on desktop */}
                        <div className="flex flex-col gap-3 lg:border-l lg:border-subtle lg:pl-5">
                          <div
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3 lg:flex-col lg:items-start lg:gap-1.5",
                              i === 0 ? "border-lime bg-lime" : "border-strong bg-canvas"
                            )}
                          >
                            <span
                              className={cn(
                                "text-[11px] font-bold uppercase tracking-[0.12em]",
                                i === 0 ? "text-onbright/75" : "text-ink-2"
                              )}
                            >
                              {i === 0 ? "Top fit" : "Fit score"}
                            </span>
                            <span
                              className={cn(
                                "font-display text-[30px] leading-none",
                                i === 0 ? "text-onbright" : "text-ink"
                              )}
                            >
                              {entry.fitScore}%
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-col">
                            {!isDeveloper && (
                              <Button
                                variant={i === 0 ? "primary" : "secondary"}
                                size="sm"
                                className="col-span-2 w-full lg:col-span-1"
                                onClick={() => setInviteTarget({ slId: selected.id, devId: dev.id, jobId: selected.jobId })}
                              >
                                <Send size={14} aria-hidden="true" /> {invited ? "Invite again" : "Invite to job"}
                              </Button>
                            )}
                            <Button
                              variant="secondary"
                              size="sm"
                              className="w-full"
                              onClick={() => openChat(dev.id)}
                              aria-label={`Open chat with ${dev.name}`}
                            >
                              <MessageSquare size={14} aria-hidden="true" /> Open chat
                            </Button>
                            <Link
                              href={`/developers/${dev.username}`}
                              className="inline-flex w-full items-center justify-center rounded-full border border-transparent px-2 py-1.5 text-xs font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
                            >
                              View profile
                            </Link>
                          </div>

                          {isAdmin && (
                            <div className="flex items-center justify-between gap-1.5 border-t border-subtle pt-3 lg:justify-start">
                              <button
                                onClick={() => moveShortlistEntry(selected.id, dev.id, -1)}
                                disabled={i === 0}
                                className="inline-flex flex-1 items-center justify-center rounded-full border border-strong bg-elevated p-2 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-30 disabled:hover:border-strong disabled:hover:text-ink-2 lg:flex-none"
                                aria-label={`Move ${dev.name} up`}
                                title="Move up"
                              >
                                <ArrowUp size={16} aria-hidden="true" />
                              </button>
                              <button
                                onClick={() => moveShortlistEntry(selected.id, dev.id, 1)}
                                disabled={i === ranked.length - 1}
                                className="inline-flex flex-1 items-center justify-center rounded-full border border-strong bg-elevated p-2 text-ink-2 transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-30 disabled:hover:border-strong disabled:hover:text-ink-2 lg:flex-none"
                                aria-label={`Move ${dev.name} down`}
                                title="Move down"
                              >
                                <ArrowDown size={16} aria-hidden="true" />
                              </button>
                              <button
                                onClick={() => setRemoveTarget({ slId: selected.id, devId: dev.id, name: dev.name })}
                                className="inline-flex flex-1 items-center justify-center rounded-full border border-strong bg-elevated p-2 text-ink-2 transition-colors hover:border-danger hover:bg-danger/10 hover:text-danger lg:flex-none"
                                aria-label={`Remove ${dev.name} from shortlist`}
                                title="Remove from shortlist"
                              >
                                <Trash2 size={16} aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {selected.entries.length === 0 && (
                <div className="p-4 sm:p-6">
                  <EmptyState
                    icon={<Users size={18} />}
                    title="This shortlist is empty"
                    description={emptyDescription}
                    action={
                      isAdmin ? (
                        <Button variant="primary" onClick={() => setAddOpen(true)}>
                          <Plus size={14} aria-hidden="true" /> Add developer
                        </Button>
                      ) : role === "studio" ? (
                        <LinkButton href="/jobs/new" variant="secondary">
                          Post a job
                        </LinkButton>
                      ) : undefined
                    }
                  />
                </div>
              )}

              <div className="border-t border-subtle bg-surface/70 px-4 py-4 text-xs leading-relaxed text-ink-3 sm:px-6 2xl:px-8 2xl:py-5 2xl:text-[13px]">
                Fit scores combine role match, skill overlap, availability and verified rating. Curator notes explain the
                ranking to the studio.
              </div>
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={removeTarget !== null}
        title={removeTarget ? `Remove ${removeTarget.name} from this shortlist?` : "Remove candidate?"}
        description="Their curator note and rank position will be deleted."
        confirmLabel="Remove"
        onConfirm={confirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />

      {/* Invite modal */}
      <InviteModal
        target={inviteTarget}
        onClose={() => setInviteTarget(null)}
        onSubmit={(t, note) => {
          const convoId = inviteToJob(t.jobId, t.devId, note);
          setInviteTarget(null);
          router.push(`/messages?c=${convoId}`);
        }}
      />

      {/* Curator note modal */}
      <NoteModal
        key={`${editTarget?.slId ?? "none"}:${editTarget?.devId ?? "none"}`}
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={(t, note) => {
          updateCuratorNote(t.slId, t.devId, note);
          setEditTarget(null);
        }}
      />

      {/* Admin add modal */}
      {isAdmin && selected && (
        <AddDeveloperModal
          key={`${selected.id}:${addOpen ? "open" : "closed"}`}
          open={addOpen}
          shortlistTitle={selected.title}
          onClose={() => setAddOpen(false)}
          existingIds={selected.entries.map((e) => e.devId)}
          onAdd={(devId, note) => {
            addToShortlist(selected.id, devId, note);
            setAddOpen(false);
          }}
        />
      )}
    </AppShell>
  );
}

function InviteModal({
  target,
  onClose,
  onSubmit,
}: {
  target: { slId: string; devId: string; jobId: string } | null;
  onClose: () => void;
  onSubmit: (t: { slId: string; devId: string; jobId: string }, note: string) => void;
}) {
  const developers = useSpawn((s) => s.developers);
  const jobs = useSpawn((s) => s.jobs);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dev = target ? developers.find((d) => d.id === target.devId) : null;
  const job = target ? jobs.find((j) => j.id === target.jobId) : null;

  function finishClose() {
    setConfirmDiscard(false);
    onClose();
    setNote("");
    setError("");
  }

  function close() {
    if (note.trim()) {
      setConfirmDiscard(true);
      return;
    }
    finishClose();
  }

  if (!target || !dev || !job) return null;

  function submit() {
    if (!target) return;
    const trimmed = note.trim();
    if (trimmed.length > 400) {
      setError("Keep the note under 400 characters.");
      return;
    }
    onSubmit(target, trimmed);
    setNote("");
    setError("");
  }

  return (
    <>
      <Modal
        open
        onClose={close}
        title="Invite developer to job"
        description={`${dev.name} for ${job.title}`}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit}>
              <Send size={14} aria-hidden="true" /> Send invite
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-[12px] border border-subtle bg-surface p-3">
            <Avatar name={dev.name} accent={dev.accent} size={36} online={dev.online} />
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-ink">{dev.name}</p>
              <p className="flex flex-wrap gap-x-2 font-mono text-xs text-ink-3">
                <span>{dev.role}</span>
                <span>{formatJobPayShort(job)}</span>
              </p>
            </div>
          </div>
          <Field label="Personal note (optional)" htmlFor="invite-note" hint={`${note.trim().length}/400`} error={error}>
            <textarea
              id="invite-note"
              className={textareaClass}
              rows={4}
              maxLength={400}
              placeholder="Why this job fits them, and when you would like to start."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <p className="text-xs leading-relaxed text-ink-3">
            The invite posts a structured card in your DM with {dev.name.split(" ")[0]} and opens that chat.
          </p>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmDiscard}
        title="Discard this draft?"
        description="Your invite note has not been sent and will be lost."
        confirmLabel="Discard draft"
        cancelLabel="Keep editing"
        onConfirm={finishClose}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  );
}

function NoteModal({
  target,
  onClose,
  onSave,
}: {
  target: { slId: string; devId: string } | null;
  onClose: () => void;
  onSave: (t: { slId: string; devId: string }, note: string) => void;
}) {
  const shortlists = useSpawn((s) => s.shortlists);
  const developers = useSpawn((s) => s.developers);
  const entry = target ? shortlists.find((s) => s.id === target.slId)?.entries.find((e) => e.devId === target.devId) : null;
  const dev = target ? developers.find((d) => d.id === target.devId) : null;
  const [note, setNote] = useState(entry?.note ?? "");
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  if (!target || !entry || !dev) return null;

  function finishClose() {
    setConfirmDiscard(false);
    onClose();
  }

  function close() {
    if (note.trim() !== (entry?.note ?? "").trim()) {
      setConfirmDiscard(true);
      return;
    }
    finishClose();
  }

  function save() {
    if (!target) return;
    const trimmed = note.trim();
    if (trimmed.length < 12) {
      setError("Write at least 12 characters.");
      document.getElementById("curator-note")?.focus();
      return;
    }
    onSave(target, trimmed);
  }

  return (
    <>
      <Modal
        open
        onClose={close}
        title={`Curator note: ${dev.name}`}
        description="One or two sentences on why this developer fits the job."
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save}>
              Save note
            </Button>
          </>
        }
      >
        <Field label="Note" htmlFor="curator-note" required error={error}>
          <textarea
            id="curator-note"
            className={textareaClass}
            rows={4}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (error) setError("");
            }}
          />
        </Field>
      </Modal>
      <ConfirmDialog
        open={confirmDiscard}
        title="Discard your changes?"
        description="The curator note has not been saved."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={finishClose}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  );
}

function AddDeveloperModal({
  open,
  shortlistTitle,
  onClose,
  existingIds,
  onAdd,
}: {
  open: boolean;
  shortlistTitle: string;
  onClose: () => void;
  existingIds: string[];
  onAdd: (devId: string, note?: string) => void;
}) {
  const developers = useSpawn((s) => s.developers);
  const [devId, setDevId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const options = developers.filter((d) => !existingIds.includes(d.id));

  if (!open) return null;

  function finishClose() {
    setConfirmDiscard(false);
    onClose();
    setDevId("");
    setNote("");
    setError("");
  }

  function close() {
    if (devId || note.trim()) {
      setConfirmDiscard(true);
      return;
    }
    finishClose();
  }

  function submit() {
    if (!devId) {
      setError("Pick a developer to add.");
      document.getElementById("add-dev")?.focus();
      return;
    }
    if (note.trim().length > 0 && note.trim().length < 12) {
      setError("A custom note needs at least 12 characters, or leave it empty for an auto note.");
      document.getElementById("add-note")?.focus();
      return;
    }
    onAdd(devId, note.trim() || undefined);
    setDevId("");
    setNote("");
    setError("");
  }

  return (
    <>
      <Modal
        open
        onClose={close}
        title="Add developer to shortlist"
        description={`Curating "${shortlistTitle}". Candidates are ranked by fit score.`}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit}>
              <Plus size={14} aria-hidden="true" /> Add to shortlist
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Developer" htmlFor="add-dev" required error={error}>
            <select
              id="add-dev"
              className={selectClass}
              value={devId}
              onChange={(e) => {
                setDevId(e.target.value);
                setError("");
              }}
            >
              <option value="">Select a vetted developer…</option>
              {options.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} (@{d.username}), {d.role}
                </option>
              ))}
            </select>
          </Field>
          {devId && (
            <div className="flex items-center gap-3 rounded-[12px] border border-subtle bg-surface p-3">
              {(() => {
                const d = developers.find((x) => x.id === devId)!;
                return (
                  <>
                    <Avatar name={d.name} accent={d.accent} size={36} online={d.online} />
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-ink">{d.name}</p>
                      <p className="flex flex-wrap gap-x-2 font-mono text-xs text-ink-3">
                        <span>{d.role}</span>
                        <span>{d.reviews.length > 0 ? `${d.rating.toFixed(1)} rating` : "New developer"}</span>
                        <span>{formatCompact(d.stats.visitsContributed)}+ visits</span>
                      </p>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
          <Field label="Curator note (optional)" htmlFor="add-note" hint="Leave empty for an auto-generated note">
            <textarea
              id="add-note"
              className={textareaClass}
              rows={3}
              placeholder="Why should this developer be on the list?"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError("");
              }}
            />
          </Field>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirmDiscard}
        title="Discard this draft?"
        description="This candidate has not been added to the shortlist."
        confirmLabel="Discard draft"
        cancelLabel="Keep editing"
        onConfirm={finishClose}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  );
}
