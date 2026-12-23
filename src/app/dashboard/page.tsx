import type { Metadata } from "next";
import DashboardClient from "./DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your Spawn workspace overview, metrics, and recent activity.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
