import type {
  Application,
  Conversation,
  Developer,
  Job,
  PortfolioItem,
  Review,
  Shortlist,
  ShortlistEntry,
  Studio,
} from "./types";

import { asset } from "./base";

const H = 3600_000;
const D = 24 * H;

function coverUrl(file: string) {
  return `url(${asset(`/covers/${file}`)})`;
}

const GAME_COVERS: Record<string, string> = {
  "Emberfall RPG": coverUrl("emberfall.jpg"),
  "Isles of Veyra": coverUrl("isles-of-veyra.jpg"),
  "Traders of Aether": coverUrl("traders-of-aether.jpg"),
  "Realms of Ashen": coverUrl("realms-of-ashen.jpg"),
  "Neon Drift": coverUrl("neon-drift.jpg"),
  "Hollow Market": coverUrl("hollow-market.jpg"),
  "Dungeon Loop": coverUrl("dungeon-loop.jpg"),
  "Pet Isles": coverUrl("pet-isles.jpg"),
  "Tycoon Empire": coverUrl("tycoon-empire.jpg"),
};

function portfolio(
  devId: string,
  n: number,
  title: string,
  game: string,
  role: string,
  visits: number,
  stack: string[],
  description: string,
  cover: string,
  coverTag: string
): PortfolioItem {
  return {
    id: `${devId}-p${n}`,
    title,
    game,
    role,
    visits,
    stack,
    description,
    cover: GAME_COVERS[game] ?? cover,
    coverTag,
    gameUrl: `https://www.roblox.com/discover/?Keyword=${encodeURIComponent(game)}`,
  };
}

function review(devId: string, n: number, author: string, studio: string, rating: number, quote: string, date: string, project: string): Review {
  return { id: `${devId}-r${n}`, author, studio, rating, quote, date, project };
}

function dev(
  base: Omit<Developer, "joinedAt" | "stats" | "portfolio" | "reviews" | "robloxId"> & {
    joinedMonthsAgo: number;
    years: number;
    responseHours: number;
  },
  portfolioBuilder: (id: string) => PortfolioItem[],
  reviews: Review[]
): Developer {
  const now = Date.now();
  const builtPortfolio = portfolioBuilder(base.id);
  // "Visits contributed" is defined as the combined visits of the listed portfolio games.
  const visitsContributed = builtPortfolio.reduce((sum, p) => sum + p.visits, 0);
  return {
    id: base.id,
    username: base.username,
    name: base.name,
    role: base.role,
    bio: base.bio,
    longBio: base.longBio,
    skills: base.skills,
    hourlyRate: base.hourlyRate,
    projectRate: base.projectRate,
    visits: visitsContributed,
    rating: base.rating,
    completedProjects: base.completedProjects,
    location: base.location,
    timezone: base.timezone,
    available: base.available,
    online: base.online,
    verified: base.verified,
    accent: base.accent,
    robloxId: String(100_000_000 + Math.floor(base.visits / 1000) + base.completedProjects * 7919),
    joinedAt: now - base.joinedMonthsAgo * 30 * D,
    stats: {
      visitsContributed,
      likes: Math.round(visitsContributed * 0.041),
      favorites: Math.round(visitsContributed * 0.018),
      gamesPublished: Math.max(4, Math.round(base.completedProjects * 0.6)),
      experienceYears: base.years,
      responseHours: base.responseHours,
    },
    portfolio: builtPortfolio,
    reviews,
  };
}

