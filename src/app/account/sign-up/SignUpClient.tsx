"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResendVerification } from "@/components/auth/ResendVerification";
import { Turnstile } from "@/components/auth/Turnstile";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button, Field, LinkButton, inputClass } from "@/components/ui";
import { EMAIL_RE, friendlyAuthError, type AccountType } from "@/lib/auth";
import { asset } from "@/lib/base";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const ACCOUNT_TYPES: { value: AccountType; label: string; hint: string }[] = [
  { value: "developer", label: "Developer", hint: "Find work and apply to jobs" },
  { value: "studio", label: "Studio", hint: "Post jobs and hire developers" },
];

export default function SignUpClient() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [accountType, setAccountType] = useState<AccountType | "">("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user && !pendingEmail) router.replace("/account");
  }, [authLoading, user, pendingEmail, router]);

  function clearField(name: string) {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const nextErrors: Record<string, string> = {};
    if (displayName.trim().length < 2) nextErrors.displayName = "Enter your name.";
    if (!accountType) nextErrors.accountType = "Choose developer or studio.";
    if (!EMAIL_RE.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (password.length < 8) nextErrors.password = "Use at least 8 characters.";
    else if (password.length > 72) nextErrors.password = "Use 72 characters or fewer.";
    if (confirmPassword !== password) nextErrors.confirmPassword = "Passwords do not match.";
    if (!ageConfirmed) nextErrors.ageConfirmed = "Confirm that you are 13 or older.";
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
      const redirectTo = `${window.location.origin}${asset("/account/verify")}`;
      const { data, error: signUpError } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          captchaToken,
          data: {
            display_name: displayName.trim(),
            account_type: accountType,
            age_confirmed: ageConfirmed,
          },
        },
      });
      if (signUpError) {
        setError(friendlyAuthError(signUpError));
        setCaptchaToken("");
        setResetKey((k) => k + 1);
        return;
      }
      if (data.session) {
        router.replace("/account");
        return;
      }
      setPendingEmail(email.trim());
    } catch (err) {
      setError(friendlyAuthError(err));
      setCaptchaToken("");
      setResetKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  if (pendingEmail) {
    return (
      <AuthShell
        title="Check your email."
        description={`We sent a verification link to ${pendingEmail}. Open the link to verify your address.`}
        footnote="After you verify, sign in with your email and password. Your email is never shown to other users."
      >
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-ink-2">
            The link opens Spawn and verifies your email. If you already have an account, sign in instead.
          </p>
          <LinkButton href="/account/sign-in" variant="primary" className="w-full">
            Go to sign in
          </LinkButton>
          <div className="border-t border-subtle pt-5">
            <p className="text-sm font-semibold text-ink">Did not get the email?</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-3">Check your spam folder first. You can send a new link.</p>
            <div className="mt-4">
              <ResendVerification initialEmail={pendingEmail} />
            </div>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account."
      description="Join as a developer or a studio. You must be 13 or older. You will verify your email before you sign in."
      footnote={
        <>
          Already have an account?{" "}
          <Link href="/account/sign-in" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Name" htmlFor="signup-name" hint="Shown on your profile" error={fieldErrors.displayName} required>
          <input
            id="signup-name"
            name="name"
            autoComplete="name"
            maxLength={60}
            className={inputClass}
            placeholder="Alex Morgan"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              clearField("displayName");
            }}
          />
        </Field>

        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-ink">
            I am a<span className="ml-1.5 text-xs font-normal text-ink-3">Required</span>
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="group" aria-label="Account type">
            {ACCOUNT_TYPES.map((t) => {
              const active = accountType === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setAccountType(t.value);
                    clearField("accountType");
                  }}
                  className={cn(
                    "rounded-[14px] border p-3.5 text-left transition-all",
                    active ? "border-ink bg-cobalt-soft" : "border-strong bg-elevated hover:border-ink/40"
                  )}
                >
                  <span className={cn("block text-sm font-semibold", active ? "text-ink" : "text-ink-2")}>{t.label}</span>
                  <span className="mt-1 block text-xs text-ink-3">{t.hint}</span>
                </button>
              );
            })}
          </div>
          {fieldErrors.accountType && (
            <p role="alert" className="text-xs text-danger">
              {fieldErrors.accountType}
            </p>
          )}
        </div>

        <Field label="Email" htmlFor="signup-email" error={fieldErrors.email} required>
          <input
            id="signup-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={inputClass}
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearField("email");
            }}
          />
        </Field>

        <Field label="Password" htmlFor="signup-password" hint="At least 8 characters" error={fieldErrors.password} required>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            placeholder="Create a password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearField("password");
            }}
          />
        </Field>

        <Field label="Confirm password" htmlFor="signup-confirm" error={fieldErrors.confirmPassword} required>
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            placeholder="Type the password again"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              clearField("confirmPassword");
            }}
          />
        </Field>

        <div className="space-y-2">
          <label className="flex items-start gap-3 rounded-[14px] border border-strong bg-surface px-4 py-3 text-sm leading-relaxed text-ink-2">
            <input
              id="signup-age"
              type="checkbox"
              checked={ageConfirmed}
              onChange={(e) => {
                setAgeConfirmed(e.target.checked);
                clearField("ageConfirmed");
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-cobalt)]"
              aria-invalid={fieldErrors.ageConfirmed ? true : undefined}
              aria-describedby={fieldErrors.ageConfirmed ? "signup-age-error" : undefined}
              required
            />
            <span>
              <span className="font-semibold text-ink">I am 13 or older.</span> I agree to the{" "}
              <Link href="/terms" className="font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
                Terms
              </Link>{" "}
              and the{" "}
              <Link href="/privacy" className="font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {fieldErrors.ageConfirmed && (
            <p id="signup-age-error" role="alert" className="text-xs text-danger">
              {fieldErrors.ageConfirmed}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-ink">Security check</p>
          <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
        </div>

        {error && (
          <p role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" className="w-full" loading={loading} disabled={!isSupabaseConfigured}>
          Create account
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
