import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Smyczek: nauka skrzypiec", short_name: "Smyczek", description: "Nauka gry na skrzypcach krok po kroku",
    lang: "pl", start_url: "/", scope: "/", display: "standalone", orientation: "portrait",
    background_color: "#eef2ef", theme_color: "#eef2ef",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
