import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { LinkButton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Spawn handles account data, browser storage and demo workspace data.",
};

const SECTIONS = [
  {
    n: "01",
    title: "Your account data lives on our server.",
    body: "When you create an account, Spawn stores your email address, display name, account type, role, sign-up time and security settings. Accounts, sessions and the database are provided by Supabase, our hosted service. We never show your email to other users.",
  },
  {
    n: "02",
    title: "How sign-in is protected.",
    body: "Your password is handled and hashed by Supabase. We never see or store your plain password. You can turn on two-step verification with an authenticator app. Your 2FA secret stays inside Supabase. Recovery codes are stored only as one-way hashes in a private table that the browser cannot read.",
  },
  {
    n: "03",
    title: "What stays in your browser.",
    body: "Until the workspace moves to the server, demo jobs, shortlists, messages, offers and demo edits stay in local storage on your device. They are not sent to us. Your sign-in session and your theme choice also use local storage. Reset demo data removes demo edits only; it does not delete your account.",
  },
  {
    n: "04",
    title: "Who can see what.",
    body: "Signed-in users can see profiles, display names, account types and roles. Your email is never shown to other users. Private security data such as recovery codes and password details cannot be read by any other user. When workspace data moves to the server, direct messages and hiring rooms will be limited to their members.",
  },
  {
    n: "05",
    title: "Service providers.",
    body: "We use Supabase for accounts, the database and server functions. We use Cloudflare Turnstile to block bots. Sign-in and verification emails come from the Supabase mail service now, and may use Resend after we set up our own domain. These providers process data on our behalf.",
  },
  {
    n: "06",
    title: "Age, changes and your choices.",
    body: "You must be 13 or older to create an account. Do not sign up if you are under 13. You can sign out at any time. You can ask the project team to delete your account; account deletion is not built into the app yet. We may update this policy and will change the date below. For privacy questions, contact the project team through the repository.",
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
              Privacy · Real accounts
            </p>
            <h1 className="font-display mt-5 max-w-3xl text-[44px] leading-[0.96] text-ink sm:text-[60px] lg:text-[66px] 2xl:max-w-4xl 2xl:text-[84px]">
              What Spawn <span className="text-cobalt">stores.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-2 sm:text-[17px] 2xl:text-lg">
              In short: accounts are real and stored with Supabase. Demo workspace edits stay in your browser. We never show
              your email to other users.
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
                {["Your email is never shown to other users.", "Demo workspace stays in your browser.", "You must be 13 or older."].map(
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
                  Terms of use
                  <ArrowUpRight size={14} className="ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
              </div>
              <LinkButton href="/account/sign-up" variant="secondary" className="mt-4 w-full">
                Create an account
              </LinkButton>
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
