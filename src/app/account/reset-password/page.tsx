import type { Metadata } from "next";
import ResetPasswordClient from "./ResetPasswordClient";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Set a new password for your Spawn account.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordClient />;
}
