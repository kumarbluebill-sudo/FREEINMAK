import type { NextConfig } from "next";

// The app is served at https://www.mksolutionsind.com/free-invoice-maker (the mk.solutions site rewrites that path here).
// Assets are requested under /free-invoice-maker/... so they resolve on both addresses;
// vercel.json maps /free-invoice-maker/* back to the files on this project's own address.
const BASE = "/free-invoice-maker";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // Placeholder prefix for the relative-path preview build (scripts/preview.mjs).
  assetPrefix: process.env.PREVIEW_BUILD ? "/__AP__" : BASE,
};

export default nextConfig;
