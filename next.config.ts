import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live learner data from the Node API, so pages render per request
  // (no Cache Components / partial prefetching).
  redirects() {
    // The progress tracker became the dashboard.
    return [{ source: "/tracker", destination: "/dashboard", permanent: true }];
  },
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
