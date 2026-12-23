"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge, Button, Field, inputClass } from "@/components/ui";
import { friendlyAuthError } from "@/lib/auth";
import { generateRecoveryCodes, recoveryCodesRemaining } from "@/lib/recovery";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

interface Enrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

interface FactorInfo {
  id: string;
  friendlyName: string;
}

export default function SecurityClient() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [factor, setFactor] = useState<FactorInfo | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [enrollCode, setEnrollCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/account/sign-in");
      return;
    }
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    let active = true;
    void (async () => {
      try {
        const sb = getSupabase();
        const { data: aal, error: aalError } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalError) {
          if (active) {
            setError(friendlyAuthError(aalError));
            setLoading(false);
          }
          return;
        }
        const { data: factors, error: factorsError } = await sb.auth.mfa.listFactors();
        if (factorsError) {
          if (active) {
            setError(friendlyAuthError(factorsError));
            setLoading(false);
          }
          return;
        }
        const list = factors?.totp ?? [];
        const verified = list.find((f) => f.status === "verified") ?? null;

        // Remove old unverified factors so a new setup starts clean.
        for (const f of list) {
          if (f.status !== "verified") {
            try {
              await sb.auth.mfa.unenroll({ factorId: f.id });
            } catch {
              // An unverified leftover does not block a new setup.
            }
          }
        }

        if (!active) return;
        if (verified && aal && aal.currentLevel === "aal1" && aal.nextLevel === "aal2") {
          router.replace("/account/sign-in");
          return;
        }
        setFactor(verified ? { id: verified.id, friendlyName: verified.friendly_name ?? "Authenticator app" } : null);
        if (verified) {
          const count = await recoveryCodesRemaining();
          if (active) setRemaining(count);
        }
        setLoading(false);
      } catch (err) {
        if (active) {
          setError(friendlyAuthError(err));
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, user, router]);

  async function startEnroll() {
    setBusy(true);
    setError("");
    setNotice("");
    setCopiedSecret(false);
    try {
      const sb = getSupabase();
      const { data: factors } = await sb.auth.mfa.listFactors();
      for (const f of factors?.totp ?? []) {
        if (f.status !== "verified") {
          try {
            await sb.auth.mfa.unenroll({ factorId: f.id });
          } catch {
            // Ignore old unverified factors that cannot be removed.
          }
        }
      }
      const { data, error: enrollError } = await sb.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Spawn authenticator",
      });
      if (enrollError || !data) {
        setError(friendlyAuthError(enrollError));
        return;
      }
      if (data.type !== "totp" || !data.totp) {
        setError("The authenticator setup did not return a key. Try again.");
        return;
      }
      setEnrollment({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function cancelEnroll() {
    if (!enrollment) return;
    setBusy(true);
    setError("");
    try {
      await getSupabase().auth.mfa.unenroll({ factorId: enrollment.factorId });
    } catch {
      // The unverified factor can stay; the next setup clears it.
    }
    setEnrollment(null);
    setEnrollCode("");
    setBusy(false);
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
      const sb = getSupabase();
      const { error: verifyError } = await sb.auth.mfa.challengeAndVerify({
        factorId: enrollment.factorId,
        code,
      });
      if (verifyError) {
        setError(friendlyAuthError(verifyError));
        return;
      }
      const { data: factors } = await sb.auth.mfa.listFactors();
      const verified = factors?.totp?.find((f) => f.id === enrollment.factorId) ?? null;
      setFactor(verified ? { id: verified.id, friendlyName: verified.friendly_name ?? "Authenticator app" } : { id: enrollment.factorId, friendlyName: "Authenticator app" });
      setEnrollment(null);
      setEnrollCode("");
      setNotice("Authenticator app is on. Save your recovery codes now.");

      const result = await generateRecoveryCodes();
      if (result.ok) {
        setCodes(result.codes);
        setRemaining(result.codes.length);
      } else {
        setRemaining(0);
        setError(result.error);
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function createCodes() {
    setBusy(true);
    setError("");
    setNotice("");
    setCopiedCodes(false);
    const result = await generateRecoveryCodes();
    if (result.ok) {
      setCodes(result.codes);
      setRemaining(result.codes.length);
      setNotice("New recovery codes created. Save them now. They will not be shown again.");
    } else {
      setError(result.error);
    }
    setBusy(false);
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

  if (authLoading || loading) {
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
      description="Use an authenticator app for a second step at sign in. Keep your recovery codes somewhere safe."
      footnote={
        <>
          <Link href="/account" className="rounded font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep">
            Back to your account
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <p role="alert" className="mb-5 rounded-[12px] border border-danger/25 bg-danger/[0.08] px-3.5 py-2.5 text-sm leading-relaxed text-danger">
          The account service is not set up in this build.
        </p>
      )}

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

        {!factor && !enrollment && (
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
              <li>Enter the 6-digit code to turn it on. You will get 10 recovery codes to save.</li>
            </ol>
            <Button type="button" variant="primary" className="w-full" loading={busy} onClick={() => void startEnroll()}>
              Set up authenticator app
            </Button>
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
                <Button type="button" variant="ghost" onClick={() => void cancelEnroll()}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        {factor && (
          <>
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-subtle bg-surface px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{factor.friendlyName}</p>
                <p className="mt-0.5 text-xs text-ink-3">Authenticator app</p>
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
                      setNotice("Recovery codes are saved. Keep them somewhere safe.");
                    }}
                  >
                    I have saved these codes
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="label">Recovery codes</p>
                  <h2 className="mt-1 font-display text-[26px] leading-tight text-ink">A way back in.</h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">
                    {remaining === null
                      ? "Check whether your recovery codes are set up."
                      : remaining > 0
                        ? `${remaining} recovery ${remaining === 1 ? "code" : "codes"} left.`
                        : "No recovery codes left. Generate a new set now."}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-3">
                    A recovery code lets you sign in if you lose your authenticator app. It turns the authenticator app off, so
                    set it up again after you use one. A new set replaces all old codes.
                  </p>
                </div>
                <Button
                  type="button"
                  variant={remaining && remaining > 0 ? "secondary" : "primary"}
                  className="w-full"
                  loading={busy}
                  onClick={() => void createCodes()}
                >
                  {remaining && remaining > 0 ? "Replace recovery codes" : "Generate recovery codes"}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </AuthShell>
  );
}
