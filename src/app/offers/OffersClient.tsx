"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CheckCircle2, Clock3, Handshake, MessageSquare, Users, XCircle } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Avatar, Badge, Button, EmptyState, LinkButton, VerifiedCheck } from "@/components/ui";
import { useSpawn } from "@/lib/store";
import type { Offer } from "@/lib/types";
import { useNow } from "@/lib/useNow";
import { cn, formatMoney, timeAgo } from "@/lib/utils";

type OfferFilter = "all" | Offer["status"];

const STATUS_META: Record<Offer["status"], { label: string; tone: "amber" | "emerald" | "danger" }> = {
  pending: { label: "Pending", tone: "amber" },
  accepted: { label: "Accepted", tone: "emerald" },
  declined: { label: "Declined", tone: "danger" },
};

export default function OffersClient() {
  const router = useRouter();
  const conversations = useSpawn((s) => s.conversations);
  const developers = useSpawn((s) => s.developers);
  const hired = useSpawn((s) => s.hired);
  const respondToOffer = useSpawn((s) => s.respondToOffer);
  const markHired = useSpawn((s) => s.markHired);
  const openDmWithDev = useSpawn((s) => s.openDmWithDev);
  const now = useNow();

  const [tab, setTab] = useState<"offers" | "roster">("offers");
  const [statusFilter, setStatusFilter] = useState<OfferFilter>("all");

  const allOffers = useMemo(() => {
    return conversations
      .flatMap((convo) =>
        convo.messages
          .filter((msg) => msg.kind === "offer" && msg.offer)
          .map((msg) => ({
            convo,
            msg,
            offer: msg.offer!,
            dev: convo.devId ? developers.find((d) => d.id === convo.devId) : undefined,
          }))
      )
      .sort((a, b) => b.msg.ts - a.msg.ts);
  }, [conversations, developers]);

  const counts = useMemo(() => {
    return {
      pending: allOffers.filter((o) => o.offer.status === "pending").length,
      accepted: allOffers.filter((o) => o.offer.status === "accepted").length,
      declined: allOffers.filter((o) => o.offer.status === "declined").length,
    };
  }, [allOffers]);

  const filteredOffers = useMemo(() => {
    if (statusFilter === "all") return allOffers;
    return allOffers.filter((o) => o.offer.status === statusFilter);
  }, [allOffers, statusFilter]);

  const hiredDevelopers = useMemo(
    () => hired.map((id) => developers.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [hired, developers]
  );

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
            Offers & contracts
          </>
        }
        title="Offers & Hired Roster"
        description="Every offer sent inside Messages, pulled into one pipeline alongside your hired developers."
        actions={
          <>
            <LinkButton href="/messages" variant="secondary">
              Open Messages
            </LinkButton>
            <LinkButton href="/developers" variant="primary">
              Find developers
            </LinkButton>
          </>
        }
      />

      {/* Summary strip */}
      <section aria-label="Offer summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Pending offers", count: counts.pending, icon: Clock3 },
          { label: "Accepted offers", count: counts.accepted, icon: CheckCircle2 },
          { label: "Declined offers", count: counts.declined, icon: XCircle },
          { label: "Hired developers", count: hiredDevelopers.length, icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-[16px] border border-strong bg-elevated p-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-3">
                <Icon size={14} aria-hidden="true" />
                {item.label}
              </span>
              <p className="font-display mt-2 text-[30px] leading-none text-ink">{item.count}</p>
            </div>
          );
        })}
      </section>

      {/* Tabs */}
      <div role="tablist" aria-label="Offers and roster" className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-strong pb-4">
        <div className="flex items-center gap-2">
          <button
            role="tab"
            type="button"
            aria-selected={tab === "offers"}
            onClick={() => setTab("offers")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              tab === "offers"
                ? "border-ink bg-ink text-inverse"
                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
            )}
          >
            <Handshake size={15} aria-hidden="true" />
            Offers ({allOffers.length})
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === "roster"}
            onClick={() => setTab("roster")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              tab === "roster"
                ? "border-ink bg-ink text-inverse"
                : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
            )}
          >
            <Users size={15} aria-hidden="true" />
            Hired roster ({hiredDevelopers.length})
          </button>
        </div>

        {tab === "offers" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "pending", "accepted", "declined"] as OfferFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                aria-pressed={statusFilter === f}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  statusFilter === f
                    ? "border-ink bg-ink text-inverse"
                    : "border-strong bg-elevated text-ink-2 hover:border-ink/40 hover:text-ink"
                )}
              >
                {f === "all" ? "All" : STATUS_META[f].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "offers" ? (
        filteredOffers.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={<Handshake size={18} />}
              title={allOffers.length === 0 ? "No offers yet" : "No offers match that filter"}
              description={
                allOffers.length === 0
                  ? "Send an offer card inside any DM in Messages to track contracts here."
                  : "Switch to All to view every offer across your conversations."
              }
              action={
                <LinkButton href="/messages" variant="primary">
                  Open Messages
                </LinkButton>
              }
            />
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {filteredOffers.map(({ convo, msg, offer, dev }) => {
              const meta = STATUS_META[offer.status];
              return (
                <article
                  key={msg.id}
                  className="rounded-[20px] border border-strong bg-elevated p-5 transition-colors hover:border-ink/25 sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        <Badge>{offer.contractType}</Badge>
                        <span className="font-mono text-xs text-ink-3" suppressHydrationWarning>
                          {timeAgo(msg.ts, now)}
                        </span>
                      </div>
                      <h2 className="font-display mt-2 text-[24px] leading-tight text-ink">{offer.title}</h2>
                      <p className="mt-1 text-xs text-ink-3">
                        Conversation:{" "}
                        <Link href={`/messages?c=${convo.id}`} className="font-semibold text-ink-2 hover:text-cobalt">
                          {convo.name}
                        </Link>{" "}
                        · Timeline: {offer.timeline}
                      </p>
                      {offer.note && <p className="mt-2.5 max-w-[70ch] text-sm text-ink-2">{offer.note}</p>}
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 border-t border-subtle pt-4 lg:w-[240px] lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                      <p className="font-display text-[28px] leading-none text-cobalt lg:text-right">{offer.amount}</p>
                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        {offer.status === "pending" && (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => respondToOffer(convo.id, msg.id, "accepted")}
                            >
                              Accept
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => respondToOffer(convo.id, msg.id, "declined")}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                        {offer.status === "accepted" && dev && !hired.includes(dev.id) && (
                          <Button variant="primary" size="sm" onClick={() => markHired(dev.id)}>
                            Add to roster
                          </Button>
                        )}
                        <LinkButton href={`/messages?c=${convo.id}`} variant="ghost" size="sm">
                          Open thread
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </LinkButton>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : hiredDevelopers.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Users size={18} />}
            title="Your hired roster is empty"
            description="Accept an offer or mark a developer as hired inside Messages to see them here."
            action={
              <LinkButton href="/developers" variant="primary">
                Browse developers
              </LinkButton>
            }
          />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {hiredDevelopers.map((dev) => (
            <article key={dev.id} className="rounded-[20px] border border-strong bg-elevated p-5">
              <div className="flex items-start gap-3">
                <Avatar name={dev.name} accent={dev.accent} size={46} online={dev.online} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-display text-[22px] leading-none text-ink">
                    <Link href={`/developers/${dev.username}`} className="hover:text-cobalt">
                      {dev.name}
                    </Link>
                    {dev.verified && <VerifiedCheck size={14} />}
                  </p>
                  <p className="mt-1 text-xs text-ink-3">@{dev.username} · {dev.role}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="emerald">Hired</Badge>
                    <Badge>{formatMoney(dev.hourlyRate)}/hr</Badge>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-subtle pt-4">
                <LinkButton href={`/developers/${dev.username}`} variant="ghost" size="sm">
                  Profile
                </LinkButton>
                <Button variant="secondary" size="sm" className="ml-auto" onClick={() => messageDev(dev.id)}>
                  <MessageSquare size={14} aria-hidden="true" />
                  Message
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
}
