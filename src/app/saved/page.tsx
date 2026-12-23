import type { Metadata } from "next";
import SavedClient from "./SavedClient";

export const metadata: Metadata = {
  title: "Saved",
  description: "Your bookmarked developers and jobs in one workspace on Spawn.",
};

export default function SavedPage() {
  return <SavedClient />;
}
