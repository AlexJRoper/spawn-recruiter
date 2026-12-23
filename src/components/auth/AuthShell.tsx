import { SiteFooter, SiteHeader } from "@/components/SiteHeader";

export function AuthShell({
  title,
  description,
  children,
  footnote,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footnote?: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="shell py-12 sm:py-16 2xl:py-20">
        <div className="mx-auto w-full max-w-lg">
          <p className="label flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cobalt" aria-hidden="true" />
            Account
          </p>
          <h1 className="font-display mt-3 text-[36px] leading-[1.02] text-ink sm:text-[44px]">{title}</h1>
          {description && <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-2 sm:text-base">{description}</p>}
          <div className="mt-7 rounded-[24px] border border-strong bg-elevated p-6 sm:p-8">{children}</div>
          {footnote && <div className="mt-5 text-xs leading-relaxed text-ink-3">{footnote}</div>}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
