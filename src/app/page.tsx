import { ArrowRight, Briefcase, Check, Users } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { LandingHero } from "@/components/marketing/LandingHero";
import { ShortlistPreview } from "@/components/marketing/ShortlistPreview";
import { LinkButton } from "@/components/ui";

const STUDIO_CHECKS = [
  "Free studio plan: one active job post",
  "Paid plans add a ranked shortlist within 48 hours",
  "Curator notes and fit scores on every shortlisted candidate",
];

const DIRECTORY_CHECKS = [
  "Verified Roblox games, visits and reviews",
  "Playable portfolios and clear hourly rates",
  "Message or invite developers directly",
];

const STEPS = [
  {
    n: "1",
    title: "Post a brief",
    body: "Tell us the role, budget and timeline. It takes about two minutes.",
  },
  {
    n: "2",
    title: "We check the work",
    body: "A curator play-checks shipped games and ranks five developers against your brief within 48 hours.",
  },
  {
    n: "3",
    title: "Talk, then hire",
    body: "Message in one thread, send an offer and pay the developer directly.",
  },
];

const check = (
  <Check size={16} strokeWidth={2.6} className="mt-1 shrink-0 text-cobalt" aria-hidden="true" />
);

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        <LandingHero />

        {/* Two ways to use Spawn */}
        <section className="border-b border-strong bg-canvas">
          <div className="shell py-14 sm:py-16 lg:py-20 2xl:py-24">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6 2xl:gap-8">
              <article className="flex flex-col rounded-[24px] border border-strong bg-surface p-6 sm:p-8 2xl:p-10">
                <div className="flex flex-1 flex-col 3xl:grid 3xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] 3xl:gap-14">
                  <div className="min-w-0 3xl:flex 3xl:flex-col 3xl:justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-subtle bg-elevated text-ink shadow-soft">
                      <Briefcase size={21} aria-hidden="true" />
                    </span>
                    <h2 className="mt-6 text-[28px] font-extrabold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[32px] 2xl:text-[38px]">
                      Post a job
                    </h2>
                    <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-ink-2 2xl:max-w-lg 2xl:text-base">
                      Post one job free on the public job board, or add a curator-ranked shortlist of five developers
                      within 48 hours.
                    </p>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <ul className="mt-6 flex flex-col gap-2.5 text-sm leading-relaxed text-ink-2 3xl:mt-0 2xl:gap-3 2xl:text-[15px]">
                      {STUDIO_CHECKS.map((item) => (
                        <li key={item} className="flex gap-3">
                          {check}
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-col gap-2.5 pt-8 lg:flex-row 2xl:pt-10">
                      <LinkButton href="/jobs/new" variant="primary" size="lg" className="w-full py-3 text-sm lg:flex-1">
                        Post a job
                        <ArrowRight size={16} aria-hidden="true" />
                      </LinkButton>
                      <LinkButton href="/pricing" variant="secondary" size="lg" className="w-full py-3 text-sm lg:flex-1">
                        Compare studio plans
                      </LinkButton>
                    </div>
                  </div>
                </div>
              </article>

              <article className="flex flex-col rounded-[24px] border border-strong bg-surface p-6 sm:p-8 2xl:p-10">
                <div className="flex flex-1 flex-col 3xl:grid 3xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] 3xl:gap-14">
                  <div className="min-w-0 3xl:flex 3xl:flex-col 3xl:justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-subtle bg-elevated text-ink shadow-soft">
                      <Users size={21} aria-hidden="true" />
                    </span>
                    <h2 className="mt-6 text-[28px] font-extrabold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[32px] 2xl:text-[38px]">
                      Find developers
                    </h2>
                    <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-ink-2 2xl:max-w-lg 2xl:text-base">
                      Browse vetted Roblox developers by skill, rate and availability. Every profile shows shipped games,
                      checked stats and studio reviews.
                    </p>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <ul className="mt-6 flex flex-col gap-2.5 text-sm leading-relaxed text-ink-2 3xl:mt-0 2xl:gap-3 2xl:text-[15px]">
                      {DIRECTORY_CHECKS.map((item) => (
                        <li key={item} className="flex gap-3">
                          {check}
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-col gap-2.5 pt-8 lg:flex-row 2xl:pt-10">
                      <LinkButton href="/developers" variant="primary" size="lg" className="w-full py-3 text-sm lg:flex-1">
                        Browse developers
                        <ArrowRight size={16} aria-hidden="true" />
                      </LinkButton>
                      <LinkButton href="/jobs" variant="secondary" size="lg" className="w-full py-3 text-sm lg:flex-1">
                        Browse open jobs
                      </LinkButton>
                    </div>
                  </div>
                </div>
              </article>
            </div>
            <p className="mt-5 text-center text-xs text-ink-3">
              All plan prices are in USD. The free studio plan includes one active job post.
            </p>
          </div>
        </section>

        {/* How it works */}
        <section className="border-b border-strong bg-surface">
          <div className="shell py-12 sm:py-14 lg:py-16 2xl:py-20">
            <p className="label text-center">How it works</p>
            <ol className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-7 2xl:mt-12 2xl:gap-14">
              {STEPS.map((step) => (
                <li key={step.n} className="flex gap-4 2xl:gap-5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-strong bg-elevated text-xs font-bold text-ink 2xl:h-10 2xl:w-10 2xl:text-sm">
                    {step.n}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[17px] font-bold leading-snug tracking-[-0.025em] text-ink sm:text-[19px] 2xl:text-[23px]">
                      {step.title}
                    </h2>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-2 2xl:text-[15px]">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Live shortlist preview */}
        <section className="bg-canvas">
          <div className="shell py-14 sm:py-16 lg:py-20 2xl:py-24">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start lg:gap-10 xl:gap-14 2xl:gap-20">
              <div className="lg:sticky lg:top-28">
                <p className="label">Live preview</p>
                <h2 className="mt-2 max-w-[14ch] text-[30px] font-extrabold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[38px] lg:text-[42px] 2xl:text-[52px]">
                  A real shortlist, start to finish.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-2 sm:text-[15px] 2xl:mt-5 2xl:max-w-lg 2xl:text-base">
                  Built from the demo data in the workspace. Invite a developer here or open the full shortlist.
                </p>
                <p className="mt-3 text-xs text-ink-3">Demo data · sample profiles and illustrative cover art.</p>
              </div>

              <div className="min-w-0 rounded-[22px] border border-strong bg-elevated p-2 shadow-soft sm:p-3 2xl:p-4">
                <div className="flex items-center justify-between gap-3 px-3 py-2 2xl:px-4 2xl:py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                      <span className="h-2 w-2 rounded-full bg-ink/15" />
                      <span className="h-2 w-2 rounded-full bg-ink/15" />
                      <span className="h-2 w-2 rounded-full bg-ink/15" />
                    </span>
                    <span className="text-xs font-bold text-ink">Spawn shortlist</span>
                    <span className="rounded-full border border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-3">
                      Live preview
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-ink-3">Interactive demo</span>
                </div>
                <ShortlistPreview />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
