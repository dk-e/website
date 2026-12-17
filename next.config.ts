import type { NextConfig } from "next";

const config: NextConfig = {
  // Lets the dev server be opened over the tailnet (`tailscale serve`).
  allowedDevOrigins: ["**.ts.net", "100.64.99.115"],
  images: {
    remotePatterns: [new URL("https://files.dann.my/**")],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  // lib/blog.ts reads posts/ with Bun.Glob and Bun.file, which Next's file
  // tracing can't follow, so serverless routes that look posts up need them
  // listed or the folder is missing at runtime.
  outputFileTracingIncludes: {
    "/api/views/\\[slug\\]": ["./posts/*.mdx"],
    "/api/views": ["./posts/*.mdx"],
    "/blog/\\[slug\\]/opengraph-image": ["./posts/*.mdx", "./assets/*.ttf"],
  },
};

export default config;
