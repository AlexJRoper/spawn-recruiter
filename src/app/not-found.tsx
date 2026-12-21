import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { EmptyState, LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="shell py-20 2xl:py-28">
        <EmptyState
          headingLevel={1}
          title="Page not found"
          description="That address does not match a page on Spawn. Check the link or start again from the home page."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <LinkButton href="/" variant="primary">
                Back to home
              </LinkButton>
              <LinkButton href="/developers" variant="secondary">
                Browse developers
              </LinkButton>
            </div>
          }
        />
      </main>
      <SiteFooter />
    </div>
  );
}
