import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // Placeholder prefix for the relative-path preview build (scripts/preview.mjs).
  ...(process.env.PREVIEW_BUILD ? { assetPrefix: "/__AP__" } : {}),
};

export default nextConfig;
