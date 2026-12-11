"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Старый адрес → новый раздел. Нужен, чтобы закладки и ярлыки со старыми адресами не вели на 404. */
export function Redirect({ to, note }: { to: string; note: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return <p className="px-5 pt-[calc(env(safe-area-inset-top)+40px)] text-sub text-ink-3">{note}</p>;
}
