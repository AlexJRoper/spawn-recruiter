import type { Metadata } from "next";
import ApplicationsClient from "./ApplicationsClient";

export const metadata: Metadata = {
  title: "Applications",
  description: "Track submitted applications and review incoming applicants on Spawn.",
};

export default function ApplicationsPage() {
  return <ApplicationsClient />;
}