export function seedDevelopers(): Developer[] {
  return [
    dev(
      {
        id: "dev-kai",
        username: "kaimerce",
        name: "Kai Mercer",
        role: "Scripter / Luau",
        bio: "Systems scripter for RPGs and simulators. I ship data-safe combat, inventories and quests that scale past launch day.",
        longBio:
          "I have spent five years building the systems players never see but always feel: save data, combat loops, inventories and progression. My work leans on typed Luau, ProfileService and small, testable modules. I have carried data migrations for games with 1M+ visits and zero rollback incidents.",
        skills: ["Luau", "ProfileService", "DataStores", "RemoteEvents", "OOP"],
        hourlyRate: 65,
        projectRate: 2400,
        visits: 2_400_000,
        rating: 4.8,
        completedProjects: 38,
        location: "Vancouver, CA",
        timezone: "PST (UTC-8)",
        available: true,
        online: true,
        verified: true,
        accent: "#10B981",
        joinedMonthsAgo: 16,
        years: 5,
        responseHours: 2,
      },
      (id) => [
        portfolio(id, 1, "Combat & Ability Framework", "Emberfall RPG", "Lead Scripter", 1_240_000, ["Luau", "ProfileService", "Knit"], "Server-authoritative combat with cooldown validation, ability trees and hit registration. Handles 4,000 concurrent players per server cluster.", "linear-gradient(135deg, #132a24 0%, #0f172a 55%, #1e293b 100%)", "COMBAT"),
        portfolio(id, 2, "Quest Engine with Versioned Saves", "Isles of Veyra", "Systems Scripter", 680_000, ["Luau", "DataStore2", "OOP"], "Data-driven quest engine. Designers add quests in a module without touching core code. Includes rollback-safe data migrations.", "linear-gradient(135deg, #1a2338 0%, #0c1a2e 60%, #134e4a 100%)", "QUESTS"),
        portfolio(id, 3, "Secure Trading System", "Traders of Aether", "Scripter", 460_000, ["Luau", "HTTPService", "Rate Limiting"], "Two-party trade window with server validation, duplicate-item protection and audit logs. Zero dupes since launch.", "linear-gradient(135deg, #2a1e12 0%, #1c1917 55%, #0f2a22 100%)", "TRADING"),
      ],
      [
        review("dev-kai", 1, "Maya Osei", "Ember Interactive", 5, "Kai delivered our combat system two days early and wrote docs our team still uses. Data layer has not dropped a save in 8 months.", "Nov 2026", "Combat system"),
        review("dev-kai", 2, "Daniel Park", "Aurora Play", 4.8, "Clear estimates, clean module boundaries, and fast turnaround on edge cases. Would hire again for any core system.", "Aug 2026", "Quest engine"),
        review("dev-kai", 3, "Tom Becker", "Tidepool Studio", 4.4, "Solid combat work. Sprint planning slipped by a week, but the handoff was complete.", "Mar 2026", "Combat prototype"),
        review("dev-kai", 4, "Sofia Reyes", "Aurora Play", 5, "Great systems thinker. Docs were clear and the code was easy to extend.", "Jan 2026", "Save migration"),
      ]
    ),
    dev(
      {
        id: "dev-amara",
        username: "amarabuilds",
        name: "Amara Okafor",
        role: "Builder",
        bio: "Environment artist building open worlds with strong silhouettes and clean streaming budgets. Terrain, modular kits and lighting.",
        longBio:
          "I build places players want to explore. My workflow starts with a blockout, then modular kits, then lighting passes that keep frame time low on mobile. I have shipped three front-page games and specialize in open-world hubs and RPG zones.",
        skills: ["Terrain", "Modular Kits", "Environment Art", "Lighting"],
        hourlyRate: 48,
        projectRate: 1900,
        visits: 6_100_000,
        rating: 4.6,
        completedProjects: 52,
        location: "London, UK",
        timezone: "GMT (UTC+0)",
        available: true,
        online: true,
        verified: true,
        accent: "#3B82F6",
        joinedMonthsAgo: 20,
        years: 6,
        responseHours: 3,
      },
      (id) => [
        portfolio(id, 1, "Ashen Highlands Open World", "Realms of Ashen", "Lead Environment Artist", 3_800_000, ["Terrain", "Streaming", "Lighting"], "A 4km² open world with streaming regions and a fog-of-war map. Runs at 60fps on mid-range phones.", "linear-gradient(135deg, #1e293b 0%, #0f3a3a 50%, #1c2a1e 100%)", "WORLD"),
        portfolio(id, 2, "Neon Harbor Hub", "Neon Drift", "Builder", 1_500_000, ["Modular Kits", "PBR", "Night Lighting"], "Cyberpunk social hub built from a 40-piece modular kit. Used as the permanent lobby for a racing game.", "linear-gradient(135deg, #1b1f3b 0%, #3b1d5c 55%, #0f172a 100%)", "HUB"),
        portfolio(id, 3, "Cozy Village Kit", "Hollow Market", "Environment Artist", 800_000, ["Props", "Terrain", "Stylized"], "Stylized village set with 120 props and tileable ground textures. Sold as a kit to two other studios.", "linear-gradient(135deg, #2a2416 0%, #1f2e1a 55%, #101a14 100%)", "VILLAGE"),
      ],
      [
        review("dev-amara", 1, "Sofia Reyes", "Aurora Play", 5, "Amara's world pass lifted our day-1 retention by 14%. Fast, organized and a real eye for composition.", "Oct 2026", "Open world build"),
        review("dev-amara", 2, "Tom Becker", "Tidepool Studio", 5, "The modular kit she delivered is still the backbone of two maps. Worth every dollar.", "Jul 2026", "Modular kit"),
        review("dev-amara", 3, "Maya Osei", "Ember Interactive", 3.8, "Good world pass. Needed two extra lighting revisions before sign-off.", "May 2026", "Hub lighting"),
      ]
    ),
    dev(
      {
        id: "dev-diego",
        username: "diegoui",
        name: "Diego Ramírez",
        role: "UI/UX",
        bio: "Game UI designer and scripter. Inventory systems, shops and HUDs that feel native to Roblox on every screen size.",
        longBio:
          "I design and build interfaces for Roblox games. I work in Figma first, then build with Roact or Fusion, with focus on controller and mobile parity. My UIs are tested at 375px and on console before handoff.",
        skills: ["Roact", "Fusion", "UI Animation", "Figma"],
        hourlyRate: 52,
        projectRate: 2100,
        visits: 1_100_000,
        rating: 4.2,
        completedProjects: 29,
        location: "Madrid, ES",
        timezone: "CET (UTC+1)",
        available: true,
        online: false,
        verified: true,
        accent: "#8B5CF6",
        joinedMonthsAgo: 14,
        years: 4,
        responseHours: 4,
      },
      (id) => [
        portfolio(id, 1, "Inventory & Shop Redesign", "Dungeon Loop", "UI/UX Lead", 720_000, ["Fusion", "Figma", "UI Animation"], "Rebuilt the inventory, crafting and shop flows. Reduced taps to purchase from 6 to 3 and raised shop conversion 22%.", "linear-gradient(135deg, #231942 0%, #1e1b4b 55%, #0f172a 100%)", "SHOP UI"),
        portfolio(id, 2, "Mobile-first HUD System", "Emberfall RPG", "UI Designer", 380_000, ["Roact", "Responsive", "Gamepad"], "A single HUD component set that adapts to phone, tablet, desktop and controller. 60fps transitions.", "linear-gradient(135deg, #0f2a3a 0%, #172554 55%, #0b1120 100%)", "HUD"),
      ],
      [
        review("dev-diego", 1, "Maya Osei", "Ember Interactive", 4.9, "Diego's shop redesign paid for itself in a week. The handoff files were spotless.", "Sep 2026", "Shop redesign"),
        review("dev-diego", 2, "Daniel Park", "Aurora Play", 4.7, "Strong taste, quick iterations, and he actually tests on console.", "Jun 2026", "HUD system"),
        review("dev-diego", 3, "Tom Becker", "Tidepool Studio", 3.0, "The redesign looked great, but the first build missed controller focus states. Fixes arrived late.", "Apr 2026", "Shop redesign"),
      ]
    ),
    dev(
      {
        id: "dev-yuki",
        username: "yukimodels",
        name: "Yuki Tanaka",
        role: "3D Modeler",
        bio: "Hard-surface and character props with clean topology and game-ready LODs. Blender to Roblox pipeline, no surprises.",
        longBio:
          "I model props, weapons and characters for Roblox games. Every asset ships with clean UVs, baked textures, LODs and a triangle budget agreed up front. I have modeled for three front-page simulators.",
        skills: ["Blender", "Hard Surface", "R15 Rigs", "Substance"],
        hourlyRate: 44,
        projectRate: 1600,
        visits: 3_300_000,
        rating: 4.8,
        completedProjects: 41,
        location: "Tokyo, JP",
        timezone: "JST (UTC+9)",
        available: true,
        online: true,
        verified: true,
        accent: "#EC4899",
        joinedMonthsAgo: 18,
        years: 6,
        responseHours: 5,
      },
      (id) => [
        portfolio(id, 1, "R15 Armor & Weapon Pack", "Realms of Ashen", "3D Artist", 1_900_000, ["Blender", "R15 Rigs", "LODs"], "28 armor sets and 14 weapons rigged for R15. Average 8k tris each with 3 LODs.", "linear-gradient(135deg, #2b1b2e 0%, #1e1b3b 55%, #0f172a 100%)", "ARMOR"),
        portfolio(id, 2, "Stylized Vehicle Set", "Neon Drift", "Prop Artist", 900_000, ["Substance", "PBR", "Stylized"], "12 drivable-looking vehicle props with stylized PBR textures sharing one 2K atlas.", "linear-gradient(135deg, #3b2a12 0%, #111827 55%, #1e3a5f 100%)", "VEHICLES"),
      ],
      [
        review("dev-yuki", 1, "Sofia Reyes", "Aurora Play", 5, "Assets arrived on time, under budget and at the exact triangle count promised. A pro.", "Oct 2026", "Armor pack"),
        review("dev-yuki", 2, "Tom Becker", "Tidepool Studio", 4.8, "Great communication across time zones. The LODs saved our mobile performance.", "Aug 2026", "Vehicle props"),
        review("dev-yuki", 3, "Daniel Park", "Aurora Play", 4.7, "Weapons looked sharp. One texture atlas needed a redo, fixed in a day.", "Jun 2026", "Armor pack"),
        review("dev-yuki", 4, "Maya Osei", "Ember Interactive", 5, "Fast, tidy and precise with triangle budgets.", "Mar 2026", "Weapon props"),
        review("dev-yuki", 5, "Sofia Reyes", "Aurora Play", 4.5, "Good props; needed a small LOD fix after import.", "Dec 2025", "Vehicle set"),
        review("dev-yuki", 6, "Tom Becker", "Tidepool Studio", 4.8, "Would hire again for any stylized set.", "Sep 2025", "Prop kit"),
      ]
    ),
    dev(
      {
        id: "dev-nova",
        username: "novaanim",
        name: "Nova Lindqvist",
        role: "Animator",
        bio: "Combat and traversal animation for R15. Weighty melee, clean locomotion blends, and responsive 0.2s attack windups.",
        longBio:
          "I animate by feel. Combat needs weight, and movement needs to respond before players notice. I use Moonshot and Moon Animator and deliver named, event-tagged animation sets ready for scripts.",
        skills: ["Moon Animator", "R15 Animation", "Combat", "Locomotion"],
        hourlyRate: 50,
        projectRate: 1800,
        visits: 2_000_000,
        rating: 4.8,
        completedProjects: 33,
        location: "Stockholm, SE",
        timezone: "CET (UTC+1)",
        available: true,
        online: false,
        verified: true,
        accent: "#F97316",
        joinedMonthsAgo: 15,
        years: 5,
        responseHours: 6,
      },
      (id) => [
        portfolio(id, 1, "Melee Combat Set: 24 Animations", "Emberfall RPG", "Animator", 1_100_000, ["Moon Animator", "R15", "Combat"], "Attack chains, parries, hit reactions and finishers. All clips tagged with animation events for combat scripting.", "linear-gradient(135deg, #3a1a1a 0%, #28182e 55%, #0f172a 100%)", "COMBAT"),
        portfolio(id, 2, "Parkour Locomotion Pack", "Neon Drift", "Animator", 560_000, ["Locomotion", "IK", "R15"], "Sprint, vault, slide and climb set blended by a small state machine.", "linear-gradient(135deg, #1a2a3a 0%, #1e1b4b 55%, #111827 100%)", "PARKOUR"),
      ],
      [
        review("dev-nova", 1, "Maya Osei", "Ember Interactive", 5, "The combat pack changed the whole feel of the game. Nova takes notes better than anyone I've worked with.", "Nov 2026", "Combat animation"),
        review("dev-nova", 2, "Daniel Park", "Aurora Play", 4.6, "Delivered ahead of schedule with clean naming conventions.", "Jul 2026", "Locomotion"),
        review("dev-nova", 3, "Sofia Reyes", "Aurora Play", 4.8, "Excellent weight in the attacks. A couple of loops needed trimming.", "May 2026", "Parkour set"),
      ]
    ),
    dev(
      {
        id: "dev-tariq",
        username: "tariqvfx",
        name: "Tariq Haddad",
        role: "VFX",
        bio: "Particle and beam effects that read clearly in combat and stay cheap on phones. Ability bursts, trails, weather.",
        longBio:
          "I build VFX that gives feedback without noise. Each effect is tuned for a specific budget, and I include a mobile pass with reduced emitter counts. I have covered abilities, hits, auras and full weather systems.",
        skills: ["ParticleEmitters", "Beam FX", "VFX Budgeting", "Lua Driven FX"],
        hourlyRate: 58,
        projectRate: 2200,
        visits: 1_700_000,
        rating: 4.8,
        completedProjects: 24,
        location: "Dubai, AE",
        timezone: "GST (UTC+4)",
        available: true,
        online: true,
        verified: true,
        accent: "#06B6D4",
        joinedMonthsAgo: 12,
        years: 4,
        responseHours: 3,
      },
      (id) => [
        portfolio(id, 1, "Ability VFX Library: 36 Effects", "Emberfall RPG", "VFX Artist", 980_000, ["ParticleEmitters", "Beams", "Mobile Pass"], "Fire, frost, arcane and nature ability effects. Each ships with a desktop and mobile preset.", "linear-gradient(135deg, #0f3a3a 0%, #1e3a8a 55%, #111827 100%)", "ABILITY FX"),
        portfolio(id, 2, "Seasonal Event Weather", "Hollow Market", "VFX Artist", 610_000, ["Weather", "Particles", "Lighting"], "Snowstorm and lantern festival effects with a single toggle to swap seasons.", "linear-gradient(135deg, #1e293b 0%, #0c4a6e 55%, #164e63 100%)", "WEATHER"),
      ],
      [
        review("dev-tariq", 1, "Maya Osei", "Ember Interactive", 5, "Tariq's effects look great and hold 60fps on our lowest-end test device. Rare combo.", "Oct 2026", "Ability VFX"),
        review("dev-tariq", 2, "Sofia Reyes", "Aurora Play", 4.9, "Fast, thoughtful about performance, and easy to work with.", "Aug 2026", "Event weather"),
        review("dev-tariq", 3, "Daniel Park", "Aurora Play", 4.4, "Effects look great on desktop. Mobile pass needed a second review.", "May 2026", "Event weather"),
      ]
    ),
    dev(
      {
        id: "dev-mia",
        username: "miascripts",
        name: "Mia Chen",
        role: "Scripter / Luau",
        bio: "Backend-leaning Roblox engineer. Matchmaking, anti-cheat, telemetry and server architecture for competitive games.",
        longBio:
          "I build the infrastructure that keeps competitive games fair: matchmaking queues, server-authoritative validation, anti-cheat heuristics and analytics pipelines. I write typed Luau with tests and use Rojo for version control.",
        skills: ["Luau", "Matchmaking", "Anti-Cheat", "Rojo", "Telemetry"],
        hourlyRate: 60,
        projectRate: 2500,
        visits: 1_900_000,
        rating: 4.8,
        completedProjects: 31,
        location: "Toronto, CA",
        timezone: "EST (UTC-5)",
        available: true,
        online: true,
        verified: true,
        accent: "#84CC16",
        joinedMonthsAgo: 17,
        years: 5,
        responseHours: 2,
      },
      (id) => [
        portfolio(id, 1, "Ranked Matchmaking Queue", "Neon Drift", "Backend Engineer", 1_150_000, ["Luau", "MemoryStore", "MessagingService"], "Cross-server queue using MemoryStore sorted maps. Median match fill time 22 seconds.", "linear-gradient(135deg, #14261a 0%, #0f2a3a 55%, #111827 100%)", "MATCHMAKING"),
        portfolio(id, 2, "Anti-Cheat Toolkit", "Traders of Aether", "Security Engineer", 520_000, ["Luau", "Remote Validation", "Logging"], "Server-side validation layer for movement, trades and currency. Reduced exploit reports by 93%.", "linear-gradient(135deg, #2a1414 0%, #1c1917 55%, #0f172a 100%)", "ANTI-CHEAT"),
      ],
      [
        review("dev-mia", 1, "Daniel Park", "Aurora Play", 5, "Mia's matchmaking cut queue times in half. Code quality is the best we've received from a contractor.", "Sep 2026", "Matchmaking"),
        review("dev-mia", 2, "Tom Becker", "Tidepool Studio", 4.8, "Caught exploit vectors our own team missed. Worth it.", "May 2026", "Anti-cheat audit"),
        review("dev-mia", 3, "Maya Osei", "Ember Interactive", 4.5, "Strong backend work. Estimates ran two days over, but quality was worth it.", "Feb 2026", "Anti-cheat audit"),
      ]
    ),
    dev(
      {
        id: "dev-olu",
        username: "olubuilds",
        name: "Olu Adeyemi",
        role: "Builder",
        bio: "Fast, readable maps for tycoons and simulators. Clean layouts that guide players and keep server parts low.",
        longBio:
          "I focus on tycoon, simulator and obby maps. My layouts are tested against gameplay flow before decoration, and I keep part counts low so your game stays smooth on older phones.",
        skills: ["Tycoon Maps", "Lighting", "Props", "Part Optimization"],
        hourlyRate: 38,
        projectRate: 1400,
        visits: 4_400_000,
        rating: 4.2,
        completedProjects: 46,
        location: "Lagos, NG",
        timezone: "WAT (UTC+1)",
        available: true,
        online: false,
        verified: true,
        accent: "#F59E0B",
        joinedMonthsAgo: 21,
        years: 6,
        responseHours: 7,
      },
      (id) => [
        portfolio(id, 1, "Mega Tycoon Map: 3 Biomes", "Tycoon Empire", "Map Builder", 2_600_000, ["Tycoon", "Lighting", "Optimization"], "Dropper zones, upgrade lanes and three themed biomes. Under 18k parts total.", "linear-gradient(135deg, #2a1e12 0%, #1c2a1e 55%, #111827 100%)", "TYCOON"),
        portfolio(id, 2, "Simulator Island Set", "Pet Isles", "Builder", 1_300_000, ["Simulator", "Props", "Terrain"], "Six themed islands with spawn hubs and egg zones, built for constant traversal.", "linear-gradient(135deg, #0f2a3a 0%, #164e63 55%, #1c2a1e 100%)", "ISLANDS"),
      ],
      [
        review("dev-olu", 1, "Sofia Reyes", "Aurora Play", 4.8, "Olu's maps are clean, readable and shockingly light on parts. Great value.", "Aug 2026", "Tycoon map"),
        review("dev-olu", 2, "Tom Becker", "Tidepool Studio", 4.6, "Reliable and quick. Took feedback well on the second pass.", "Apr 2026", "Simulator islands"),
        review("dev-olu", 3, "Daniel Park", "Aurora Play", 3.2, "Map needed extra passes for mobile part limits, and updates were slow for a week.", "Mar 2026", "Tycoon map"),
      ]
    ),
    dev(
      {
        id: "dev-sara",
        username: "saranovak",
        name: "Sara Novák",
        role: "UI/UX",
        bio: "UX-focused designer for menus, onboarding and accessibility. Figma systems that developers can build from directly.",
        longBio:
          "I design the full journey around a game: onboarding, menus, settings and accessibility. I deliver component libraries and motion specs, then review the build in-engine.",
        skills: ["Figma", "Design Systems", "Accessibility", "Onboarding"],
        hourlyRate: 46,
        projectRate: 1700,
        visits: 900_000,
        rating: 4.9,
        completedProjects: 22,
        location: "Prague, CZ",
        timezone: "CET (UTC+1)",
        available: true,
        online: true,
        verified: true,
        accent: "#8B5CF6",
        joinedMonthsAgo: 10,
        years: 4,
        responseHours: 3,
      },
      (id) => [
        portfolio(id, 1, "Onboarding Flow Redesign", "Pet Isles", "Product Designer", 640_000, ["Figma", "Onboarding", "Motion Spec"], "A 90-second guided first session. Day-1 retention up 9% in A/B test.", "linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #111827 100%)", "ONBOARDING"),
        portfolio(id, 2, "Accessibility & Controller Pass", "Dungeon Loop", "UX Designer", 310_000, ["Accessibility", "Gamepad", "Figma"], "Focus order, contrast tokens and controller navigation spec for every menu.", "linear-gradient(135deg, #1f2937 0%, #0f172a 60%, #134e4a 100%)", "ACCESSIBILITY"),
      ],
      [
        review("dev-sara", 1, "Daniel Park", "Aurora Play", 4.9, "Sara found friction we didn't know we had. Onboarding retention moved in the first week.", "Oct 2026", "Onboarding"),
        review("dev-sara", 2, "Maya Osei", "Ember Interactive", 4.7, "Detailed specs and good taste. Developers loved the handoff.", "Jun 2026", "Accessibility pass"),
        review("dev-sara", 3, "Sofia Reyes", "Aurora Play", 5, "Our best design handoff this year. Developers built from the Figma library without questions.", "Mar 2026", "Onboarding"),
      ]
    ),
    dev(
      {
        id: "dev-riley",
        username: "rileybuilds",
        name: "Riley Chen",
        role: "Scripter / Luau",
        bio: "Gameplay scripter in Sydney. Shops, pets, quests and clean Rojo workflows. I reply within a few hours.",
        longBio:
          "I build gameplay features for simulators and RPGs: pets, shops, quests, leaderboards and daily rewards. I work with typed Luau and Rojo so changes are tracked and reviewable.",
        skills: ["Luau", "Rojo", "GitHub Actions", "Gameplay Systems"],
        hourlyRate: 55,
        projectRate: 2000,
        visits: 1_300_000,
        rating: 4.8,
        completedProjects: 27,
        location: "Sydney, AU",
        timezone: "AEST (UTC+10)",
        available: true,
        online: true,
        verified: true,
        accent: "#10B981",
        joinedMonthsAgo: 9,
        years: 4,
        responseHours: 3,
      },
      (id) => [
        portfolio(id, 1, "Pet & Egg System", "Pet Isles", "Gameplay Scripter", 890_000, ["Luau", "Rojo", "DataStores"], "Egg hatching, rarity rolls, pet index and equip logic. Fully data-driven from a single config module.", "linear-gradient(135deg, #132a24 0%, #1e293b 55%, #111827 100%)", "PET SYSTEM"),
        portfolio(id, 2, "Daily Rewards & Battle Pass", "Dungeon Loop", "Scripter", 410_000, ["Luau", "OOP", "UI Binding"], "Streak-based daily rewards and a 30-tier pass with server-verified claims.", "linear-gradient(135deg, #2a2412 0%, #1c1917 55%, #0f2a22 100%)", "REWARDS"),
      ],
      [
        review("dev-riley", 1, "Tom Becker", "Tidepool Studio", 4.9, "Riley shipped our pet system ahead of time and documented every config option. Great communicator.", "Oct 2026", "Pet system"),
        review("dev-riley", 2, "Daniel Park", "Aurora Play", 4.7, "Clean code, small modules, no fuss. Would work with again.", "Jul 2026", "Battle pass"),
        review("dev-riley", 3, "Maya Osei", "Ember Interactive", 4.8, "Quick replies and clean Rojo setup. Would hire again.", "Apr 2026", "Daily rewards"),
      ]
    ),
    dev(
      {
        id: "dev-leo",
        username: "leovfx",
        name: "Leo Fischer",
        role: "Animator",
        bio: "Character animation for social and adventure games. Emotes, cutscenes and expressive idle sets.",
        longBio:
          "I animate characters that carry personality. Most of my work is emotes, idles, cutscene staging and camera work for adventure and social games.",
        skills: ["Moon Animator", "Emotes", "Cutscenes", "Camera Work"],
        hourlyRate: 42,
        projectRate: 1500,
        visits: 1_100_000,
        rating: 0,
        completedProjects: 19,
        location: "Berlin, DE",
        timezone: "CET (UTC+1)",
        available: false,
        online: false,
        verified: true,
        accent: "#F97316",
        joinedMonthsAgo: 8,
        years: 3,
        responseHours: 12,
      },
      (id) => [
        portfolio(id, 1, "Emote Pack: 16 Loops", "Hollow Market", "Animator", 700_000, ["Moon Animator", "Emotes", "R15"], "Looping social emotes and dances with clean loop points.", "linear-gradient(135deg, #3a1a2a 0%, #2a1a3a 55%, #111827 100%)", "EMOTES"),
        portfolio(id, 2, "Cutscene: Festival Intro", "Hollow Market", "Animator", 400_000, ["Cutscenes", "Camera"], "45-second in-engine cutscene for a seasonal event.", "linear-gradient(135deg, #2a1e12 0%, #1e1b4b 55%, #111827 100%)", "CUTSCENE"),
      ],
      []
    ),
    dev(
      {
        id: "dev-priya",
        username: "priyaui",
        name: "Priya Nair",
        role: "3D Modeler",
        bio: "Stylized props, weapons and UI icons. Cohesive art direction from one asset to a full set.",
        longBio:
          "I make stylized game assets: weapons, props, crates, pickups and matching UI icons. I deliver Substance files and Roblox-ready meshes so your team can recolor and reuse them.",
        skills: ["Substance", "Stylized", "Weapons", "UI Icons"],
        hourlyRate: 40,
        projectRate: 1500,
        visits: 2_200_000,
        rating: 4.8,
        completedProjects: 30,
        location: "Bengaluru, IN",
        timezone: "IST (UTC+5:30)",
        available: true,
        online: true,
        verified: true,
        accent: "#EC4899",
        joinedMonthsAgo: 13,
        years: 5,
        responseHours: 4,
      },
      (id) => [
        portfolio(id, 1, "Stylized Weapon Set: 20 Models", "Dungeon Loop", "3D Artist", 1_200_000, ["Substance", "Weapons", "Stylized"], "Swords, axes, bows and staves as a cohesive set with shared texture atlas.", "linear-gradient(135deg, #2a1a2e 0%, #3b1d3a 55%, #111827 100%)", "WEAPONS"),
        portfolio(id, 2, "Icon & Pickup Set", "Pet Isles", "Prop Artist", 650_000, ["UI Icons", "Props", "Substance"], "80 inventory icons and 30 pickup models that match one palette.", "linear-gradient(135deg, #1e3a3a 0%, #1e1b4b 55%, #111827 100%)", "ICONS"),
      ],
      [
        review("dev-priya", 1, "Maya Osei", "Ember Interactive", 4.9, "Priya's weapon set made our shop feel like a real game. Great consistency.", "Sep 2026", "Weapon set"),
        review("dev-priya", 2, "Daniel Park", "Aurora Play", 4.7, "Good taste, quick revisions, solid files.", "Aug 2026", "Icon set"),
        review("dev-priya", 3, "Tom Becker", "Tidepool Studio", 4.8, "Consistent palette across all 80 icons. Delivered a day early.", "Mar 2026", "Icon set"),
      ]
    ),
    dev(
      {
        id: "dev-ossian",
        username: "ossian",
        name: "Ossian Reid",
        role: "Scripter / Luau",
        bio: "Simulator economy designer and scripter. Rebirth loops, multipliers and balancing tuned for retention.",
        longBio:
          "I design and script simulator economies. Rebirth systems, multipliers, game passes and shop balancing, backed by simple spreadsheets so studios can tune without me.",
        skills: ["Luau", "Economy Design", "Game Passes", "Balancing"],
        hourlyRate: 62,
        projectRate: 2300,
        visits: 2_800_000,
        rating: 4.8,
        completedProjects: 35,
        location: "Dublin, IE",
        timezone: "GMT (UTC+0)",
        available: true,
        online: false,
        verified: true,
        accent: "#84CC16",
        joinedMonthsAgo: 22,
        years: 5,
        responseHours: 5,
      },
      (id) => [
        portfolio(id, 1, "Rebirth & Multiplier Economy", "Tycoon Empire", "Economy Designer", 1_600_000, ["Luau", "Game Passes", "Balancing"], "Rebirth loop with 12 tiers, tuned multiplier curve and pass hooks. ARPDAU up 18%.", "linear-gradient(135deg, #14261a 0%, #1e293b 55%, #111827 100%)", "ECONOMY"),
        portfolio(id, 2, "Game Pass & Product Suite", "Pet Isles", "Scripter", 1_000_000, ["ProcessReceipt", "Luau", "Analytics"], "Idempotent receipt handling for 14 products and passes with analytics events.", "linear-gradient(135deg, #0f2a3a 0%, #164e63 55%, #111827 100%)", "MONETIZATION"),
      ],
      [
        review("dev-ossian", 1, "Tom Becker", "Tidepool Studio", 4.9, "Ossian's balancing pass lifted our revenue per player. He explains the math clearly.", "Nov 2026", "Economy tuning"),
        review("dev-ossian", 2, "Daniel Park", "Aurora Play", 4.6, "Solid implementation and good docs.", "Jul 2026", "Monetization"),
        review("dev-ossian", 3, "Sofia Reyes", "Aurora Play", 4.9, "The economy model was easy to tune after handoff. Clear docs.", "Apr 2026", "Rebirth tuning"),
      ]
    ),
  ];
}

