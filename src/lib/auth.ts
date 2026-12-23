import type { User } from "@supabase/supabase-js";

export type AccountType = "studio" | "developer";

export function accountTypeFor(user: User | null | undefined): AccountType {
  return user?.user_metadata?.account_type === "studio" ? "studio" : "developer";
}

export function displayNameFor(user: User | null | undefined): string {
  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const name = typeof meta?.display_name === "string" ? meta.display_name.trim() : "";
  if (name) return name;
  const email = user?.email ?? "";
  return email ? email.split("@")[0]! : "Account";
}

type ErrorLike = { code?: unknown; message?: unknown; name?: unknown; status?: unknown };

function errorCode(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  const e = error as ErrorLike;
  return typeof e.code === "string" ? e.code.toLowerCase() : "";
}

function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (!error || typeof error !== "object") return "";
  const e = error as ErrorLike;
  return typeof e.message === "string" ? e.message.toLowerCase() : "";
}

/** Turn Supabase auth errors into short, safe messages for the user. */
export function friendlyAuthError(error: unknown): string {
  const code = errorCode(error);
  const message = errorMessage(error);

  if (message.includes("failed to fetch") || message.includes("networkerror") || message.includes("network request failed")) {
    return "Could not reach the account service. Check your connection and try again.";
  }
  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "Email or password is not correct.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Verify your email first. Open the link we sent you.";
  }
  if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (code === "weak_password" || message.includes("password should be") || message.includes("weak password")) {
    return "Use a stronger password. Add more characters and try again.";
  }
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || message.includes("rate limit")) {
    return "Too many attempts. Wait a few minutes and try again.";
  }
  if (code === "captcha_failed" || code === "invalid_captcha" || message.includes("captcha")) {
    return "The security check failed. Complete it again and retry.";
  }
  if (code === "signup_disabled") {
    return "New accounts are closed right now.";
  }
  if (code === "otp_expired" || code === "access_denied" || message.includes("expired")) {
    return "That link has expired. Request a new email and try again.";
  }
  if (code === "same_password" || message.includes("should be different")) {
    return "Use a different password.";
  }
  if (code === "mfa_verification_failed" || code === "invalid_totp" || message.includes("invalid totp")) {
    return "That code is not correct. Check the app and try again.";
  }
  if (code === "mfa_challenge_expired" || message.includes("challenge expired")) {
    return "That code timed out. Start sign-in again.";
  }
  if (code === "mfa_totp_enroll_not_enabled" || code === "mfa_totp_verify_not_enabled") {
    return "Authenticator app sign-in is not turned on for this project.";
  }
  if (code === "mfa_factor_name_conflict") {
    return "You already have an authenticator app with that name.";
  }
  if (code === "too_many_enrolled_mfa_factors") {
    return "Too many authenticator apps are enrolled. Remove one first.";
  }
  if (code === "validation_failed" || message.includes("unable to validate email")) {
    return "Check the email and password fields and try again.";
  }
  if (message.includes("database error saving new user")) {
    return "Could not create the account. Confirm that you are 13 or older and try again.";
  }
  return "Something went wrong. Try again.";
}

/** Map an error code from an email link to the same friendly messages. */
export function friendlyAuthErrorCode(code: string | null | undefined, message?: string): string {
  const c = (code ?? "").toLowerCase();
  const m = (message ?? "").toLowerCase();
  if (c === "otp_expired" || c === "access_denied" || m.includes("expired")) {
    return "That link has expired. Request a new email and try again.";
  }
  if (c === "mfa_verification_failed") {
    return "That code is not correct. Check the app and try again.";
  }
  return "That link is not valid. Request a new email and try again.";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
