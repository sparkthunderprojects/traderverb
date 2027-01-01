import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { TRADERS_HOST } from "@/lib/site";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  // On the traders address the installed app opens the trader dashboard.
  const traders = (await headers()).get("host") === TRADERS_HOST;
  return {
    name: traders ? "Traderverb for traders" : "Traderverb", short_name: traders ? "Traderverb" : "Traderverb",
    description: traders ? "Jobs, messages and quotes for tradespeople." : "Find local tradespeople and request quotes.",
    start_url: traders ? "/dashboard" : "/", scope: "/", display: "standalone", background_color: "#ffffff", theme_color: "#02204f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
