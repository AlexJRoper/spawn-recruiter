export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  CHAT_ROOM: DurableObjectNamespace;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  APP_ORIGINS: string;
  /** Optional: Resend API key for verification and reset emails. */
  RESEND_API_KEY?: string;
  /** Optional: sender, e.g. "Spawn <noreply@yourdomain.com>". */
  EMAIL_FROM?: string;
  /** Optional: Turnstile secret. When set, sign-up and sign-in require a captcha token. */
  TURNSTILE_SECRET_KEY?: string;
  /** Optional: Discord OAuth2 credentials (set via Worker secrets / .dev.vars, never in git). */
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  /** Optional: Roblox OAuth2 credentials (set via Worker secrets / .dev.vars, never in git). */
  ROBLOX_CLIENT_ID?: string;
  ROBLOX_CLIENT_SECRET?: string;
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};