export function seedStudios(): Studio[] {
  return [
    { id: "studio-northstar", name: "Northstar Games", handle: "northstar", initials: "NG", accent: "#10B981", plan: "studio-pro", verified: true, location: "Austin, US" },
    { id: "studio-ember", name: "Ember Interactive", handle: "ember", initials: "EI", accent: "#F97316", plan: "studio-pro", verified: true, location: "Remote" },
    { id: "studio-aurora", name: "Aurora Play", handle: "aurora", initials: "AP", accent: "#3B82F6", plan: "studio-pro", verified: true, location: "Melbourne, AU" },
    { id: "studio-tidepool", name: "Tidepool Studio", handle: "tidepool", initials: "TS", accent: "#06B6D4", plan: "shortlist", verified: true, location: "Lisbon, PT" },
  ];
}

export const CURRENT_STUDIO_ID = "studio-northstar";
export const CURRENT_DEV_ID = "dev-riley";
export const CURRENT_ADMIN = { id: "admin-spawn", name: "Spawn Curator", handle: "curator" };

export function seedJobs(): Job[] {
  const now = Date.now();
  return [
    {
      id: "job-1",
      studioId: "studio-northstar",
      title: "Senior Luau Scripter: RPG Combat System",
      role: "Scripter / Luau",
      description:
        "We are building a server-authoritative combat system for our upcoming RPG, Emberfall. You will own ability execution, hit validation, cooldowns and the data layer around player loadouts. The codebase is typed Luau with Rojo, and you will work directly with our lead designer and animator.",
      payUnit: "fixed",
      payAmount: 6500,
      contractType: "Commission",
      skills: ["Luau", "ProfileService", "Combat", "RemoteEvents"],
      requirements: [
        "5+ years writing Luau for live Roblox games",
        "Shipped at least one combat or action system to launch",
        "Comfortable with server-authoritative design and exploit prevention",
        "Portfolio with playable games or detailed breakdowns",
      ],
      timeline: "6–8 weeks, starting within 2 weeks",
      postedAt: now - 2 * H,
      status: "open",
      applicants: 2,
      applicantIds: ["dev-mia", "dev-ossian"],
    },
    {
      id: "job-2",
      studioId: "studio-northstar",
      title: "UI/UX Designer: Inventory & Shop",
      role: "UI/UX",
      description:
        "Redesign our inventory, crafting and shop flows for phone, desktop and console. You will deliver a Figma system plus motion specs, then review the build in-engine with our UI scripter.",
      payUnit: "hourly",
      payAmount: 45,
      contractType: "Part-Time",
      skills: ["Figma", "UI Design", "Mobile UX", "Gamepad"],
      requirements: [
        "Portfolio of shipped game interfaces",
        "Experience designing for small screens and controllers",
        "Ability to deliver reusable component systems",
      ],
      timeline: "4 weeks, ~15 hrs/week",
      postedAt: now - 1 * D,
      status: "open",
      applicants: 1,
      applicantIds: ["dev-sara"],
    },
    {
      id: "job-3",
      studioId: "studio-ember",
      title: "Environment Builder: Open World Zone",
      role: "Builder",
      description:
        "Build a new 1.5km² open-world zone with streaming regions, three points of interest and a weather pass. Modular kit workflow required so our team can extend the zone later.",
      payUnit: "fixed",
      payAmount: 4000,
      contractType: "Commission",
      skills: ["Terrain", "Modular Kits", "Lighting", "Streaming"],
      requirements: [
        "Shipped an open-world or large map on Roblox",
        "Strong lighting and composition portfolio",
        "Keeps builds mobile-friendly (part and memory budgets)",
      ],
      timeline: "5 weeks",
      postedAt: now - 5 * H,
      status: "open",
      applicants: 1,
      applicantIds: ["dev-olu"],
    },
    {
      id: "job-4",
      studioId: "studio-aurora",
      title: "3D Weapon Modeler: Stylized Set",
      role: "3D Modeler",
      description:
        "Model 20 stylized weapons for our dungeon crawler. One cohesive set, shared textures, Roblox-ready meshes with LODs. Robux payment through group payout.",
      payUnit: "robux",
      payAmount: 150000,
      contractType: "Commission",
      skills: ["Blender", "Stylized", "Weapons", "LODs"],
      requirements: [
        "Stylized hard-surface portfolio",
        "Experience with Roblox mesh import limits",
        "Can deliver within 3 weeks",
      ],
      timeline: "3 weeks",
      postedAt: now - 1 * D - 4 * H,
      status: "open",
      applicants: 1,
      applicantIds: ["dev-yuki"],
    },
    {
      id: "job-5",
      studioId: "studio-tidepool",
      title: "VFX Artist: Seasonal Event",
      role: "VFX",
      description:
        "Create winter event VFX: snow weather, lantern bursts, gift-opening effects and a boss aura. Desktop and mobile presets required for every effect.",
      payUnit: "hourly",
      payAmount: 60,
      contractType: "Part-Time",
      skills: ["ParticleEmitters", "Beam FX", "Mobile Optimization"],
      requirements: [
        "VFX showreel with Roblox particle work",
        "Understands emitter budgets on low-end phones",
      ],
      timeline: "3 weeks, ~12 hrs/week",
      postedAt: now - 3 * D,
      status: "open",
      applicants: 1,
      applicantIds: ["dev-tariq"],
    },
    {
      id: "job-6",
      studioId: "studio-ember",
      title: "Animator: Combat Pack",
      role: "Animator",
      description:
        "Animate a 20-clip combat pack: light and heavy attacks, parry, dodge, hit reactions and a finisher. R15 rig, event-tagged clips.",
      payUnit: "fixed",
      payAmount: 3200,
      contractType: "Commission",
      skills: ["Moon Animator", "R15 Animation", "Combat"],
      requirements: [
        "Showreel of weighty melee animation",
        "Deliver named, event-tagged clips",
      ],
      timeline: "4 weeks",
      postedAt: now - 4 * D,
      status: "open",
      applicants: 2,
      applicantIds: ["dev-nova", "dev-leo"],
    },
  ];
}

