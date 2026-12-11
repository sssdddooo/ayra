import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type State, type Transaction } from "./store";
import { roundMoney } from "./money";
import { addDays, monthKey, todayKey } from "./date";
import { fmtMoney, parseNum } from "./format";
import { byCategory, dailyBudget, daysInMonth, goalSaved, monthTotals, shiftMonth, upcoming, accountBalance, plural, daysUntil } from "./finance";

// Помощник без ИИ: понимает короткие фразы и находит в тратах то, на что стоит обратить внимание.
// Всё считается на телефоне, данные никуда не отправляются.

// ---------------------------------------------------------------- словарь категорий
// Начала слов: «такси» найдёт и «такси», и «таксист». Порядок важен — первое совпадение выигрывает.
export const WORDS: [string, string[]][] = [
  ["Зарплата", ["зарплат", "зп", "аванс", "оклад", "преми"]],
  ["Подработка", ["подработ", "фриланс", "заказ", "халтур", "гонорар"]],
  ["Кэшбэк", ["кэшбэк", "кешбэк", "кешбек", "кэшбек", "cashback"]],
  ["Проценты", ["процент", "вклад", "дивиденд", "купон"]],
  ["Красота", ["стрижк", "парикмахер", "барбер", "маникюр", "косметик", "салон", "красот"]],
  ["Кафе", ["кофе", "кафе", "ресторан", "обед", "ужин", "завтрак", "пицц", "суши", "бургер", "шаурм", "фастфуд", "макдон", "вкусно", "kfc", "бар", "пиво", "доставк", "ролл", "чай"]],
  ["Продукты", ["продукт", "магазин", "пятёроч", "пятероч", "магнит", "перекрёст", "перекрест", "лента", "ашан", "вкусвилл", "дикси", "хлеб", "молок", "мясо", "овощ", "фрукт", "супермаркет", "еда"]],
  ["Транспорт", ["такси", "метро", "автобус", "бензин", "заправк", "топливо", "парковк", "проезд", "транспорт", "электричк", "трамва", "самокат", "каршеринг", "поезд", "билет на поезд"]],
  ["Жильё", ["аренд", "квартир", "жкх", "коммунал", "ипотек", "свет", "электричеств", "газ", "вода за", "жильё", "жилье"]],
  ["Связь", ["телефон", "связь", "интернет", "мобильн", "сотов", "мтс", "билайн", "мегафон", "теле2", "tele2"]],
  ["Подписки", ["подписк", "яндекс плюс", "плюс", "netflix", "spotify", "youtube", "кинопоиск", "icloud", "apple", "telegram premium", "vk музык"]],
  ["Здоровье", ["аптек", "лекарств", "врач", "клиник", "стоматолог", "анализ", "здоровье", "витамин", "больниц"]],
  ["Одежда", ["одежд", "обув", "кроссовк", "куртк", "джинс", "футболк", "платье", "wildberries", "вайлдберриз", "ozon", "озон"]],
  ["Развлечения", ["кино", "игр", "концерт", "театр", "клуб", "боулинг", "развлечен", "музей", "steam"]],
  ["Образование", ["курс", "книг", "учёб", "учеб", "репетитор", "школ", "универ", "образован"]],
  ["Подарки", ["подар", "цвет", "букет"]],
];
const INCOME_HINTS = ["доход", "получил", "пришл", "пришёл", "пришел", "вернули", "возврат", "перевели мне", "+"];

export type Parsed = {
  type: "expense" | "income";
  amount: number;
  category: string;
  note?: string;
  accountId?: string;
  date: string;
};

