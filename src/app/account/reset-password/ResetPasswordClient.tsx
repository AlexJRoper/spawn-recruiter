"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button, Field, LinkButton, inputClass } from "@/components/ui";
import { friendlyAuthError, friendlyAuthErrorCode } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";

export default function ResetPasswordClient() {
  const [token, setToken] = useState<string | null>(null);
  const [linkError, setLinkError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorCode = params.get("error");
    if (errorCode) setLinkError(friendlyAuthErrorCode(errorCode));
    setToken(params.get("token") ?? "");
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const nextErrors: Record<string, string> = {};
    if (password.length < 10) nextErrors.password = "Use at least 10 characters.";
    else if (password.length > 128) nextErrors.password = "Use 128 characters or fewer.";
    if (confirmPassword !== password) nextErrors.confirmPassword = "Passwords do not match.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!token) {
      setLinkError("That link is not valid. Request a new email and try again.");
      return;
    }
    setLoading(true);
    try {
      const { error: resetError } = await authClient.resetPassword({ newPassword: password, token });
      if (resetError) {
        setError(friendlyAuthError(resetError));
        return;
      }
      setDone(true);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  if (token === null) {
    return (
      <AuthShell title="Reset your password." description="One moment while we check your link.">
        <p role="status" className="text-sm text-ink-2">
          Checking the link…
        </p>
      </AuthShell>
    );
  }

  if (linkError || !token) {
    return (
      <AuthShell
        title="This link did not work."
        description={linkError || "That link is not valid. Request a new email and try again."}
        footnote={
          <>
            Need a new link?{" "}
            <Link href="/account/forgot-password" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
              Request a password reset
            </Link>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">
          Reset links expire after one hour. Request a new link and open it right away.
        </p>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell
        title="Password changed."
        description="Your new password is ready. Sign in with it now."
        footnote="For your safety, old sessions on other devices are signed out."
      >
        <LinkButton href="/account/sign-in" variant="primary" className="w-full">
          Go to sign in
        </LinkButton>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Set a new password."
      description="Choose a password with at least 10 characters."
      footnote={
        <>
          Remembered it?{" "}
          <Link href="/account/sign-in" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
            Back to sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="New password" htmlFor="reset-password" hint="At least 10 characters" error={fieldErrors.password} required>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            placeholder="New password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
              if (error) setError("");
            }}
          />
        </Field>
        <Field label="Confirm password" htmlFor="reset-confirm" error={fieldErrors.confirmPassword} required>
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            placeholder="Type the password again"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
              if (error) setError("");
            }}
          />
        </Field>
        {error && (
          <p role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          Save new password
        </Button>
      </form>
    </AuthShell>
  );
}
