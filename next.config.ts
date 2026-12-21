import type { NextConfig } from "next";
import path from "path";

// Project page on GitHub Pages is served from https://<user>.github.io/spawn-recruiter.
// The base path applies only to production builds so local dev stays at http://localhost:3000.
const isProd = process.env.NODE_ENV === "production";
const basePath = isProd ? "/spawn-recruiter" : "";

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
