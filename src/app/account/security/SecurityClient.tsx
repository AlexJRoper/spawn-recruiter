"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge, Button, Field, inputClass } from "@/components/ui";
import { friendlyAuthError } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";

interface Enrollment {
  totpURI: string;
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

function secretFromUri(uri: string): string {
  try {
    return new URL(uri).searchParams.get("secret") ?? "";
  } catch {
    const match = uri.match(/[?&]secret=([^&]+)/);
    return match ? decodeURIComponent(match[1]!) : "";
  }
}

export default function SecurityClient() {
  const router = useRouter();
  const { user, loading: authLoading, refetch } = useAuth();

  const [password, setPassword] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [enrollCode, setEnrollCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [codesPassword, setCodesPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) router.replace("/account/sign-in");
  }, [authLoading, user, router]);

  const factorOn = Boolean((user as { twoFactorEnabled?: boolean } | null)?.twoFactorEnabled);

  async function startEnroll(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    setCopiedSecret(false);
    if (!password) {
      setError("Enter your password to set up the authenticator app.");
      return;
    }
    setBusy(true);
    try {
      const { data, error: enrollError } = await authClient.twoFactor.enable({ password });
      if (enrollError || !data) {
        setError(friendlyAuthError(enrollError));
        return;
      }
      const result = data as { method?: string; totpURI?: string; backupCodes?: string[] };
      if (result.method !== "totp" || !result.totpURI) {
        setError("The authenticator setup did not return a key. Try again.");
        return;
      }
      const qrCode = await QRCode.toDataURL(result.totpURI, { width: 220, margin: 2 });
      setEnrollment({
        totpURI: result.totpURI,
        secret: secretFromUri(result.totpURI),
        qrCode,
        backupCodes: result.backupCodes ?? [],
      });
      setPassword("");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function verifyEnroll(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enrollment) return;
    setError("");
    const code = enrollCode.trim();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    try {
      const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code });
      if (verifyError) {
        setError(friendlyAuthError(verifyError));
        return;
      }
      setCodes(enrollment.backupCodes);
      setEnrollment(null);
      setEnrollCode("");
      setNotice("Authenticator app is on. Save your backup codes now.");
      await refetch();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function createCodes(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    setCopiedCodes(false);
    if (!codesPassword) {
      setError("Enter your password to generate new backup codes.");
      setBusy(false);
      return;
    }
    try {
      const { data, error: codesError } = await authClient.twoFactor.generateBackupCodes({
        password: codesPassword,
      });
      if (codesError || !data) {
        setError(friendlyAuthError(codesError));
        return;
      }
      const result = data as { backupCodes?: string[] };
      if (!result.backupCodes?.length) {
        setError("Could not create backup codes. Try again.");
        return;
      }
      setCodes(result.backupCodes);
      setCodesPassword("");
      setNotice("New backup codes created. Save them now. They will not be shown again.");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function copySecret() {
    if (!enrollment) return;
    try {
      await navigator.clipboard.writeText(enrollment.secret);
      setCopiedSecret(true);
    } catch {
      setError("Could not copy the key. Select it and copy by hand.");
    }
  }

  async function copyCodes() {
    if (!codes) return;
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopiedCodes(true);
    } catch {
      setError("Could not copy the codes. Select them and copy by hand.");
    }
  }

  if (authLoading) {
    return (
      <AuthShell title="Two-step verification." description="One moment while we check your security settings.">
        <p role="status" className="text-sm text-ink-2">
          Loading…
        </p>
      </AuthShell>
    );
  }

  if (!user) {
    return (
      <AuthShell title="Two-step verification." description="Taking you to sign in.">
        <p role="status" className="text-sm text-ink-2">
          Redirecting…
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Two-step verification."
      description="Use an authenticator app for a second step at sign in. Keep your backup codes somewhere safe."
      footnote={
        <>
          <Link href="/account" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
            Back to your account
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {notice && (
          <p role="status" className="rounded-[12px] border border-emerald/25 bg-emerald/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-emerald">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
            {error}
          </p>
        )}

        {!factorOn && !enrollment && (
          <div className="space-y-4">
            <div>
              <p className="label">Authenticator app</p>
              <h2 className="mt-1 font-display text-[26px] leading-tight text-ink">Add a second step.</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                After you turn this on, each sign in asks for a 6-digit code from your authenticator app.
              </p>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
              <li>Install an authenticator app on your phone, such as Google Authenticator, Authy or 1Password.</li>
              <li>Scan the QR code we show next, or type the key by hand.</li>
              <li>Enter the 6-digit code to turn it on. You will get 10 backup codes to save.</li>
            </ol>
            <form onSubmit={startEnroll} className="space-y-4" noValidate>
              <Field label="Confirm your password" htmlFor="enroll-password" required>
                <input
                  id="enroll-password"
                  type="password"
                  autoComplete="current-password"
                  className={inputClass}
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                />
              </Field>
              <Button type="submit" variant="primary" className="w-full" loading={busy}>
                Set up authenticator app
              </Button>
            </form>
          </div>
        )}

        {enrollment && (
          <div className="space-y-5">
            <div>
              <p className="label">Step 1</p>
              <h2 className="mt-1 font-display text-[26px] leading-tight text-ink">Scan this QR code.</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                Open your authenticator app and add Spawn. Then enter the 6-digit code below.
              </p>
            </div>
            <div className="flex justify-center rounded-[16px] border border-subtle bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enrollment.qrCode}
                alt="QR code to add Spawn to your authenticator app"
                width={200}
                height={200}
                className="h-[200px] w-[200px]"
              />
            </div>
            <div className="rounded-[14px] border border-subtle bg-surface px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-ink">Cannot scan? Enter this key by hand</p>
                <button
                  type="button"
                  onClick={() => void copySecret()}
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-semibold text-cobalt transition-colors hover:bg-ink/[0.05]"
                >
                  {copiedSecret ? "Copied" : "Copy key"}
                </button>
              </div>
              <code className="mt-2 block break-all font-mono text-xs leading-relaxed text-ink-2">{enrollment.secret}</code>
            </div>
            <form onSubmit={verifyEnroll} className="space-y-4" noValidate>
              <Field label="Authentication code" htmlFor="enroll-code" hint="6 digits" required>
                <input
                  id="enroll-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className={inputClass + " font-mono tracking-[0.3em]"}
                  placeholder="000000"
                  value={enrollCode}
                  onChange={(e) => {
                    setEnrollCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (error) setError("");
                  }}
                />
              </Field>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" variant="primary" className="flex-1" loading={busy}>
                  Verify and turn on
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEnrollment(null);
                    setEnrollCode("");
                    setError("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        {factorOn && (
          <>
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-subtle bg-surface px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">Authenticator app</p>
                <p className="mt-0.5 text-xs text-ink-3">Spawn authenticator</p>
              </div>
              <Badge tone="emerald">On</Badge>
            </div>

            {codes ? (
              <div className="space-y-4">
                <p role="status" className="rounded-[14px] border border-amber/25 bg-amber/[0.08] px-4 py-3 text-sm leading-relaxed text-amber">
                  Save these codes now. They will not be shown again. Each code works once.
                </p>
                <ul className="grid grid-cols-1 gap-2 rounded-[16px] border border-subtle bg-surface p-4 font-mono text-sm text-ink sm:grid-cols-2">
                  {codes.map((code) => (
                    <li key={code} className="rounded-[8px] bg-elevated px-2.5 py-1.5 text-center tracking-[0.04em]">
                      {code}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button type="button" variant="secondary" className="flex-1" onClick={() => void copyCodes()}>
                    {copiedCodes ? "Copied" : "Copy all codes"}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    className="flex-1"
                    onClick={() => {
                      setCodes(null);
                      setNotice("Backup codes are saved. Keep them somewhere safe.");
                    }}
                  >
                    I have saved these codes
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={createCodes} className="space-y-4" noValidate>
                <div>
                  <p className="label">Backup codes</p>
                  <h2 className="mt-1 font-display text-[26px] leading-tight text-ink">A way back in.</h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">
                    A backup code lets you sign in if you lose your authenticator app. Each code works once.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-3">
                    A new set replaces all old codes. Save them somewhere safe.
                  </p>
                </div>
                <Field label="Confirm your password" htmlFor="codes-password" required>
                  <input
                    id="codes-password"
                    type="password"
                    autoComplete="current-password"
                    className={inputClass}
                    placeholder="Your password"
                    value={codesPassword}
                    onChange={(e) => {
                      setCodesPassword(e.target.value);
                      if (error) setError("");
                    }}
                  />
                </Field>
                <Button type="submit" variant="secondary" className="w-full" loading={busy}>
                  Generate new backup codes
                </Button>
              </form>
            )}
          </>
        )}
      </div>
    </AuthShell>
  );
}
