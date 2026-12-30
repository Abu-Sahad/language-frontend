import type { NextConfig } from "next";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  // Every page reads live learner data from the Node API, so pages render per request
  // (no Cache Components / partial prefetching).
  // The browser asks for /api/… here and never needs the backend's own address.
  rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
  // An AI answer can take longer than the usual 30 seconds.
  experimental: { proxyTimeout: 60_000 },
  // `npm run dev` opened on a phone, through the Wi-Fi address of this computer.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  redirects() {
    return [
      // The progress tracker became the dashboard.
      { source: "/tracker", destination: "/dashboard", permanent: true },
      // The course is arranged by chapters: a "day" is now a lesson, and the
      // day-by-day plan became the contents page.
      { source: "/day/:n", destination: "/lesson/:n", permanent: true },
      { source: "/plan", destination: "/levels", permanent: true },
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