export function seedShortlists(): Shortlist[] {
  const now = Date.now();
  const mk = (id: string, jobId: string, title: string, entries: ShortlistEntry[], invited: string[], ago: number): Shortlist => ({
    id,
    jobId,
    title,
    createdAt: now - ago,
    status: "delivered",
    entries,
    invited,
  });
  return [
    mk(
      "sl-1",
      "job-1",
      "Senior Luau Scripter: RPG Combat System",
      [
        { devId: "dev-kai", fitScore: 98, note: "Shipped two server-authoritative combat systems with ProfileService saves and zero rollback incidents." },
        { devId: "dev-mia", fitScore: 95, note: "Strongest backend and anti-cheat background in the pool; ideal for validated hit registration." },
        { devId: "dev-riley", fitScore: 92, note: "Typed Luau and Rojo workflow matches your codebase; fast replies and clean module boundaries." },
        { devId: "dev-ossian", fitScore: 88, note: "Deep RPG economy and data experience; can own loadout persistence alongside combat." },
        { devId: "dev-tariq", fitScore: 84, note: "Pairs combat scripting with ability VFX feedback; good fit if combat visuals are in scope." },
      ],
      ["dev-kai", "dev-riley"],
      1 * D
    ),
    mk(
      "sl-2",
      "job-2",
      "UI/UX Designer: Inventory & Shop",
      [
        { devId: "dev-diego", fitScore: 97, note: "Rebuilt a nearly identical inventory and shop flow and lifted conversion by 22%." },
        { devId: "dev-sara", fitScore: 94, note: "Strong Figma systems and accessibility work; excellent for phone and controller parity." },
        { devId: "dev-priya", fitScore: 88, note: "Adds a matching icon and pickup asset set to the UI deliverables." },
        { devId: "dev-olu", fitScore: 84, note: "Knows shop floor layouts from a builder's view; good for in-world shop signage." },
        { devId: "dev-amara", fitScore: 81, note: "Environment composition skills translate well to shop staging and lighting." },
      ],
      ["dev-diego"],
      18 * H
    ),
    mk(
      "sl-3",
      "job-3",
      "Environment Builder: Open World Zone",
      [
        { devId: "dev-amara", fitScore: 99, note: "Built a 4km² streaming open world that holds 60fps on mid-range phones. Exact match." },
        { devId: "dev-olu", fitScore: 94, note: "Excellent terrain and part budgets; reliable delivery across many time zones." },
        { devId: "dev-yuki", fitScore: 90, note: "Can supply the modular prop kit that the zone's points of interest will need." },
        { devId: "dev-priya", fitScore: 87, note: "Stylized prop sets keep the zone's art direction cohesive at low texture cost." },
        { devId: "dev-leo", fitScore: 83, note: "Available for ambient emote and cutscene touches in the points of interest." },
      ],
      [],
      14 * H
    ),
    mk(
      "sl-4",
      "job-4",
      "3D Weapon Modeler: Stylized Set",
      [
        { devId: "dev-yuki", fitScore: 96, note: "Delivered a 14-weapon pack rigged for R15 with three LODs per asset." },
        { devId: "dev-priya", fitScore: 94, note: "Her 20-piece stylized weapon set with a shared atlas is exactly this scope." },
        { devId: "dev-amara", fitScore: 86, note: "Strong composition eye; can help stage weapons in promotional renders." },
        { devId: "dev-diego", fitScore: 82, note: "Can design matching item-card art and shop icons for the set." },
        { devId: "dev-tariq", fitScore: 80, note: "Adds glow and trail effects for rare weapon tiers." },
      ],
      [],
      1 * D + 5 * H
    ),
  ];
}

