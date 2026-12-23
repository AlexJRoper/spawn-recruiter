import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using Spawn: real accounts, demo hiring features, age rules and acceptable use.",
};

const SECTIONS = [
  {
    n: "01",
    title: "Real accounts, demo hiring features.",
    body: "Accounts, email verification and two-step verification are real. Job posts, shortlists, messages, offers and checkout still run as a local demo in your browser. They do not create a real contract, hire, endorsement or payment. We will update these terms as more parts become real.",
  },
  {
    n: "02",
    title: "No real charges.",
    body: "Prices shown on the pricing page are examples. The checkout is a demo: no card is charged and no subscription starts or renews.",
  },
  {
    n: "03",
    title: "Your account.",
    body: "You must be 13 or older to use Spawn. Give accurate sign-up details. Keep your password and authenticator app safe. Do not share your account or let others use it. You are responsible for actions under your account. Tell the project team if you think your account is not safe.",
  },
  {
    n: "04",
    title: "Sample content.",
    body: "Seeded developer profiles, studios, reviews, game stats and cover art are sample content for the demo. They do not describe real people or real studios. Do not rely on them as real claims.",
  },
  {
    n: "05",
    title: "Acceptable use.",
    body: "Do not break the law. Do not attack, overload or test the service without permission from the project owner. Do not create spam accounts or try to reach another user's account. Do not upload malware or steal data. We may suspend or remove accounts that break these rules or make the service unsafe.",
  },
  {
    n: "06",
    title: "Our promise and limits.",
    body: "We work to keep the service running and safe, but we do not promise it will always be available or free of errors. The service is provided as it is. We may change or stop parts of it and may update these terms. If you keep using Spawn after a change, the new terms apply.",
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <section className="relative overflow-hidden border-b border-strong">
          <div className="page-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative shell pb-12 pt-12 sm:pb-14 sm:pt-16 lg:pb-16 lg:pt-20 2xl:pb-20 2xl:pt-24">
            <p className="label flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
              Terms · Real accounts
            </p>
            <h1 className="font-display mt-5 max-w-3xl text-[44px] leading-[0.96] text-ink sm:text-[60px] lg:text-[66px] 2xl:max-w-4xl 2xl:text-[84px]">
              The rules, in <span className="text-cobalt">plain terms.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-[17px] 2xl:text-lg">
              Spawn has real accounts now. The hiring workspace is still a demo. No real hire, contract or payment is
              created.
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
                {["Accounts and sign-in are real.", "Hiring features are still a demo.", "You must be 13 or older."].map(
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
                  href="/privacy"
                  className="group rounded-full text-sm font-semibold text-cobalt underline decoration-cobalt/30 underline-offset-4 hover:text-cobalt-deep hover:decoration-cobalt"
                >
                  How Spawn handles your data
                  <ArrowUpRight size={14} className="ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/pricing"
                  className="rounded-full text-sm font-semibold text-ink-2 underline decoration-strong underline-offset-4 hover:text-ink"
                >
                  See example plans
                </Link>
              </div>
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
