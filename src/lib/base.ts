// Prefix for files in /public. Set at build time from next.config.ts.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Turn a public path like "/covers/x.jpg" into "/spawn-recruiter/covers/x.jpg" in production. */
export function asset(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${BASE_PATH}${path}`;
}
