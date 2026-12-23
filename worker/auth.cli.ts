// Used only by the Better Auth CLI to generate the SQLite schema for D1.
// The real Worker config lives in src/auth.ts.
import { DatabaseSync } from "node:sqlite";
import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";

export const auth = betterAuth({
  database: new DatabaseSync(":memory:"),
  emailAndPassword: { enabled: true },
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
  plugins: [twoFactor()],
});
