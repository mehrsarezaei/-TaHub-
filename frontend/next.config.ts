import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the trailing slash on Django endpoints, including POST requests.
  skipTrailingSlashRedirect: process.env.NEXT_PUBLIC_AUTH_MODE === "api",
  async rewrites() {
    if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_AUTH_MODE !== "api") return [];
    const port = process.env.NEXT_PUBLIC_DEMO_AUTH === "1" ? process.env.TAHUB_DEMO_PORT : "8000";
    if (!port || !/^\d+$/.test(port)) throw new Error("Missing local API port");
    // The wildcard can drop the final slash. Send Django its canonical URL directly.
    return [{ source: "/api/v1/:path*", destination: `http://127.0.0.1:${port}/api/v1/:path*/` }];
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

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
