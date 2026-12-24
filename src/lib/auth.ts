export type AccountType = "studio" | "developer";

type UserLike = {
  email?: string | null;
  name?: string | null;
  accountType?: unknown;
};

export function accountTypeFor(user: UserLike | null | undefined): AccountType {
  return user?.accountType === "studio" ? "studio" : "developer";
}

export function displayNameFor(user: UserLike | null | undefined): string {
  const name = typeof user?.name === "string" ? user.name.trim() : "";
  if (name) return name;
  const email = user?.email ?? "";
  return email ? email.split("@")[0]! : "Account";
}

type ErrorLike = {
  code?: unknown;
  message?: unknown;
  status?: unknown;
  error?: { code?: unknown; message?: unknown };
};

function errorCode(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  const e = error as ErrorLike;
  const raw = typeof e.code === "string" ? e.code : typeof e.error?.code === "string" ? e.error.code : "";
  return raw.toLowerCase();
}

function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (!error || typeof error !== "object") return "";
  const e = error as ErrorLike;
  const raw = typeof e.message === "string" ? e.message : typeof e.error?.message === "string" ? e.error.message : "";
  return raw.toLowerCase();
}

function errorStatus(error: unknown): number {
  if (!error || typeof error !== "object") return 0;
  const s = (error as ErrorLike).status;
  return typeof s === "number" ? s : 0;
}

/** Turn Better Auth errors into short, safe messages for the user. */
export function friendlyAuthError(error: unknown): string {
  const code = errorCode(error);
  const message = errorMessage(error);
  const status = errorStatus(error);

  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("load failed")
  ) {
    return "Could not reach the account service. Check your connection and try again.";
  }
  if (code === "invalid_email_or_password" || message.includes("invalid email or password")) {
    return "Email or password is not correct.";
  }
  if (code === "email_not_verified" || message.includes("email not verified")) {
    return "Verify your email first. Open the link we sent you.";
  }
  if (code === "user_already_exists" || code === "user_already_exists_use_another_email" || message.includes("already exists")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (code === "password_too_short" || message.includes("password too short") || message.includes("at least")) {
    return "Use at least 10 characters for your password.";
  }
  if (code === "password_too_long" || message.includes("password too long")) {
    return "Use 128 characters or fewer for your password.";
  }
  if (code === "invalid_email" || message.includes("invalid email")) {
    return "Enter a valid email address.";
  }
  if (
    code === "verification_failed" ||
    code === "missing_response" ||
    code === "captcha_verification_failed" ||
    message.includes("captcha") ||
    message.includes("security check")
  ) {
    return "The security check failed. Complete it again and retry.";
  }
  if (code === "too_many_attempts" || code === "rate_limit" || status === 429 || message.includes("too many requests")) {
    return "Too many attempts. Wait a few minutes and try again.";
  }
  if (code === "invalid_code" || code === "invalid_backup_code" || message.includes("invalid code") || message.includes("invalid backup code")) {
    return "That code is not correct. Check the app and try again.";
  }
  if (code === "invalid_token" || code === "token_expired" || message.includes("invalid token") || message.includes("expired")) {
    return "That link has expired. Request a new email and try again.";
  }
  if (code === "account_temporarily_locked" || code === "too_many_attempts_request_new_code") {
    return "Too many wrong codes. Wait 15 minutes and try again.";
  }
  if (code === "invalid_two_factor_cookie" || message.includes("two factor cookie")) {
    return "That code timed out. Start sign-in again.";
  }
  if (code === "totp_not_enabled" || code === "two_factor_not_enabled") {
    return "Authenticator app sign-in is not on for this account.";
  }
  if (code === "invalid_password" || message.includes("invalid password")) {
    return "That password is not correct.";
  }
  if (code === "email_already_verified" || message.includes("already verified")) {
    return "This email is already verified. Sign in instead.";
  }
  if (code === "password_already_set" || message.includes("password already set")) {
    return "This account already has a password.";
  }
  return "Something went wrong. Try again.";
}

/** Map an error code from an email link to the same friendly messages. */
export function friendlyAuthErrorCode(code: string | null | undefined): string {
  const c = (code ?? "").toLowerCase();
  if (c === "invalid_token" || c === "token_expired" || c === "otp_expired" || c === "access_denied") {
    return "That link has expired. Request a new email and try again.";
  }
  if (c === "user_not_found") {
    return "That account no longer exists. Create a new account.";
  }
  if (c === "invalid_user") {
    return "That link does not match the account that is signed in. Sign out and open the link again.";
  }
  return "That link is not valid. Request a new email and try again.";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

