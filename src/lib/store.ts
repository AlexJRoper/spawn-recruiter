"use client";

import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import type {
  Application,
  ApplicationStatus,
  AuthorKind,
  ContractType,
  Conversation,
  Developer,
  Job,
  Message,
  Offer,
  PricingOrder,
  ReportStatus,
  Role,
  SafetyReport,
  Shortlist,
  ShortlistEntry,
  Studio,
  Toast,
} from "./types";
import {
  CURRENT_ADMIN,
  CURRENT_DEV_ID,
  CURRENT_STUDIO_ID,
  seedApplications,
  seedConversations,
  seedDevelopers,
  seedJobs,
  seedShortlists,
  seedStudios,
} from "./seed";
import { uid } from "./utils";

export interface NewJobInput {
  title: string;
  role: Job["role"];
  description: string;
  payUnit: Job["payUnit"];
  payAmount: number;
  contractType: ContractType;
  skills: string[];
  requirements: string[];
  timeline: string;
}

export interface ShortlistResult {
  job: Job;
  shortlist: Shortlist;
}

interface SpawnState {
  role: Role;
  developers: Developer[];
  studios: Studio[];
  jobs: Job[];
  shortlists: Shortlist[];
  conversations: Conversation[];
  savedDevs: string[];
  savedJobs: string[];
  applications: Application[];
  orders: PricingOrder[];
  reports: SafetyReport[];
  hired: string[];
  activeConversationId: string;
  toasts: Toast[];

  setRole: (role: Role) => void;

  toast: (title: string, detail?: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: string) => void;

  postJob: (input: NewJobInput) => ShortlistResult | null;
  applyToJob: (jobId: string, note: string, devId?: string) => Application | null;
  setApplicationStatus: (applicationId: string, status: ApplicationStatus) => void;
  inviteToJob: (jobId: string, devId: string, note?: string) => string;
  toggleSavedDev: (devId: string) => boolean;
  toggleSavedJob: (jobId: string) => boolean;
  closeJob: (jobId: string) => void;
  reopenJob: (jobId: string) => void;

  addToShortlist: (shortlistId: string, devId: string, note?: string) => void;
  removeFromShortlist: (shortlistId: string, devId: string) => void;
  moveShortlistEntry: (shortlistId: string, devId: string, dir: -1 | 1) => void;
  updateCuratorNote: (shortlistId: string, devId: string, note: string) => void;
  setShortlistStatus: (shortlistId: string, status: Shortlist["status"]) => void;

  setActiveConversation: (id: string) => void;
  openDmWithDev: (devId: string) => string;
  sendMessage: (
    conversationId: string,
    input: {
      body: string;
      kind?: Message["kind"];
      code?: string;
      codeLang?: string;
      attachment?: Message["attachment"];
      authorKind?: AuthorKind;
      authorId?: string;
      authorName?: string;
      replyTo?: Message["replyTo"];
    }
  ) => void;
  toggleReaction: (conversationId: string, messageId: string, emoji: string) => void;
  togglePinMessage: (conversationId: string, messageId: string) => void;
  createOffer: (
    conversationId: string,
    input: { title: string; amount: string; contractType: ContractType; timeline: string; note: string; jobId?: string }
  ) => Offer;
  respondToOffer: (conversationId: string, messageId: string, decision: "accepted" | "declined") => void;
  markHired: (devId: string) => void;

  addOrder: (input: Omit<PricingOrder, "id" | "ts">) => PricingOrder;
  submitReport: (input: Omit<SafetyReport, "id" | "ts" | "status" | "reporter">) => SafetyReport;
  setReportStatus: (reportId: string, status: ReportStatus) => void;
  resetDemo: () => void;
}

