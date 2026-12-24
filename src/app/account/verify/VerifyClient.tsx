"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResendVerification } from "@/components/auth/ResendVerification";
import { useAuth } from "@/components/auth/AuthProvider";
import { LinkButton } from "@/components/ui";
import { friendlyAuthErrorCode } from "@/lib/auth";

export default function VerifyClient() {
  const { user } = useAuth();
  const [query, setQuery] = useState<{ verified: boolean; error: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verified = params.get("verified") === "1" || params.get("verified") === "true";
    setQuery({ verified, error: params.get("error") ?? "" });
  }, []);

  if (!query) {
    return (
      <AuthShell title="Checking your link." description="One moment while we check your email verification.">
        <p role="status" className="text-sm text-ink-2">
          Checking the link…
        </p>
      </AuthShell>
    );
  }

  if (query.error) {
    return (
      <AuthShell
        title="This link did not work."
        description={friendlyAuthErrorCode(query.error)}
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

  if (query.verified || user?.emailVerified) {
    return (
      <AuthShell
        title="Email verified."
        description={user ? `You are signed in as ${user.email}.` : "Your email address is verified. You can now sign in."}
        footnote="Your email is never shown to other users."
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">
            Your email address is verified. You can now use your account.
          </p>
          {user ? (
            <LinkButton href="/account" variant="primary" className="w-full">
              Open your account
            </LinkButton>
          ) : (
            <LinkButton href="/account/sign-in" variant="primary" className="w-full">
              Go to sign in
            </LinkButton>
          )}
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
        <ResendVerification initialEmail={user?.email ?? ""} />
      </div>
    </AuthShell>
  );
}
