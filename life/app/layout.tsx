import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { AppShell } from "@/components/app-shell";
import { Splash } from "@/components/splash";
import { SPLASH_KEY } from "@/lib/splash";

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
    <html lang="ru" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Заставку показываем один раз за сеанс: при повторном открытии прячем её сразу, до отрисовки. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("${SPLASH_KEY}"))document.documentElement.classList.add("no-splash")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full">
        <Splash />
        <AppShell>{children}</AppShell>
        <BottomNav />
      </body>
    </html>
  );
}
