import type { Metadata } from "next";
import SafetyClient from "./SafetyClient";

export const metadata: Metadata = {
  title: "Trust & Safety",
  description: "Scam detection, developer trust scores, and user reports on Spawn.",
};

export default function SafetyPage() {
  return <SafetyClient />;
}
