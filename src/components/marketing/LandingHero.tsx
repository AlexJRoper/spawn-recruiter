"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { LinkButton } from "@/components/ui";
import { LogoParticles } from "@/components/marketing/LogoParticles";
import { cn } from "@/lib/utils";

const ROLES = [
  { word: "scripter", color: "text-role-scripter" },
  { word: "builder", color: "text-role-builder" },
  { word: "3D modeler", color: "text-role-modeler" },
  { word: "UI designer", color: "text-role-ui" },
  { word: "VFX artist", color: "text-role-vfx" },
  { word: "animator", color: "text-role-animator" },
] as const;

const FACTS = ["Free studio plan", "0% platform fee", "Shortlist in 48 hours"];
const HOLD_MS = 2200;

/**
 * Centred hero with the rotating role word under "Find your next Roblox".
 * Each word has its own colour and rises in with a soft blur clear.
 * Stays still when reduced motion is requested.
 */
export function LandingHero() {
  const [index, setIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  // Fill the first screen below the banner and header, so the bottom edge of
  // the hero sits on the fold and nothing peeks below it.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const update = () => {
      const header = document.querySelector("#site-header");
      const banner = header?.previousElementSibling as HTMLElement | null;
      const offset =
        (header ? header.getBoundingClientRect().height : 0) +
        (banner ? banner.getBoundingClientRect().height : 0);
      section.style.minHeight = `calc(100dvh - ${Math.round(offset)}px)`;
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    const start = () => {
      window.clearInterval(timer);
      if (media.matches) return;
      timer = window.setInterval(() => setIndex((value) => (value + 1) % ROLES.length), HOLD_MS);
    };

    start();
    media.addEventListener("change", start);
    return () => {
      window.clearInterval(timer);
      media.removeEventListener("change", start);
    };
  }, []);

  const role = ROLES[index];

  return (
    <section
      ref={sectionRef}
      className="relative isolate flex min-h-[calc(100dvh-6.5rem)] items-center overflow-hidden border-b border-strong"
    >
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <LogoParticles />
      <div className="relative shell w-full pb-16 pt-14 text-center sm:pb-20 sm:pt-20 lg:pb-28 lg:pt-28 2xl:pb-32 2xl:pt-32">
        <h1 className="font-display rise-in mx-auto mt-0 max-w-[15ch] text-[34px] leading-[1.02] text-ink sm:max-w-none sm:text-[58px] lg:text-[72px] xl:text-[84px] 2xl:text-[98px] 3xl:text-[116px]">
          <span className="sr-only">Find your next Roblox developer, builder, scripter or designer.</span>
          <span aria-hidden="true" className="block">
            Find your next Roblox
          </span>
          <span aria-hidden="true" className="mt-0.5 flex justify-center leading-[1.08]">
            <span key={role.word} className={cn("role-in inline-block", role.color)}>
              {role.word}
            </span>
          </span>
        </h1>

        <p className="rise-late mx-auto mt-6 max-w-2xl text-[16px] leading-relaxed text-ink-2 sm:text-[18px] 2xl:max-w-3xl 2xl:text-[20px]">
          Start with one free job post, or get a curator-ranked shortlist of five developers within 48 hours. You can
          also browse the directory and message developers directly.
        </p>

        <div className="rise-later mt-8 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
          <LinkButton href="/jobs/new" variant="primary" size="lg" className="px-6 py-3 text-[15px]">
            Post a job
            <ArrowRight size={17} aria-hidden="true" />
          </LinkButton>
          <LinkButton href="/developers" variant="secondary" size="lg" className="px-6 py-3 text-[15px]">
            Browse developers
          </LinkButton>
        </div>

        <ul className="rise-later mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium text-ink-2 sm:gap-x-8 2xl:text-sm">
          {FACTS.map((fact) => (
            <li key={fact} className="flex items-center gap-1.5">
              <Check size={14} strokeWidth={2.6} className="shrink-0 text-cobalt" aria-hidden="true" />
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
