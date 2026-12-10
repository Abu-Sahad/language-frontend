import type { MetadataRoute } from "next";

/** Lets learners "install" the site on their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "English45 — শূন্য থেকে মিডিয়াম ইংরেজি",
    short_name: "English45",
    description: "৪৫ দিনে শূন্য থেকে কাজ চালানোর মতো ইংরেজি — বাংলায় বুঝিয়ে।",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fc",
    theme_color: "#2456d6",
    lang: "bn",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
