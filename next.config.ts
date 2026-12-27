import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads live learner data from the Node API, so pages render per request
  // (no Cache Components / partial prefetching).
  redirects() {
    return [
      // The progress tracker became the dashboard.
      { source: "/tracker", destination: "/dashboard", permanent: true },
      // Practice modes became pages of their own (old links and bookmarks still work).
      {
        source: "/practice",
        has: [{ type: "query", key: "mode", value: "(?<m>words|sentence|listen)" }],
        destination: "/practice/:m",
        permanent: true,
      },
    ];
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
