"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { Avatar, Badge, Button, LinkButton } from "@/components/ui";
import { accountTypeFor, displayNameFor } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";

export default function AccountClient() {
  const router = useRouter();
  const { user, loading, signOut, configured } = useAuth();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/account/sign-in");
      return;
    }
    if (!configured) {
      setReady(true);
      return;
    }
    let active = true;
    void getSupabase()
      .auth.mfa.getAuthenticatorAssuranceLevel()
      .then(({ data }) => {
        if (!active) return;
        if (data && data.currentLevel === "aal1" && data.nextLevel === "aal2") {
          router.replace("/account/sign-in");
          return;
        }
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [loading, user, router, configured]);

  async function handleSignOut() {
    setBusy(true);
    try {
      await signOut();
      router.replace("/");
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user || !ready) {
    return (
      <AuthShell
        title="Your account."
        description={loading || (user && !ready) ? "One moment while we load your account." : "Taking you to sign in."}
      >
        <p role="status" className="text-sm text-ink-2">
          {loading || (user && !ready) ? "Loading…" : "Redirecting…"}
        </p>
      </AuthShell>
    );
  }

  const name = displayNameFor(user);
  const accountType = accountTypeFor(user);
  const verified = !!user.email_confirmed_at;
  const joined = user.created_at ? formatDate(new Date(user.created_at).getTime()) : "Unknown";
  const workspaceHref = accountType === "studio" ? "/shortlists" : "/jobs";

  return (
    <AuthShell
      title="Your account."
      description={`Signed in as ${name}.`}
      footnote="Your demo workspace is still stored in this browser only. It is not linked to this account yet."
    >
      {!configured && (
        <p role="alert" className="mb-5 rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
          The account service is not set up in this build.
        </p>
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
        <LinkButton href={workspaceHref} variant="primary" className="flex-1">
          Open workspace
        </LinkButton>
        <LinkButton href="/account/security" variant="secondary" className="flex-1">
          Security and 2FA
        </LinkButton>
      </div>
      <Button variant="ghost" className="mt-2 w-full" loading={busy} onClick={() => void handleSignOut()}>
        Sign out
      </Button>
    </AuthShell>
  );
}
