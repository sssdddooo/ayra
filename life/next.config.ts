import type { NextConfig } from "next";

// Статический экспорт: сайт собирается в обычные HTML/JS файлы (папка out/),
// поэтому его можно бесплатно разместить на Vercel, Netlify или GitHub Pages.
// Для GitHub Pages сайт живёт не в корне домена, а по адресу /ayra/life-app,
// поэтому при сборке для Pages передаётся PAGES_BASE_PATH (см. npm run build:pages).
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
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
