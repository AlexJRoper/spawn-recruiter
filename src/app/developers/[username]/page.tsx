import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { seedDevelopers } from "@/lib/seed";
import ProfileClient from "./ProfileClient";

// Every valid profile comes from the seeded demo roster. Prerendering those
// handles lets unknown profiles take the normal 404 path with full page HTML
// (root layout and theme script included) instead of the client-only error shell.
export const dynamicParams = false;

export function generateStaticParams() {
  return seedDevelopers().map((d) => ({ username: d.username }));
}

function findDev(username: string) {
  const handle = decodeURIComponent(username).toLowerCase();
  return seedDevelopers().find((d) => d.username.toLowerCase() === handle);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const dev = findDev(username);
  if (!dev) {
    return { title: "Developer not found", description: "No verified developer has this handle on Spawn." };
  }
  return {
    title: `${dev.name} (@${dev.username})`,
    description: `${dev.name} is a verified Roblox ${dev.role} on Spawn. ${dev.bio}`,
  };
}

export default async function DeveloperProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const dev = findDev(username);
  if (!dev) notFound();
  return <ProfileClient />;
}
