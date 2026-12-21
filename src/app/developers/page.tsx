import type { Metadata } from "next";
import DevelopersClient from "./DevelopersClient";

export const metadata: Metadata = {
  title: "Developers",
  description:
    "Browse vetted Roblox developers on Spawn. Check verified Roblox stats, published games, rates and studio reviews.",
};

export default function DevelopersPage() {
  return <DevelopersClient />;
}
