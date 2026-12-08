import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ayra life",
    short_name: "ayra life",
    description: "Задачи, привычки, здоровье и бюджет",
    start_url: ".",
    scope: ".",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [{ src: "icon.png", sizes: "192x192", type: "image/png" }],
  };
}
