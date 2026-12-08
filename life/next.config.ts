import type { NextConfig } from "next";

// Статический экспорт: сайт собирается в обычные HTML/JS файлы (папка out/),
// поэтому его можно бесплатно разместить на Vercel, Netlify или GitHub Pages.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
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
