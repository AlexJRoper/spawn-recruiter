"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { Turnstile } from "@/components/auth/Turnstile";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button, Field, inputClass } from "@/components/ui";
import { EMAIL_RE, friendlyAuthError } from "@/lib/auth";
import { redeemRecoveryCode } from "@/lib/recovery";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

interface MfaChallenge {
  factorId: string;
  challengeId: string;
}

interface MfaStart {
  challenge: MfaChallenge | null;
  error?: string;
}

async function beginMfaChallenge(): Promise<MfaStart> {
  const sb = getSupabase();
  const { data: aal, error: aalError } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalError) return { challenge: null, error: friendlyAuthError(aalError) };
  if (!aal || aal.currentLevel === "aal2" || aal.nextLevel !== "aal2") return { challenge: null };
  const { data: factors, error: factorsError } = await sb.auth.mfa.listFactors();
  if (factorsError) return { challenge: null, error: friendlyAuthError(factorsError) };
  const factor = factors?.totp?.find((f) => f.status === "verified");
  if (!factor) return { challenge: null };
  const { data: challenge, error: challengeError } = await sb.auth.mfa.challenge({ factorId: factor.id });
  if (challengeError || !challenge) return { challenge: null, error: friendlyAuthError(challengeError) };
  return { challenge: { factorId: factor.id, challengeId: challenge.id } };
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
  const [mfa, setMfa] = useState<MfaChallenge | null>(null);
  const [mfaMode, setMfaMode] = useState<"totp" | "recovery">("totp");
  const [mfaCode, setMfaCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  // If a session already exists, finish the second step (if needed) or go to the account.
  useEffect(() => {
    if (authLoading || !user || mfa) return;
    let active = true;
    void beginMfaChallenge().then((res) => {
      if (!active) return;
      if (res.challenge) {
        setMfa(res.challenge);
        setMfaMode("totp");
        return;
      }
      if (res.error) {
        setError(res.error);
        return;
      }
      router.replace("/account");
    });
    return () => {
      active = false;
    };
  }, [authLoading, user, mfa, router]);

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
    if (!isSupabaseConfigured) {
      setError("Accounts are not set up yet.");
      return;
    }

    setLoading(true);
    try {
      const sb = getSupabase();
      const { error: signInError } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
        options: { captchaToken },
      });
      if (signInError) {
        const code = (signInError as { code?: string }).code ?? "";
        if (code === "email_not_confirmed") setNeedsVerification(true);
        setError(friendlyAuthError(signInError));
        setCaptchaToken("");
        setResetKey((k) => k + 1);
        return;
      }

      const mfaResult = await beginMfaChallenge();
      if (mfaResult.error) {
        setError(mfaResult.error);
        return;
      }
      if (mfaResult.challenge) {
        setMfa(mfaResult.challenge);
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
      const { error: verifyError } = await getSupabase().auth.mfa.verify({
        factorId: mfa.factorId,
        challengeId: mfa.challengeId,
        code,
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

  async function verifyRecovery(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const normalized = recoveryCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (normalized.length !== 16) {
      setError("Enter a full recovery code (16 letters and numbers).");
      return;
    }
    setVerifying(true);
    try {
      const result = await redeemRecoveryCode(recoveryCode);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await signOut();
      setMfa(null);
      setMfaMode("totp");
      setMfaCode("");
      setRecoveryCode("");
      setPassword("");
      setCaptchaToken("");
      setResetKey((k) => k + 1);
      setError("");
      setNotice(
        "Recovery code accepted. Two-step verification is now off. Sign in with your password, then set it up again in Security."
      );
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setVerifying(false);
    }
  }

  async function cancelMfa() {
    await signOut();
    setMfa(null);
    setMfaMode("totp");
    setMfaCode("");
    setRecoveryCode("");
    setError("");
  }

  if (mfa) {
    const isRecovery = mfaMode === "recovery";
    return (
      <AuthShell
        title="Two-step verification."
        description={
          isRecovery
            ? "Enter one of your recovery codes. This turns off the authenticator app so you can sign in and set it up again."
            : "Enter the 6-digit code from your authenticator app to finish signing in."
        }
        footnote={isRecovery ? "Each recovery code works once." : "You are signed in only after this code is checked."}
      >
        <form onSubmit={isRecovery ? verifyRecovery : verifyMfa} className="space-y-5" noValidate>
          {isRecovery ? (
            <Field label="Recovery code" htmlFor="recovery-code" hint="16 characters" required>
              <input
                id="recovery-code"
                autoComplete="off"
                spellCheck={false}
                className={inputClass + " font-mono uppercase tracking-[0.12em]"}
                placeholder="XXXX-XXXX-XXXX-XXXX"
                value={recoveryCode}
                onChange={(e) => {
                  setRecoveryCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 19));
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
              {isRecovery ? "Use recovery code" : "Verify and sign in"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => void cancelMfa()}>
              Cancel
            </Button>
          </div>
          <div className="border-t border-subtle pt-4 text-center">
            {isRecovery ? (
              <button
                type="button"
                onClick={() => {
                  setMfaMode("totp");
                  setRecoveryCode("");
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
                  setMfaMode("recovery");
                  setMfaCode("");
                  setError("");
                }}
                className="rounded-full text-sm font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep"
              >
                Use a recovery code instead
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

        <Button type="submit" variant="primary" className="w-full" loading={loading} disabled={!isSupabaseConfigured}>
          Sign in
        </Button>

        {!isSupabaseConfigured && (
          <p role="alert" className="text-xs leading-relaxed text-danger">
            Accounts are not set up in this build. Add the account service settings first.
          </p>
        )}
      </form>
    </AuthShell>
  );
}
