"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/empty";

/** Если экран упал — показываем понятное сообщение вместо белого экрана. Данные не трогаем. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="px-4 pt-[calc(env(safe-area-inset-top)+40px)]">
      <Card>
        <ErrorState
          text="Этот экран не открылся из-за ошибки. Ваши данные на месте. Попробуйте ещё раз или вернитесь на главную."
          onRetry={reset}
        />
        <Link href="/" className="block py-2 text-center text-sub text-ink-3 underline underline-offset-4">
          На главную
        </Link>
      </Card>
    </main>
  );
}
