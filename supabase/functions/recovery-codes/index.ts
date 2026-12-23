// Supabase Edge Function: recovery-codes
// Deploy from the Supabase dashboard (Edge Functions) with "Verify JWT" on.
// Actions:
//   { action: "generate" }      -> makes 10 codes (needs a session verified with 2FA / aal2)
//   { action: "redeem", code }  -> checks one code, turns off the authenticator app, removes all codes
//
// Environment values SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// The service role key never reaches the browser.

import { createClient } from "npm:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 16;
const CODE_COUNT = 10;
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function lockedResponse(retryAfter: number): Response {
  return new Response(JSON.stringify({ error: "too_many_attempts", retry_after: retryAfter }), {
    status: 429,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Retry-After": String(retryAfter) },
  });
}

function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function formatCode(code: string): string {
  return code.match(/.{1,4}/g)!.join("-");
}

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[bytes[i]! % ALPHABET.length];
  return code;
}

async function hashCode(code: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizeCode(code));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function jwtPayload(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1] ?? "";
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "server_not_configured" }, 500);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "no_authorization" }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  const user = userData?.user;
  if (userError || !user) return json({ error: "no_authorization" }, 401);

  async function recordFailure(userId: string): Promise<{ locked: boolean; retryAfter: number }> {
    const { data: current } = await admin
      .from("recovery_code_attempts")
      .select("failed_attempts")
      .eq("user_id", userId)
      .maybeSingle();
    const attempts = (current?.failed_attempts ?? 0) + 1;
    if (attempts >= MAX_ATTEMPTS) {
      const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000).toISOString();
      await admin.from("recovery_code_attempts").upsert({
        user_id: userId,
        failed_attempts: 0,
        locked_until: lockedUntil,
        updated_at: new Date().toISOString(),
      });
      return { locked: true, retryAfter: LOCK_MINUTES * 60 };
    }
    await admin.from("recovery_code_attempts").upsert({
      user_id: userId,
      failed_attempts: attempts,
      locked_until: null,
      updated_at: new Date().toISOString(),
    });
    return { locked: false, retryAfter: 0 };
  }

  let body: { action?: string; code?: string };
  try {
    body = (await req.json()) as { action?: string; code?: string };
  } catch {
    return json({ error: "invalid_body" }, 400);
  }

  if (body.action === "generate") {
    // Only a session that passed the second factor may make recovery codes.
    const claims = jwtPayload(token);
    if (claims.aal !== "aal2") return json({ error: "aal2_required" }, 403);

    const codes: string[] = [];
    const seen = new Set<string>();
    while (codes.length < CODE_COUNT) {
      const code = randomCode();
      if (seen.has(code)) continue;
      seen.add(code);
      codes.push(code);
    }

    const { error: clearError } = await admin.from("mfa_recovery_codes").delete().eq("user_id", user.id);
    if (clearError) return json({ error: "store_failed" }, 500);

    const rows = await Promise.all(
      codes.map(async (code) => ({ user_id: user.id, code_hash: await hashCode(code) }))
    );
    const { error: insertError } = await admin.from("mfa_recovery_codes").insert(rows);
    if (insertError) return json({ error: "store_failed" }, 500);

    return json({ codes: codes.map(formatCode) });
  }

  if (body.action === "redeem") {
    const code = typeof body.code === "string" ? body.code : "";

    const { data: attemptRow } = await admin
      .from("recovery_code_attempts")
      .select("locked_until")
      .eq("user_id", user.id)
      .maybeSingle();
    if (attemptRow?.locked_until) {
      const msLeft = new Date(attemptRow.locked_until).getTime() - Date.now();
      if (msLeft > 0) return lockedResponse(Math.max(1, Math.ceil(msLeft / 1000)));
    }

    if (normalizeCode(code).length !== CODE_LENGTH) {
      const failure = await recordFailure(user.id);
      return failure.locked ? lockedResponse(failure.retryAfter) : json({ error: "invalid_code" }, 400);
    }

    const hash = await hashCode(code);
    const { data: match, error: lookupError } = await admin
      .from("mfa_recovery_codes")
      .select("id")
      .eq("user_id", user.id)
      .eq("code_hash", hash)
      .maybeSingle();
    if (lookupError) return json({ error: "store_failed" }, 500);
    if (!match) {
      const failure = await recordFailure(user.id);
      return failure.locked ? lockedResponse(failure.retryAfter) : json({ error: "invalid_code" }, 400);
    }

    // Find the user's verified authenticator factors through the admin API.
    const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
    const userRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.id}`, { headers });
    if (!userRes.ok) return json({ error: "admin_failed" }, 500);
    const fullUser = (await userRes.json()) as {
      factors?: { id?: string; factor_type?: string; status?: string }[];
    };
    const factors = (fullUser.factors ?? []).filter(
      (f) => f.factor_type === "totp" && f.status === "verified" && typeof f.id === "string"
    );
    if (factors.length === 0) {
      // No authenticator is on. Clean up old codes and report success.
      await admin.from("mfa_recovery_codes").delete().eq("user_id", user.id);
      await admin.from("recovery_code_attempts").delete().eq("user_id", user.id);
      return json({ ok: true, factors_removed: 0 });
    }

    for (const factor of factors) {
      const delRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.id}/factors/${factor.id}`, {
        method: "DELETE",
        headers,
      });
      if (!delRes.ok) return json({ error: "factor_delete_failed" }, 500);
    }

    const { error: deleteError } = await admin.from("mfa_recovery_codes").delete().eq("user_id", user.id);
    if (deleteError) return json({ error: "store_failed" }, 500);

    await admin.from("recovery_code_attempts").delete().eq("user_id", user.id);

    return json({ ok: true, factors_removed: factors.length });
  }

  return json({ error: "unknown_action" }, 400);
});
