"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResendVerification } from "@/components/auth/ResendVerification";
import { useAuth } from "@/components/auth/AuthProvider";
import { LinkButton } from "@/components/ui";
import { friendlyAuthErrorCode } from "@/lib/auth";

export default function VerifyClient() {
  const { user, loading } = useAuth();
  const [hashError, setHashError] = useState("");
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = hash.get("error_code") ?? hash.get("error");
    if (code) setHashError(friendlyAuthErrorCode(code, hash.get("error_description") ?? undefined));
    setChecked(true);
  }, []);

  // Remove sign-in tokens and error details from the address bar and history
  // after Supabase has read them.
  useEffect(() => {
    if (loading || !checked) return;
    if (window.location.hash) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }, [loading, checked]);

  if (loading || !checked) {
    return (
      <AuthShell title="Checking your link." description="One moment while we check your email verification.">
        <p role="status" className="text-sm text-ink-2">
          Checking the link…
        </p>
      </AuthShell>
    );
  }

  if (hashError) {
    return (
      <AuthShell
        title="This link did not work."
        description={hashError}
        footnote={
          <>
            Already verified?{" "}
            <Link href="/account/sign-in" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
              Sign in
            </Link>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">Enter your email and we will send a new verification link.</p>
          <ResendVerification />
        </div>
      </AuthShell>
    );
  }

  if (user) {
    const verified = !!user.email_confirmed_at;
    return (
      <AuthShell
        title={verified ? "Email verified." : "Email check complete."}
        description={`You are signed in as ${user.email ?? "your account"}.`}
        footnote="Your email is never shown to other users."
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">
            {verified
              ? "Your email address is verified. You can now use your account."
              : "Your session is open. If your email is not verified yet, check your inbox for the link."}
          </p>
          <LinkButton href="/account" variant="primary" className="w-full">
            Open your account
          </LinkButton>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Verify your email."
      description="Open the verification link from your email to finish setting up your account."
      footnote={
        <>
          Already verified?{" "}
          <Link href="/account/sign-in" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-ink-2">
          If the link expired or did not arrive, enter your email and we will send a new one.
        </p>
        <ResendVerification />
      </div>
    </AuthShell>
  );
}
