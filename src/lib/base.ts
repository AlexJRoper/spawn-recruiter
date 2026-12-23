// Prefix for files in /public. Set at build time from next.config.ts.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Turn a public path like "/covers/x.jpg" into "<base>/covers/x.jpg". Base is empty now that the site is served from the Worker root. */
export function asset(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${BASE_PATH}${path}`;
}
