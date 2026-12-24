import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, twoFactorClient } from "better-auth/client/plugins";

// In production the site and the API share the Worker origin. Local dev runs
// Next on :3000 and the Worker on :8787, so point the client at the Worker.
const explicitUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
const isLocalDev =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
const baseURL = explicitUrl || (isLocalDev && process.env.NODE_ENV === "development" ? "http://localhost:8787" : "");

export const authClient = createAuthClient({
  ...(baseURL ? { baseURL } : {}),
  plugins: [
    twoFactorClient(),
    inferAdditionalFields({
      user: {
        accountType: { type: "string", required: true, input: true },
        role: { type: "string", required: false, input: false },
        twoFactorEnabled: { type: "boolean", required: false, input: false },
      },
    }),
  ],
});

export type AuthUser = typeof authClient.$Infer.Session.user;
export type AuthSession = typeof authClient.$Infer.Session.session;

/** Headers that carry a Turnstile token to the Worker auth routes. */
export function captchaHeaders(token: string): Record<string, string> {
  return token ? { "x-captcha-response": token } : {};
}
