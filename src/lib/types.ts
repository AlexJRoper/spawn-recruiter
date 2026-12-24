export type Role = "studio" | "developer" | "admin";

export type DevRole = "Scripter / Luau" | "Builder" | "UI/UX" | "3D Modeler" | "Animator" | "VFX";

export const DEV_ROLES: DevRole[] = [
  "Scripter / Luau",
  "Builder",
  "UI/UX",
  "3D Modeler",
  "Animator",
  "VFX",
];

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  game: string;
  gameUrl?: string;
  role: string;
  visits: number;
  stack: string[];
  cover: string; // CSS gradient used as a stylized cover
  coverTag: string;
}

export interface Review {
  id: string;
  author: string;
  studio: string;
  rating: number;
  quote: string;
  date: string;
  project: string;
}

export interface Developer {
  id: string;
  username: string;
  name: string;
  role: DevRole;
  bio: string;
  longBio: string;
  skills: string[];
  hourlyRate: number;
  projectRate: number;
  visits: number;
  rating: number;
  completedProjects: number;
  location: string;
  timezone: string;
  available: boolean;
  online: boolean;
  verified: boolean;
  robloxId: string;
  joinedAt: number;
  accent: string;
  stats: {
    visitsContributed: number;
    likes: number;
    favorites: number;
    gamesPublished: number;
    experienceYears: number;
    responseHours: number;
  };
  portfolio: PortfolioItem[];
  reviews: Review[];
}

export interface Studio {
  id: string;
  name: string;
  handle: string;
  initials: string;
  accent: string;
  plan: "free" | "studio-pro" | "shortlist";
  verified: boolean;
  location: string;
}

export type ContractType = "Commission" | "Full-Time" | "Part-Time";
export type PayUnit = "fixed" | "hourly" | "robux";

export interface Job {
  id: string;
  studioId: string;
  title: string;
  role: DevRole;
  description: string;
  payUnit: PayUnit;
  payAmount: number; // USD for fixed/hourly; Robux amount for robux
  contractType: ContractType;
  skills: string[];
  requirements: string[];
  timeline: string;
  postedAt: number;
  status: "open" | "closed";
  applicants: number;
  /** Simulated applicants (developer ids) */
  applicantIds: string[];
}

export interface ShortlistEntry {
  devId: string;
  fitScore: number;
  note: string;
}

export interface Shortlist {
  id: string;
  jobId: string;
  title: string;
  createdAt: number;
  status: "delivered" | "pending";
  entries: ShortlistEntry[];
  invited: string[]; // dev ids invited to the job
}

export type AuthorKind = "me" | "developer" | "studio" | "system" | "curator";

export interface Offer {
  id: string;
  status: "pending" | "accepted" | "declined";
  title: string;
  amount: string;
  contractType: ContractType;
  timeline: string;
  note: string;
  jobId?: string;
}

export interface Message {
  id: string;
  authorId: string;
  authorName: string;
  authorKind: AuthorKind;
  body: string;
  ts: number;
  kind: "text" | "code" | "offer" | "system" | "attachment";
  code?: string;
  codeLang?: string;
  attachment?: { name: string; meta: string; kind: "image" | "file"; cover: string };
  offer?: Offer;
  reactions?: Record<string, string[]>;
  pinned?: boolean;
  replyTo?: { id: string; authorName: string; body: string };
}

export interface Conversation {
  id: string;
  kind: "room" | "dm";
  name: string;
  topic?: string;
  /** for DM: the developer on the other side */
  devId?: string;
  unread: number;
  messages: Message[];
}

export interface Toast {
  id: string;
  title: string;
  detail?: string;
  tone: "success" | "info" | "warning" | "danger";
}

export type ApplicationStatus = "submitted" | "reviewing" | "shortlisted" | "declined";

export interface Application {
  id: string;
  jobId: string;
  devId: string;
  ts: number;
  note: string;
  status?: ApplicationStatus;
}

export type ReportStatus = "open" | "reviewed" | "resolved";

export interface SafetyReport {
  id: string;
  targetType: "developer" | "job";
  targetId: string;
  targetName: string;
  reason: string;
  details: string;
  reporter: string;
  ts: number;
  status: ReportStatus;
}

export interface PricingOrder {
  id: string;
  plan: "studio-pro" | "shortlist";
  billing: "monthly" | "annual";
  currency: "USD";
  amount: number;
  ts: number;
}
