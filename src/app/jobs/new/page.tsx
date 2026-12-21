import type { Metadata } from "next";
import NewJobClient from "./NewJobClient";

export const metadata: Metadata = {
  title: "Post a job",
  description: "Post a Roblox studio job in three short steps and get a ranked shortlist of five vetted developers.",
};

export default function NewJobPage() {
  return <NewJobClient />;
}
