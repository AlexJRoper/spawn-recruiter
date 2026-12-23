import type { Metadata } from "next";
import SignInClient from "./SignInClient";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Spawn account with your email and password.",
};

export default function SignInPage() {
  return <SignInClient />;
}
