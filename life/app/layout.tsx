import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "ayra life — задачи, здоровье, бюджет",
  description: "Личный трекер: цели, задачи и привычки, здоровье, бюджет.",
  appleWebApp: { capable: true, title: "ayra life", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
        <BottomNav />
      </body>
    </html>
  );
}
