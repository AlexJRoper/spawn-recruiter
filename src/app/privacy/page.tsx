import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { LinkButton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How the Spawn demo handles data: everything stays in your browser.",
};

const SECTIONS = [
  {
    n: "01",
    title: "Your workspace stays in your browser.",
    body: "Spawn is a working demo. The workspace data you create here, such as posted jobs, messages, offers, shortlist edits and applications, is stored in your own browser using local storage. It is not sent to a server.",
  },
  {
    n: "02",
    title: "Checkout is a demo.",
    body: "Demo checkout collects a work email and a test card number only to show the flow. Nothing is charged, and no payment details leave the page. Clear your browser storage or use Reset demo data to remove your workspace edits.",
  },
  {
    n: "03",
    title: "Profiles are sample data.",
    body: "The seeded developers, studios and reviews are sample data for the demo. They do not describe real people or real contracts.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <section className="relative overflow-hidden border-b border-strong">
          <div className="page-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative shell pb-12 pt-12 sm:pb-14 sm:pt-16 lg:pb-16 lg:pt-20 2xl:pb-20 2xl:pt-24">
            <p className="label flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
              Privacy · Demo policy
            </p>
            <h1 className="font-display mt-5 max-w-3xl text-[44px] leading-[0.96] text-ink sm:text-[60px] lg:text-[66px] 2xl:max-w-4xl 2xl:text-[84px]">
              What this demo <span className="text-cobalt">stores.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-[17px] 2xl:text-lg">
              In short: this demo keeps your work in your browser, takes no real payments and uses sample profiles.
            </p>
          </div>
        </section>

        <section className="shell grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-14 lg:py-20 2xl:grid-cols-[minmax(0,1fr)_400px] 2xl:gap-16 2xl:py-24">
          <div className="min-w-0">
            <p className="label mb-6">Last updated · December 2026</p>
            <div className="border-t border-ink/80">
              {SECTIONS.map((section) => (
                <section key={section.n} className="border-b border-strong py-7 first:pt-8 sm:py-9 2xl:py-11 2xl:first:pt-10">
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-[28px] leading-none text-cobalt">{section.n}</span>
                    <h2 className="font-display text-[28px] leading-[1.08] text-ink sm:text-[32px] 2xl:text-[38px]">{section.title}</h2>
                  </div>
                  <p className="mt-4 max-w-[64ch] pl-0 text-[15px] leading-relaxed text-ink-2 sm:pl-[52px] sm:text-base 2xl:max-w-[68ch] 2xl:text-[17px]">
                    {section.body}
                  </p>
                </section>
              ))}
            </div>
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <div className="focus-on-dark rounded-[22px] border border-feature-border bg-feature p-6 text-ondark 2xl:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime">The short version</p>
              <ul className="mt-5 space-y-3.5 text-sm leading-snug text-ondark">
                {["No account and no server storage.", "Test card only. Nothing is charged.", "Reset demo data clears workspace edits."].map(
                  (line) => (
                    <li key={line} className="flex gap-3">
                      <Check size={15} strokeWidth={2.4} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
                      {line}
                    </li>
                  )
                )}
              </ul>
            </div>
            <div className="rounded-[18px] border border-strong bg-surface p-5 2xl:p-6">
              <p className="font-display text-[24px] leading-tight text-ink 2xl:text-[28px]">Read next</p>
              <div className="mt-2 flex flex-col items-start gap-1">
                <Link
                  href="/terms"
                  className="group rounded-full text-sm font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep hover:decoration-cobalt"
                >
                  Terms of the demo
                  <ArrowUpRight size={14} className="ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
              </div>
              <LinkButton href="/jobs/new" variant="secondary" className="mt-4 w-full">
                Start a job brief
              </LinkButton>
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