export function seedConversations(): Conversation[] {
  const now = Date.now();
  return [
    {
      id: "room-general",
      kind: "room",
      name: "general-showcase",
      topic: "Share what you are building this week",
      unread: 2,
      messages: [
        {
          id: "m-g1",
          authorId: "dev-amara",
          authorName: "Amara Okafor",
          authorKind: "developer",
          body: "Finished the lighting pass on the Ashen Highlands hub. Night fog with a warm lantern path reads so much better on phones.",
          ts: now - 5 * H,
          kind: "text",
        },
        {
          id: "m-g2",
          authorId: "dev-diego",
          authorName: "Diego Ramírez",
          authorKind: "developer",
          body: "Just shipped the new shop flow to Dungeon Loop. Six taps down to three. Conversion is up 22% in the first week.",
          ts: now - 4 * H,
          kind: "text",
        },
        {
          id: "m-g3",
          authorId: "dev-tariq",
          authorName: "Tariq Haddad",
          authorKind: "developer",
          body: "WIP: snow weather for the Tidepool event. Mobile preset is at 38 emitters and still looks dense.",
          ts: now - 3 * H,
          kind: "attachment",
          attachment: { name: "snow-pass-mobile-preset.png", meta: "PNG · 1280×720 · 1.2 MB", kind: "image", cover: asset("/attachments/snow-pass-mobile-preset.png") },
        },
        {
          id: "m-g4",
          authorId: "studio-ember",
          authorName: "Ember Interactive",
          authorKind: "studio",
          body: "That looks great, Tariq. We are opening a combat animation role this week. Nova, Leo, keep an eye on the job board.",
          ts: now - 2 * H,
          kind: "text",
        },
        {
          id: "m-g5",
          authorId: "dev-nova",
          authorName: "Nova Lindqvist",
          authorKind: "developer",
          body: "Already watching it. I will apply after my current sprint closes on Friday.",
          ts: now - 95 * 60_000,
          kind: "text",
        },
      ],
    },
    {
      id: "room-luau",
      kind: "room",
      name: "luau-help",
      topic: "Code review and Luau patterns",
      unread: 0,
      messages: [
        {
          id: "m-l1",
          authorId: "dev-mia",
          authorName: "Mia Chen",
          authorKind: "developer",
          body: "Reminder for anyone validating remotes: check types on the server, not the client. Here is the guard I use everywhere.",
          ts: now - 7 * H,
          kind: "code",
          codeLang: "luau",
          code: `local function onPurchase(player: Player, productId: unknown)\n\tif type(productId) ~= "number" then return end\n\tif not VALID_PRODUCTS[productId] then return end\n\n\tlocal profile = Profiles[player]\n\tif not profile then return end\n\n\tprofile.Data.coins += VALID_PRODUCTS[productId]\nend`,
        },
        {
          id: "m-l2",
          authorId: "dev-kai",
          authorName: "Kai Mercer",
          authorKind: "developer",
          body: "One addition: wrap the grant in a session lock so a retried receipt can never double-apply. I keep a small `processedReceipts` map in the profile.",
          ts: now - 6 * H,
          kind: "text",
        },
        {
          id: "m-l3",
          authorId: "dev-riley",
          authorName: "Riley Chen",
          authorKind: "developer",
          body: "Good call. I also add a timeout on the lock in case a player leaves mid-purchase.",
          ts: now - 5 * H,
          kind: "text",
        },
      ],
    },
    {
      id: "room-alerts",
      kind: "room",
      name: "job-alerts",
      topic: "New roles that fit your skills",
      unread: 1,
      messages: [
        {
          id: "m-a1",
          authorId: "system",
          authorName: "Spawn",
          authorKind: "system",
          body: "New role: Senior Luau Scripter: RPG Combat System at Northstar Games. $6,500 USD fixed · Commission · Matches your Luau and ProfileService skills at 92%.",
          ts: now - 2 * H,
          kind: "system",
        },
        {
          id: "m-a2",
          authorId: "system",
          authorName: "Spawn",
          authorKind: "system",
          body: "New role: Animator: Combat Pack at Ember Interactive. $3,200 USD fixed · Commission · 4-week timeline.",
          ts: now - 4 * D,
          kind: "system",
        },
      ],
    },
    {
      id: "room-northstar",
      kind: "room",
      name: "studio-rpg-hire",
      topic: "Northstar Games: Senior Luau Scripter",
      unread: 0,
      messages: [
        {
          id: "m-n1",
          authorId: "studio-northstar",
          authorName: "Northstar Games",
          authorKind: "studio",
          body: "Welcome to the hiring room for the RPG combat role. We will keep scope notes and offers here.",
          ts: now - 20 * H,
          kind: "text",
        },
        {
          id: "m-n2",
          authorId: "dev-kai",
          authorName: "Kai Mercer",
          authorKind: "developer",
          body: "Thanks for the invite. I read the brief. A few questions: is the combat server-authoritative from day one, and do we own data migrations for existing players?",
          ts: now - 19 * H,
          kind: "text",
        },
        {
          id: "m-n3",
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: "Yes to both. Combat is server-authoritative and we have around 40k existing saves that need a safe migration path. Start can be Monday if we agree on scope.",
          ts: now - 18 * H,
          kind: "text",
        },
        {
          id: "m-n4",
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: "Offer for the combat system scope.",
          ts: now - 3 * H,
          kind: "offer",
          offer: {
            id: "offer-1",
            status: "pending",
            title: "Combat System: Milestone Offer",
            amount: "$6,500 USD fixed",
            contractType: "Commission",
            timeline: "6–8 weeks · start Monday",
            note: "Three milestones: framework + hit validation, abilities + cooldowns, data migration + handoff docs.",
            jobId: "job-1",
          },
        },
      ],
    },
    {
      id: "dm-dev-kai",
      kind: "dm",
      name: "Kai Mercer",
      devId: "dev-kai",
      unread: 1,
      messages: [
        {
          id: "m-k1",
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: "Hey Kai, your combat framework is the closest match we have seen for our RPG. Are you open to a 6-week commission starting this month?",
          ts: now - 26 * H,
          kind: "text",
        },
        {
          id: "m-k2",
          authorId: "dev-kai",
          authorName: "Kai Mercer",
          authorKind: "developer",
          body: "Hey! Yes, I have room from next Monday. Send over the scope doc or a short call invite and I can confirm within a day.",
          ts: now - 25 * H,
          kind: "text",
        },
        {
          id: "m-k3",
          authorId: "dev-kai",
          authorName: "Kai Mercer",
          authorKind: "developer",
          body: "One thing I would want to agree up front: how existing saves migrate. I can write that as part of the scope.",
          ts: now - 40 * 60_000,
          kind: "text",
        },
      ],
    },
    {
      id: "dm-dev-amara",
      kind: "dm",
      name: "Amara Okafor",
      devId: "dev-amara",
      unread: 0,
      messages: [
        {
          id: "m-am1",
          authorId: "dev-amara",
          authorName: "Amara Okafor",
          authorKind: "developer",
          body: "Thanks for the invite to the open-world build. I can start with a blockout and a streaming plan in the first week.",
          ts: now - 2 * D,
          kind: "text",
        },
        {
          id: "m-am2",
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: "Perfect. Our art lead will share the mood board in the room. Do you need a specific terrain size?",
          ts: now - 2 * D + 20 * 60_000,
          kind: "text",
        },
      ],
    },
    {
      id: "dm-dev-diego",
      kind: "dm",
      name: "Diego Ramírez",
      devId: "dev-diego",
      unread: 0,
      messages: [
        {
          id: "m-d1",
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: "Hi Diego, we need a shop and inventory redesign for phone and console. Does your inventory redesign case study cover crafting too?",
          ts: now - 9 * H,
          kind: "text",
        },
        {
          id: "m-d2",
          authorId: "dev-diego",
          authorName: "Diego Ramírez",
          authorKind: "developer",
          body: "It does. Crafting, shop and inventory shared one component library. I can send a 3-day plan with a Figma timeline if useful.",
          ts: now - 8 * H,
          kind: "text",
        },
      ],
    },
    {
      id: "dm-studio-northstar",
      kind: "dm",
      name: "Northstar Games",
      unread: 0,
      messages: [
        {
          id: "m-sn1",
          authorId: "studio-northstar",
          authorName: "Northstar Games",
          authorKind: "studio",
          body: "Hi Riley, we liked your pet system case study. Would you be open to a paid trial week for our combat data layer?",
          ts: now - 2 * D - 3 * H,
          kind: "text",
        },
        {
          id: "m-sn2",
          authorId: "me",
          authorName: "You",
          authorKind: "me",
          body: "Yes, I have capacity from Thursday. Send the details and I will confirm.",
          ts: now - 2 * D - 2 * H,
          kind: "text",
        },
        {
          id: "m-sn3",
          authorId: "studio-northstar",
          authorName: "Northstar Games",
          authorKind: "studio",
          body: "Paid trial week for the combat data layer.",
          ts: now - 1 * D,
          kind: "offer",
          offer: {
            id: "offer-2",
            status: "pending",
            title: "Paid Trial Week: Combat Data Layer",
            amount: "$1,200 USD fixed",
            contractType: "Commission",
            timeline: "1 week · start Thursday",
            note: "Scope: save migration plan, loadout schema and one reference module with tests.",
          },
        },
      ],
    },
  ];
}

export function seedApplications(): Application[] {
  const now = Date.now();
  return [
    { id: "app-1", jobId: "job-1", devId: "dev-mia", ts: now - 4 * H, note: "I have built two ranked combat backends and would love to own the validation layer here." },
    { id: "app-2", jobId: "job-1", devId: "dev-ossian", ts: now - 6 * H, note: "RPG economy and save data is my core work. Happy to share a migration plan." },
    { id: "app-3", jobId: "job-2", devId: "dev-sara", ts: now - 12 * H, note: "I redesigned a near-identical onboarding and shop flow last quarter." },
    { id: "app-4", jobId: "job-3", devId: "dev-olu", ts: now - 3 * H, note: "I can deliver the blockout and streaming regions in week one." },
    { id: "app-5", jobId: "job-4", devId: "dev-yuki", ts: now - 20 * H, note: "Weapon packs are my specialty. I have a 14-weapon R15 pack you can review." },
    { id: "app-6", jobId: "job-6", devId: "dev-nova", ts: now - 2 * D, note: "My 24-clip melee set is close to this scope. I can start next week." },
  ];
}
