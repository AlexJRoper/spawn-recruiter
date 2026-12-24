import type { Developer, Job } from "./types";

export type RiskLevel = "low" | "medium" | "high";

export interface RiskFlag {
  id: string;
  label: string;
  reason: string;
  severity: "medium" | "high";
}

export interface RiskAnalysis {
  score: number; // 0 (safest) to 100 (highest risk)
  level: RiskLevel;
  flags: RiskFlag[];
}

interface Rule {
  id: string;
  label: string;
  reason: string;
  severity: "medium" | "high";
  weight: number;
  pattern: RegExp;
}

const SCAM_RULES: Rule[] = [
  {
    id: "cookie-phish",
    label: "Credential / cookie request",
    reason: "Never share passwords, cookies, .ROBLOSECURITY tokens, or HAR files with anyone.",
    severity: "high",
    weight: 60,
    pattern: /(\.roblosecurity|har\s*file|session\s*cookie|send\s+(me\s+)?your\s+(password|cookie|login)|2fa\s*code|verification\s*code)/i,
  },
  {
    id: "upfront-fee",
    label: "Upfront deposit or fee",
    reason: "Legitimate studios do not ask developers to pay a deposit, bond, or Robux fee to start work.",
    severity: "high",
    weight: 45,
    pattern: /(pay\s+(upfront|first|a\s+deposit)|security\s+deposit|send\s+\d*\s*robux\s+(first|to\s+verify)|verification\s+fee|entry\s+fee)/i,
  },
  {
    id: "off-platform-crypto",
    label: "Irreversible off-platform payment",
    reason: "Crypto, gift cards, and PayPal Friends & Family have zero buyer/seller protection.",
    severity: "high",
    weight: 35,
    pattern: /(friends\s*(&|and)\s*family|gift\s*card|itunes\s*card|steam\s*card|crypto\s*only|btc\s*only|usdt\s*only|wire\s*transfer)/i,
  },
  {
    id: "free-work",
    label: "Unpaid / exposure-only offer",
    reason: "No guaranteed pay is listed — be cautious with revenue-share-only or unpaid 'test' tasks.",
    severity: "medium",
    weight: 22,
    pattern: /(for\s+exposure|no\s+pay|unpaid\s+test|free\s+work|rev[\s-]?share\s+only|percentage\s+only|paid\s+later\s+when\s+game)/i,
  },
  {
    id: "off-platform-chat",
    label: "Off-platform contact push",
    reason: "Keep initial hiring, agreements, and offer cards on Spawn so there is a clear record.",
    severity: "medium",
    weight: 18,
    pattern: /(dm\s+me\s+on\s+telegram|whatsapp\s+only|move\s+to\s+telegram|don'?t\s+use\s+spawn)/i,
  },
  {
    id: "urgency-bait",
    label: "High-pressure urgency",
    reason: "Scammers often rush decisions so you skip checking portfolios or past game ownership.",
    severity: "medium",
    weight: 15,
    pattern: /(urgent\s+pay\s+today|must\s+decide\s+in\s+\d+\s*(min|minute)|guaranteed\s+100k|double\s+your\s+robux|free\s+robux)/i,
  },
  {
    id: "plugin-backdoor",
    label: "Suspicious download / file request",
    reason: "Never run unknown .exe files, obfuscated scripts, or unverified Roblox plugins.",
    severity: "high",
    weight: 45,
    pattern: /(run\s+this\s+\.exe|download\s+my\s+launcher|disable\s+antivirus|install\s+this\s+plugin\s+file|discord\.gg\/.*free)/i,
  },
];

export function analyzeTextRisk(text: string): RiskAnalysis {
  const input = text.trim();
  if (!input) return { score: 0, level: "low", flags: [] };

  const flags: RiskFlag[] = [];
  let score = 0;

  for (const rule of SCAM_RULES) {
    if (rule.pattern.test(input)) {
      flags.push({
        id: rule.id,
        label: rule.label,
        reason: rule.reason,
        severity: rule.severity,
      });
      score += rule.weight;
    }
  }

  const clamped = Math.min(100, score);
  const level: RiskLevel = clamped >= 45 ? "high" : clamped >= 18 ? "medium" : "low";
  return { score: clamped, level, flags };
}

export function analyzeJobRisk(job: Pick<Job, "title" | "description" | "requirements">): RiskAnalysis {
  const combined = [job.title, job.description, ...job.requirements].join("\n");
  return analyzeTextRisk(combined);
}

export interface TrustScoreResult {
  score: number; // 0 to 100
  tier: "Trusted" | "Verified" | "Watch";
  reasons: string[];
}

export function developerTrustScore(dev: Developer): TrustScoreResult {
  let score = 40;
  const reasons: string[] = [];

  if (dev.verified && dev.robloxId) {
    score += 25;
    reasons.push("Verified Roblox ID confirmed");
  }
  if (dev.completedProjects >= 10) {
    score += 15;
    reasons.push(`${dev.completedProjects} completed projects`);
  } else if (dev.completedProjects >= 3) {
    score += 8;
    reasons.push(`${dev.completedProjects} completed projects`);
  }
  if (dev.reviews.length >= 2 && dev.rating >= 4.5) {
    score += 12;
    reasons.push(`${dev.rating.toFixed(1)} rating across ${dev.reviews.length} reviews`);
  } else if (dev.reviews.length >= 1) {
    score += 6;
    reasons.push(`${dev.reviews.length} studio ${dev.reviews.length === 1 ? "review" : "reviews"}`);
  }
  if (dev.stats.responseHours <= 6) {
    score += 8;
    reasons.push(`Fast response (~${dev.stats.responseHours}h)`);
  } else if (dev.stats.responseHours <= 24) {
    score += 4;
  }

  const clamped = Math.min(100, score);
  const tier: TrustScoreResult["tier"] = clamped >= 85 ? "Trusted" : clamped >= 65 ? "Verified" : "Watch";
  return { score: clamped, tier, reasons };
}
