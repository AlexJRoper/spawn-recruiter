import { env, waitUntil } from "cloudflare:workers";
import { betterAuth } from "better-auth";
import { captcha, genericOAuth, twoFactor } from "better-auth/plugins";
import type { Env } from "./env";

type AuthEnv = Pick<
  Env,
  | "DB"
  | "BETTER_AUTH_URL"
  | "BETTER_AUTH_SECRET"
  | "APP_ORIGINS"
  | "RESEND_API_KEY"
  | "EMAIL_FROM"
  | "TURNSTILE_SECRET_KEY"
  | "DISCORD_CLIENT_ID"
  | "DISCORD_CLIENT_SECRET"
  | "ROBLOX_CLIENT_ID"
  | "ROBLOX_CLIENT_SECRET"
>;

export function trustedOrigins(env: AuthEnv): string[] {
  return env.APP_ORIGINS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function sendEmail(
  e: AuthEnv,
  to: string,
  subject: string,
  text: string
): Promise<void> {
  if (e.RESEND_API_KEY) {
    const from = e.EMAIL_FROM || "Spawn <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${e.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!res.ok) {
      console.error("Email send failed", res.status, await res.text());
    }
    return;
  }
  // No email provider is set yet. Log the message so the owner can read the
  // link in `wrangler tail`. Set RESEND_API_KEY to send real email.
  console.log(`[email:not-sent] to=${to} subject=${JSON.stringify(subject)} body=${JSON.stringify(text)}`);
}

export function createAuth(e: AuthEnv) {
  const secure = e.BETTER_AUTH_URL.startsWith("https://");
  const plugins = [twoFactor()];
  if (e.ROBLOX_CLIENT_ID && e.ROBLOX_CLIENT_SECRET) {
    plugins.push(
      genericOAuth({
        config: [
          {
            providerId: "roblox",
            name: "Roblox",
            discoveryUrl: "https://apis.roblox.com/oauth/.well-known/openid-configuration",
            clientId: e.ROBLOX_CLIENT_ID,
            clientSecret: e.ROBLOX_CLIENT_SECRET,
            scopes: ["openid", "profile"],
            pkce: true,
            mapProfileToUser: (profile) => {
              const sub = String(profile.sub ?? profile.id ?? "");
              const username =
                typeof profile.preferred_username === "string" && profile.preferred_username.trim()
                  ? profile.preferred_username.trim()
                  : typeof profile.name === "string" && profile.name.trim()
                    ? profile.name.trim()
                    : `Roblox User ${sub}`;
              return {
                name: username,
                email: `roblox_${sub}@users.spawn.invalid`,
                emailVerified: false,
                image: typeof profile.picture === "string" ? profile.picture : undefined,
              };
            },
          },
        ],
      }) as never
    );
  }
  if (e.TURNSTILE_SECRET_KEY) {
    plugins.push(
      captcha({
        provider: "cloudflare-turnstile",
        secretKey: e.TURNSTILE_SECRET_KEY,
        endpoints: [
          "/sign-up/email",
          "/sign-in/email",
          "/request-password-reset",
          "/send-verification-email",
        ],
      }) as never
    );
  }

  return betterAuth({
    appName: "Spawn",
    baseURL: e.BETTER_AUTH_URL,
    secret: e.BETTER_AUTH_SECRET,
    database: e.DB,
    trustedOrigins: trustedOrigins(e),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      sendResetPassword: async ({ user, url }) => {
        waitUntil(sendEmail(e, user.email, "Reset your Spawn password", url));
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => {
        waitUntil(sendEmail(e, user.email, "Verify your Spawn email", url));
      },
    },
    ...(e.DISCORD_CLIENT_ID && e.DISCORD_CLIENT_SECRET
      ? {
          socialProviders: {
            discord: {
              clientId: e.DISCORD_CLIENT_ID,
              clientSecret: e.DISCORD_CLIENT_SECRET,
              prompt: "consent",
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        accountType: {
          type: ["studio", "developer"],
          required: true,
          defaultValue: "developer",
          input: true,
        },
        role: {
          type: ["member", "curator", "owner"],
          required: true,
          defaultValue: "member",
          input: false,
        },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      defaultCookieAttributes: secure
        ? { httpOnly: true, sameSite: "none", secure: true }
        : { httpOnly: true, sameSite: "lax", secure: false },
      backgroundTasks: { handler: waitUntil },
    },
    plugins,
  });
}

export const auth = createAuth(env as unknown as AuthEnv);