/** «кофе 250», «такси 430 карта», «зарплата 90 000», «вчера продукты 1 200,50». null — если суммы нет. */
export function parseQuick(text: string, s: State): Parsed | null {
  let t = ` ${text.toLowerCase().replace(/ё/g, "е")} `;
  // дата
  let date = todayKey();
  if (/\sпозавчера\s/.test(t)) {
    date = addDays(todayKey(), -2);
    t = t.replace(/\sпозавчера\s/, " ");
  } else if (/\sвчера\s/.test(t)) {
    date = addDays(todayKey(), -1);
    t = t.replace(/\sвчера\s/, " ");
  } else t = t.replace(/\sсегодня\s/, " ");

  // сумма (E4, E10, E11): из всех чисел выбираем то, что похоже на сумму
  const picked = pickAmount(t);
  if (!picked) return null;
  const { amount, sign } = picked;
  let rest = picked.rest.replace(/₽|рублей|рубля|рубль|руб\.?|(^|\s)р(?=\s|$)/g, " ");

  // счёт по названию
  let accountId: string | undefined;
  for (const a of s.accounts) {
    const n = a.name.toLowerCase().replace(/ё/g, "е");
    const stem = n.length >= 4 ? n.slice(0, -1) : n; // «карта» → «карт», найдёт «картой»
    if (rest.includes(stem)) {
      accountId = a.id;
      rest = rest.replace(new RegExp(`\\S*${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\S*`), " ");
      break;
    }
  }
  if (!accountId && /\sнал(ичн\S*|ом|ик)?\s/.test(rest)) accountId = s.accounts.find((a) => /нал/i.test(a.name))?.id;

  // категория
  let category = "";
  const tokens = rest.split(/\s+/).filter(Boolean);
  // слово ищем по началу («такси» → «таксист»), фразу — целиком
  const has = (w: string) => (w.includes(" ") ? rest.includes(w) : tokens.some((tok) => tok.startsWith(w)));
  for (const [cat, words] of WORDS) {
    if (words.some(has)) {
      category = cat;
      break;
    }
  }
  const incomeByWord = sign === "+" || INCOME_HINTS.some((w) => (w === "+" ? rest.includes(w) : has(w))) || text.trim().startsWith("+");
  const type: Parsed["type"] = sign === "-"
    ? "expense"
    : INCOME_CATEGORIES.includes(category) && !EXPENSE_CATEGORIES.includes(category)
    ? "income"
    : incomeByWord && !EXPENSE_CATEGORIES.includes(category)
      ? "income"
      : "expense";
  if (!category) category = type === "income" ? "Другое" : guessFromHistory(rest, s) ?? "Другое";
  if (type === "income" && !INCOME_CATEGORIES.includes(category)) category = "Другое";

  // заметка — то, что осталось, с заглавной буквы
  let note = rest
    .replace(/[+]/g, " ")
    .replace(/(^|\s)[-−–—:=,.;]+(?=\s|$)/g, " ") // висящие знаки: «обед -300» → «обед»
    .replace(/\s+/g, " ")
    .trim();
  if (picked.qty) note = `${picked.qty} × ${note || category.toLowerCase()}`;
  if (note === category.toLowerCase()) note = category;
  return {
    type,
    amount: Math.round(amount * 100) / 100,
    category,
    note: note ? note[0].toUpperCase() + note.slice(1) : undefined,
    accountId,
    date,
  };
}

// ---------------------------------------------------------------- разбор суммы
// Число: «1 200», «1200,50», «1.200,50», «1.5к», «2 тыс», «-300», «+5000».
const NUM_RE =
  /(^|[^\d\p{L}.,])([-−+]?)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s*(к|k|тыс\.?|тысяч[иа]?)?(?=[\s₽$€]|руб|р(?!\p{L})|$)/gu;

type Num = { value: number; start: number; end: number; sign: string; money: boolean; before: string };

function readNum(raw: string): number {
  const t = raw.replace(/[\s\u00a0\u202f]/g, "");
  // «1.200» и «1,200» с тремя цифрами после разделителя в сумме — это тысячи
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return Number(t.replace(/[.,]/g, ""));
  return parseNum(t);
}

/**
 * Выбор суммы, когда чисел несколько:
 *  1) число со знаком валюты или «к/тыс» («90 000 ₽», «2к»);
 *  2) «2 кофе по 150» → 2 × 150 = 300;
 *  3) число после «за» («iphone 15 за 90000»);
 *  4) иначе — самое большое («купил 3 книги 900» → 900).
 * Остальные числа остаются в заметке.
 */
