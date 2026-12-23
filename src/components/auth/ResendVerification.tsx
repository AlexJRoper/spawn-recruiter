"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, inputClass } from "@/components/ui";
import { Turnstile } from "./Turnstile";
import { asset } from "@/lib/base";
import { EMAIL_RE, friendlyAuthError } from "@/lib/auth";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export function ResendVerification({ initialEmail = "" }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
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
    if (!isSupabaseConfigured) {
      setError("Accounts are not set up yet.");
      return;
    }
    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}${asset("/account/verify")}`;
      const { error: resendError } = await getSupabase().auth.resend({
        type: "signup",
        email: trimmed,
        options: { emailRedirectTo: redirectTo, captchaToken },
      });
      if (resendError) {
        setError(friendlyAuthError(resendError));
        setCaptchaToken("");
        setResetKey((k) => k + 1);
        return;
      }
      setSent("A new verification email is on its way. Check your inbox.");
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
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Email" htmlFor="resend-email" required>
        <input
          id="resend-email"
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
      <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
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
      <Button type="submit" variant="secondary" className="w-full" loading={loading} disabled={!isSupabaseConfigured}>
        Send a new verification email
      </Button>
    </form>
  );
}
