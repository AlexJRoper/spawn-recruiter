import type { ContractType, Role } from "./types";

export const CONTRACTS: ContractType[] = ["Commission", "Full-Time", "Part-Time"];

export const ROLE_LABELS: Record<Role, string> = {
  studio: "Studio",
  developer: "Developer",
  admin: "Curator",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  studio: "Post jobs, view ranked shortlists, hire and message.",
  developer: "Browse jobs, apply, and reply to studio invites.",
  admin: "Curate and rank shortlists for studios.",
};