export function pickAmount(text: string): { amount: number; sign: string; rest: string; qty?: number } | null {
  const nums: Num[] = [];
  for (const m of text.matchAll(NUM_RE)) {
    let value = readNum(m[3]);
    if (m[4]) value *= 1000;
    if (!Number.isFinite(value) || value <= 0) continue;
    const start = (m.index ?? 0) + m[1].length;
    const end = (m.index ?? 0) + m[0].length;
    const after = text.slice(end, end + 5);
    nums.push({
      value,
      start,
      end,
      sign: m[2] === "−" ? "-" : m[2],
      money: !!m[4] || /^\s*(₽|руб|р(?![\p{L}]))/u.test(after),
      before: text.slice(0, start).trimEnd().split(/\s+/).pop() ?? "",
    });
  }
  if (!nums.length) return null;
  // Вырезаем числа вместе с предлогом перед ними («за 90000», «по 150»)
  const cut = (list: Num[]) => {
    let r = text;
    for (const n of [...list].sort((a, b) => b.start - a.start))
      r = r.slice(0, n.start).replace(/(^|\s)(за|по)\s*$/, " ") + " " + r.slice(n.end);
    return r;
  };
  const round = (v: number) => Math.round(v * 100) / 100;

  const money = nums.find((n) => n.money);
  if (money) return { amount: round(money.value), sign: money.sign, rest: cut([money]) };

  const po = nums.find((n) => n.before === "по");
  if (po) {
    const qty = nums.find((n) => n !== po && n.start < po.start && Number.isInteger(n.value) && n.value <= 99);
    if (qty) {
      const rest = cut([qty, po]);
      return { amount: round(qty.value * po.value), sign: po.sign, rest, qty: qty.value };
    }
  }
  const za = nums.find((n) => n.before === "за");
  if (za) return { amount: round(za.value), sign: za.sign, rest: cut([za]) };

  const big = nums.reduce((a, b) => (b.value > a.value ? b : a));
  return { amount: round(big.value), sign: big.sign, rest: cut([big]) };
}

