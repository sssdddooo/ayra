import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Сообщаем склейке классов о нашей шкале шрифтов (DESIGN.md): text-display/title/… — это РАЗМЕР,
// а не цвет текста. Иначе, например, "text-sub" и "text-primary-foreground" считались бы
// конфликтующими цветами, и у кнопки пропадал бы цвет текста.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "title", "headline", "body", "sub", "caption", "editorial", "money-xl", "money-l", "money-m", "money-fluid-xl", "money-fluid-l", "money-fluid-m"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
