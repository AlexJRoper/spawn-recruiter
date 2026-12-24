import type { ContractType, Role } from "./types";

export const CONTRACTS: ContractType[] = ["Commission", "Full-Time", "Part-Time"];

export const ROLE_LABELS: Record<Role, string> = {
  studio: "Studio",
  developer: "Developer",
  admin: "Curator",
};

// Cloudflare Turnstile widget "Spawn". Site keys are public and safe in the browser.
export const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "0x4AAAAAAG92QGZxAD3-lhtG";

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  studio: "Post jobs, view ranked shortlists, hire and message.",
  developer: "Browse jobs, apply, and reply to studio invites.",
  admin: "Curate and rank shortlists for studios.",
};
