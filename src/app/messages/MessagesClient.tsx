"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowLeft,
  AtSign,
  Briefcase,
  Check,
  Code2,
  FileText,
  Handshake,
  Hash,
  Info,
  MessageSquare,
  PanelRight,
  Paperclip,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Star,
  UserPlus,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Avatar,
  Badge,
  Button,
  Chip,
  ConfirmDialog,
  Field,
  LinkButton,
  Modal,
  VerifiedCheck,
  inputClass,
  selectClass,
  textareaClass,
  useDialog,
} from "@/components/ui";
import { CONTRACTS } from "@/lib/constants";
import { formatJobPayShort, myName, useSpawn } from "@/lib/store";
import type { ContractType, Conversation, Developer, Job, Message, Offer } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn, formatCompact, formatTime, timeAgo } from "@/lib/utils";

type MobileView = "list" | "chat";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/zip",
  "application/x-zip-compressed",
]);

/** Only DMs and the hiring room carry hiring actions and job context. */
function isHiringConvo(convo: Conversation | null): boolean {
  return !!convo && (convo.kind === "dm" || convo.id === "room-northstar");
}

function linkedJobFor(convo: Conversation | null, jobs: Job[]): Job | null {
  if (!convo || !isHiringConvo(convo)) return null;
  const offerJobId = [...convo.messages].reverse().find((m) => m.offer?.jobId)?.offer?.jobId;
  if (offerJobId) return jobs.find((j) => j.id === offerJobId) ?? null;
  const invited = [...convo.messages].reverse().find((m) => m.kind === "system" && m.body.startsWith("Invitation"));
  if (invited) return jobs.find((j) => invited.body.includes(j.title)) ?? null;
  if (convo.id === "room-northstar") return jobs.find((j) => j.id === "job-1") ?? jobs[0] ?? null;
  return null;
}

