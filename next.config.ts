import type { NextConfig } from "next";

// One site: the browser talks only to Next.js, which forwards /api/v1/* to the Mela backend.
const MELA_API_URL = process.env.MELA_API_URL ?? "http://localhost:8077";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${MELA_API_URL}/api/v1/:path*` }];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
