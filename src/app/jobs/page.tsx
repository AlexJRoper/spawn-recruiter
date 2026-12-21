import type { Metadata } from "next";
import JobsClient from "./JobsClient";

export const metadata: Metadata = {
  title: "Jobs",
  description: "Open Roblox studio jobs. Commissions and part-time work from verified studios, with 0% platform fee.",
};

export default function JobsPage() {
  return <JobsClient />;
}
