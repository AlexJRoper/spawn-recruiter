import type { Metadata } from "next";
import ForgotPasswordClient from "./ForgotPasswordClient";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Ask for a link to reset your Spawn account password.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
