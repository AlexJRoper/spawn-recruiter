"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { Turnstile } from "@/components/auth/Turnstile";
import { Button, Field, inputClass } from "@/components/ui";
import { EMAIL_RE, friendlyAuthError } from "@/lib/auth";
import { authClient, captchaHeaders } from "@/lib/auth-client";
import { asset } from "@/lib/base";

export default function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSent("");
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!captchaToken) {
      setError("Complete the security check first.");
      return;
    }
    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}${asset("/account/reset-password")}`;
      const { error: resetError } = await authClient.requestPasswordReset({
        email: trimmed,
        redirectTo,
        fetchOptions: { headers: captchaHeaders(captchaToken) },
      });
      if (resetError) {
        setError(friendlyAuthError(resetError));
        setCaptchaToken("");
        setResetKey((k) => k + 1);
        return;
      }
      setSent("If that email has a Spawn account, a reset link is on its way. Check your inbox.");
      setCaptchaToken("");
      setResetKey((k) => k + 1);
    } catch (err) {
      setError(friendlyAuthError(err));
      setCaptchaToken("");
      setResetKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      description="Enter your email and we will send a link to set a new password."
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
        <Field label="Email" htmlFor="forgot-email" required>
          <input
            id="forgot-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={inputClass}
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
              if (sent) setSent("");
            }}
          />
        </Field>
        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-ink">Security check</p>
          <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
        </div>
        {error && (
          <p role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
            {error}
          </p>
        )}
        {sent && (
          <p role="status" className="rounded-[12px] border border-emerald/25 bg-emerald/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-emerald">
            {sent}
          </p>
        )}
        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}
