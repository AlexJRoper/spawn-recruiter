import type { Metadata } from "next";
import SignUpClient from "./SignUpClient";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a Spawn account as a Roblox developer or studio. You must be 13 or older. Verify your email, then sign in.",
};

export default function SignUpPage() {
  return <SignUpClient />;
}
