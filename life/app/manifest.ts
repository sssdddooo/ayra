import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ayra — финансы",
    short_name: "ayra — финансы",
    description: "Личные финансы: счета, расходы, копилки и аналитика",
    start_url: ".",
    scope: ".",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
