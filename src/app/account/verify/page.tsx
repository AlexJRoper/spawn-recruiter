import type { Metadata } from "next";
import VerifyClient from "./VerifyClient";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Verify your email address for your Spawn account.",
};

export default function VerifyPage() {
  return <VerifyClient />;
}
