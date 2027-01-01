"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { DiscordButton } from "@/components/auth/DiscordButton";
import { RobloxButton } from "@/components/auth/RobloxButton";
import { Turnstile } from "@/components/auth/Turnstile";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button, Field, inputClass } from "@/components/ui";
import { EMAIL_RE, friendlyAuthError } from "@/lib/auth";
import { authClient, captchaHeaders } from "@/lib/auth-client";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Discord sign-in was cancelled. Try again whenever you're ready.",
  state_mismatch: "Your sign-in session expired. Please click Continue with Discord again.",
  unable_to_link_account: "That email is already linked to a different sign-in method. Sign in with your email and password instead.",
  email_not_found: "Discord didn't share an email address for your account. Add a verified email on Discord and try again.",
};

function codeOf(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  const e = error as { code?: unknown; message?: unknown; error?: { code?: unknown } };
  const raw = typeof e.code === "string" ? e.code : typeof e.error?.code === "string" ? e.error.code : "";
  return raw.toLowerCase();
}

export default function SignInClient() {
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [needsVerification, setNeedsVerification] = useState(false);
  const [mfa, setMfa] = useState(false);
  const [mfaMode, setMfaMode] = useState<"totp" | "backup">("totp");
  const [mfaCode, setMfaCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  // If a session already exists, go to the account page.
  useEffect(() => {
    if (authLoading || !user || mfa) return;
    router.replace("/account");
  }, [authLoading, user, mfa, router]);

  // Surface OAuth errors (e.g. cancelled Discord login) cleanly instead of failing silently.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get("error");
    if (!oauthErr) return;
    setError(OAUTH_ERROR_MESSAGES[oauthErr] ?? "Discord sign-in could not be completed. Please try again.");
    params.delete("error");
    params.delete("error_description");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    setNeedsVerification(false);
    const nextErrors: Record<string, string> = {};
    if (!EMAIL_RE.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!captchaToken) {
      setError("Complete the security check first.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
        fetchOptions: { headers: captchaHeaders(captchaToken) },
      });
      if (signInError) {
        const code = codeOf(signInError);
        const message = typeof signInError.message === "string" ? signInError.message.toLowerCase() : "";
        if (code === "email_not_verified" || message.includes("email not verified")) setNeedsVerification(true);
        setError(friendlyAuthError(signInError));
        setCaptchaToken("");
        setResetKey((k) => k + 1);
        return;
      }

      const result = data as { twoFactorRedirect?: boolean } | null;
      if (result?.twoFactorRedirect) {
        setMfa(true);
        setMfaMode("totp");
        setCaptchaToken("");
        setPassword("");
        return;
      }

      router.replace("/account");
    } catch (err) {
      setError(friendlyAuthError(err));
      setCaptchaToken("");
      setResetKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  async function verifyMfa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!mfa) return;
    setError("");
    const code = mfaCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setVerifying(true);
    try {
      const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code });
      if (verifyError) {
        setError(friendlyAuthError(verifyError));
        return;
      }
      router.replace("/account");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setVerifying(false);
    }
  }

  async function verifyBackup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const raw = backupCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (raw.length !== 10) {
      setError("Enter a full backup code (10 letters and numbers).");
      return;
    }
    setVerifying(true);
    try {
      const { error: verifyError } = await authClient.twoFactor.verifyBackupCode({
        code: `${raw.slice(0, 5)}-${raw.slice(5)}`,
      });
      if (verifyError) {
        setError(friendlyAuthError(verifyError));
        return;
      }
      router.replace("/account");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setVerifying(false);
    }
  }

  async function cancelMfa() {
    await signOut();
    setMfa(false);
    setMfaMode("totp");
    setMfaCode("");
    setBackupCode("");
    setError("");
  }

  if (mfa) {
    const isBackup = mfaMode === "backup";
    return (
      <AuthShell
        title="Two-step verification."
        description={
          isBackup
            ? "Enter one of your backup codes to finish signing in. Each backup code works once."
            : "Enter the 6-digit code from your authenticator app to finish signing in."
        }
        footnote={isBackup ? "Each backup code works once." : "You are signed in only after this code is checked."}
      >
        <form onSubmit={isBackup ? verifyBackup : verifyMfa} className="space-y-5" noValidate>
          {isBackup ? (
            <Field label="Backup code" htmlFor="backup-code" hint="10 characters" required>
              <input
                id="backup-code"
                autoComplete="off"
                spellCheck={false}
                className={inputClass + " font-mono uppercase tracking-[0.12em]"}
                placeholder="XXXXX-XXXXX"
                maxLength={11}
                value={backupCode}
                onChange={(e) => {
                  setBackupCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 11));
                  if (error) setError("");
                }}
              />
            </Field>
          ) : (
            <Field label="Authentication code" htmlFor="mfa-code" hint="6 digits" required>
              <input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className={inputClass + " font-mono tracking-[0.3em]"}
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => {
                  setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError("");
                }}
              />
            </Field>
          )}
          {error && (
            <p role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" variant="primary" className="flex-1" loading={verifying}>
              {isBackup ? "Use backup code" : "Verify and sign in"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => void cancelMfa()}>
              Cancel
            </Button>
          </div>
          <div className="border-t border-subtle pt-4 text-center">
            {isBackup ? (
              <button
                type="button"
                onClick={() => {
                  setMfaMode("totp");
                  setBackupCode("");
                  setError("");
                }}
                className="rounded-full text-sm font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep"
              >
                Use the authenticator app instead
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMfaMode("backup");
                  setMfaCode("");
                  setError("");
                }}
                className="rounded-full text-sm font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep"
              >
                Use a backup code instead
              </button>
            )}
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Sign in."
      description="Use the email and password for your Spawn account."
      footnote={
        <>
          New to Spawn?{" "}
          <Link href="/account/sign-up" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Email" htmlFor="signin-email" error={fieldErrors.email} required>
          <input
            id="signin-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={inputClass}
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
              if (error) setError("");
            }}
          />
        </Field>
        <Field label="Password" htmlFor="signin-password" error={fieldErrors.password} required>
          <input
            id="signin-password"
            type="password"
            autoComplete="current-password"
            className={inputClass}
            placeholder="Your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
              if (error) setError("");
            }}
          />
          <div className="flex justify-end">
            <Link
              href="/account/forgot-password"
              className="rounded text-xs font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep"
            >
              Forgot password?
            </Link>
          </div>
        </Field>

        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-ink">Security check</p>
          <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
        </div>

        {notice && (
          <p role="status" className="rounded-[12px] border border-emerald/25 bg-emerald/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-emerald">
            {notice}
          </p>
        )}

        {error && (
          <div role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
            <p>{error}</p>
            {needsVerification && (
              <Link
                href="/account/verify"
                className="mt-1 inline-block rounded font-semibold underline underline-offset-4 hover:text-cobalt-deep"
              >
                Send a new verification email
              </Link>
            )}
          </div>
        )}

        <Button type="submit" variant="primary" className="w-full" loading={loading}>
          Sign in
        </Button>

        <DiscordButton disabled={loading} helperText="" onError={(msg) => setError(msg)} />
        <RobloxButton disabled={loading} onError={(msg) => setError(msg)} />
        <p className="text-center text-xs leading-relaxed text-ink-3">
          Sign in securely with Discord or Roblox — no password needed.
        </p>
      </form>
    </AuthShell>
  );
}
