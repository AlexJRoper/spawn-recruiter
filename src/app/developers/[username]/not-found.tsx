import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { LinkButton } from "@/components/ui";

export default function DeveloperNotFound() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="shell py-14 sm:py-20 2xl:py-24">
        <div className="grid grid-cols-1 overflow-hidden rounded-[26px] border border-strong bg-elevated lg:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="p-7 sm:p-12 lg:p-16 2xl:p-20">
            <p className="label">404 · Developer not found</p>
            <h1 className="font-display mt-5 max-w-xl text-[44px] leading-[0.96] text-ink sm:text-[56px] lg:text-[64px] 2xl:max-w-2xl 2xl:text-[76px]">
              This profile isn&apos;t in the <span className="text-cobalt">directory.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-2 2xl:text-lg">
              No verified developer has that handle on Spawn. Check the spelling or browse the full directory.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <LinkButton href="/developers" variant="primary" size="lg">
                <ArrowLeft size={15} aria-hidden="true" />
                Back to directory
              </LinkButton>
              <Link
                href="/"
                className="group inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-ink-2 transition-colors hover:bg-ink/[0.05] hover:text-ink"
              >
                Go to home
                <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="focus-on-dark flex flex-col justify-between gap-8 border-t border-strong bg-feature p-7 text-ondark sm:p-10 lg:border-l lg:border-t-0 lg:border-feature-border 2xl:p-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">Spawn directory</p>
            <p className="font-display text-[100px] leading-[0.8] text-lime sm:text-[136px] lg:text-[116px] 2xl:text-[156px]">404</p>
            <p className="max-w-[28ch] text-sm leading-relaxed text-ondark-2 2xl:text-[15px]">
              Search by name, skill or game. Every profile lists checked Roblox stats and studio reviews.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
