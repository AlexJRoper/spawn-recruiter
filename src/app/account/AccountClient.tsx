"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { Avatar, Badge, Button, LinkButton } from "@/components/ui";
import { accountTypeFor, displayNameFor } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export default function AccountClient() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/account/sign-in");
  }, [loading, user, router]);

  async function handleSignOut() {
    setBusy(true);
    try {
      await signOut();
      router.replace("/");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) {
    return (
      <AuthShell
        title="Your account."
        description={loading ? "One moment while we load your account." : "Taking you to sign in."}
      >
        <p role="status" className="text-sm text-ink-2">
          {loading ? "Loading…" : "Redirecting…"}
        </p>
      </AuthShell>
    );
  }

  const name = displayNameFor(user);
  const accountType = accountTypeFor(user);
  const verified = Boolean(user.emailVerified);
  const created = user.createdAt ? new Date(user.createdAt).getTime() : NaN;
  const joined = Number.isNaN(created) ? "Unknown" : formatDate(created);
  const workspaceHref = accountType === "studio" ? "/shortlists" : "/jobs";

  return (
    <AuthShell
      title="Your account."
      description={`Signed in as ${name}.`}
      footnote="Your account is stored on the Spawn Cloudflare Worker. Workspace demo data is still stored in this browser only."
    >
      {!verified && (
        <div role="alert" className="mb-5 rounded-[12px] border border-amber/25 bg-amber/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-amber">
          <p>Your email is not verified yet. Open the link we sent you, or send a new one.</p>
          <Link href="/account/verify" className="mt-1 inline-block rounded font-semibold underline underline-offset-4">
            Verify your email
          </Link>
        </div>
      )}

      <div className="flex items-start gap-3">
        <Avatar name={name} size={52} />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-ink">{name}</p>
          <p className="mt-0.5 text-xs text-ink-3">{accountType === "studio" ? "Studio account" : "Developer account"}</p>
        </div>
      </div>

      <dl className="mt-6 divide-y divide-subtle border-y border-subtle">
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-3">
          <dt className="text-xs text-ink-3">Email</dt>
          <dd className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            <span className="break-all text-right font-mono text-xs text-ink">{user.email ?? "Not set"}</span>
            <Badge tone={verified ? "emerald" : "amber"}>{verified ? "Verified" : "Not verified"}</Badge>
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-xs text-ink-3">Name</dt>
          <dd className="break-words text-right text-xs text-ink">{name}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-xs text-ink-3">Account type</dt>
          <dd className="text-right text-xs text-ink">{accountType === "studio" ? "Studio" : "Developer"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 py-3">
          <dt className="text-xs text-ink-3">Joined</dt>
          <dd className="text-right font-mono text-xs text-ink">{joined}</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        {verified ? (
          <LinkButton href={workspaceHref} variant="primary" className="flex-1">
            Open workspace
          </LinkButton>
        ) : (
          <LinkButton href="/account/verify" variant="primary" className="flex-1">
            Verify email
          </LinkButton>
        )}
        <LinkButton href="/account/security" variant="secondary" className="flex-1">
          Security and 2FA
        </LinkButton>
      </div>
      <LinkButton href="/customise" variant="ghost" size="sm" className="mt-1 w-full">
        Customise theme (dev picker)
      </LinkButton>
      <Button variant="ghost" className="mt-1 w-full" loading={busy} onClick={() => void handleSignOut()}>
        Sign out
      </Button>
    </AuthShell>
  );
}