/** Текст из ссылки «?add=…» (E8): «+» в начале — это знак дохода, а не пробел. */
export function readAddParam(search: string): string | null {
  const m = search.match(/[?&]add=([^&#]*)/);
  if (!m) return null;
  let raw = m[1];
  // Если пробелы закодированы плюсами («кофе+250») — это пробелы; ведущий «+» оставляем знаком
  if (!/%20/i.test(raw) && /\S\+\S/.test(raw)) raw = raw.replace(/(?!^)\+/g, " ");
  try {
    return decodeURIComponent(raw).trim() || null;
  } catch {
    return raw.trim() || null;
  }
}

/** Если в истории уже была операция с такой заметкой — берём её категорию. */
function guessFromHistory(rest: string, s: State) {
  const words = rest.split(/\s+/).filter((w) => w.length > 2);
  if (!words.length) return null;
  for (let i = s.transactions.length - 1; i >= 0; i--) {
    const t = s.transactions[i];
    if (t.type === "expense" && t.note && words.some((w) => t.note!.toLowerCase().includes(w))) return t.category;
  }
  return null;
}

// ---------------------------------------------------------------- советы
export type Insight = {
  id: string;
  /** warn — требует внимания; good — похвала; info — просто полезно знать. */
  tone: "warn" | "good" | "info";
  title: string;
  text: string;
  action?: { label: string; href?: string; recurring?: { name: string; amount: number; category: string; accountId: string; day: number } };
};

export function insights(s: State): Insight[] {
  const out: Insight[] = [];
  const today = todayKey();
  const m = monthKey(today);
  const day = Number(today.slice(8, 10));
  const dim = daysInMonth(m);
  const left = dim - day;
  const cur = s.currency;
  const money = (n: number) => fmtMoney(n, cur);
  const approx = (n: number) => fmtMoney(n, cur, "never"); // для средних и прогнозов

  // 1. просроченные платежи
  const overdue = upcoming(s, 0).filter((u) => u.overdue);
  if (overdue.length)
    out.push({
      id: "overdue",
      tone: "warn",
      title: overdue.length === 1 ? `Не отмечен платёж «${overdue[0].r.name}»` : `Не отмечено платежей: ${overdue.length}`,
      text: "Срок уже прошёл. Если оплатили — отметьте, чтобы баланс был точным.",
      action: { label: "Открыть планы", href: "/plans/" },
    });

  // 2. счета в минусе
  for (const a of s.accounts) {
    const b = accountBalance(s, a.id);
    if (b < 0)
      out.push({
        id: `neg-${a.id}`,
        tone: "warn",
        title: `«${a.name}» в минусе: ${money(b)}`,
        text: "Скорее всего, не записан доход или перевод. Проверьте начальный остаток счёта.",
      });
  }

  // 3. лимиты
  for (const b of s.budgets) {
    const spent = s.transactions
      .filter((t) => t.type === "expense" && t.category === b.category && monthKey(t.date) === m)
      .reduce((x, t) => roundMoney(x + t.amount), 0);
    const pct = spent / b.limit;
    const pace = day / dim;
    if (pct >= 1)
      out.push({ id: `lim-${b.category}`, tone: "warn", title: `Лимит «${b.category}» превышен`, text: `Потрачено ${money(spent)} из ${money(b.limit)}.` });
    else if (pct >= 0.8 || (pct > pace + 0.25 && pct > 0.4))
      out.push({
        id: `lim-${b.category}`,
        tone: "warn",
        title: `«${b.category}»: потрачено ${Math.round(pct * 100)}% лимита`,
        text: left
          ? `До конца месяца ${left} ${plural(left, "день", "дня", "дней")}: можно тратить ≈ ${approx((b.limit - spent) / left)} в день.`
          : `Осталось ${money(b.limit - spent)}.`,
      });
  }

  // 4. рост трат по категории — сравниваем одинаковое число дней месяца
  const prev = shiftMonth(m, -1);
  const until = (mm: string) => `${mm}-${String(Math.min(day, daysInMonth(mm))).padStart(2, "0")}`;
  const part = (mm: string) => {
    const map = new Map<string, number>();
    for (const t of s.transactions)
      if (t.type === "expense" && monthKey(t.date) === mm && t.date <= until(mm)) map.set(t.category, roundMoney((map.get(t.category) ?? 0) + t.amount));
    return map;
  };
  const nowP = part(m);
  const prevP = part(prev);
  let grow: { c: string; d: number; v: number } | null = null;
  let drop: { c: string; d: number; v: number } | null = null;
  for (const [c, v] of nowP) {
    const b = prevP.get(c) ?? 0;
    if (b < 1000 && v < 1000) continue;
    const d = b ? (v - b) / b : 1;
    if (d >= 0.3 && v - b >= 1000 && (!grow || v - b > grow.v)) grow = { c, d, v: v - b };
  }
  for (const [c, b] of prevP) {
    const v = nowP.get(c) ?? 0;
    if (b - v >= 1000 && (b - v) / b >= 0.3 && (!drop || b - v > drop.v)) drop = { c, d: (b - v) / b, v: b - v };
  }
  if (grow && day >= 5)
    out.push({
      id: "grow",
      tone: "info",
      title: `«${grow.c}» — на ${Math.round(grow.d * 100)}% больше`,
      text: `Чем за те же ${day} ${plural(day, "день", "дня", "дней")} прошлого месяца: +${money(grow.v)}.`,
      action: { label: "Аналитика", href: "/analytics/" },
    });
  if (drop && day >= 5)
    out.push({
      id: "drop",
      tone: "good",
      title: `«${drop.c}»: сэкономили ${money(drop.v)}`,
      text: `На ${Math.round(drop.d * 100)}% меньше, чем за то же время прошлого месяца.`,
    });

  // 5. темп месяца: тот же прогноз, что в карточке «Сегодня» (lib/finance.ts → dailyBudget)
  const { income, expense } = monthTotals(s, m);
  const budget = dailyBudget(s);
  if (budget.hasBase && day >= 7 && day < dim) {
    if (budget.forecast < 0)
      out.push({
        id: "pace",
        tone: "warn",
        title: "При таком темпе денег до конца месяца не хватит",
        text: `Не хватит ≈ ${approx(-budget.forecast)}. Чтобы выйти в ноль, тратьте не больше ${approx(budget.limit)} в день.`,
      });
    else if (income > 0 && expense < income * 0.7)
      out.push({
        id: "pace",
        tone: "good",
        title: "Хороший темп",
        text: `Если так продолжать, к концу месяца останется ≈ ${approx(budget.forecast)}.`,
      });
  }

  // 6. копилки: успеваете ли к сроку
  for (const g of s.savings) {
    const saved = goalSaved(s, g.id);
    const need = g.target - saved;
    if (need <= 0) {
      out.push({ id: `goal-${g.id}`, tone: "good", title: `Копилка «${g.name}» собрана 🎉`, text: `${money(saved)} — цель достигнута.` });
      continue;
    }
    if (!g.deadline) continue;
    const days = daysUntil(g.deadline);
    if (days <= 0) {
      out.push({ id: `goal-${g.id}`, tone: "warn", title: `Срок копилки «${g.name}» прошёл`, text: `Не хватает ${money(need)}. Можно продлить срок.` });
      continue;
    }
    // сколько откладывали в последние 30 дней
    const since = addDays(today, -30);
    const pace30 = s.transactions
      .filter((t) => t.type === "transfer" && t.goalId === g.id && t.date >= since)
      .reduce((x, t) => roundMoney(x + (t.accountId ? t.amount : -t.amount)), 0);
    const perMonth = need / Math.max(1, days / 30.4);
    if (pace30 < perMonth * 0.8)
      out.push({
        id: `goal-${g.id}`,
        tone: "info",
        title: `«${g.name}»: откладывайте ≈ ${approx(perMonth)} в месяц`,
        text: `Это ≈ ${approx(need / days)} в день, чтобы успеть к сроку. За последний месяц отложено ${money(Math.max(0, pace30))}.`,
        action: { label: "К копилкам", href: "/plans/" },
      });
  }

  // 7. похоже на подписку: одинаковая сумма и название 2–3 месяца подряд
  for (const sub of findSubscriptions(s).slice(0, 1))
    out.push({
      id: `sub-${sub.name}`,
      tone: "info",
      title: `«${sub.name}» — похоже на регулярный платёж`,
      text: `${money(sub.amount)} каждый месяц около ${sub.day}-го. Добавить, чтобы приложение напоминало?`,
      action: { label: "Добавить", recurring: sub },
    });

  // 8. итоги недели
  const w0 = addDays(today, -6);
  const w1 = addDays(today, -13);
  const sumRange = (a: string, b: string) =>
    s.transactions.filter((t) => t.type === "expense" && t.date >= a && t.date <= b).reduce((x, t) => roundMoney(x + t.amount), 0);
  const thisW = sumRange(w0, today);
  const lastW = sumRange(w1, addDays(w0, -1));
  if (thisW && lastW) {
    const d = Math.round(((thisW - lastW) / lastW) * 100);
    out.push({
      id: "week",
      tone: d <= -10 ? "good" : "info",
      title: `За 7 дней: ${money(thisW)}`,
      text: d === 0 ? "Как и неделей раньше." : `${d > 0 ? "На" : "На"} ${Math.abs(d)}% ${d > 0 ? "больше" : "меньше"}, чем неделей раньше.`,
    });
  }

  // 9. первые шаги
  if (!s.transactions.length)
    out.push({
      id: "start",
      tone: "info",
      title: "Начните с одной строки",
      text: "Напишите выше «кофе 250» или «зарплата 90000» — помощник сам поймёт сумму и категорию.",
    });
  else if (!s.budgets.length && byCategory(s, m).length >= 3)
    out.push({
      id: "limits",
      tone: "info",
      title: "Задайте лимиты",
      text: `Больше всего уходит на «${byCategory(s, m)[0][0]}». Лимит поможет держать это под контролем.`,
      action: { label: "Задать", href: "/plans/" },
    });

  const order = { warn: 0, info: 1, good: 2 };
  return out.sort((a, b) => order[a.tone] - order[b.tone]);
}

/** Повторяющиеся расходы, которых ещё нет в регулярных. */
export function findSubscriptions(s: State) {
  const m = monthKey(todayKey());
  const months = [shiftMonth(m, -2), shiftMonth(m, -1), m];
  const groups = new Map<string, Transaction[]>();
  for (const t of s.transactions) {
    if (t.type !== "expense" || !t.note || !months.includes(monthKey(t.date))) continue;
    const key = `${t.note.toLowerCase()}|${Math.round(t.amount)}`;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const known = new Set(s.recurring.map((r) => r.name.toLowerCase()));
  const out: { name: string; amount: number; category: string; accountId: string; day: number }[] = [];
  for (const list of groups.values()) {
    const ms = new Set(list.map((t) => monthKey(t.date)));
    if (ms.size < 2 || list.length > ms.size + 1) continue; // не чаще раза в месяц
    const t = list[list.length - 1];
    if (known.has(t.note!.toLowerCase())) continue;
    out.push({ name: t.note!, amount: t.amount, category: t.category, accountId: t.accountId, day: Number(t.date.slice(8, 10)) });
  }
  return out.sort((a, b) => b.amount - a.amount);
}