export default function MessagesClient() {
  const conversations = useSpawn((s) => s.conversations);
  const activeId = useSpawn((s) => s.activeConversationId);
  const setActiveConversation = useSpawn((s) => s.setActiveConversation);
  const sendMessage = useSpawn((s) => s.sendMessage);
  const toggleReaction = useSpawn((s) => s.toggleReaction);
  const togglePinMessage = useSpawn((s) => s.togglePinMessage);
  const respondToOffer = useSpawn((s) => s.respondToOffer);
  const createOffer = useSpawn((s) => s.createOffer);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);
  const toast = useSpawn((s) => s.toast);
  const role = useSpawn((s) => s.role);
  const developers = useSpawn((s) => s.developers);
  const studios = useSpawn((s) => s.studios);
  const jobs = useSpawn((s) => s.jobs);
  const savedDevs = useSpawn((s) => s.savedDevs);
  const hired = useSpawn((s) => s.hired);
  const toggleSavedDev = useSpawn((s) => s.toggleSavedDev);
  const markHired = useSpawn((s) => s.markHired);
  const now = useNow(60_000);
  const currentName = myName(role);

  const [query, setQuery] = useState("");
  const [mobileView, setMobileView] = useState<MobileView>("list");
  const [isDesktop, setIsDesktop] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [codeMode, setCodeMode] = useState(false);
  const [codeLang, setCodeLang] = useState("luau");
  const [replyTo, setReplyTo] = useState<Message["replyTo"] | null>(null);
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadQuery, setThreadQuery] = useState("");
  const [pinsExpanded, setPinsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Open a conversation from ?c= after persisted data loads, so the URL link
  // does not mark seed state as active before rehydration.
  useEffect(() => {
    const apply = () => {
      const c = new URLSearchParams(window.location.search).get("c");
      if (!c) return;
      const exists = useSpawn.getState().conversations.some((x) => x.id === c);
      if (exists) {
        setActiveConversation(c);
        setMobileView("chat");
      }
    };
    if (useSpawn.persist.hasHydrated()) {
      apply();
      return;
    }
    return useSpawn.persist.onFinishHydration(apply);
  }, [setActiveConversation]);

  // The context panel is a docked side pane on desktop and a dialog on smaller screens.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const sync = () => {
      setIsDesktop(mq.matches);
      setContextOpen(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const active = conversations.find((c) => c.id === activeId) ?? conversations[0] ?? null;
  const activeDev = active?.devId ? developers.find((d) => d.id === active.devId) ?? null : null;
  const activeStudio =
    active && !active.devId
      ? studios.find((s) => active.name.toLowerCase().includes(s.name.toLowerCase().split(" ")[0]!.toLowerCase())) ?? null
      : null;
  const hiring = isHiringConvo(active);
  const linkedJob = linkedJobFor(active, jobs);

  useEffect(() => {
    if (active) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }
  }, [activeId, active?.messages.length, active]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      if (c.name.toLowerCase().includes(q) || (c.topic ?? "").toLowerCase().includes(q)) return true;
      return c.messages.some((m) => m.body.toLowerCase().includes(q));
    });
  }, [conversations, query]);

  const rooms = filtered.filter((c) => c.kind === "room");
  const dms = filtered.filter((c) => c.kind === "dm");
  const totalUnread = conversations.reduce((n, c) => n + c.unread, 0);

  function selectConversation(id: string) {
    setActiveConversation(id);
    setMobileView("chat");
    setDraft("");
    setCodeMode(false);
    setReplyTo(null);
    setThreadSearchOpen(false);
    setThreadQuery("");
    setPinsExpanded(false);
    const url = new URL(window.location.href);
    if (url.searchParams.get("c") !== id) {
      url.searchParams.set("c", id);
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }

  function messageDevFromContext(dev: Developer) {
    const id = openDmWithDev(dev.id);
    selectConversation(id);
    if (window.innerWidth < 1024) setMobileView("chat");
  }

  function submitDraft() {
    if (!active) return;
    const text = draft.trim();
    if (!text) return;
    if (codeMode) {
      sendMessage(active.id, {
        body: "Shared a code snippet",
        kind: "code",
        code: draft.replace(/\s+$/, ""),
        codeLang,
        replyTo: replyTo ?? undefined,
      });
    } else {
      sendMessage(active.id, { body: text, kind: "text", replyTo: replyTo ?? undefined });
    }
    setDraft("");
    setReplyTo(null);
  }

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    if (!active) return;
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_UPLOAD_TYPES.has(file.type) || file.size > MAX_UPLOAD_BYTES) {
      toast("File not accepted", "Use an image, PDF, TXT or ZIP up to 5 MB.", "danger");
      return;
    }
    const isImage = file.type.startsWith("image/");
    // Object URLs stay in memory only; data URLs are never written to the persisted store.
    const cover = isImage ? URL.createObjectURL(file) : "";
    const sizeLabel = file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    sendMessage(active.id, {
      body: `Shared a file: ${file.name}`,
      kind: "attachment",
      attachment: { name: file.name, meta: `${sizeLabel}, ${file.type || "file"}`, kind: isImage ? "image" : "file", cover },
    });
  }

  return (
    <AppShell flush>
      <div className="flex h-full min-h-0 bg-canvas">
        {/* Left pane */}
        <aside
          className={cn(
            "h-full w-full shrink-0 flex-col border-r border-strong bg-surface md:flex md:w-[268px] 2xl:w-[320px]",
            mobileView === "chat" ? "hidden" : "flex"
          )}
        >
          <div className="border-b border-strong p-3.5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h1 className="font-display text-[30px] leading-none text-ink">Messages</h1>
              {totalUnread > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cobalt px-2.5 py-1 font-mono text-xs font-semibold leading-none text-inverse">
                  {totalUnread} new
                  <span className="sr-only"> unread messages</span>
                </span>
              )}
            </div>
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className={cn(inputClass, "rounded-full py-1.5! pl-10! pr-10!")}
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-full p-2 text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                  aria-label="Clear search"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain p-2.5">
            <p className="label px-2 pb-1.5 pt-1">Rooms</p>
            <ul className="space-y-0.5">
              {rooms.map((c) => (
                <ConversationRow key={c.id} convo={c} active={active?.id === c.id} onSelect={() => selectConversation(c.id)} />
              ))}
              {rooms.length === 0 && <li className="px-2 py-1.5 text-xs text-ink-3">No rooms match.</li>}
            </ul>

            <p className="label mt-4 px-2 pb-1.5">Direct messages</p>
            <ul className="space-y-0.5">
              {dms.map((c) => {
                const d = c.devId ? developers.find((x) => x.id === c.devId) : null;
                return (
                  <ConversationRow key={c.id} convo={c} dev={d ?? undefined} active={active?.id === c.id} onSelect={() => selectConversation(c.id)} />
                );
              })}
              {dms.length === 0 && <li className="px-2 py-1.5 text-xs text-ink-3">No conversations match.</li>}
            </ul>
          </div>

          <div className="border-t border-strong p-2.5">
            <Link
              href="/developers"
              className="-mx-0 flex items-center gap-2 rounded-full border border-strong bg-elevated px-4 py-2 text-xs font-semibold text-ink-2 transition-colors hover:border-ink/40 hover:text-ink"
            >
              <UserPlus size={14} aria-hidden="true" /> Start a new conversation
            </Link>
          </div>
        </aside>

        {/* Center pane */}
        <section className={cn("h-full min-w-0 flex-1 flex-col md:flex", mobileView === "chat" ? "flex" : "hidden")}>
          {active ? (
            <>
              {/* Header */}
              <header className="flex min-h-[60px] shrink-0 items-center justify-between gap-2 border-b border-strong bg-canvas px-2 py-1.5 sm:px-4 2xl:px-6">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    className="inline-flex items-center justify-center rounded-full p-2 text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink md:hidden"
                    onClick={() => setMobileView("list")}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                  </button>
                  {active.kind === "room" ? (
                    <Hash size={16} className="shrink-0 text-ink-3" aria-hidden="true" />
                  ) : activeDev ? (
                    <Avatar name={activeDev.name} accent={activeDev.accent} size={24} online={activeDev.online} />
                  ) : (
                    <Briefcase size={16} className="shrink-0 text-ink-3" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h1
                        className="truncate font-display text-[19px] leading-none text-ink md:hidden"
                        title={active.name}
                      >
                        {active.name}
                      </h1>
                      <p
                        className="hidden truncate font-display text-[19px] leading-none text-ink md:block"
                        title={active.name}
                      >
                        {active.name}
                      </p>
                      {activeDev && activeDev.verified && <VerifiedCheck size={13} />}
                    </div>
                    <p className="truncate text-xs text-ink-3" title={active.topic}>
                      {active.kind === "room"
                        ? active.topic
                        : activeDev
                          ? `${activeDev.role}, ${activeDev.available ? "Available" : "Booked"}, replies in ~${activeDev.stats.responseHours}h`
                          : activeStudio
                            ? `${activeStudio.name}, verified studio`
                            : "Direct message"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {activeDev && (
                    <span className="hidden xl:inline-flex">
                      <Badge tone="neutral">{activeDev.role}</Badge>
                    </span>
                  )}
                  {active.kind === "room" && (
                    <span className="hidden lg:inline-flex">
                      <Badge tone="neutral">{hiring ? "Hiring room" : "Community room"}</Badge>
                    </span>
                  )}
                  {hiring && role !== "developer" && (
                    <Button variant="secondary" size="sm" onClick={() => setOfferOpen(true)}>
                      <Handshake size={14} aria-hidden="true" /> <span className="hidden sm:inline">Create offer</span>
                    </Button>
                  )}
                  {hiring && (
                    <span className="hidden xl:inline-flex">
                      <LinkButton href={linkedJob ? `/jobs?job=${linkedJob.id}` : "/jobs"} variant="ghost" size="sm">
                        <Briefcase size={14} aria-hidden="true" /> View job
                      </LinkButton>
                    </span>
                  )}
                  <button
                    onClick={() => {
                      setThreadSearchOpen((v) => !v);
                      setThreadQuery("");
                    }}
                    className={cn(
                      "inline-flex items-center justify-center rounded-full p-2 transition-colors",
                      threadSearchOpen ? "border border-ink bg-ink text-inverse" : "text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
                    )}
                    aria-label="Search messages in this thread"
                    aria-pressed={threadSearchOpen}
                    title="Search thread"
                  >
                    <Search size={16} aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => setContextOpen((v) => !v)}
                    className={cn(
                      "inline-flex items-center justify-center rounded-full p-2 transition-colors",
                      contextOpen ? "border border-feature-border bg-feature text-lime" : "text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
                    )}
                    aria-label="Toggle context panel"
                    aria-pressed={contextOpen}
                    title="Toggle context panel"
                  >
                    <PanelRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* In-thread search bar */}
              {threadSearchOpen && (
                <div className="flex items-center gap-2 border-b border-subtle bg-surface px-3 py-2 sm:px-6">
                  <Search size={14} className="shrink-0 text-ink-3" aria-hidden="true" />
                  <input
                    type="text"
                    value={threadQuery}
                    onChange={(e) => setThreadQuery(e.target.value)}
                    placeholder={`Search messages in ${active.kind === "room" ? "#" + active.name : active.name}…`}
                    aria-label="Search messages in thread"
                    autoFocus
                    className="w-full bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
                  />
                  {threadQuery && (
                    <button
                      type="button"
                      onClick={() => setThreadQuery("")}
                      className="text-xs font-medium text-ink-3 hover:text-ink"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setThreadSearchOpen(false);
                      setThreadQuery("");
                    }}
                    aria-label="Close thread search"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Pinned messages banner */}
              {active.messages.some((m) => m.pinned) && (
                <div className="border-b border-subtle bg-elevated px-3 py-2 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setPinsExpanded((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 text-xs font-medium text-ink-2 hover:text-ink"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Pin size={13} className="text-cobalt" aria-hidden="true" />
                      {active.messages.filter((m) => m.pinned).length} pinned{" "}
                      {active.messages.filter((m) => m.pinned).length === 1 ? "message" : "messages"}
                    </span>
                    <span className="text-ink-3">{pinsExpanded ? "Hide" : "Show"}</span>
                  </button>
                  {pinsExpanded && (
                    <ul className="mt-2 space-y-1.5 border-t border-subtle pt-2">
                      {active.messages
                        .filter((m) => m.pinned)
                        .map((pm) => (
                          <li key={pm.id} className="flex items-start justify-between gap-2 rounded-[10px] bg-surface px-3 py-2 text-xs">
                            <span className="min-w-0 flex-1 text-ink-2">
                              <strong className="font-semibold text-ink">{pm.authorName}:</strong>{" "}
                              <span className="line-clamp-2">{pm.body || pm.offer?.title || "Attachment"}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => togglePinMessage(active.id, pm.id)}
                              className="shrink-0 text-[11px] font-medium text-ink-3 hover:text-ink"
                            >
                              Unpin
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Messages */}
              <div
                ref={scrollRef}
                tabIndex={0}
                role="log"
                aria-label="Message history"
                aria-live="polite"
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-canvas px-3 py-5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] sm:px-6 2xl:px-10"
              >
                {active.messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-strong bg-elevated text-ink-2">
                      <MessageSquare size={16} aria-hidden="true" />
                    </span>
                    <p className="mt-4 font-display text-[26px] leading-tight text-ink">Start the conversation with {active.name}</p>
                    <p className="mt-1 max-w-xs text-sm text-ink-2">
                      Say hello, ask about availability, or send an offer card. Messages stay in this workspace.
                    </p>
                  </div>
                ) : (
                  <ul className="mx-auto flex max-w-3xl flex-col gap-0.5 2xl:max-w-4xl 3xl:max-w-5xl">
                    {active.messages
                      .filter((m) => {
                        const q = threadQuery.trim().toLowerCase();
                        if (!q) return true;
                        return `${m.body} ${m.authorName} ${m.offer?.title ?? ""}`.toLowerCase().includes(q);
                      })
                      .map((m, i, arr) => (
                      <MessageRow
                        key={m.id}
                        msg={m}
                        prev={i > 0 ? arr[i - 1]! : undefined}
                        convo={active}
                        developers={developers}
                        currentName={currentName}
                        now={now}
                        onOffer={(decision) => respondToOffer(active.id, m.id, decision)}
                        onReact={(emoji) => toggleReaction(active.id, m.id, emoji)}
                        onPin={() => togglePinMessage(active.id, m.id)}
                        onReply={() =>
                          setReplyTo({
                            id: m.id,
                            authorName: m.authorName === "You" ? currentName : m.authorName,
                            body: (m.body || m.offer?.title || "Message").slice(0, 120),
                          })
                        }
                      />
                    ))}
                  </ul>
                )}
              </div>

              {/* Composer */}
              <div className="shrink-0 border-t border-strong bg-surface px-3 py-3 sm:px-5">
                <div className="mx-auto max-w-3xl 2xl:max-w-4xl 3xl:max-w-5xl">
                  {replyTo && (
                    <div className="mb-1.5 flex items-center justify-between gap-2 rounded-[10px] border border-subtle bg-elevated px-3 py-1.5 text-xs">
                      <span className="min-w-0 truncate text-ink-2">
                        <Reply size={12} className="mr-1.5 inline text-cobalt" aria-hidden="true" />
                        Replying to <strong className="font-semibold text-ink">{replyTo.authorName}</strong>: {replyTo.body}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReplyTo(null)}
                        aria-label="Cancel reply"
                        className="shrink-0 text-ink-3 hover:text-ink"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {codeMode && (
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
                        <Code2 size={14} className="text-ink-2" aria-hidden="true" /> Code snippet mode
                      </p>
                      <select
                        value={codeLang}
                        onChange={(e) => setCodeLang(e.target.value)}
                        aria-label="Code language"
                        className={cn(selectClass, "w-auto py-1.5! font-mono text-xs")}
                      >
                        <option value="luau">luau</option>
                        <option value="lua">lua</option>
                        <option value="json">json</option>
                        <option value="ts">typescript</option>
                        <option value="bash">bash</option>
                      </select>
                    </div>
                  )}
                  <div className={cn("rounded-[14px] border bg-elevated transition-colors", codeMode ? "border-cobalt shadow-[0_0_0_3px_var(--color-cobalt-soft)]" : "border-strong focus-within:border-ink/40")}>
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          submitDraft();
                        }
                      }}
                      rows={codeMode ? 4 : 1}
                      placeholder={codeMode ? "Paste or write your Luau snippet…" : `Message ${active.kind === "room" ? "#" + active.name : active.name}`}
                      aria-label="Message composer"
                      className={cn(
                        "block max-h-40 w-full resize-none rounded-t-[14px] bg-transparent px-3.5 py-2.5 text-control text-ink placeholder:text-ink-3 sm:text-sm",
                        codeMode ? "font-mono leading-relaxed" : "min-h-[44px]"
                      )}
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-subtle px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <input ref={fileRef} type="file" className="hidden" onChange={onPickFile} aria-label="Attach file" />
                        <button
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex items-center justify-center rounded-full p-2 text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                          title="Attach file or image"
                          aria-label="Attach file or image"
                        >
                          <Paperclip size={16} aria-hidden="true" />
                        </button>
                        <button
                          onClick={() => setCodeMode((v) => !v)}
                          className={cn(
                            "inline-flex items-center justify-center rounded-full p-2 transition-colors",
                            codeMode ? "bg-feature text-lime" : "text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
                          )}
                          title="Code block"
                          aria-label="Toggle code block"
                          aria-pressed={codeMode}
                        >
                          <Code2 size={16} aria-hidden="true" />
                        </button>
                        <span className="ml-1.5 hidden text-xs text-ink-3 sm:inline">Enter to send. Shift+Enter for a new line.</span>
                      </div>
                      <Button variant="primary" size="sm" onClick={submitDraft} disabled={!draft.trim()}>
                        <Send size={14} aria-hidden="true" /> Send
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-ink-3">Pick a conversation to start.</div>
          )}
        </section>

        {/* Desktop context pane */}
        {isDesktop && contextOpen && active && (
          <aside className="flex h-full w-[300px] shrink-0 flex-col overflow-y-auto overscroll-contain border-l border-strong bg-surface 2xl:w-[360px]">
            <ContextPanel
              convo={active}
              dev={activeDev}
              studio={activeStudio}
              jobs={jobs}
              saved={activeDev ? savedDevs.includes(activeDev.id) : false}
              isHired={activeDev ? hired.includes(activeDev.id) : false}
              now={now}
              onToggleSaved={() => activeDev && toggleSavedDev(activeDev.id)}
              onMarkHired={() => activeDev && markHired(activeDev.id)}
              onClose={() => setContextOpen(false)}
            />
            {activeDev && (
              <div className="mt-auto border-t border-strong p-3.5">
                <p className="label">Quick switch</p>
                <ul className="mt-2 space-y-0.5">
                  {dms
                    .filter((c) => c.devId && c.devId !== activeDev.id)
                    .slice(0, 3)
                    .map((c) => {
                      const d = developers.find((x) => x.id === c.devId);
                      return (
                        <li key={c.id}>
                          <button
                            onClick={() => messageDevFromContext(d ?? activeDev)}
                            className="flex w-full items-center gap-2 rounded-full px-2.5 py-1.5 text-left text-xs font-medium text-ink-2 transition-colors hover:bg-ink/[0.06] hover:text-ink"
                          >
                            <Avatar name={c.name} accent={d?.accent} size={24} />
                            <span className="truncate">{c.name}</span>
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </aside>
        )}

        {/* Mobile context dialog */}
        {!isDesktop && contextOpen && active && (
          <MobileContextOverlay onClose={() => setContextOpen(false)}>
            <ContextPanel
              convo={active}
              dev={activeDev}
              studio={activeStudio}
              jobs={jobs}
              saved={activeDev ? savedDevs.includes(activeDev.id) : false}
              isHired={activeDev ? hired.includes(activeDev.id) : false}
              now={now}
              onToggleSaved={() => activeDev && toggleSavedDev(activeDev.id)}
              onMarkHired={() => activeDev && markHired(activeDev.id)}
              onClose={() => setContextOpen(false)}
              onMessageDev={activeDev ? () => messageDevFromContext(activeDev) : undefined}
            />
          </MobileContextOverlay>
        )}
      </div>

      <OfferModal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        convo={active}
        onSubmit={(input) => {
          if (!active) return;
          createOffer(active.id, input);
          setOfferOpen(false);
        }}
      />
    </AppShell>
  );
}

function MobileContextOverlay({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const panelRef = useDialog(true, onClose);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end xl:hidden" data-dialog-portal>
      <div className="fade-in absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Conversation context"
        tabIndex={-1}
        className="pop-in relative flex h-full w-[336px] max-w-[88vw] flex-col overflow-y-auto overscroll-contain border-l border-strong bg-elevated"
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------ Conversation ------------------------------ */

function ConversationRow({
  convo,
  dev,
  active,
  onSelect,
}: {
  convo: Conversation;
  dev?: Developer;
  active: boolean;
  onSelect: () => void;
}) {
  const last = convo.messages[convo.messages.length - 1];
  const preview = last
    ? last.kind === "offer"
      ? `Offer: ${last.offer?.title ?? ""}`
      : last.kind === "attachment"
        ? `File: ${last.attachment?.name ?? ""}`
        : last.kind === "code"
          ? "Shared a code snippet"
          : last.body
    : "No messages yet";
  const studio = !dev && convo.kind === "dm";
  return (
    <li>
      <button
        onClick={onSelect}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left transition-colors",
          active ? "bg-ink text-inverse" : "hover:bg-canvas"
        )}
        aria-current={active ? "true" : undefined}
      >
        {convo.kind === "room" ? (
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
              active ? "border-strong bg-elevated text-cobalt" : "border-strong bg-elevated text-ink-3"
            )}
          >
            <Hash size={15} aria-hidden="true" />
          </span>
        ) : dev ? (
          <Avatar name={dev.name} accent={dev.accent} size={36} online={dev.online} />
        ) : (
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
              active ? "border-strong bg-elevated text-cobalt" : "border-strong bg-elevated text-ink-3"
            )}
          >
            <Briefcase size={15} aria-hidden="true" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span
              className={cn(
                "line-clamp-2 text-sm leading-snug",
                active ? "font-semibold text-inverse" : convo.unread > 0 ? "font-semibold text-ink" : "font-medium text-ink-2"
              )}
              title={convo.name}
            >
              {convo.name}
            </span>
            {convo.unread > 0 && (
              <span
                className={cn(
                  "inline-flex min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-xs font-semibold leading-none",
                  active ? "bg-lime text-onbright" : "bg-cobalt text-inverse"
                )}
              >
                {convo.unread}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </span>
          <span className={cn("mt-1 block truncate text-xs", active ? "text-inverse/70" : "text-ink-3")}>
            {studio ? "Studio: " : ""}
            {preview}
          </span>
        </span>
      </button>
    </li>
  );
}

/* -------------------------------- Messages -------------------------------- */

function MessageRow({
  msg,
  prev,
  convo,
  developers,
  currentName,
  now,
  onOffer,
  onReact,
  onPin,
  onReply,
}: {
  msg: Message;
  prev?: Message;
  convo: Conversation;
  developers: Developer[];
  currentName: string;
  now: number;
  onOffer: (decision: "accepted" | "declined") => void;
  onReact: (emoji: string) => void;
  onPin: () => void;
  onReply: () => void;
}) {
  if (msg.kind === "system") {
    return (
      <li className="my-2.5 flex justify-center">
        <div className="flex max-w-[92%] items-start gap-2.5 rounded-[12px] border border-strong bg-surface px-3.5 py-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cobalt-soft text-cobalt">
            <Info size={12} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">{msg.body}</p>
            <p className="mt-1 font-mono text-xs text-ink-3">
              <span suppressHydrationWarning>{timeAgo(msg.ts, now)}, {formatTime(msg.ts)}</span>
            </p>
          </div>
        </div>
      </li>
    );
  }

  const mine = msg.authorKind === "me";
  const authorDev = developers.find((d) => d.id === msg.authorId || d.name === msg.authorName);
  const grouped =
    !!prev &&
    prev.kind !== "system" &&
    prev.authorName === msg.authorName &&
    prev.authorKind === msg.authorKind &&
    msg.ts - prev.ts < 5 * 60_000;
  const accent = authorDev?.accent ?? (msg.authorKind === "studio" ? "#bf4123" : undefined);
  const name = mine ? (msg.authorName === "You" ? currentName : msg.authorName) : msg.authorName;
  const senderName = mine ? name : msg.authorName;
  const canRespondOffer = msg.offer ? msg.offer.status === "pending" && senderName !== currentName : false;

  return (
    <li className={cn("group/msg flex gap-2.5", mine ? "flex-row-reverse" : "flex-row", grouped ? "mt-0.5" : "mt-3")}>
      <div className="w-8 shrink-0">
        {!grouped && (
          <Avatar name={msg.authorName} accent={accent} size={32} shape={msg.authorKind === "studio" ? "square" : "circle"} />
        )}
      </div>
      <div className={cn("flex min-w-0 max-w-[86%] flex-col", mine ? "items-end" : "items-start")}>
        {!grouped && (
          <div className={cn("mb-1 flex flex-wrap items-center gap-1.5 text-xs", mine && "flex-row-reverse")}>
            <span className="font-semibold text-ink">{name}</span>
            {authorDev?.verified && !mine && <VerifiedCheck size={12} />}
            {msg.authorKind === "studio" && <Badge>Studio</Badge>}
            {authorDev && !mine && <span className="font-mono text-xs text-ink-3">{authorDev.role}</span>}
            {mine && <Badge>You</Badge>}
            <span className="font-mono text-xs text-ink-3" suppressHydrationWarning>{formatTime(msg.ts)}</span>
          </div>
        )}

        {msg.replyTo && (
          <div className={cn("mb-1 max-w-full truncate rounded-lg border-l-2 border-cobalt bg-surface px-2.5 py-1 text-[11px] text-ink-3", mine && "text-right")}>
            <span className="font-semibold text-ink-2">{msg.replyTo.authorName}:</span> {msg.replyTo.body}
          </div>
        )}

        {msg.kind === "offer" && msg.offer ? (
          <OfferCard
            offer={msg.offer}
            canRespond={canRespondOffer}
            waitingFor={
              senderName === currentName
                ? convo.kind === "dm"
                  ? convo.name
                  : "the other party"
                : senderName
            }
            onDecision={onOffer}
          />
        ) : msg.kind === "code" && msg.code ? (
          <CodeCard code={msg.code} lang={msg.codeLang ?? "luau"} />
        ) : (
          <>
            {msg.kind === "attachment" && msg.attachment && <AttachmentCard attachment={msg.attachment} />}
            {msg.body && !(msg.kind === "attachment" && msg.body.startsWith("Shared a file:")) && (
              <div
                className={cn(
                  "rounded-[16px] border px-3.5 py-2.5 text-sm leading-relaxed",
                  mine
                    ? "rounded-br-[4px] border-ink bg-ink text-inverse"
                    : "rounded-bl-[4px] border-strong bg-elevated text-ink"
                )}
              >
                {renderRichText(msg.body, mine)}
              </div>
            )}
            {msg.kind === "attachment" && msg.body.startsWith("Shared a file:") && (
              <p className="mt-1 font-mono text-xs text-ink-3">{msg.body.replace("Shared a file: ", "")}</p>
            )}
          </>
        )}

        {/* Reactions & quick actions */}
        <div className={cn("mt-1 flex flex-wrap items-center gap-1", mine && "justify-end")}>
          {msg.reactions &&
            Object.entries(msg.reactions).map(([emoji, users]) => {
              const reacted = users.includes(currentName);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReact(emoji)}
                  aria-pressed={reacted}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
                    reacted
                      ? "border-cobalt bg-cobalt/10 text-ink"
                      : "border-subtle bg-surface text-ink-2 hover:border-strong"
                  )}
                >
                  <span>{emoji}</span>
                  <span className="font-mono text-[10px]">{users.length}</span>
                </button>
              );
            })}

          <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100">
            {["👍", "🔥", "❤️", "✅"].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact(emoji)}
                aria-label={`React with ${emoji}`}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] hover:bg-ink/[0.06]"
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              onClick={onReply}
              aria-label="Reply to message"
              title="Reply"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-3 hover:bg-ink/[0.06] hover:text-ink"
            >
              <Reply size={12} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onPin}
              aria-label={msg.pinned ? "Unpin message" : "Pin message"}
              title={msg.pinned ? "Unpin" : "Pin"}
              className={cn(
                "inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-ink/[0.06]",
                msg.pinned ? "text-cobalt" : "text-ink-3 hover:text-ink"
              )}
            >
              <Pin size={12} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

function renderRichText(text: string, onInk = false): React.ReactNode {
  const blocks = text.split(/```(?:\w+)?\n?([\s\S]*?)```/g);
  if (blocks.length > 1) {
    const out: React.ReactNode[] = [];
    for (let i = 0; i < blocks.length; i++) {
      const part = blocks[i]!;
      if (!part) continue;
      if (i % 2 === 1) {
        out.push(
          <pre key={i} className="my-1.5 overflow-x-auto rounded-[10px] border border-strong bg-canvas p-3 font-mono text-xs leading-relaxed text-ink">
            {part.replace(/\n$/, "")}
          </pre>
        );
      } else {
        out.push(<span key={i}>{renderInline(part, onInk)}</span>);
      }
    }
    return out;
  }
  return renderInline(text, onInk);
}

function renderInline(text: string, onInk = false): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|https?:\/\/\S+)/g);
  return parts.map((p, i) => {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 2) {
      return (
        <code key={i} className="rounded border border-subtle bg-elevated px-1 py-0.5 font-mono text-xs text-ink">
          {p.slice(1, -1)}
        </code>
      );
    }
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      return (
        <strong key={i} className={cn("font-semibold", onInk ? "text-inverse" : "text-ink")}>
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//.test(p)) {
      return (
        <a
          key={i}
          href={p}
          target="_blank"
          rel="noreferrer"
          className={
            onInk
              ? "break-words text-inverse underline decoration-inverse/60 underline-offset-2"
              : "break-words text-link underline underline-offset-2 visited:text-link-visited"
          }
        >
          {p}
        </a>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

function CodeCard({ code, lang }: { code: string; lang: string }) {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-[16px] border border-feature-border bg-feature">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3.5 py-2">
        <span className="flex items-center gap-1.5 font-mono text-xs font-semibold text-lime">
          <Code2 size={14} aria-hidden="true" /> {lang}
        </span>
        <span className="font-mono text-xs text-ondark-3">{code.split("\n").length} lines</span>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-ondark">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function AttachmentCard({ attachment }: { attachment: NonNullable<Message["attachment"]> }) {
  const cover = attachment.cover ?? "";
  const hasPreview =
    attachment.kind === "image" && (cover.startsWith("/") || cover.startsWith("blob:") || cover.startsWith("data:"));
  return (
    <div className="w-full max-w-[340px] overflow-hidden rounded-[16px] border border-strong bg-elevated">
      {hasPreview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt={attachment.name} className="max-h-60 w-full border-b border-subtle object-cover" />
      ) : null}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        {!hasPreview && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cobalt-soft text-cobalt">
            <FileText size={17} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink" title={attachment.name}>
            {attachment.name}
          </p>
          <p className="mt-0.5 font-mono text-xs text-ink-3">{attachment.meta}</p>
        </div>
        <Badge>Attachment</Badge>
      </div>
    </div>
  );
}

function OfferCard({
  offer,
  canRespond,
  waitingFor,
  onDecision,
}: {
  offer: Offer;
  canRespond: boolean;
  waitingFor: string;
  onDecision: (decision: "accepted" | "declined") => void;
}) {
  const pending = offer.status === "pending";
  return (
    <div
      className={cn(
        "w-full max-w-[420px] overflow-hidden rounded-[18px] border border-strong bg-elevated",
        !pending && "opacity-95"
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-feature-border bg-feature px-4 py-2.5 text-ondark">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-lime">
          <Handshake size={14} aria-hidden="true" /> Offer card
        </span>
        {pending ? (
          <span className="rounded-full bg-lime px-2 py-0.5 font-mono text-xs font-semibold leading-5 text-onbright">
            Awaiting response
          </span>
        ) : offer.status === "accepted" ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald px-2 py-0.5 font-mono text-xs font-semibold leading-5 text-inverse">
            <Check size={12} aria-hidden="true" /> Accepted
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-orange px-2 py-0.5 font-mono text-xs font-semibold leading-5 text-onbright">
            <X size={12} aria-hidden="true" /> Declined
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="font-display text-[24px] leading-[1.08] text-ink">{offer.title}</p>
        <p className="mt-2.5 font-display text-[36px] leading-none text-cobalt">
          {offer.amount}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge>{offer.contractType}</Badge>
          <span className="font-mono text-xs text-ink-3">{offer.timeline}</span>
        </div>
        {offer.note && <p className="mt-3 border-t border-subtle pt-3 text-sm leading-relaxed text-ink-2">{offer.note}</p>}
        {pending && canRespond && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-strong pt-3.5">
            <Button variant="primary" size="sm" onClick={() => onDecision("accepted")}>
              Accept offer
            </Button>
            <Button variant="secondary" size="sm" onClick={() => onDecision("declined")}>
              Decline
            </Button>
          </div>
        )}
        {pending && !canRespond && (
          <p className="mt-4 border-t border-strong pt-3.5 text-xs text-ink-3">Waiting for {waitingFor} to respond.</p>
        )}
      </div>
    </div>
  );
}

/* ----------------------------- Context drawer ----------------------------- */

function ContextPanel({
  convo,
  dev,
  studio,
  jobs,
  saved,
  isHired,
  now,
  onToggleSaved,
  onMarkHired,
  onClose,
  onMessageDev,
}: {
  convo: Conversation;
  dev: Developer | null;
  studio: { id: string; name: string; location: string; accent: string; plan: string } | null;
  jobs: Job[];
  saved: boolean;
  isHired: boolean;
  now: number;
  onToggleSaved: () => void;
  onMarkHired: () => void;
  onClose: () => void;
  onMessageDev?: () => void;
}) {
  const hiring = isHiringConvo(convo);
  const linkedJob = linkedJobFor(convo, jobs);
  const invitedCard = [...convo.messages].reverse().find((m) => m.kind === "system" && m.body.startsWith("Invitation"));

  if (dev) {
    return (
      <div>
        <div className="flex items-center justify-between border-b border-strong px-4 py-3">
          <p className="label">Profile</p>
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-full p-2 text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
            aria-label="Close context panel"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-3">
            <Avatar name={dev.name} accent={dev.accent} size={52} online={dev.online} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-medium text-ink" title={dev.name}>
                  {dev.name}
                </p>
                {dev.verified && <VerifiedCheck size={12} />}
              </div>
              <p className="truncate font-mono text-xs text-ink-3">@{dev.username}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-2">
                <span className={cn("h-1.5 w-1.5 rounded-full", dev.available ? "bg-emerald" : "bg-ink-3")} />
                {dev.available ? "Available" : "Booked"}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-ink-2">{dev.bio}</p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-[12px] border border-subtle bg-canvas px-3 py-3">
              <p className="font-display text-[21px] leading-none text-ink">
                {dev.reviews.length > 0 ? (
                  <>
                    {dev.rating.toFixed(1)} <Star size={13} className="inline fill-sun text-sun" aria-hidden="true" />
                  </>
                ) : (
                  "New"
                )}
              </p>
              <p className="mt-1 text-xs text-ink-3">{dev.completedProjects} projects</p>
            </div>
            <div className="rounded-[12px] border border-subtle bg-canvas px-3 py-3">
              <p className="font-display text-[21px] leading-none text-ink">{formatCompact(dev.stats.visitsContributed)}+</p>
              <p className="mt-1 text-xs text-ink-3">visits contributed</p>
            </div>
          </div>

          <p className="label mt-4">Verified skills</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {dev.skills.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
          </div>

          {linkedJob && (
            <>
              <p className="label mt-4">Active job context</p>
              <div className="mt-2 rounded-[14px] border border-strong bg-surface p-3.5">
                <p className="text-xs font-medium leading-snug text-ink">{linkedJob.title}</p>
                <p className="mt-0.5 font-mono text-xs text-ink-3">
                  <span suppressHydrationWarning>{formatJobPayShort(linkedJob)}, {linkedJob.contractType}, {timeAgo(linkedJob.postedAt, now)}</span>
                </p>
                {invitedCard && <p className="mt-1.5 text-xs text-ink-2">Invited to this job</p>}
              </div>
            </>
          )}

          <div className="mt-4 space-y-2">
            <Button variant={saved ? "secondary" : "primary"} className="w-full" onClick={onToggleSaved} aria-pressed={saved}>
              {saved ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
              {saved ? "Saved to shortlist" : "Add to shortlist"}
            </Button>
            {onMessageDev && (
              <Button variant="secondary" className="w-full" onClick={onMessageDev}>
                <MessageSquare size={14} aria-hidden="true" /> Open DM
              </Button>
            )}
            <Button variant="secondary" className="w-full" onClick={onMarkHired} disabled={isHired}>
              {isHired ? <Check size={14} aria-hidden="true" /> : <Handshake size={14} aria-hidden="true" />}
              {isHired ? "Marked as hired" : "Mark hired"}
            </Button>
            <LinkButton href={`/developers/${dev.username}`} variant="ghost" className="w-full">
              <AtSign size={14} aria-hidden="true" /> View full profile
            </LinkButton>
          </div>
        </div>
      </div>
    );
  }

  // Room or studio DM
  const roleInRoom = convo.kind === "room";
  const northstarJobs = jobs.filter((j) => j.studioId === "studio-northstar");
  return (
    <div>
      <div className="flex items-center justify-between border-b border-strong px-4 py-3">
        <p className="label">{roleInRoom ? "Room info" : "Studio"}</p>
        <button
          onClick={onClose}
          className="inline-flex items-center justify-center rounded-full p-2 text-ink-3 transition-colors hover:bg-ink/[0.06] hover:text-ink"
          aria-label="Close context panel"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-feature-border bg-feature text-lime">
            {roleInRoom ? <Hash size={18} aria-hidden="true" /> : <Briefcase size={16} aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink" title={convo.name}>
              {roleInRoom ? `# ${convo.name}` : studio?.name ?? convo.name}
            </p>
            <p className="truncate text-xs text-ink-3">
              {roleInRoom
                ? hiring
                  ? "Hiring room"
                  : "Community room"
                : studio
                  ? `${studio.location}, verified studio`
                  : "Direct message"}
            </p>
          </div>
        </div>
        {convo.topic && <p className="mt-3 text-sm leading-relaxed text-ink-2">{convo.topic}</p>}

        {roleInRoom && (
          <>
            <p className="label mt-4">In this room</p>
            <div className="mt-2 flex -space-x-1.5">
              {convo.messages
                .filter((m) => m.authorKind !== "system")
                .map((m) => m.authorName)
                .filter((n, i, a) => a.indexOf(n) === i)
                .slice(0, 6)
                .map((n) => (
                  <span key={n} className="rounded-full border-2 border-surface">
                    <Avatar name={n} size={28} />
                  </span>
                ))}
            </div>
            <p className="mt-3 text-xs text-ink-3">{convo.messages.length} messages in this room</p>
          </>
        )}

        {hiring && linkedJob && (
          <>
            <p className="label mt-4">Linked job</p>
            <div className="mt-2 rounded-[14px] border border-strong bg-surface p-3.5">
              <p className="text-xs font-medium leading-snug text-ink">{linkedJob.title}</p>
              <p className="mt-0.5 font-mono text-xs text-ink-3">
                {formatJobPayShort(linkedJob)}, {linkedJob.contractType}
              </p>
            </div>
          </>
        )}

        {convo.id === "dm-studio-northstar" && (
          <>
            <p className="label mt-4">Northstar open jobs</p>
            <ul className="mt-2 space-y-2">
              {northstarJobs.map((j) => (
                <li key={j.id} className="border-b border-subtle py-2.5">
                  <p className="text-xs font-medium leading-snug text-ink">{j.title}</p>
                  <p className="mt-0.5 font-mono text-xs text-ink-3">
                    {formatJobPayShort(j)}, {j.contractType}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}

        {hiring && (
          <LinkButton href={linkedJob ? `/jobs?job=${linkedJob.id}` : "/jobs"} variant="secondary" className="mt-4 w-full">
            Open job
          </LinkButton>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Offer modal ------------------------------- */

function OfferModal({
  open,
  onClose,
  convo,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  convo: Conversation | null;
  onSubmit: (input: { title: string; amount: string; contractType: ContractType; timeline: string; note: string; jobId?: string }) => void;
}) {
  const jobs = useSpawn((s) => s.jobs);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [contractType, setContractType] = useState<ContractType>("Commission");
  const [timeline, setTimeline] = useState("");
  const [note, setNote] = useState("");
  const [jobId, setJobId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (open) {
      setErrors({});
      setJobId(jobs.find((j) => j.status === "open")?.id ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function reset() {
    setTitle("");
    setAmount("");
    setTimeline("");
    setNote("");
    setContractType("Commission");
    setErrors({});
  }

  const dirty = title.trim() !== "" || amount.trim() !== "" || timeline.trim() !== "" || note.trim() !== "";

  function finishClose() {
    setConfirmDiscard(false);
    onClose();
    window.setTimeout(reset, 150);
  }

  function close() {
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    finishClose();
  }

  function submit() {
    const e: Record<string, string> = {};
    if (title.trim().length < 6) e.title = "Give the offer a clear title (6+ characters).";
    if (amount.trim().length < 3) e.amount = "Enter an amount. Example: $2,400 fixed or $45/hr.";
    if (timeline.trim().length < 4) e.timeline = "Add a timeline. Example: 4 weeks starting Monday.";
    setErrors(e);
    const firstInvalid = ["title", "amount", "timeline"].find((k) => e[k]);
    if (firstInvalid) {
      document.getElementById(`offer-${firstInvalid}`)?.focus();
      return;
    }
    const job = jobs.find((j) => j.id === jobId);
    onSubmit({
      title: title.trim(),
      amount: amount.trim(),
      contractType,
      timeline: timeline.trim(),
      note: note.trim(),
      jobId: job?.id,
    });
    reset();
  }

  return (
    <>
    <Modal
      open={open}
      onClose={close}
      title="Create offer"
      description={
        convo
          ? `Posts an offer card in ${convo.kind === "room" ? "#" + convo.name : convo.name}. The response is tracked in the chat.`
          : "Posts an offer card in the conversation."
      }
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            <Handshake size={14} aria-hidden="true" /> Send offer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Offer title" htmlFor="offer-title" error={errors.title} required>
          <input
            id="offer-title"
            className={inputClass}
            placeholder="e.g. Combat System: Milestone Offer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Amount" htmlFor="offer-amount" error={errors.amount} required>
            <input
              id="offer-amount"
              className={inputClass + " font-mono"}
              placeholder="$2,400 fixed"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Contract type" htmlFor="offer-contract">
            <select
              id="offer-contract"
              className={selectClass}
              value={contractType}
              onChange={(e) => setContractType(e.target.value as ContractType)}
            >
              {CONTRACTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Timeline" htmlFor="offer-timeline" error={errors.timeline} required>
            <input
              id="offer-timeline"
              className={inputClass}
              placeholder="e.g. 4 weeks, start Monday"
              value={timeline}
              onChange={(e) => setTimeline(e.target.value)}
            />
          </Field>
          <Field label="Link to job (optional)" htmlFor="offer-job">
            <select id="offer-job" className={selectClass} value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">No linked job</option>
              {jobs
                .filter((j) => j.status === "open")
                .map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        <Field label="Scope and notes (optional)" htmlFor="offer-note" hint={`${note.trim().length}/400`}>
          <textarea
            id="offer-note"
            className={textareaClass}
            rows={3}
            maxLength={400}
            placeholder="Milestones, deliverables, payment schedule…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      </div>
    </Modal>
    <ConfirmDialog
      open={confirmDiscard}
      title="Discard this draft?"
      description="This offer has not been sent and your draft will be lost."
      confirmLabel="Discard draft"
      cancelLabel="Keep writing"
      onConfirm={finishClose}
      onCancel={() => setConfirmDiscard(false)}
    />
    </>
  );
}
