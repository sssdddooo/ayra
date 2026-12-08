"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ListChecks, HeartPulse, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/tasks/", label: "Задачи", icon: ListChecks },
  { href: "/health/", label: "Здоровье", icon: HeartPulse },
  { href: "/budget/", label: "Бюджет", icon: Wallet },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Разделы"
      className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+10px)]"
    >
      <div className="flex w-full max-w-md items-center justify-between rounded-[26px] border border-white/10 bg-black/60 p-1.5 shadow-[0_10px_40px_rgba(0,0,0,.6)] backdrop-blur-xl">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, ""));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-2 text-[11px] font-medium transition-colors",
                active ? "bg-white/10 text-foreground" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" strokeWidth={1.8} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
