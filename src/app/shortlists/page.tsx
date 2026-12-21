import type { Metadata } from "next";
import ShortlistsClient from "./ShortlistsClient";

export const metadata: Metadata = {
  title: "Shortlists",
  description: "Hand-curated, ranked shortlists of vetted Roblox developers for each open studio job.",
};

export default function ShortlistsPage() {
  return <ShortlistsClient />;
}