function initialCore() {
  return {
    role: "studio" as Role,
    developers: seedDevelopers(),
    studios: seedStudios(),
    jobs: seedJobs(),
    shortlists: seedShortlists(),
    conversations: seedConversations(),
    savedDevs: [] as string[],
    savedJobs: [] as string[],
    applications: seedApplications(),
    orders: [] as PricingOrder[],
    reports: [] as SafetyReport[],
    hired: [] as string[],
    activeConversationId: "room-general",
  };
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function fitScoreFor(dev: Developer, role: Job["role"], skills: string[], seed: string): number {
  let score = 72 + (hash(seed + dev.id) % 7);
  if (dev.role === role) score += 14;
  const overlap = skills.filter((s) => dev.skills.some((d) => d.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(d.toLowerCase()))).length;
  score += Math.min(overlap, 3) * 4;
  if (dev.available) score += 4;
  if (dev.verified) score += 2;
  return Math.max(74, Math.min(98, score));
}

export function curatorNoteFor(dev: Developer, job: { role: string; skills: string[]; title: string }): string {
  const top = dev.skills.slice(0, 2).join(" and ");
  const shared = job.skills.find((s) => dev.skills.some((d) => d.toLowerCase() === s.toLowerCase()));
  const lead = dev.role === job.role ? `${dev.role} with ${dev.completedProjects} shipped projects` : `Adjacent ${dev.role} whose work overlaps with this role`;
  const tail = shared ? `Direct ${shared} experience for "${job.title}".` : `Strong portfolio in ${top}; ${dev.rating.toFixed(1)} rating across ${dev.completedProjects} projects.`;
  return `${lead}. ${tail}`;
}

const RANK_STEP = 3;

export function buildShortlist(job: Job, developers: Developer[]): ShortlistEntry[] {
  const scored = developers
    .map((d) => ({ dev: d, score: fitScoreFor(d, job.role, job.skills, job.id) }))
    .sort((a, b) => b.score - a.score || b.dev.rating - a.dev.rating)
    .slice(0, 5);
  const top = scored[0]?.score ?? 98;
  return scored.map(({ dev }, i) => ({
    devId: dev.id,
    fitScore: Math.max(60, top - i * RANK_STEP),
    note: curatorNoteFor(dev, job),
  }));
}

function resequence(entries: ShortlistEntry[]): ShortlistEntry[] {
  const sorted = [...entries].sort((a, b) => b.fitScore - a.fitScore);
  let prev = 99;
  return sorted.map((e, i) => {
    const score = i === 0 ? Math.max(e.fitScore, 0) : Math.min(e.fitScore, prev - RANK_STEP >= 60 ? prev - RANK_STEP : Math.max(60, prev - 1));
    prev = score;
    return { ...e, fitScore: score };
  });
}

function makeId(prefix: string) {
  return `${prefix}-${uid("x").slice(2)}`;
}

/**
 * Object URLs and data URLs only work for the current page session. Persisting
 * them would leave dead image references after a reload, so saved copies drop
 * the preview cover while keeping the attachment card itself.
 */
function stripTransientCovers(conversations: Conversation[]): Conversation[] {
  return conversations.map((c) => ({
    ...c,
    messages: c.messages.map((m) => {
      const cover = m.attachment?.cover;
      if (!m.attachment || !cover || (!cover.startsWith("blob:") && !cover.startsWith("data:"))) return m;
      return { ...m, attachment: { ...m.attachment, cover: "" } };
    }),
  }));
}

// Persist middleware writes on every set, including before Providers finishes
// rehydrating. Never let seed state overwrite saved edits during that window.
let storageHydrated = false;

const guardedStorage: StateStorage = {
  getItem: (name) => (typeof localStorage === "undefined" ? null : localStorage.getItem(name)),
  setItem: (name, value) => {
    if (storageHydrated && typeof localStorage !== "undefined") localStorage.setItem(name, value);
  },
  removeItem: (name) => {
    if (typeof localStorage !== "undefined") localStorage.removeItem(name);
  },
};

export const useSpawn = create<SpawnState>()(
  persist(
    (set, get) => ({
      ...initialCore(),
      toasts: [],

      setRole: (role) => {
        set({ role });
        const label = role === "studio" ? "Studio" : role === "developer" ? "Developer" : "Curator";
        get().toast(`Viewing as ${label}`, role === "admin" ? "Curator mode is on in Shortlists." : "Permissions and actions now follow this role.", "info");
      },

      toast: (title, detail, tone = "success") => {
        const id = makeId("toast");
        // Auto-dismiss lives in the Toaster so it can pause on hover and focus.
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id, title, detail, tone }] }));
      },

      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      postJob: (input) => {
        if (get().role !== "studio") {
          get().toast("Studio only", "Switch to Studio view to post a job.", "warning");
          return null;
        }
        const now = Date.now();
        const id = makeId("job");
        const job: Job = {
          id,
          studioId: CURRENT_STUDIO_ID,
          title: input.title.trim(),
          role: input.role,
          description: input.description.trim(),
          payUnit: input.payUnit,
          payAmount: input.payAmount,
          contractType: input.contractType,
          skills: input.skills,
          requirements: input.requirements,
          timeline: input.timeline.trim() || "Flexible",
          postedAt: now,
          status: "open",
          applicants: 0,
          applicantIds: [],
        };
        const shortlist: Shortlist = {
          id: makeId("sl"),
          jobId: id,
          title: job.title,
          createdAt: now,
          status: "delivered",
          entries: buildShortlist(job, get().developers),
          invited: [],
        };
        set((s) => ({ jobs: [job, ...s.jobs], shortlists: [shortlist, ...s.shortlists] }));
        get().toast("Job posted", "Your ranked shortlist is ready in Shortlists.", "success");
        return { job, shortlist };
      },

      applyToJob: (jobId, note, devId) => {
        const state = get();
        if (state.role !== "developer") {
          get().toast("Developer only", "Switch to Developer view to apply to a role.", "warning");
          return null;
        }
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return null;
        const applicantId = devId ?? CURRENT_DEV_ID;
        if (state.applications.some((a) => a.jobId === jobId && a.devId === applicantId)) {
          get().toast("Already applied", "You already have an application on this role.", "warning");
          return null;
        }
        const dev = state.developers.find((d) => d.id === applicantId);
        const studio = state.studios.find((s) => s.id === job.studioId);
        const application: Application = { id: makeId("app"), jobId, devId: applicantId, ts: Date.now(), note: note.trim() };
        const card: Message = {
          id: makeId("m"),
          authorId: "system",
          authorName: "Spawn",
          authorKind: "system",
          body: `Application sent: ${dev?.name ?? "Developer"} applied to ${job.title} at ${studio?.name ?? "Studio"}.\nNote: ${note.trim() || "No note added."}`,
          ts: Date.now(),
          kind: "system",
        };
        set((s) => ({
          applications: [application, ...s.applications],
          jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, applicants: j.applicants + 1, applicantIds: [...new Set([...j.applicantIds, applicantId])] } : j)),
          conversations: s.conversations.map((c) => (c.id === "room-alerts" ? { ...c, messages: [...c.messages, card] } : c)),
        }));
        get().toast("Application sent", `Your application for ${job.title} is in. A card was posted in #job-alerts.`, "success");
        return application;
      },

      setApplicationStatus: (applicationId, status) => {
        set((s) => ({
          applications: s.applications.map((a) => (a.id === applicationId ? { ...a, status } : a)),
        }));
        const labels: Record<ApplicationStatus, string> = {
          submitted: "Submitted",
          reviewing: "In review",
          shortlisted: "Shortlisted",
          declined: "Declined",
        };
        get().toast("Status updated", `Application marked as ${labels[status]}.`, status === "shortlisted" ? "success" : "info");
      },

      inviteToJob: (jobId, devId, note) => {
        const state = get();
        const job = state.jobs.find((j) => j.id === jobId);
        const dev = state.developers.find((d) => d.id === devId);
        const studio = state.studios.find((s) => s.id === job?.studioId);
        if (!job || !dev) return state.activeConversationId;

        // Find or create the DM with the developer.
        const convo = state.conversations.find((c) => c.kind === "dm" && c.devId === devId);
        const convoId = convo?.id ?? makeId("dm");
        const now = Date.now();
        const msg: Message = {
          id: makeId("m"),
          authorId: "system",
          authorName: "Spawn",
          authorKind: "system",
          body: `Invitation: ${studio?.name ?? "Studio"} invited ${dev.name} to "${job.title}" (${formatJobPayShort(job)}, ${job.contractType}).${note ? `\nNote: ${note}` : ""}`,
          ts: now,
          kind: "system",
        };
        const nextConvo: Conversation = convo
          ? { ...convo, messages: [...convo.messages, msg] }
          : { id: convoId, kind: "dm", name: dev.name, devId, unread: 0, messages: [msg] };

        set((s) => ({
          shortlists: s.shortlists.map((sl) => (sl.jobId === jobId ? { ...sl, invited: [...new Set([...sl.invited, devId])] } : sl)),
          conversations: convo ? s.conversations.map((c) => (c.id === convoId ? nextConvo : c)) : [...s.conversations, nextConvo],
        }));
        get().toast("Invite sent", `${dev.name} received an invite card in Messages.`, "success");
        return convoId;
      },

      toggleSavedDev: (devId) => {
        const saved = get().savedDevs.includes(devId);
        set((s) => ({ savedDevs: saved ? s.savedDevs.filter((d) => d !== devId) : [...s.savedDevs, devId] }));
        const dev = get().developers.find((d) => d.id === devId);
        get().toast(saved ? "Removed from shortlist" : "Saved to shortlist", saved ? `${dev?.name ?? "Developer"} was removed from your saved developers.` : `${dev?.name ?? "Developer"} was added to your saved developers.`, saved ? "info" : "success");
        return !saved;
      },

      toggleSavedJob: (jobId) => {
        const saved = get().savedJobs.includes(jobId);
        set((s) => ({ savedJobs: saved ? s.savedJobs.filter((j) => j !== jobId) : [...s.savedJobs, jobId] }));
        const job = get().jobs.find((j) => j.id === jobId);
        get().toast(saved ? "Removed from saved" : "Job saved", saved ? `${job?.title ?? "Job"} was removed from your saved jobs.` : `${job?.title ?? "Job"} was added to your saved jobs.`, saved ? "info" : "success");
        return !saved;
      },

      closeJob: (jobId) => {
        set((s) => ({ jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, status: "closed" } : j)) }));
        get().toast("Job closed", "It stops accepting applications. You can reopen it from the job page.", "info");
      },

      reopenJob: (jobId) => {
        set((s) => ({ jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, status: "open" } : j)) }));
        get().toast("Job reopened", "Developers can apply to this job again.", "success");
      },

      addToShortlist: (shortlistId, devId, note) => {
        if (get().role !== "admin") {
          get().toast("Curator only", "Switch to Spawn Admin view to edit shortlists.", "warning");
          return;
        }
        const state = get();
        const sl = state.shortlists.find((s) => s.id === shortlistId);
        const job = state.jobs.find((j) => j.id === sl?.jobId);
        const dev = state.developers.find((d) => d.id === devId);
        if (!sl || !job || !dev) return;
        if (sl.entries.some((e) => e.devId === devId)) {
          get().toast("Already on shortlist", `${dev.name} is already ranked for this role.`, "warning");
          return;
        }
        const entry: ShortlistEntry = {
          devId,
          fitScore: fitScoreFor(dev, job.role, job.skills, job.id + "admin"),
          note: note?.trim() ? note.trim() : curatorNoteFor(dev, job),
        };
        const entries = resequence([...sl.entries, entry]);
        set((s) => ({ shortlists: s.shortlists.map((x) => (x.id === shortlistId ? { ...x, entries, status: "delivered" } : x)) }));
        get().toast("Added to shortlist", `${dev.name} entered the ranked list for ${job.title}.`, "success");
      },

      removeFromShortlist: (shortlistId, devId) => {
        if (get().role !== "admin") {
          get().toast("Curator only", "Switch to Spawn Admin view to edit shortlists.", "warning");
          return;
        }
        const dev = get().developers.find((d) => d.id === devId);
        set((s) => ({
          shortlists: s.shortlists.map((x) => (x.id === shortlistId ? { ...x, entries: resequence(x.entries.filter((e) => e.devId !== devId)) } : x)),
        }));
        get().toast("Removed from shortlist", `${dev?.name ?? "Developer"} was removed from the ranking.`, "info");
      },

      moveShortlistEntry: (shortlistId, devId, dir) => {
        if (get().role !== "admin") {
          get().toast("Curator only", "Switch to Spawn Admin view to edit shortlists.", "warning");
          return;
        }
        const sl = get().shortlists.find((s) => s.id === shortlistId);
        if (!sl) return;
        const ordered = [...sl.entries].sort((a, b) => b.fitScore - a.fitScore);
        const i = ordered.findIndex((e) => e.devId === devId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= ordered.length) return;
        // Swap positions, then assign fit scores by rank.
        const swapped = [...ordered];
        swapped[i] = ordered[j]!;
        swapped[j] = ordered[i]!;
        const top = Math.max(ordered[0]?.fitScore ?? 98, 98);
        const entries = swapped.map((e, idx) => ({ ...e, fitScore: Math.max(60, top - idx * RANK_STEP) }));
        set((s) => ({ shortlists: s.shortlists.map((x) => (x.id === shortlistId ? { ...x, entries } : x)) }));
        get().toast("Rank updated", "The shortlist order was saved.", "success");
      },

      updateCuratorNote: (shortlistId, devId, note) => {
        if (get().role !== "admin") {
          get().toast("Curator only", "Switch to Spawn Admin view to edit shortlists.", "warning");
          return;
        }
        set((s) => ({
          shortlists: s.shortlists.map((x) =>
            x.id === shortlistId ? { ...x, entries: x.entries.map((e) => (e.devId === devId ? { ...e, note: note.trim() } : e)) } : x
          ),
        }));
        get().toast("Curator note saved", "The note is visible to the studio.", "success");
      },

      setShortlistStatus: (shortlistId, status) => {
        if (get().role !== "admin") {
          get().toast("Curator only", "Switch to Spawn Admin view to edit shortlists.", "warning");
          return;
        }
        set((s) => ({ shortlists: s.shortlists.map((x) => (x.id === shortlistId ? { ...x, status } : x)) }));
        get().toast(status === "delivered" ? "Shortlist marked delivered" : "Shortlist marked pending", undefined, status === "delivered" ? "success" : "warning");
      },

      setActiveConversation: (id) => {
        set((s) => ({
          activeConversationId: id,
          conversations: s.conversations.map((c) => (c.id === id ? { ...c, unread: 0 } : c)),
        }));
      },

      openDmWithDev: (devId) => {
        const state = get();
        const existing = state.conversations.find((c) => c.kind === "dm" && c.devId === devId);
        if (existing) {
          get().setActiveConversation(existing.id);
          return existing.id;
        }
        const dev = state.developers.find((d) => d.id === devId);
        const id = makeId("dm");
        const convo: Conversation = { id, kind: "dm", name: dev?.name ?? "Developer", devId, unread: 0, messages: [] };
        set((s) => ({ conversations: [...s.conversations, convo], activeConversationId: id }));
        return id;
      },

      sendMessage: (conversationId, input) => {
        const state = get();
        const role = state.role;
        const authorName = input.authorName ?? (role === "studio" ? "Northstar Games" : role === "developer" ? "Riley Chen" : "Spawn Curator");
        const authorId = input.authorId ?? (role === "studio" ? CURRENT_STUDIO_ID : role === "developer" ? CURRENT_DEV_ID : CURRENT_ADMIN.id);
        const msg: Message = {
          id: makeId("m"),
          authorId,
          authorName,
          authorKind: input.authorKind ?? "me",
          body: input.body,
          ts: Date.now(),
          kind: input.kind ?? "text",
          code: input.code,
          codeLang: input.codeLang,
          attachment: input.attachment,
          replyTo: input.replyTo,
        };
        set((s) => ({
          conversations: s.conversations.map((c) => (c.id === conversationId ? { ...c, messages: [...c.messages, msg] } : c)),
        }));
        get().toast("Message sent", input.kind === "code" ? "Code snippet shared." : undefined, "success");
      },

      toggleReaction: (conversationId, messageId, emoji) => {
        const who = myName(get().role);
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id !== conversationId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) => {
                    if (m.id !== messageId) return m;
                    const current = m.reactions?.[emoji] ?? [];
                    const exists = current.includes(who);
                    const nextList = exists ? current.filter((n) => n !== who) : [...current, who];
                    const nextReactions = { ...(m.reactions ?? {}) };
                    if (nextList.length === 0) delete nextReactions[emoji];
                    else nextReactions[emoji] = nextList;
                    return { ...m, reactions: nextReactions };
                  }),
                }
          ),
        }));
      },

      togglePinMessage: (conversationId, messageId) => {
        let nowPinned = false;
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id !== conversationId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) => {
                    if (m.id !== messageId) return m;
                    nowPinned = !m.pinned;
                    return { ...m, pinned: nowPinned };
                  }),
                }
          ),
        }));
        get().toast(nowPinned ? "Message pinned" : "Message unpinned", undefined, "info");
      },

      createOffer: (conversationId, input) => {
        const offer: Offer = { id: makeId("offer"), status: "pending", ...input };
        const msg: Message = {
          id: makeId("m"),
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: `Offer: ${input.title}`,
          ts: Date.now(),
          kind: "offer",
          offer,
        };
        set((s) => ({
          conversations: s.conversations.map((c) => (c.id === conversationId ? { ...c, messages: [...c.messages, msg] } : c)),
        }));
        get().toast("Offer sent", `${input.title}. You will see the response in this chat.`, "success");
        return offer;
      },

      respondToOffer: (conversationId, messageId, decision) => {
        const convo = get().conversations.find((c) => c.id === conversationId);
        const target = convo?.messages.find((m) => m.id === messageId);
        if (!convo || !target?.offer) return;
        const title = target.offer.title;
        const sys: Message = {
          id: makeId("m"),
          authorId: "system",
          authorName: "Spawn",
          authorKind: "system",
          body: decision === "accepted" ? `Offer accepted: ${title} (${target.offer.amount}). The studio was notified.` : `Offer declined: ${title}. The studio can send a revised offer.`,
          ts: Date.now(),
          kind: "system",
        };
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: [...c.messages.map((m) => (m.id === messageId && m.offer ? { ...m, offer: { ...m.offer, status: decision } } : m)), sys],
                }
              : c
          ),
        }));
        get().toast(decision === "accepted" ? "Offer accepted" : "Offer declined", title, decision === "accepted" ? "success" : "info");
      },

      markHired: (devId) => {
        const dev = get().developers.find((d) => d.id === devId);
        if (!dev) return;
        if (get().hired.includes(devId)) {
          get().toast("Already hired", `${dev.name} is already marked as hired.`, "info");
          return;
        }
        set((s) => ({ hired: [...s.hired, devId] }));
        get().toast("Marked as hired", `${dev.name} was added to your hired roster.`, "success");
      },

      addOrder: (input) => {
        const order: PricingOrder = { id: makeId("order"), ts: Date.now(), ...input };
        set((s) => ({ orders: [order, ...s.orders] }));
        get().toast(
          "Order confirmed",
          `${input.plan === "studio-pro" ? "Studio Pro" : "One-Time Shortlist"} · $${input.amount.toLocaleString("en-US")} USD`,
          "success"
        );
        return order;
      },

      submitReport: (input) => {
        const report: SafetyReport = {
          id: makeId("rep"),
          ts: Date.now(),
          status: "open",
          reporter: myName(get().role),
          ...input,
        };
        set((s) => ({ reports: [report, ...s.reports] }));
        get().toast("Report submitted", "Our Trust & Safety queue has logged this report.", "info");
        return report;
      },

      setReportStatus: (reportId, status) => {
        set((s) => ({
          reports: s.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
        }));
        get().toast("Report updated", `Marked as ${status}.`, status === "resolved" ? "success" : "info");
      },

      resetDemo: () => {
        const core = initialCore();
        set({ ...core });
        get().toast("Demo data reset", "All seed jobs, shortlists and messages are back.", "info");
      },
    }),
    {
      name: "spawn-store-v1",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => guardedStorage),
      onRehydrateStorage: () => () => {
        storageHydrated = true;
      },
      merge: (persistedState, currentState) => {
        const saved = (persistedState ?? {}) as Partial<SpawnState>;
        const merged = { ...currentState, ...saved };
        return {
          ...merged,
          savedJobs: Array.isArray(merged.savedJobs) ? merged.savedJobs : [],
          reports: Array.isArray(merged.reports) ? merged.reports : [],
          conversations: stripTransientCovers(merged.conversations ?? currentState.conversations),
        };
      },
      partialize: (s) => ({
        role: s.role,
        developers: s.developers,
        studios: s.studios,
        jobs: s.jobs,
        shortlists: s.shortlists,
        conversations: stripTransientCovers(s.conversations),
        savedDevs: s.savedDevs,
        savedJobs: s.savedJobs,
        applications: s.applications,
        orders: s.orders,
        reports: s.reports,
        hired: s.hired,
        activeConversationId: s.activeConversationId,
      }),
    }
  )
);

export function formatJobPayShort(job: Job): string {
  if (job.payUnit === "robux") return `${job.payAmount.toLocaleString("en-US")} Robux`;
  if (job.payUnit === "hourly") return `$${job.payAmount.toLocaleString("en-US")} USD/hr`;
  return `$${job.payAmount.toLocaleString("en-US")} USD fixed`;
}

/** Compact headline for large pay displays, where a USD label sits next to it. */
export function formatJobPayHeadline(job: Job): string {
  if (job.payUnit === "robux") return `${job.payAmount.toLocaleString("en-US")} Robux`;
  if (job.payUnit === "hourly") return `$${job.payAmount.toLocaleString("en-US")}/hr`;
  return `$${job.payAmount.toLocaleString("en-US")} fixed`;
}

export function myName(role: Role): string {
  if (role === "studio") return "Northstar Games";
  if (role === "developer") return "Riley Chen";
  return CURRENT_ADMIN.name;
}

