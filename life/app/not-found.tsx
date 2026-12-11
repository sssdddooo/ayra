import Link from "next/link";

export const metadata = { title: "Страница не найдена — ayra" };

export default function NotFound() {
  return (
    <main className="px-5 pt-[calc(env(safe-area-inset-top)+60px)] text-center">
      <p className="text-display font-bold">Нет такой страницы</p>
      <p className="mt-2 text-sub text-ink-3">Возможно, ссылка устарела.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-btn bg-ink px-6 font-semibold text-bg">
        На главную
      </Link>
    </main>
  );
}
