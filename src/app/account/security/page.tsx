import type { Metadata } from "next";
import SecurityClient from "./SecurityClient";

export const metadata: Metadata = {
  title: "Security and 2FA",
  description: "Set up an authenticator app for your Spawn account and manage recovery codes.",
};

export default function SecurityPage() {
  return <SecurityClient />;
}
