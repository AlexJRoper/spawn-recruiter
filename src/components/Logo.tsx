import Link from "next/link";
import { cn } from "@/lib/utils";
import { asset } from "@/lib/base";

/**
 * Spawn logo: star mark (public/spawn-mark.svg, 200x200) with the word "Spawn"
 * set in heavy Manrope. Both flip colour with the active theme. The mark renders slightly taller than
 * the wordmark so it reads as the same visual size. `height` sets the base size;
 * the mark is 1.22x that and the wordmark 1.08x.
 */
export function Logo({
  className,
  href = "/",
  height = 24,
}: {
  className?: string;
  href?: string;
  height?: number;
}) {
  const markHeight = Math.round(height * 1.22);
  const fontSize = Math.round(height * 1.08 * 10) / 10;
  return (
    <Link
      href={href}
      className={cn("inline-flex shrink-0 items-center gap-2", className)}
      aria-label="Spawn home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset("/spawn-mark.svg")}
        alt=""
        width={200}
        height={200}
        draggable={false}
        className="block w-auto select-none"
        style={{ height: markHeight, filter: "var(--logo-filter)" }}
      />
      <span className="select-none font-extrabold leading-none tracking-[-0.045em] text-ink" style={{ fontSize }}>
        Spawn
      </span>
    </Link>
  );
}
