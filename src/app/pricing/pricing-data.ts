import { formatMoney } from "@/lib/utils";

export type Billing = "monthly" | "annual";
export type Audience = "studio" | "developer";
export type PaidPlan = "studio-pro" | "shortlist";

export const PRICES = {
  proMonthly: 35,
  proAnnualPerMonth: 28,
  proAnnualBilled: 336,
  proAnnualSaving: 84,
  oneTime: 49,
} as const;

export const usd = (amount: number) => `${formatMoney(amount)} USD`;

export const DEV_FEATURES = [
  "Verified Roblox profile and portfolio",
  "Apply to unlimited studio jobs",
  "Built-in messaging workspace",
  "Direct invites and offers from studios",
];

export const FREE_FEATURES = [
  "1 active job post on the public job board",
  "Applications land in your hiring room",
  "Browse and message developers",
  "0% platform fee",
];

export const ONE_FEATURES = [
  "1 job post and 1 curated shortlist",
  "Five vetted developers, ranked within 48 hours",
  "Fit scores and curator notes",
  "Hiring room in Messages with invite and offer cards",
  "0% platform fee",
];

export const PRO_FEATURES = [
  "Unlimited job posts",
  "Unlimited ranked shortlists of five, within 48 hours",
  "Direct message rooms with candidates",
  "Curator notes and fit scores on every candidate",
  "0% platform fee",
];

export const STUDIO_FAQ: { q: string; a: string }[] = [
  {
    q: "How does vetting work?",
    a: "The Spawn team checks every developer profile before it goes live. We confirm Roblox account ownership, review the portfolio and playable game links, and record verified stats such as visits contributed, published games and studio reviews. Curators then match candidates to your brief by hand.",
  },
  {
    q: "What does the free studio plan include?",
    a: "One active job post on the public job board, applications in your hiring room, the full developer directory and direct messages. It has a 0% platform fee. Curated shortlists and unlimited job posts are on the paid plans.",
  },
  {
    q: "How much do studio plans cost?",
    a: `The free studio plan costs ${usd(0)}. One-Time Shortlist is ${usd(PRICES.oneTime)} for one shortlist. Studio Pro is ${usd(PRICES.proMonthly)} per month, or ${usd(PRICES.proAnnualPerMonth)} per month billed annually at ${usd(PRICES.proAnnualBilled)} per year. Every plan has a 0% platform commission, and you pay developers directly.`,
  },
  {
    q: "Do we need Discord?",
    a: "No. Each hire opens a dedicated hiring room in Messages. You can invite candidates, share files and code snippets, and send offers that candidates accept or decline inside Spawn.",
  },
  {
    q: "How fast is the shortlist?",
    a: "Paid studio plans include a curated shortlist of five vetted developers, delivered within 48 hours of posting a job. Most shortlists arrive in under 36 hours. Studio Pro includes unlimited job posts and shortlists.",
  },
  {
    q: "Do developers pay anything?",
    a: "No. The developer plan is free forever, with no commission on their pay and no limit on applications.",
  },
];

export const DEV_FAQ: { q: string; a: string }[] = [
  {
    q: "Do developers pay anything?",
    a: "No. The developer plan is free forever, with no commission on your pay and no limit on applications.",
  },
  {
    q: "How does vetting work?",
    a: "The Spawn team checks every developer profile before it goes live. We confirm Roblox account ownership, review the portfolio and playable game links, and record verified stats such as visits contributed, published games and studio reviews.",
  },
  {
    q: "How do I get hired?",
    a: "Complete your profile with shipped games, skills and rates. Studios can invite you to a brief, or you can apply to jobs on the job board. Applications and invites arrive in Messages.",
  },
  {
    q: "Do I need Discord?",
    a: "No. Every application and invite opens a thread in Messages. You can share files and code snippets, and accept or decline offers inside Spawn.",
  },
];
