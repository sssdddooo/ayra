import { Redirect } from "@/components/redirect";

export const metadata = { title: "ayra", robots: { index: false } };

// Старый адрес из ayra life 1.0 — перенаправляем, чтобы ярлыки и закладки не ломались.
export default function Page() {
  return <Redirect to="/" note="Раздел «Здоровье» убран — ayra теперь про финансы. Открываем главную…" />;
}
