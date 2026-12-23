import type { NextConfig } from "next";
import path from "path";

// The site is served from the Worker origin (https://spawn.aroper.workers.dev) at the root,
// so no base path is needed. NEXT_PUBLIC_BASE_PATH stays defined for asset helpers.
const basePath = "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  // Hide the Next.js dev tools badge ("N") in development and in builds.
  devIndicators: false,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  outputFileTracingRoot: path.join(__dirname),
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
