import type { Metadata, Viewport } from "next";
// Шрифт Manrope хранится внутри проекта (без запросов к Google): кириллица и латиница.
import "@fontsource-variable/manrope/wght.css";
import "./globals.css";
import { PrivacyProvider } from "@/components/privacy";
import { BottomNav } from "@/components/bottom-nav";
import { AppShell } from "@/components/app-shell";
import { Splash } from "@/components/splash";
import { SPLASH_KEY } from "@/lib/splash";

export const metadata: Metadata = {
  title: "ayra — личные финансы",
  description: "Учёт денег на телефоне: счета, расходы и доходы, копилки, регулярные платежи и аналитика.",
  appleWebApp: { capable: true, title: "ayra", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050505",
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
        <PrivacyProvider>
          <AppShell>{children}</AppShell>
          <BottomNav />
        </PrivacyProvider>
      </body>
    </html>
  );
}
