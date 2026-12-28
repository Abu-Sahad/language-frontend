import type { MetadataRoute } from "next";

/** Lets learners "install" the site on their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "English45 — শূন্য থেকে C1 ইংরেজি",
    short_name: "English45",
    description: "অধ্যায় ধরে শূন্য থেকে C1 ইংরেজি, বাংলায় বুঝিয়ে।",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fb",
    theme_color: "#2563eb",
    lang: "bn",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
