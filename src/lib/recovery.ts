import { getSupabase } from "./supabase";

type Failure = { ok: false; error: string };

async function readFunctionError(error: unknown): Promise<{ status: number; code: string }> {
  const ctx = (error as { context?: Response } | null)?.context;
  if (!ctx) return { status: 0, code: "" };
  let code = "";
  try {
    const body = (await ctx.clone().json()) as { error?: unknown };
    if (typeof body?.error === "string") code = body.error;
  } catch {
    // The body is not JSON. Use the status only.
  }
  return { status: ctx.status, code };
}

/** Create a new set of recovery codes. Needs a session verified with 2FA (aal2). */
export async function generateRecoveryCodes(): Promise<{ ok: true; codes: string[] } | Failure> {
  try {
    const { data, error } = await getSupabase().functions.invoke("recovery-codes", {
      body: { action: "generate" },
    });
    if (error) {
      const { status, code } = await readFunctionError(error);
      if (status === 401) return { ok: false, error: "Your sign-in expired. Sign in again, then try again." };
      if (code === "aal2_required" || status === 403) {
        return { ok: false, error: "Verify with your authenticator app first, then try again." };
      }
      if (status === 404) {
        return { ok: false, error: "Recovery codes are not ready. Ask the owner to deploy the recovery-codes function." };
      }
      if (code === "store_failed") {
        return { ok: false, error: "Could not save recovery codes. Check that the database setup was run." };
      }
      return { ok: false, error: "Could not create recovery codes. Ask the owner to check the recovery-codes function." };
    }
    const codes = (data as { codes?: unknown } | null)?.codes;
    if (!Array.isArray(codes) || !codes.every((c) => typeof c === "string")) {
      return { ok: false, error: "Recovery codes came back in an unexpected form. Try again." };
    }
    return { ok: true, codes };
  } catch {
    return { ok: false, error: "Could not reach the recovery service. Try again." };
  }
}

/**
 * Use one recovery code. The server checks the code, turns off the user's
 * authenticator app and removes all old recovery codes.
 */
export async function redeemRecoveryCode(code: string): Promise<{ ok: true } | Failure> {
  try {
    const { data, error } = await getSupabase().functions.invoke("recovery-codes", {
      body: { action: "redeem", code },
    });
    if (error) {
      const { status, code: errCode } = await readFunctionError(error);
      if (status === 404) {
        return { ok: false, error: "Recovery service is not ready. Ask the owner to deploy the recovery-codes function." };
      }
      if (status === 401) return { ok: false, error: "Your sign-in expired. Start sign-in again." };
      if (errCode === "too_many_attempts" || status === 429) {
        return { ok: false, error: "Too many wrong recovery codes. Wait 15 minutes and try again." };
      }
      if (errCode === "invalid_code" || status === 400) {
        return { ok: false, error: "That recovery code is not correct or has already been used." };
      }
      if (errCode === "factor_delete_failed" || errCode === "admin_failed") {
        return { ok: false, error: "Could not turn off two-step verification. Try again." };
      }
      return { ok: false, error: "Could not check the recovery code. Try again." };
    }
    if (data && (data as { ok?: unknown }).ok === true) return { ok: true };
    return { ok: false, error: "Could not check the recovery code. Try again." };
  } catch {
    return { ok: false, error: "Could not reach the recovery service. Try again." };
  }
}

/** How many unused recovery codes the signed-in user has. Null when unknown. */
export async function recoveryCodesRemaining(): Promise<number | null> {
  try {
    const { data, error } = await getSupabase().rpc("recovery_codes_remaining");
    if (error) return null;
    return typeof data === "number" ? data : null;
  } catch {
    return null;
  }
}
