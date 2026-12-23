import type { Metadata } from "next";
import AccountClient from "./AccountClient";

export const metadata: Metadata = {
  title: "Account",
  description: "Your Spawn account details and sign-in status.",
};

export default function AccountPage() {
  return <AccountClient />;
}
