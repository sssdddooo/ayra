import type { State } from "./store";
import { answer, type Answer } from "./intelligence";

// Адаптер для помощника. Сейчас работает только командный режим (lib/intelligence.ts):
// честные ответы из ваших данных без ИИ, офлайн и бесплатно.
//
// Как подключить настоящую языковую модель позже — см. docs/AI.md. Коротко:
//  1. Ключ API нельзя хранить в приложении (его увидит любой) — нужен свой маленький сервер-посредник.
//  2. Сервер принимает вопрос и сводку цифр (не все операции), спрашивает модель и возвращает текст.
//  3. Цифры в ответе всё равно берутся из детерминированных расчётов: модель только формулирует.

export type AssistantProvider = {
  id: string;
  /** Подпись в интерфейсе — чтобы было видно, кто отвечает. */
  label: string;
  /** Нужен ли интернет. */
  online: boolean;
  ask: (question: string, s: State) => Promise<Answer>;
};

/** Командный режим — без ИИ, всё считается на телефоне. */
export const commandProvider: AssistantProvider = {
  id: "command",
  label: "Командный режим · без ИИ",
  online: false,
  ask: async (question, s) => answer(question, s),
};

/**
 * Заготовка для будущего: сервер-посредник с языковой моделью.
 * Не используется, пока в настройках нет адреса сервера. Если сервер недоступен —
 * возвращаемся к командному режиму, а не выдумываем ответ.
 */
export function remoteProvider(endpoint: string): AssistantProvider {
  return {
    id: "remote",
    label: "ИИ через ваш сервер",
    online: true,
    ask: async (question, s) => {
      const facts = answer(question, s); // точные цифры считаем сами
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, facts }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { text?: string };
        return data.text ? { ...facts, text: data.text } : facts;
      } catch {
        return { ...facts, how: `${facts.how ?? ""} Сервер ИИ недоступен — ответ из командного режима.`.trim() };
      }
    },
  };
}

export const currentProvider = (): AssistantProvider => commandProvider;
