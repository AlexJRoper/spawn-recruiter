"use client";

import { useState } from "react";
import { ArrowRight, Briefcase, Check, Code2, Plus } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Button, LinkButton } from "@/components/ui";
import { useSpawn } from "@/lib/store";
import { cn, formatMoney } from "@/lib/utils";
import { CheckoutModal } from "./CheckoutModal";
import {
  DEV_FAQ,
  DEV_FEATURES,
  FREE_FEATURES,
  ONE_FEATURES,
  PRICES,
  PRO_FEATURES,
  STUDIO_FAQ,
  usd,
  type Audience,
  type Billing,
  type PaidPlan,
} from "./pricing-data";

export default function PricingPage() {
  const [audience, setAudience] = useState<Audience>("studio");
  const [billing, setBilling] = useState<Billing>("monthly");
  const [checkout, setCheckout] = useState<PaidPlan | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const addOrder = useSpawn((s) => s.addOrder);

  const isStudio = audience === "studio";
  const proDisplay = billing === "monthly" ? PRICES.proMonthly : PRICES.proAnnualPerMonth;
  const planTitle = checkout === "studio-pro" ? "Studio Pro" : "One-Time Shortlist";
  const planAmount =
    checkout === "studio-pro"
      ? billing === "monthly"
        ? PRICES.proMonthly
        : PRICES.proAnnualBilled
      : PRICES.oneTime;
  const faqItems = isStudio ? STUDIO_FAQ : DEV_FAQ;

  function chooseAudience(next: Audience) {
    setAudience(next);
    setOpenFaq(0);
  }

  const check = (onDark = false) => (
    <Check
      size={16}
      strokeWidth={2.4}
      className={cn("mt-1 shrink-0", onDark ? "text-lime" : "text-cobalt")}
      aria-hidden="true"
    />
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        {/* Header and plan-type switch */}
        <section className="relative overflow-hidden border-b border-strong">
          <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative shell pb-12 pt-12 text-center sm:pb-14 sm:pt-16 lg:pb-20 lg:pt-24 2xl:pb-24 2xl:pt-28">
            <p className="label inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
              Pricing
            </p>
            <h1 className="font-display mx-auto mt-4 max-w-[16ch] text-[38px] leading-[1.0] text-ink sm:text-[54px] lg:text-[66px] 2xl:text-[80px]">
              {isStudio ? (
                <>
                  Simple plans for <span className="text-cobalt">studios.</span>
                </>
              ) : (
                <>
                  Free for <span className="text-emerald">developers.</span>
                </>
              )}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-[17px] 2xl:max-w-3xl 2xl:text-lg">
              {isStudio
                ? "Start with one free job post. Add a curated shortlist when you are ready, or hire without limits on Studio Pro. Every plan has a 0% platform fee, and every price is in USD."
                : "One free plan with everything you need to get hired. No card, no commission on your pay and no paid developer tiers. All prices are in USD."}
            </p>

            <div className="mt-8 flex justify-center">
              <div
                className="inline-flex w-full max-w-md items-center gap-1 rounded-full border border-strong bg-surface p-1.5 sm:w-auto"
                role="group"
                aria-label="Choose plan type"
              >
                <button
                  type="button"
                  aria-pressed={isStudio}
                  onClick={() => chooseAudience("studio")}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2.5 text-[13px] font-semibold transition-colors sm:flex-none sm:px-5 sm:text-sm",
                    isStudio ? "bg-ink text-inverse" : "text-ink-2 hover:bg-elevated hover:text-ink"
                  )}
                >
                  <Briefcase size={15} className="hidden sm:block" aria-hidden="true" />
                  For studios
                </button>
                <button
                  type="button"
                  aria-pressed={!isStudio}
                  onClick={() => chooseAudience("developer")}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2.5 text-[13px] font-semibold transition-colors sm:flex-none sm:px-5 sm:text-sm",
                    !isStudio ? "bg-ink text-inverse" : "text-ink-2 hover:bg-elevated hover:text-ink"
                  )}
                >
                  <Code2 size={15} className="hidden sm:block" aria-hidden="true" />
                  For developers
                </button>
              </div>
            </div>

            {isStudio && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <div
                  className="inline-flex items-center gap-1 rounded-full border border-strong bg-elevated p-1"
                  role="group"
                  aria-label="Billing period"
                >
                  <button
                    type="button"
                    aria-pressed={billing === "monthly"}
                    onClick={() => setBilling("monthly")}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                      billing === "monthly" ? "bg-ink text-inverse" : "text-ink-2 hover:bg-surface hover:text-ink"
                    )}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    aria-pressed={billing === "annual"}
                    onClick={() => setBilling("annual")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                      billing === "annual" ? "bg-ink text-inverse" : "text-ink-2 hover:bg-surface hover:text-ink"
                    )}
                  >
                    Annual
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none",
                        billing === "annual" ? "bg-lime text-onbright" : "bg-cobalt-soft text-cobalt-deep"
                      )}
                    >
                      -20%
                    </span>
                  </button>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-elevated px-3 py-1.5 text-xs font-semibold text-ink">
                  All prices in USD
                </span>
              </div>
            )}
          </div>
        </section>

        <div className="shell pb-20">
          {isStudio ? (
            <>
              {/* Studio plans: Free, One-Time Shortlist, Studio Pro */}
              <section
                aria-label="Studio plans"
                className="grid grid-cols-1 gap-5 pt-10 lg:grid-cols-3 lg:gap-6 lg:pt-12 2xl:gap-8 2xl:pt-16"
              >
                {/* Free */}
                <article className="flex flex-col rounded-[24px] border border-strong bg-elevated p-6 sm:p-7 xl:p-9 2xl:p-10">
                  <span className="inline-flex h-6 w-fit items-center rounded-full border border-subtle bg-surface px-2.5 text-xs font-medium text-ink-2">
                    Studio plan
                  </span>
                  <h2 className="font-display mt-4 text-[26px] leading-none text-ink xl:text-[30px] 2xl:mt-5 2xl:text-[34px]">Free</h2>
                  <p className="mt-3 min-h-[2.75rem] text-sm leading-relaxed text-ink-2 2xl:min-h-[3rem] 2xl:text-[15px]">
                    Post one job free. Applications land in your hiring room.
                  </p>
                  <div className="mt-8 flex items-baseline gap-2">
                    <span className="font-display text-[56px] leading-none text-ink 2xl:text-[64px]">{formatMoney(0)}</span>
                    <span className="text-sm text-ink-3">USD / forever</span>
                  </div>
                  <p className="mt-3 text-xs text-ink-3">No card. One active job post at a time.</p>
                  <ul className="mt-7 flex flex-1 flex-col gap-3.5 border-t border-subtle pt-6 text-sm text-ink-2 2xl:mt-9 2xl:gap-4 2xl:text-[15px]">
                    {FREE_FEATURES.map((f) => (
                      <li key={f} className="flex gap-3">
                        {check()}
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <LinkButton href="/jobs/new" variant="secondary" size="lg" className="mt-8 w-full 2xl:mt-10">
                    Post a job free
                  </LinkButton>
                </article>

                {/* One-time */}
                <article className="flex flex-col rounded-[24px] border border-strong bg-elevated p-6 sm:p-7 xl:p-9 2xl:p-10">
                  <span className="inline-flex h-6 w-fit items-center rounded-full border border-subtle bg-surface px-2.5 text-xs font-medium text-ink-2">
                    Pay once
                  </span>
                  <h2 className="font-display mt-4 text-[26px] leading-none text-ink xl:text-[30px] 2xl:mt-5 2xl:text-[34px]">
                    One-Time Shortlist
                  </h2>
                  <p className="mt-3 min-h-[2.75rem] text-sm leading-relaxed text-ink-2 2xl:min-h-[3rem] 2xl:text-[15px]">
                    One brief, one curated shortlist of five developers.
                  </p>
                  <div className="mt-8 flex items-baseline gap-2">
                    <span className="font-display text-[56px] leading-none text-ink 2xl:text-[64px]">{formatMoney(PRICES.oneTime)}</span>
                    <span className="text-sm text-ink-3">USD / one-time</span>
                  </div>
                  <p className="mt-3 text-xs text-ink-3">One payment. One shortlist. No renewal.</p>
                  <ul className="mt-7 flex flex-1 flex-col gap-3.5 border-t border-subtle pt-6 text-sm text-ink-2 2xl:mt-9 2xl:gap-4 2xl:text-[15px]">
                    {ONE_FEATURES.map((f) => (
                      <li key={f} className="flex gap-3">
                        {check()}
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Button variant="secondary" size="lg" className="mt-8 w-full 2xl:mt-10" onClick={() => setCheckout("shortlist")}>
                    Order Shortlist
                  </Button>
                </article>

                {/* Studio Pro */}
                <article className="focus-on-dark relative flex flex-col overflow-hidden rounded-[24px] border border-feature-border bg-feature p-6 text-ondark sm:p-7 xl:p-9 2xl:p-10">
                  <div
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(420px_280px_at_100%_0%,rgba(226,192,132,0.16),transparent_65%)]"
                    aria-hidden="true"
                  />
                  <span className="relative inline-flex h-6 w-fit items-center rounded-full bg-lime px-2.5 text-[11px] font-bold uppercase tracking-[0.1em] text-onbright">
                    For hiring teams
                  </span>
                  <h2 className="font-display relative mt-4 text-[26px] leading-none text-ondark xl:text-[30px] 2xl:mt-5 2xl:text-[34px]">
                    Studio Pro
                  </h2>
                  <p className="relative mt-3 min-h-[2.75rem] text-sm leading-relaxed text-ondark-2 2xl:min-h-[3rem] 2xl:text-[15px]">
                    Unlimited job posts and shortlists for studios hiring often.
                  </p>
                  <div className="relative mt-8 flex items-baseline gap-2">
                    <span className="font-display text-[56px] leading-none text-ondark 2xl:text-[64px]">{formatMoney(proDisplay)}</span>
                    <span className="text-sm text-ondark-2">USD / mo</span>
                  </div>
                  <p className="relative mt-3 min-h-[1.5rem] text-xs text-ondark-2">
                    {billing === "monthly"
                      ? "Billed monthly in USD. Cancel any time."
                      : `Billed annually at ${usd(PRICES.proAnnualBilled)}. Save ${usd(PRICES.proAnnualSaving)} per year.`}
                  </p>
                  <ul className="relative mt-7 flex flex-1 flex-col gap-3.5 border-t border-white/12 pt-6 text-sm text-ondark 2xl:mt-9 2xl:gap-4 2xl:text-[15px]">
                    {PRO_FEATURES.map((f) => (
                      <li key={f} className="flex gap-3">
                        {check(true)}
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setCheckout("studio-pro")}
                    className="relative mt-8 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-transparent bg-ondark px-5 py-3 text-sm font-semibold text-onbright transition-colors hover:bg-white 2xl:mt-10"
                  >
                    Start Studio Pro
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </article>
              </section>

              <p className="mt-6 text-xs leading-relaxed text-ink-3">
                All prices are in USD. 0% platform fee on every plan. Studio Pro is billed monthly or annually and can
                be cancelled at any time. Demo checkout: no real charge is made.
              </p>
            </>
          ) : (
            <section aria-label="Developer plan" className="pt-10 lg:pt-12 2xl:pt-16">
              <article className="flex flex-col rounded-[24px] border border-strong bg-elevated p-6 sm:p-8 lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-x-12 xl:gap-x-16 2xl:p-12">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-[30px] leading-none text-ink sm:text-[36px] 2xl:text-[42px]">Developer</h2>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-emerald/20 bg-emerald/[0.08] px-2.5 py-1 text-xs font-medium text-emerald">
                      Free forever
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2 sm:text-[15px]">
                    For creators who want studios to find them.
                  </p>
                  <div className="mt-8 flex items-baseline gap-2">
                    <span className="font-display text-[56px] leading-none text-ink 2xl:text-[64px]">{formatMoney(0)}</span>
                    <span className="text-sm text-ink-3">USD / forever</span>
                  </div>
                  <p className="mt-3 text-xs text-ink-3">No card. No commission on your pay. No limits.</p>
                  <LinkButton href="/developers" variant="secondary" size="lg" className="mt-8 w-full sm:w-auto lg:mt-10">
                    See developer directory
                  </LinkButton>
                </div>
                <div className="mt-7 border-t border-subtle pt-6 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0 xl:pl-14">
                  <p className="label hidden lg:block">What you get</p>
                  <ul className="flex flex-col gap-3.5 text-sm text-ink-2 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-4 lg:mt-5 2xl:gap-x-10 2xl:text-[15px]">
                    {DEV_FEATURES.map((f) => (
                      <li key={f} className="flex gap-3">
                        {check()}
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
              <p className="mt-5 text-xs leading-relaxed text-ink-3">
                All prices are in USD. The developer plan is free forever and never renews.
              </p>
            </section>
          )}

          {/* FAQ */}
          <section className="mt-20 grid grid-cols-1 gap-10 border-t border-strong pt-14 lg:grid-cols-12 lg:gap-12 2xl:mt-28 2xl:gap-16 2xl:pt-20">
            <div className="lg:col-span-4">
              <p className="label">FAQ</p>
              <h2 className="font-display mt-4 max-w-md text-[34px] leading-[1.02] text-ink sm:text-[40px] 2xl:max-w-lg 2xl:text-[48px]">
                {isStudio ? "Questions before you start." : "Questions from developers."}
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-2 2xl:text-base">
                {isStudio
                  ? "Not sure yet? Start with one free job post and upgrade when you need a curated shortlist."
                  : "Ready to find work? Browse open jobs and apply with your profile."}
              </p>
              {isStudio ? (
                <LinkButton href="/jobs/new" variant="secondary" className="mt-6">
                  Post a job free
                  <ArrowRight size={15} aria-hidden="true" />
                </LinkButton>
              ) : (
                <LinkButton href="/jobs" variant="secondary" className="mt-6">
                  Browse open jobs
                  <ArrowRight size={15} aria-hidden="true" />
                </LinkButton>
              )}
            </div>

            <div className="lg:col-span-8">
              <div className="border-t border-ink/80">
                {faqItems.map((item, i) => {
                  const open = openFaq === i;
                  return (
                    <div key={item.q} className="border-b border-strong">
                      <h3>
                        <button
                          id={`faq-${i}`}
                          type="button"
                          onClick={() => setOpenFaq(open ? null : i)}
                          className="flex w-full items-center justify-between gap-4 py-4 text-left"
                          aria-expanded={open}
                          aria-controls={`faq-panel-${i}`}
                        >
                          <span className="text-[18px] font-bold leading-snug tracking-[-0.025em] text-ink sm:text-[20px] 2xl:text-[22px]">
                            {item.q}
                          </span>
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors",
                              open ? "border-ink bg-ink text-inverse" : "border-strong bg-elevated text-ink-2"
                            )}
                            aria-hidden="true"
                          >
                            <Plus size={16} className={cn("transition-transform duration-200", open && "rotate-45")} />
                          </span>
                        </button>
                      </h3>
                      <div id={`faq-panel-${i}`} role="region" aria-labelledby={`faq-${i}`} hidden={!open}>
                        <p className="max-w-[68ch] pb-6 pr-6 text-[15px] leading-relaxed text-ink-2 2xl:text-base">{item.a}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />

      <CheckoutModal
        plan={checkout}
        onClose={() => setCheckout(null)}
        title={planTitle}
        amount={planAmount}
        billing={billing}
        onConfirm={() => {
          if (!checkout) return;
          addOrder({
            plan: checkout,
            billing: checkout === "shortlist" ? "monthly" : billing,
            currency: "USD",
            amount: planAmount,
          });
        }}
      />
    </div>
  );
}
